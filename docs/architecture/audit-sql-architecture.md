# Phase C.5: Fabric SQL Audit Transaction Architecture

## Status

Phase C.5 is an implementation specification. It does not implement the
stored procedure, SQL objects, Rayfin function integration, or deployment
configuration.

This design replaces the non-atomic C4 sequence of separate history and
current-row mutations with one database transaction. The existing Monthly
Update and audit contracts remain authoritative:

- There is one current `MonthlyUpdate` for each `(initiative_id,
  reportingMonth)` pair.
- `reportingMonth` is normalized to the first day of the UTC month.
- An initial current-row creation does not create a history row.
- The first successful state-changing update creates history version 1.
- History stores the full prior snapshot, not a field-level delta.
- `changedByObjectId` is the authoritative actor identifier.
- `updatedAt` is the optimistic concurrency token until a supported row-version
  token is established.
- A no-op update does not create a history revision.

## Decision

Use a Fabric SQL Database stored procedure as the sole database mutation
boundary for an existing Monthly Update revision. The procedure inserts the
prior snapshot into `MonthlyUpdateHistory` and updates `MonthlyUpdate` in one
transaction.

The Rayfin server-side function remains responsible for authentication,
application authorization, input normalization, and business validation. It
calls the stored procedure through one supported Fabric SQL connection or
connector operation. The function must not issue separate GraphQL mutations for
these two writes.

The design is approved for implementation only after the deployed Rayfin
runtime demonstrates that the selected SQL connection path invokes the
procedure against the same Fabric SQL Database and preserves the documented
transaction result.

## 1. Stored Procedure Name

Preferred name:

```text
dbo.usp_ApplyMonthlyUpdateRevision
```

The name describes the operation rather than the transport. It should not be
called `upsert` because creation and revision have different audit semantics:
an initial create has no history row, while an update replaces a prior state
and creates one.

The procedure is an internal application write boundary. It is not a general
CRUD procedure and must not accept table names, column names, or arbitrary SQL.

## 2. Input Parameters

The future procedure should accept these logical parameters. Exact SQL data
types and lengths must match the deployed Fabric schema.

### Record and period

- `monthlyUpdateId`: the current MonthlyUpdate identifier when the client has
  one. The function should resolve the Initiative/month key first and pass the
  authoritative current-row identifier. The procedure must verify that the row
  belongs to the supplied Initiative and reporting month.
- `initiativeId`: the Initiative record UUID, not the human-readable `PRJ-###`
  value.
- `reportingMonth`: normalized UTC month start.

The Initiative/month pair remains the business key. The identifier and period
parameters are both accepted so the procedure can validate that the request is
addressing the intended row rather than relying on an ID alone.

### Submitted Monthly Update values

- `deliveryConfidence`
- `resourcingCapacity`
- `dependenciesDecisions`
- `benefitsChangeImpact`
- `commentary`
- `nextActions`

The procedure must calculate `overallRAG` from the four component values using
Red over Amber over Green precedence. A client-supplied overall value must not
be accepted as authoritative.

### Optimistic concurrency

- `expectedUpdatedAt`: the opaque server-issued token originally read by the
  client. It is required for an existing-row revision.

If a true supported `rowVersion` token becomes available, it may replace
`expectedUpdatedAt` as the concurrency parameter. The procedure must not accept
both as independently authoritative tokens.

### Actor snapshot

- `changedByObjectId`: the authenticated Entra principal object ID.
- `changedByDisplayName`: the trusted display-name snapshot.
- `changedByUPN`: the trusted UPN snapshot.

These values are supplied by the authorized Rayfin function after it has
validated the caller's claims. They are not taken from arbitrary client form
fields. The SQL procedure stores them as history attributes and does not use
display name or UPN for authorization.

### Operational metadata

- `operationId`: a server-generated request identifier for tracing and
  diagnostics.

`operationId` is not, by itself, an idempotency guarantee. If durable retry
idempotency is required, it must be backed by a persisted uniqueness rule or a
separate operation record approved as part of implementation.

