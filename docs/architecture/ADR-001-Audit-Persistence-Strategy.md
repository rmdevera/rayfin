# ADR-001: Audit Persistence Strategy

## Plain-English Summary

When someone changes a Monthly Update, the organisation needs to know what the
previous information was, who made the change, and when it happened. The
current Monthly Update is therefore kept as the latest version, while a
separate history record preserves each earlier version.

The first approach used two separate updates: one to save the history and one
to save the new current information. That approach was rejected because one
update could succeed while the other failed, leaving an incomplete or
misleading audit trail. The approved approach requires both changes to succeed
together or neither change to be saved.

The system also checks that the person saving an update was working from the
latest version. If another person has changed it first, the later save is
rejected and the user must reload the information before trying again. This
prevents one person's work from silently overwriting another person's work.

The history keeps a complete copy of the previous update rather than only a
list of individual field changes. This makes the record easier to understand,
review, and report on. The Entra Object ID is used as the reliable identity of
the person who made the change; their name and email address are also saved for
readable historical reporting, but they are not used as the identity key.

The preferred technical solution is a controlled stored procedure in the
Fabric SQL Database. It can save the history and current information as one
database operation while the application continues to decide who is allowed
to make the change. This solution is approved for future implementation only
after the connection, permissions, concurrency, rollback, and reporting tests
have passed.

## Status

Accepted for future implementation. The current C4 GraphQL write path remains
non-atomic and must not be described as the production audit implementation.

## Date

2026-11-04

## Decision Summary

Monthly Update audit persistence will use a Fabric SQL Database stored procedure
as the atomic write boundary for revisions. The procedure will insert the full
prior `MonthlyUpdate` snapshot into `MonthlyUpdateHistory` and update the
current `MonthlyUpdate` row in one database transaction.

Rayfin remains responsible for authentication, application authorization,
normalization, and validation before invoking the procedure. The Rayfin typed
GraphQL entity API is not the transaction boundary for this operation.

## Context

The approved business contract requires:

- exactly one current MonthlyUpdate per `(initiative_id, reportingMonth)`;
- an initial current-row creation with no history row;
- a full prior-state snapshot on each successful state-changing update;
- history version 1 on the first update after creation;
- immutable actor and timestamp values on each history row; and
- rejection of stale edits rather than silent overwrites.

Phase C4 implemented the workflow using two sequential Rayfin entity
mutations: create a `MonthlyUpdateHistory` row, then update `MonthlyUpdate`.
Rayfin 1.36.2 provides entity-level GraphQL CRUD and `upsert` operations, but
its public API does not provide a transaction, unit-of-work, or multi-entity
batch abstraction.

## Decision Drivers

The persistence strategy must preserve the relationship between the audit row
and the current row under partial failure, concurrent edits, retries, and
operational recovery. It must also retain the existing Entra-based application
authorization model and support separate current-state and revision reporting
in Power BI.

## Decisions

### The original GraphQL audit implementation is rejected

The original implementation was rejected as an atomic audit solution because
its history insert and current-row update are independent operations. A
successful history insert followed by a failed current update leaves an audit
row that describes a replacement that never occurred. The reverse failure mode
can leave the current row changed without its required prior snapshot.

The GraphQL API's ability to accept multiple mutation fields or an `upsert`
operation does not establish a shared database transaction. A request boundary
is not evidence of transaction atomicity, and the installed Rayfin SDK does
not expose transaction semantics that could be relied upon.

### Atomicity is required

The history row and current-row replacement are one business operation. They
must commit together or neither must commit. This is required to guarantee
that:

- every committed state-changing update has exactly one corresponding prior
  snapshot;
- a failed history write cannot block or partially accompany the current
  update;
- a failed current update cannot leave misleading history; and
- version allocation cannot produce a committed gap caused by a failed write.

Application compensation, such as deleting a history row after a failed
current update, is not equivalent to rollback. Compensation can also fail and
creates additional states that must be reconciled.

### Optimistic concurrency is selected

Optimistic concurrency matches the Monthly Update workflow: users read a
current row, edit it, and save it after an unpredictable period. The current
contract uses the server-issued `updatedAt` value as an opaque token until a
true supported row-version field is available.

The save request carries the token read by the client. The authoritative write
operation compares it with the current committed token before history
allocation or mutation. The database update also uses the expected token in
its final predicate and verifies that one row was affected.

This approach avoids holding locks across the user's editing session while
still detecting concurrent changes at save time. The database transaction
then provides short-lived serialization only for the final read, history
insert, and current-row update.

### Stale updates are rejected

A stale update is rejected because silently merging or overwriting it would
make the audit trail claim a sequence of changes that the user did not see.
The rejection protects both the latest editor's work and the meaning of each
history snapshot.

A stale request must perform no durable mutation. It must not insert history,
allocate a version, change the current row, or update actor metadata. The
client receives the approved conflict response and must reload the current
state before saving again.

### MonthlyUpdateHistory stores full snapshots

History stores the complete prior Monthly Update state rather than field-level
deltas. Each revision includes the four component RAG values, calculated
`overallRAG`, commentary, next actions, reporting period, Initiative linkage,
version number, timestamp, and actor snapshots.

Full snapshots were selected because they:

- reconstruct the exact state that was replaced;
- remain understandable without replaying a chain of patches;
- support audit and Power BI reporting directly;
- tolerate future additions to revision viewing better than opaque deltas; and
- make the relationship between a revision and the current-row replacement
  explicit.

The history grain is `(initiative_id, reportingMonth, versionNumber)`. A
no-op update creates no snapshot. An initial create is not represented as a
history revision under the approved contract.

### Entra Object ID is the authoritative identity

