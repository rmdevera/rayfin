# ADR-005: StatusHistory Audit Assurance Level

## Status

Accepted.

## Date

2026-11-05

## Decision Summary

The MVP will implement StatusHistory as an operationally reliable,
eventually consistent audit feature.

A status change will update the authoritative Initiative status and then append
a StatusHistory record through a server-side operation. The application will
retry failed history writes, monitor failures, and reconcile inconsistencies.

Fabric SQL transactional persistence is deferred for MVP. It remains a future
option if the business later requires a stronger audit assurance level or if
operational repair becomes unacceptable.

## Business Context

The application is a P&C workplan and portfolio reporting system. Initiative
status changes need an audit trail so users can understand what changed, when
it changed, and which Entra principal made the change.

StatusHistory is a useful operational feature, but it is not initially treated
as a formal compliance record or a legally authoritative event ledger. Status
changes are expected to be occasional, and the business accepts that an
occasional failed history write may require operational repair.

The current Initiative status remains the authoritative current state.
StatusHistory provides transition history and supporting operational evidence.
MonthlyUpdate remains a separate one-record-per-Initiative/month reporting
snapshot. StageHistory remains a separate lifecycle-stage record.

## Decision Drivers

- Deliver useful status visibility in the MVP timeframe.
- Keep the implementation aligned with existing Rayfin entity operations.
- Avoid introducing Fabric SQL procedure deployment and schema coupling before
  the business need justifies it.
- Make failures visible and repairable rather than silently accepting them.
- Preserve a clear path to stronger transactional assurance later.

## Why Fabric SQL Was Considered

A status change consists of two related persistence operations:

1. update the current `Initiative.status`; and
2. append one immutable StatusHistory record.

A Fabric SQL transaction could commit both operations together or roll them
back together. This would prevent a current status from being updated without
its corresponding history row, or a history row from being committed without
the status change.

Fabric SQL was also considered for concurrency control, affected-row checks,
explicit rollback behavior, and a narrow database transaction boundary.

## Why Fabric SQL Is Deferred

Fabric SQL is deferred because the MVP business position accepts occasional
repair or reconciliation for this operational feature.

The additional cost is not currently proportionate to the expected risk:

- the Rayfin-only path is simpler and faster to implement;
- status changes are infrequent, reducing contention and event volume;
- the feature is not initially a formal compliance ledger;
- Fabric SQL adds procedure deployment, permissions, schema coupling,
  monitoring, timeout, retry, and unknown-commit handling requirements; and
- the existing Fabric SQL PoC proves transaction-capable procedure invocation,
  but not the production StatusHistory procedure or its operational contract.

Deferral does not mean that partial writes are ignored. The MVP must include
bounded retries, monitoring, reconciliation, and a controlled repair process.

## MVP Write Assurance

The MVP status-change operation must be server-side and must:

1. authenticate and authorize the caller;
2. resolve the Initiative by record UUID;
3. validate the requested status value;
4. read the current status and capture the old status;
5. treat an unchanged status as a no-op;
6. update the authoritative Initiative status;
7. append StatusHistory with server-controlled actor and timestamp fields;
8. retry transient history-write failures with bounded backoff; and
9. surface unresolved failures for operational repair.

The client must not write StatusHistory directly or supply its own actor
identity, old status, timestamp, or audit metadata.

The preferred ordering is current status first, then history append. This avoids
creating a false transition when the current status update fails. The trade-off
is that a successful status update can temporarily lack its history row.

## Accepted Residual Risks

The MVP accepts the following residual risk:

- `Initiative.status` may be committed while the StatusHistory append is
  temporarily missing or delayed.
- A function, database, or network failure may occur between the two writes.
- A retry may encounter an ambiguous outcome and require reconciliation.
- A repair may preserve the transition but may not reproduce the original
  persistence timestamp exactly unless the failed operation retained it.
- Concurrent status requests require stale-write protection; otherwise one
  request could overwrite another transition or produce an incorrect old/new
  pair.
- Operational reconciliation depends on sufficient failure logging and
  monitoring evidence.

These risks are acceptable only while StatusHistory remains an operational
feature and repair remains practical.

## Monitoring Expectations

The MVP must provide operational visibility for:

