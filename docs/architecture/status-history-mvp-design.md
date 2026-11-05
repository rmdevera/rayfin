# StatusHistory MVP Design

## Status

Proposed implementation design under ADR-004. This document does not modify
code or create database objects.

## Purpose

Retain an audit trail for Initiative status changes while keeping MonthlyUpdate
as a single current record per Initiative and reporting month.

This design covers status transitions only. It does not preserve intermediate
MonthlyUpdate edits, MonthlyUpdate versions, or full MonthlyUpdate snapshots.

## Scope

The Initiative status domain is:

```text
Backlog | Active | On-hold | Cancelled | Completed
```

A StatusHistory record is created only when the Initiative status changes from
one value to another.

Examples:

```text
Backlog -> Active       creates one record
Active -> On-hold       creates one record
Active -> Active        creates no record
```

The existing StageHistory entity remains separate. StageHistory records the
period and dates for an Initiative stage such as Explore, Design, Deliver, or
Closure. StatusHistory records changes to the Initiative `status` field. The
two entities must not be combined unless the business later defines them as the
same lifecycle concept.

## Proposed Entity

```text
StatusHistory
  id: UUID
  initiative_id: UUID -> Initiative
  previousStatus: Backlog | Active | On-hold | Cancelled | Completed
  newStatus: Backlog | Active | On-hold | Cancelled | Completed
  changedAt: datetime
  changedByObjectId: string
  changedByDisplayName: string
  changedByUPN: string
  reason: string, optional
```

Field rules:

- `id` is server-generated and immutable.
- `initiative_id` is the Initiative UUID, not the human-readable initiative ID.
- `previousStatus` is the committed status immediately before the change.
- `newStatus` is the committed status after the change.
- `previousStatus` and `newStatus` must differ.
- `changedAt` is server-generated.
- `changedByObjectId` is the authoritative actor identity.
- Display name and UPN are immutable snapshots for readable reporting only.
- `reason` is optional and must not be used as an authorization input.

The entity should be append-only through normal application workflows. Clients
may read it according to the approved authorization policy but must not update
or delete it.

## Write Operation

Status changes should use one server-side operation:

```text
Authenticate caller
  -> Authorize status change for Initiative
  -> Read current Initiative status
  -> Compare requested status with current status
  -> If unchanged, return no-op
  -> Update Initiative.status
  -> Insert StatusHistory record
  -> Commit both changes
  -> Return authoritative Initiative and audit result
```

The operation must use the authenticated human actor for the audit fields. The
Rayfin application identity used to access the database is not the human actor
and must not be stored as `changedByObjectId`.

## Atomicity Requirement

The current Initiative status and its StatusHistory row represent one business
operation. The preferred behavior is all-or-nothing:

- if the status update succeeds, the StatusHistory row is committed;
- if the StatusHistory insert fails, the status update is not committed; and
- if the status update fails, no StatusHistory row is committed.

The exact transaction mechanism remains an implementation decision. A Fabric
SQL stored procedure is required only if the supported Rayfin API cannot prove
that the two writes share one transaction. The previously planned
MonthlyUpdateHistory transaction work must not be carried forward automatically
just because StatusHistory has a smaller atomic write requirement.

## Authorization

Authorization follows ADR-003:

1. authenticate the caller;
2. validate issuer, audience, and required claims;
3. resolve the Initiative by UUID;
4. evaluate the caller's role and Initiative ownership;
5. reject unauthorized requests before mutation; and
6. pass verified actor snapshots to the write boundary.

A client must not choose `changedByObjectId`, override the previous status, or
bypass ownership checks by submitting a different Initiative identifier.

## Idempotency and No-Op Behavior

A requested status equal to the current status is a no-op:

- do not update `Initiative.status`;
- do not create StatusHistory;
- do not change status-change audit metadata; and
- return the authoritative current Initiative.

Retries of a completed status change must not create duplicate history rows.
The implementation should use an optimistic concurrency token or an equivalent
server-side affected-row check. If a durable idempotency key is later required,
it must be designed separately rather than treating a tracing identifier as an
idempotency guarantee.

## Concurrency

Two users may attempt different status changes from the same starting status.
The implementation must prevent a stale request from silently overwriting a
newer status change.

Preferred behavior:

- the request includes the last-read current status or server-issued token;
- the write verifies that value before mutation;
- one request succeeds;
- the stale request is rejected without changing the Initiative or inserting
  StatusHistory; and
- the caller reloads the Initiative before retrying.

This is a current-status integrity rule. It is not MonthlyUpdate versioning.

## Permissions

The runtime/database identity should receive only the permissions required by
the approved status-change operation. Normal clients must not receive direct
update or delete permissions on StatusHistory.

The application authorization decision remains in Rayfin. Database permissions
protect the persistence boundary but do not replace role and ownership checks.

## Reporting Contract

StatusHistory supports a status transition timeline:

| Field | Reporting use |
| --- | --- |
| `initiative_id` | Join to Initiative |
| `previousStatus` | Status before the transition |
| `newStatus` | Status after the transition |
| `changedAt` | Transition time |
| `changedByObjectId` | Stable actor identity |
| `changedByDisplayName` | Human-readable actor snapshot |
| `changedByUPN` | Human-readable actor snapshot |
| `reason` | Optional explanation |

Current Initiative reporting must use `Initiative.status`. StatusHistory must
not be used as the current-state source unless a report explicitly selects the
latest committed transition and documents that the initial status may have no
history row.

## Required Tests

The MVP must test:

1. authorized status change creates one history row;
2. previous and new statuses are correct;
3. actor Object ID and timestamp are server-authoritative;
4. unchanged status creates no history row;
5. unauthorized status change creates neither mutation nor history;
6. stale status update creates neither mutation nor history;
7. status update failure leaves no history row;
8. history insert failure leaves the Initiative status unchanged;
9. retry behavior does not duplicate a committed transition; and
10. normal clients cannot update or delete StatusHistory.

If the selected platform path cannot prove atomicity for tests 7 and 8, stop
implementation and resolve the persistence boundary before enabling the write
workflow.

## Migration and Existing Data

Do not manufacture StatusHistory rows for historical status values unless a
trusted source provides the actual previous status, change time, and actor.
Existing Initiative rows may retain their current status without an initial
StatusHistory row.

If an existing StageHistory record represents a status transition, migration
must be explicitly mapped and approved. Do not infer status transitions from
stage dates or labels automatically.

## Relationship to Existing Architecture

- ADR-003 remains authoritative for authorization and actor identity.
- ADR-001 is superseded for MonthlyUpdate revision history.
- ADR-002 is superseded for MonthlyUpdate revision concurrency; its general
  stale-write principles remain applicable to StatusHistory writes.
- `StageHistory` remains the stage-period model.
- `MonthlyUpdate` remains the final monthly reporting snapshot.
- `MonthlyUpdateHistory` is not part of the MVP.

## MVP Exit Criteria

StatusHistory MVP is ready for implementation approval when:

- the entity fields and status domain are accepted;
- the status-change authorization policy is confirmed;
- the transaction or equivalent atomic write boundary is documented;
- append-only permissions are configured;
- no-op and stale-write behavior is agreed;
- the required tests are available; and
- reporting confirms that Initiative is the current-status source and
  StatusHistory is the transition-history source.