## 3. Output Values

The procedure should return one authoritative result record after a successful
commit:

- `monthlyUpdateId`
- `initiativeId`
- normalized `reportingMonth`
- the four stored component RAG values
- calculated `overallRAG`
- `commentary`
- `nextActions`
- authoritative `updatedAt`
- authoritative `updatedBy`, where available from the current model
- `historyId`, when a history row was created
- `historyVersionNumber`, when a history row was created
- `changedAt`, when a history row was created
- `wasNoOp`, indicating that no current values changed and no history row was
  created

The procedure must return this result only after the transaction commits. A
result returned before commit must not be treated as durable by the function.

The function should translate procedure outcomes into the existing API
contract, including the approved stale-update conflict message. SQL details
such as table names, lock errors, and provider-specific messages must not leak
to the client.

## 4. Transaction Flow

Authorization, normalization, and validation occur before the SQL mutation
boundary:

1. Authenticate the caller in the Rayfin function.
2. Resolve the Initiative and verify Portfolio Manager, Business Owner, or
   Administrator permissions according to the existing authorization model.
3. Normalize the reporting month.
4. Validate the component RAG values and text constraints.
5. Calculate or verify the intended overall RAG result.
6. Require the expected concurrency token for an existing row.
7. Open one SQL connection and invoke `dbo.usp_ApplyMonthlyUpdateRevision`.

Inside the procedure:

1. Begin an explicit database transaction.
2. Resolve the target current row by the Initiative/month key and validate any
   supplied current-row identifier.
3. Lock or serialize the current row for the duration of the read and write
   sequence.
4. Compare the submitted concurrency token with the current row token.
5. If the token is stale, raise the deterministic concurrency outcome and roll
   back without inserting history or changing the current row.
6. Compare the submitted reporting values with the current stored values.
7. If there is no state change, commit without creating history and return the
   current authoritative row as a no-op.
8. Capture the complete prior current-row snapshot.
9. Allocate the next history version for the Initiative/month key.
10. Insert exactly one `MonthlyUpdateHistory` row containing the prior snapshot
    and the actor/time metadata for the replacement.
11. Update the current `MonthlyUpdate` row with the submitted values and a new
    server-issued update token.
12. Verify that exactly one current row was updated.
13. Commit the transaction.
14. Return the committed current row and created history metadata.

If any operation fails before commit, roll back the entire transaction. A
committed history row must always correspond to the current-row replacement
that succeeded in the same transaction.

The initial-create path remains separate. It inserts one current row only,
uses the database uniqueness guard on `(initiative_id, reportingMonth)`, and
does not call the revision procedure to manufacture history version 1.

## 5. Concurrency Checks

### Current-row token

The procedure must compare `expectedUpdatedAt` with the current row while the
row is protected by the transaction's locking or serialization strategy. The
comparison must happen before history version allocation and before either
mutation.

A mismatch produces a concurrency conflict with no durable changes. It must
not:

- insert a history row;
- allocate or consume a history version;
- update the current row; or
- change actor metadata.

The update must also include the expected token in its final row predicate and
verify one affected row. This protects against an incorrect read/lock
assumption and makes the write condition explicit.

### Current-row uniqueness

The current MonthlyUpdate table must have a unique database constraint or
index on:

```text
(initiative_id, reportingMonth)
```

This remains necessary even though the function normally reads before writing.
The constraint is the final authority for concurrent creates.

### History uniqueness

The history table should have a unique constraint or index on:

```text
(initiative_id, reportingMonth, versionNumber)
```

The history row should also be uniquely identifiable by `historyId`.

### Race outcomes

- Two creates for the same Initiative/month: one succeeds; the other receives
  a unique-key conflict and must re-read the current row or return the defined
  duplicate-create conflict.
- Two updates with the same token: one transaction succeeds; the other fails
  the token check or affected-row check and creates no history.