`changedByObjectId` is the authoritative identity because it is the stable
Entra principal identifier used for authorization and ownership mapping. A
name or UPN can change, can be duplicated or reassigned, and is not sufficient
as an audit key.

`changedByDisplayName` and `changedByUPN` are immutable reporting snapshots.
They preserve the human-readable context visible at the time of the update but
must not replace the Object ID for authorization, joins, or audit identity.
Historical actor snapshots must not be rewritten when directory profile data
changes.

The Rayfin function validates the authenticated caller before invoking SQL. The
stored procedure receives the verified actor values; it must not trust raw
client-supplied identity fields.

### Fabric SQL stored procedures are preferred

Fabric SQL Database is the preferred implementation boundary because it
supports the required database transaction model, TDS connectivity, Entra
authentication, and user-defined T-SQL stored procedures.

A stored procedure keeps the concurrency-sensitive sequence close to the data:

1. begin a transaction;
2. locate and protect the current row;
3. compare the optimistic concurrency token;
4. detect a no-op;
5. capture the prior full snapshot;
6. allocate the next version under transaction serialization;
7. insert `MonthlyUpdateHistory`;
8. update `MonthlyUpdate`;
9. verify the affected-row count; and
10. commit or roll back the complete operation.

The preferred procedure name is `dbo.usp_ApplyMonthlyUpdateRevision`. The
procedure is an intentionally narrow application operation, not a general
CRUD endpoint. The deployed Rayfin function should have the minimum database
permissions needed to execute it, with direct client mutation of history
prohibited.

This decision is conditional on proving that the deployed Rayfin function or
connector can invoke the procedure through a supported connection path to the
same Fabric SQL Database and preserve the transaction result. Fabric database
capability alone does not prove Rayfin integration capability.

## Rejected Alternatives

### GraphQL-only audit writes

Rejected because Rayfin 1.36.2 exposes no public cross-entity transaction or
unit-of-work mechanism. Sequential GraphQL mutations can produce partial
success, and a multi-operation GraphQL document must not be assumed to be
atomic.

### Client-side locking

Rejected because a browser lock, disabled button, or UI state cannot protect
against multiple clients, retries, service restarts, or direct API requests.

### Compensation or saga behavior

Rejected as the primary audit guarantee because a compensating mutation is a
second failure-prone operation, not a database rollback.

### Unverified connector batching

Deferred until the connector documentation and deployed behavior prove both
stored-procedure invocation and transaction semantics. Write support alone is
not sufficient.

## Risks of GraphQL-Only Audit Writes

The following risks remain if the system continues to use separate GraphQL
writes:

- history can exist without the corresponding current-row update;
- the current row can change without a prior snapshot;
- history versions can be duplicated or allocated inconsistently under races;
- a response timeout can make the commit state ambiguous and encourage unsafe
  retries;
- retries can create duplicate revisions if the first request committed; and
- Power BI may report an audit sequence that does not match current state.

These are correctness risks, not merely observability or user-experience
issues.

## Consequences

### Positive consequences

- History and current state have one durable commit boundary.
- Optimistic concurrency prevents silent lost updates.
- Full snapshots simplify audit reconstruction and revision reporting.
- Entra Object ID provides a stable identity key while preserving readable
  actor context.
- Power BI can keep current-state and revision facts at separate grains.

### Negative consequences

- SQL procedure deployment and Rayfin SQL connectivity become prerequisites for
  production audit writes.
- The database schema and stored procedure require migration and permission
  management outside the typed GraphQL entity API.
- Retry behavior must distinguish rolled-back failures from unknown commit
  results.
- Direct SQL access must remain tightly controlled so the procedure does not
  bypass application authorization.
- Fabric SQL and Rayfin deployment behavior must be tested together; local SDK
  declarations are not sufficient evidence.

## Criteria for Future Implementation

Implementation may begin only when the following criteria are satisfied:

1. `dbo.usp_ApplyMonthlyUpdateRevision` is deployed through a controlled SQL
   migration or SQL project path.
2. The deployed Rayfin function can invoke the procedure using Microsoft Entra
   authentication against the intended Fabric SQL Database.
3. The current-row unique constraint on `(initiative_id, reportingMonth)` is
   present and duplicate existing rows have been reconciled.
4. The history uniqueness constraint on
   `(initiative_id, reportingMonth, versionNumber)` is present.
5. A successful state-changing update commits exactly one history insert and
   one current-row update.
6. An initial create commits only the current row.
7. A no-op update creates no history row.
8. A stale token leaves both tables unchanged and returns the approved conflict.
9. Injected history and current-update failures roll back both changes.
10. Concurrent updates cannot overwrite newer data or create duplicate
    committed versions.
11. Deadlock retry reruns the whole procedure and cannot create duplicate
    history.
12. Timeout or connection-loss handling re-reads before retrying when commit
    status is unknown.
13. The function identity cannot directly mutate the two tables outside the
    approved procedure path.
14. Procedure and function logs expose a correlation identifier without
    leaking raw SQL, credentials, or unnecessary personal data.
15. Power BI distinguishes current `MonthlyUpdate` reporting from
    `MonthlyUpdateHistory` revision reporting.
16. The deployed schema mapping is verified so the procedure targets the
    authoritative Rayfin-managed tables and columns.

Until these criteria pass, C4 remains a documented non-atomic implementation
and must not be represented as satisfying the final audit persistence
requirement.

## Related Decisions and Specifications

- [audit-pattern.md](audit-pattern.md): audit requirement and C1-C4 history
  contract.
- [audit-sql-architecture.md](audit-sql-architecture.md): Phase C.5 stored
  procedure implementation specification.
- [business-rules.md](../workbook-analysis/business-rules.md): Monthly Update
  uniqueness, reporting month, actor, and concurrency rules.