- every attempted status change;
- successful status updates;
- successful StatusHistory appends;
- history-write failures;
- retry attempts and retry exhaustion;
- ambiguous or timed-out outcomes;
- duplicate or idempotency conflicts; and
- completed repairs and reconciliation results.

Monitoring must generate an actionable alert for an unresolved history-write
failure. Failed writes must not be silently discarded.

At minimum, operations should review:

- count of status changes;
- count and age of pending history writes;
- failed and exhausted retries;
- unresolved Initiative/status mismatches; and
- repair completion time.

The monitoring data must identify the Initiative, old and new status where
known, operation identifier where available, actor Object ID, and failure
classification without allowing clients to alter the audit record.

## Reconciliation Expectations

A scheduled reconciliation process must identify possible inconsistencies
between the current Initiative status and StatusHistory.

The MVP reconciliation process should:

- compare current status with the latest known transition;
- identify missing, duplicate, contradictory, or out-of-order transitions;
- use operation and failure logs to distinguish legitimate initial status from
  a missing history row;
- create an actionable repair item rather than silently rewriting history;
- allow an authorized operator to retry or repair the append; and
- record who performed the repair, when, why, and what evidence was used.

Reconciliation must be conservative. It must not infer historical transitions
from MonthlyUpdate records, StageHistory, free-text notes, or unrelated
Initiative edits without an approved migration or repair decision.

If the platform cannot provide a durable retry record or operation identifier,
MVP reconciliation must be explicitly classified as best-effort and the
residual risk must be accepted by the product owner before release.

## Authorization and Append-Only Controls

Rayfin remains responsible for application authorization and Initiative
ownership checks. The runtime operation must derive actor identity from the
validated Entra token.

Normal clients may read StatusHistory according to the approved role model but
must not update or delete it. StatusHistory writes occur only as a consequence
of an authorized status-change operation.

Administrative repair must be a separately controlled operation. It must not
be implemented as unrestricted direct entity mutation, and every repair must
be auditable.

## Future-State Transaction Architecture

The future state should preserve the same business contract while strengthening
the persistence boundary:

```text
Rayfin function
  authenticate and authorize
  validate status transition and actor
  invoke transaction boundary

Transaction boundary
  lock or serialize Initiative row
  verify expected current status or concurrency token
  no-op if status is unchanged
  update Initiative.status
  insert StatusHistory
  verify affected rows
  commit or roll back together
```

The preferred future mechanism is a supported Rayfin transaction or unit-of-work
API if one becomes available. Otherwise, use a narrowly scoped Fabric SQL
stored procedure with least-privilege runtime permissions.

The future architecture should also provide durable idempotency, explicit
unknown-commit recovery, concurrency tests, rollback tests, and production
observability. The stored procedure must not replace Rayfin authorization or
trust arbitrary client-supplied actor fields.

## Reassessment Triggers

Reconsider the deferred transaction architecture if any of the following occur:

- StatusHistory becomes a compliance or formal assurance record.
- Missing history affects governance or executive reporting.
- Reconciliation incidents become frequent or expensive.
- Status changes trigger critical downstream automation.
- Manual repair cannot meet the required service level.
- The application begins processing high-volume or concurrent status changes.
- A supported Rayfin transaction API becomes available and materially reduces
  implementation cost.

## Consequences

### Positive consequences

- StatusHistory can be delivered in the MVP using the existing application
  persistence model.
- The business receives useful transition reporting sooner.
- Operational controls make failures visible and repairable.
- Fabric SQL complexity is deferred until the assurance requirement justifies
  it.

### Negative consequences

- MVP audit history is not guaranteed to be atomically complete at every
  instant.
- Operations must own monitoring, retry, reconciliation, and repair.
- Reporting must account for delayed or unresolved history rows.
- A future move to transactional persistence may require a new deployment and
  operational model.

## Related Decisions

- [ADR-003-Authorization-and-Ownership-Strategy.md](ADR-003-Authorization-and-Ownership-Strategy.md)
- [ADR-004-Monthly-Update-Simplification.md](ADR-004-Monthly-Update-Simplification.md)
- [status-history-mvp-design.md](status-history-mvp-design.md)
- [fabric-sql-procedure-poc.md](fabric-sql-procedure-poc.md)