- Two updates with different tokens: the later token is evaluated against the
  current committed row and behaves according to the same optimistic
  concurrency rule.
- A history insert or current update failure: both changes roll back.

## 6. Version Allocation Logic

Version scope is `(initiative_id, reportingMonth)`.

For a state-changing update, the procedure must allocate:

```text
nextVersion = current maximum committed version for the Initiative/month + 1
```

When no history exists, the next version is 1. The read used to determine the
maximum must occur inside the same transaction and under a lock or equivalent
serialization that prevents two successful updates from selecting the same
number.

The history uniqueness constraint is a final guard, not the primary allocation
algorithm. A version conflict must roll back the complete transaction rather
than cause the procedure to skip a version or insert a partial audit row.

Failed transactions consume no committed version. Version gaps are therefore
not permitted for committed state-changing updates.

The inserted history row represents the state that existed immediately before
the successful replacement. Its `changedAt` and actor fields describe the
replacement operation, not the historical moment when the prior state was
originally entered.

A no-op comparison must be performed before version allocation. Changes to
actor snapshot fields alone do not create a business revision; actor metadata
is recorded when a reporting value changes.

## 7. Error Handling

The procedure must use structured error handling and must leave the database in
one of two states: the complete pre-call state or the complete committed
replacement.

The function should map errors into stable application outcomes:

| Outcome | Procedure behavior | Client behavior |
| --- | --- | --- |
| Validation failure | Reject before mutation or raise a typed validation outcome | Show field/business validation error |
| Missing current row for revision | Roll back with not-found outcome | Reload or use the create flow |
| Stale token | Roll back with concurrency outcome | Show the approved reload conflict |
| Duplicate current row/create race | Allow database constraint to decide | Re-read or return duplicate-create conflict |
| History uniqueness conflict | Roll back all changes | Log defect/concurrency failure; do not compensate |
| Permission failure | Reject before mutation and enforce SQL permissions | Return authorization failure |
| Deadlock or transient database failure | Roll back | Retry only under the rules below |
| Timeout or connection loss | Treat commit status as unknown | Re-read before any retry |
| Unexpected SQL error | Roll back and log correlation data | Return a generic write failure |

The procedure must not expose raw SQL, stack traces, connection strings, or
identity details to the client. The function should log `operationId`, the
Initiative/month key, procedure outcome, and provider error classification,
subject to the platform's logging and privacy controls.

Compensating deletes or reverse updates are not an acceptable replacement for
transaction rollback. They can themselves fail and would not provide the
same audit guarantee.

## 8. Retry Guidance

Retries apply to the whole stored-procedure invocation, never to the history
insert or current update separately.

Safe automatic retry candidates are errors where the database confirms that the
transaction was rolled back, such as a transient deadlock or explicitly
classified transient connection failure before execution. Use a small bounded
retry count with exponential backoff and jitter. The exact values belong in the
Rayfin function implementation and should respect the function timeout.

Do not automatically retry:

- stale-token conflicts;
- validation failures;
- authorization failures;
- missing rows;
- uniqueness defects that indicate a data or deployment problem; or
- an invocation whose commit result is unknown.

For a timeout or broken connection after execution may have reached commit, the
function must first re-read the current row and compare the result with the
submitted token and payload. Retrying without that read can create a duplicate
history revision if the first transaction committed but its response was lost.

A fully deterministic retry after an unknown result requires a durable
idempotency key and uniqueness rule. `operationId` is reserved for tracing in
this phase and must not be presented as idempotency until that mechanism is
designed and tested.

## 9. Security Model

### Rayfin authorization boundary

The Rayfin function authenticates the caller and performs the existing
business authorization checks before invoking SQL. Authorization is based on
validated Entra claims, principal object IDs, and Initiative ownership or
role mappings.

The client must not choose the actor identity, Initiative ownership, or
permission outcome. Display name and UPN are reporting snapshots only.

### SQL identity

The deployed function uses its configured Microsoft Entra application identity
to connect to Fabric SQL Database. Fabric SQL Database supports Microsoft
Entra authentication; SQL authentication is not part of this design.

The database identity should receive the minimum permissions required to:

- execute the approved stored procedure;
- read any metadata needed by that procedure; and
- perform the procedure's controlled DML through its approved execution model.

Prefer granting `EXECUTE` on the procedure and avoiding direct application
permissions on `MonthlyUpdate` and `MonthlyUpdateHistory`. The exact ownership
and module-signing approach must be confirmed against Fabric SQL Database
support before deployment.

Because the SQL identity is the function application identity rather than the
human caller, the function must validate the human actor first and pass only
the verified actor snapshot to the procedure. SQL audit logs identify the
application identity; the history row identifies the authorized human actor.
Both are useful for operational traceability.

### Data protection

`MonthlyUpdateHistory` remains read-only through normal Rayfin entity APIs.
Only the approved server-side procedure may insert history. Normal clients must
not receive update or delete permissions for history rows.

The procedure must use parameterized inputs and fixed object references. It
must not construct SQL from request values or accept arbitrary object names.

### Deployment prerequisites

Before production approval, verify:

- the function can reach the Fabric SQL Database TDS endpoint;
- the function identity has the required Fabric item and database access;
- the procedure can be deployed through the chosen SQL project or migration
  path;
- Rayfin-managed table names and column mappings are stable and known;
- the connector or SQL driver preserves one procedure call as one database
  operation; and
- failure-injection tests prove rollback behavior in the deployed environment.

## 10. Power BI Implications

The current and revision models remain separate facts.

### Current-state reporting

`MonthlyUpdate` remains the source for current portfolio dashboards:

- one row per Initiative/month;
- latest RAG values;
- latest commentary and next actions; and
- current update timestamp and actor where required.

The stored procedure does not change the current-state grain.

### Revision reporting

`MonthlyUpdateHistory` becomes the source for revision and audit reporting:

- one row per committed prior-state revision;
- version number within Initiative/month;
- prior RAG values and text snapshot;
- replacement timestamp; and
- immutable actor snapshots plus authoritative object ID.

Power BI should expose a separate revision fact or modelled history table. Do
not union history rows into the current fact table because the two tables have
different grains and would double-count current reporting.

The semantic model should relate both facts to shared Initiative and Date
conformed dimensions. Revision reports should state clearly whether they show:

- the state that was replaced;
- the actor who made the replacement; or
- the latest current state.

The procedure's atomicity means a committed history row always has a matching
current-row replacement. Fabric's downstream replication and Power BI refresh
remain separate processes, so reports may observe a refresh delay after a
successful write. That is an analytics freshness concern, not a transactional
inconsistency in the source database.

Power BI should not infer revisions by comparing current rows to history. The
stored `versionNumber`, `changedAt`, and actor snapshots are the authoritative
revision attributes.

## Acceptance Criteria Before Implementation Approval

Phase C.5 is ready for implementation approval only when all of the following
are demonstrated in a sandbox and then deployment validation:

1. The procedure exists in the target Fabric SQL Database and can be invoked
   by the deployed Rayfin function identity.
2. A successful state-changing update commits exactly one history insert and
   one current-row update.
3. A no-op update commits no history insert.
4. An initial create creates no history row.
5. A stale token leaves both tables unchanged.
6. A forced history failure leaves the current row unchanged.
7. A forced current-update failure leaves the history table unchanged.
8. Concurrent updates cannot create duplicate history versions or overwrite a
   newer update without a conflict.
9. Deadlock retry does not create duplicate history.
10. An unknown commit result is handled by re-read rather than blind retry.
11. The function identity cannot directly mutate the two tables outside the
    approved procedure path.
12. Power BI can distinguish current-state reporting from revision reporting.

Until these criteria pass, the existing C4 sequential path must not be described
as atomic and must not be enabled as the production audit implementation.
