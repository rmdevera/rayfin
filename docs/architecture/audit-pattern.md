# Rayfin Native Auditing Assessment

## Decision

Native Rayfin auditing is **not sufficient** for the P&C Monthly Update audit
requirement. Keep `MonthlyUpdateHistory` in MVP scope.

The application must maintain one authoritative `MonthlyUpdate` record for each
`(InitiativeID, ReportingMonth)` and edit that record in place. Before a
successful update, the prior state must be appended to an immutable
`MonthlyUpdateHistory` record.

## B6 and B.5.4 write boundary

B6 currently validates the write intent without implementing the write
operation. It normalizes `reportingMonth` to the first day of the month,
checks the four component RAG values, calculates `overallRAG` using Red > Amber
> Green, and checks for an existing row at
`(initiative_id, reportingMonth)`. A supplied `overallRAG` is ignored in favor
of the server-calculated value.

The required database uniqueness constraint is `(initiative_id,
reportingMonth)`. B6 does not create the constraint. Phase B.5.4 establishes
`upsertMonthlyUpdate` as the only supported MonthlyUpdate write entry point;
direct client creates and updates are not part of the production contract.
The handler normalizes the month, resolves the Initiative, authorizes the
operation, reads the current row, and then creates or updates it. The database
constraint remains the final correctness authority when two requests race.

The B.5.4 write path is:

```mermaid
flowchart TD
  A[Client submits MonthlyUpdate] --> B[upsertMonthlyUpdate]
  B --> C[Resolve Initiative UUID]
  C --> D[Authorize create or update]
  D --> E[Normalize reportingMonth to month start]
  E --> F[Validate RAG values and calculate overallRAG]
  F --> G[Find current row by Initiative UUID and month]
  G -->|No row| H[Create current MonthlyUpdate]
  G -->|One row| I[Update current MonthlyUpdate]
  H --> J[Return authoritative current row]
  I --> J
  H -. database unique guard .-> K[(initiative_id, reportingMonth)]
  I -. database unique guard .-> K
```

The read-before-write check selects create versus update for normal behavior;
it is not a substitute for the database guard. Concurrency locking,
MonthlyUpdateHistory writes, audit writes, and UI behavior remain outside the
B.5.4 implementation.

## B.5.4 uniqueness contract

The current-state table must have exactly one row for each normalized
`(initiative_id, reportingMonth)` pair. The database migration must:

1. Normalize all existing reporting months to the first calendar day in UTC.
2. Detect and reconcile duplicate groups before creating the unique index.
3. Create a unique database index or equivalent unique constraint on
	`(initiative_id, reportingMonth)`.
4. Reject a duplicate-create race with a deterministic conflict that the
	operation can translate into a re-read/update response.

The constraint must be applied to the current `MonthlyUpdate` table only. Future
`MonthlyUpdateHistory` rows intentionally have a different grain and must not
participate in this current-row uniqueness constraint.

## Capability Review

The installed Rayfin packages are version `1.36.2`. The documented Rayfin core
entity model provides field types, relationships, permissions, field-level
constraints, and application-managed metadata such as `createdAt`, `createdBy`,
`updatedAt`, and `updatedBy` when those fields are included in an entity.

The reviewed Rayfin documentation and package APIs do not provide a native
entity audit history that automatically captures:

| Requirement | Native Rayfin support |
| --- | --- |
| Old value | No documented native revision capture |
| New value | Current record can be read after update, but no native revision record is created |
| ChangedBy | Can be stored in an application field such as `updatedBy`; not an automatic audit history |
| ChangedAt | Can be stored in an application field such as `updatedAt`; not an automatic audit history |

`updatedBy` and `updatedAt` describe only the latest state. They do not preserve
the previous RAG values, commentary, next actions, or the actor and time for
each earlier revision.

Rayfin also supports field-level `unique` constraints but does not support a
composite uniqueness constraint in the entity decorator. The
`(initiative_id, reportingMonth)` rule therefore requires a server-side write
operation plus a database unique index or equivalent serialized transaction.

## Required MVP Pattern

Use a server-side Monthly Update upsert operation:

```text
Portfolio Manager
	 -> Open September Update
	 -> Edit
	 -> Save
	 -> Update existing MonthlyUpdate
	 -> Append previous state to MonthlyUpdateHistory
```

The operation must:

1. Normalize `ReportingMonth` to the first day of its month.
2. Locate the existing update by Initiative and normalized month.
3. Create it only when no current row exists.
4. Update it when it already exists.
5. Append the old state, `changedAt`, `changedByObjectId`,
	`changedByDisplayName`, and `changedByUPN` to history before the current row
	changes.
6. Recalculate `OverallRAG` from the four component RAG values.
7. Reject or resolve concurrent duplicate creates using the database-level
	uniqueness guard.

For B.5.4, create and update behavior is explicit:

- **Create:** no current row exists for the normalized key. Insert exactly one
	current row. A unique-constraint conflict means another request won the
	create; re-read the current row and return a conflict or update result
	according to the final API contract.
- **Update:** exactly one current row exists for the normalized key. Update that
	row in place and preserve its `id` and creation metadata.
- **Duplicate current rows:** the write path must never silently select one
	while leaving another current row active. Duplicate data must be reconciled
	before the unique constraint is deployed.

Phase C1 finalizes the history boundary around this same operation. History
stores full typed snapshots, not field-level deltas. For an update, the
operation reads the prior current state, appends one immutable history revision,
and updates the current row in one transaction. An initial create produces no
history row. The first update of an existing current row is history version 1;
later updates increment the version by one for that Initiative and month.

## Phase C1 MonthlyUpdateHistory contract

`MonthlyUpdateHistory` is an append-only typed snapshot of the prior current
state. A history row represents the state that was replaced by one successful
current-row update. It is not a patch and it is not the current reporting row.

The final entity contract is:

```text
MonthlyUpdateHistory
	historyId: UUID
	monthlyUpdate_id: UUID -> MonthlyUpdate
	initiative_id: UUID -> Initiative
	reportingMonth: date       // normalized UTC month start
	versionNumber: integer     // 1..n per initiative and reporting month
	deliveryConfidence: Green | Amber | Red
	resourcingCapacity: Green | Amber | Red
	dependenciesDecisions: Green | Amber | Red
	benefitsChangeImpact: Green | Amber | Red
	overallRAG: Green | Amber | Red
	commentary: text
	nextActions: text
	changedAt: datetime         // server time of the successful replacement
	changedByObjectId: text     // authoritative Entra principal object ID
	changedByDisplayName: text  // immutable display-name snapshot
	changedByUPN: text          // immutable UPN snapshot
```

`changedByObjectId` is the authoritative audit and authorization key. The
authenticated claims and ownership mappings determine who may write; the
display name and UPN are captured only as immutable reporting snapshots at the
time of the update. Historical rows must never be rewritten when the user's
display name, email address, manager, or other Entra profile attributes change.
`changedAt` and all three actor fields describe the update that replaced the
captured snapshot. History rows have no client-editable audit fields and cannot
be updated or deleted through normal application APIs.

Phase C3 adds this typed, read-only entity and its relationships only. The
`versionNumber` field is part of the schema contract but is not allocated or
validated by C3. History rows are not created by C3, and no transaction,
optimistic concurrency check, revision query, or Power BI view is implemented
in this phase. The append-only behavior is enforced for normal application
workflows by exposing the entity as read-only; the future server-side history
writer remains the only approved creation path.

Versioning is scoped to `(initiative_id, reportingMonth)`. The first accepted
update after creation writes version 1, and each later accepted state-changing
update writes the next integer. Version allocation and snapshot insertion must
occur inside the same transaction as the current-row update. A no-op update
does not create a revision. Version gaps are not permitted for committed
updates; a failed transaction consumes no version.

## Phase C1 write and transaction flow

```mermaid
flowchart TD
	A[Client submits update] --> B[upsertMonthlyUpdate]
	B --> C[Authorize and validate]
	C --> D[Begin transaction for existing current row]
	D --> E[Lock or serialize current row]
	E --> F[Read prior current snapshot]
	F --> G{State changed?}
	G -->|No| H[Return current row; no history]
	G -->|Yes| I[Insert full snapshot as next version]
	I --> J[Update current MonthlyUpdate]
	J --> K[Commit history and current row atomically]
	K --> L[Return current row]
	C --> M{No current row?}
	M -->|Create| N[Insert current MonthlyUpdate only]
	N --> O[Commit current row; no history version]
```

The transaction boundary covers the prior-state read, version allocation,
history insert, and current-row mutation. Authorization, normalization, and
validation occur before mutation; the database uniqueness guard remains
authoritative for create races. The create path is atomic for the current row
only and intentionally does not manufacture History version 1.

## Approved MonthlyUpdate concurrency model

MonthlyUpdate uses optimistic concurrency control. The concurrency token is
`rowVersion` when Rayfin/Fabric provides a true supported row-version field.
Because the current Rayfin contract does not establish such a field, the
implementation fallback is `updatedAt`, treated as an opaque server-issued
token and returned with every MonthlyUpdate read. The implementation must not
silently substitute a client-generated timestamp.

The client must submit the token it originally loaded with every save. The
authoritative write operation re-reads the current row and compares the
submitted token with the current token before opening the history mutation
boundary. If they differ, the operation rejects the save without creating
history, allocating a history version, or changing the current row.

```mermaid
flowchart TD
	A[Client loads MonthlyUpdate and token] --> B[Client submits original token]
	B --> C[Authorize and validate request]
	C --> D[Read current MonthlyUpdate and token]
	D --> E{Token matches?}
	E -->|No| F[Return concurrency conflict; no writes]
	E -->|Yes| G[Begin successful-update transaction]
	G --> H[Capture prior snapshot]
	H --> I[Allocate next history version]
	I --> J[Insert MonthlyUpdateHistory]
	J --> K[Update MonthlyUpdate and token]
	K --> L[Commit atomically]
```

The approved conflict response is:

```text
This Monthly Update has been modified by another user.

Current Version: {versionNumber}
Last Updated: {updatedAt}
Updated By: {changedByDisplayName}

Please reload before saving.
```

`versionNumber` in this message is the current MonthlyUpdate/history revision
context exposed by the operation; it is not the submitted stale token. A
rejected stale update is not an authorized successful change and must not
create a MonthlyUpdateHistory row. Only a token-matching successful update may
allocate a history version, append history, and mutate MonthlyUpdate.

Optimistic comparison prevents stale overwrites; the database transaction and
current-row uniqueness guard still protect the successful write from races
that occur after comparison. A transaction conflict must fail or retry the
same authorized operation without bypassing the token check.

## Reporting guidance

Power BI consumes both entities at separate grains:

| Source | Grain | Use |
| --- | --- | --- |
| `MonthlyUpdate` | One current row per Initiative/month | Current portfolio KPIs, latest RAG, operational dashboards |
| `MonthlyUpdateHistory` | One prior snapshot per committed update version | Revision timeline, audit, change attribution, as-of analysis |

Current dashboards must use `MonthlyUpdate` and must not union history rows into
current counts. Revision and audit reports must use `MonthlyUpdateHistory` and
its `versionNumber`, `changedAt`, `changedByObjectId`, `changedByDisplayName`,
and `changedByUPN`. Power BI should display the human-readable display name and
UPN while retaining the Object ID for audit traceability. A historical as-of
report must select the latest applicable history snapshot for each key, while a
current-state report must never infer current state from history alone.
The concurrency token is operational write metadata, not a reporting grain or
history version. Power BI may expose `updatedAt` for diagnostics, but must not
use a client token to join facts or infer authorization. Rejected stale saves
create no history row and therefore do not appear as revisions.

### Actor snapshot tradeoffs and controls

Immutable display-name and UPN snapshots make audit reports readable without a
time-dependent directory join and preserve what the operator identity looked
like when the update occurred. They also allow reporting to distinguish two
records whose current directory profile now resolves differently.

The costs are duplicated identity data, possible stale or unavailable profile
values, and personal-data handling obligations. The Object ID remains the
stable join and audit key; display name and UPN must never drive authorization,
ownership, or record selection. UPN may change and should not be treated as a
permanent identifier.

The implementation must define retention and access controls for these fields
alongside history retention. Restrict history to authorized readers, avoid
logging the UPN or display name unnecessarily, preserve snapshots for the same
period as the related audit record, and apply the organization's privacy,
access-review, and deletion/retention policy. A profile change is not a reason
to rewrite an existing history row.

## Phase C2 implementation plan

Phase C2 is an implementation plan only. It does not add the entity, schema,
handlers, migrations, or reporting views. The implementation must follow this
sequence so that no write path can create a current update without a defined
history boundary or expose mutable history to clients.

### 1. Entity structure

Add a typed, append-only `MonthlyUpdateHistory` entity with:

- `historyId: UUID`.
- `monthlyUpdate_id: UUID` and relationship to `MonthlyUpdate`.
- `initiative_id: UUID` and relationship to `Initiative`.
- normalized UTC `reportingMonth`.
- `versionNumber: integer`, scoped to Initiative and reporting month.
- `deliveryConfidence`, `resourcingCapacity`, `dependenciesDecisions`,
	`benefitsChangeImpact`, and calculated `overallRAG`.
- `commentary` and `nextActions`.
- server-derived `changedAt`.
- authenticated Entra object ID `changedByObjectId`.
- immutable-at-write `changedByDisplayName` and `changedByUPN` snapshots.

The C3 entity must not expose create, update, or delete permissions to normal
clients. Its fields are a complete prior-state snapshot; no JSON delta or
changed-field list is required. Version allocation, history writes, and
transaction enforcement are later implementation work.

### 2. Required schema changes

Implement the schema and database migration together:

1. Add the `MonthlyUpdateHistory` table/entity and both relationships.
2. Add a foreign key to the current `MonthlyUpdate` row and the Initiative.
3. Enforce normalized month storage and the approved controlled-value domains.
4. Reserve the documented `versionNumber` field; do not allocate versions or
	add the version uniqueness guard in C3.
5. Add retrieval indexes for `(initiative_id, reportingMonth, versionNumber)` and
	 `(monthlyUpdate_id, versionNumber)` in descending version order where
	 supported.
6. Preserve the existing unique guard on current
	 `(initiative_id, reportingMonth)`.

The migration must be deployable independently of application code and must
verify foreign keys and schema shape. Version uniqueness, write enablement,
transaction behavior, and index effectiveness for revision retrieval belong to
later phases.

### 3. Transaction boundaries

Validation, authorization, Initiative resolution, month normalization, and
server-side RAG calculation occur before the mutation transaction. For an
existing current row, one transaction must contain:

1. Lock or serialize the current row for the normalized key.
2. Read the prior current snapshot.
3. Return without writes when the submitted state is unchanged.
4. Allocate the next version under the same lock.
5. Insert one immutable history snapshot.
6. Update the current row and its current audit metadata.
7. Commit both writes atomically.

The create path remains a current-row-only transaction. It creates no history
row and must still rely on the current-row uniqueness guard for create races.

### 4. Version allocation strategy

Allocate `MAX(versionNumber) + 1` for the normalized Initiative/month key while
the current row is locked or the transaction is otherwise serialized. If no
history exists, allocate version 1. The uniqueness guard is a second line of
defense, not the allocation mechanism. A committed state-changing update gets
exactly one version; a rolled-back transaction consumes none. A no-op gets no
version. Versions are never reused after a committed history row.

### 5. Concurrency considerations

- The current MonthlyUpdate unique guard resolves concurrent creates.
- Optimistic token comparison rejects stale updates before history or current
	row mutation.
- The successful-update transaction must still serialize the prior-state read,
	version allocation, history insert, and current mutation when two matching
	requests race after their reads.
- A unique-key or deadlock failure must be translated into a bounded retry or a
	deterministic conflict response; it must never be silently ignored.
- The handler must re-read the authoritative current row after a create race
	before returning a result.
- History retrieval must use a stable `(versionNumber, id)` tie-break order even
	though the version guard should make versions unique per key.

### 6. Failure handling

Any failure in history insertion, version allocation, current-row mutation, or
commit rolls back the complete update. The caller receives a retryable failure
for transient database conflicts and a validation or authorization error for
deterministic input or access failures. No current row may reflect a change
whose prior state was not captured, and no history row may exist for a change
that was not committed. Log the operation key, actor object ID, and database
correlation identifier without logging commentary or other unnecessary payload.

### 7. Power BI impact

Publish separate reporting objects:

- `FactMonthlyUpdate`: current row per Initiative/month for operational KPIs.
- `FactMonthlyUpdateRevision`: history row per prior snapshot/version for audit,
	revision, actor, and as-of analysis.

Do not union the two facts or use history to calculate current portfolio counts.
Revision queries must expose `versionNumber`, `changedAt`,
`changedByObjectId`, `changedByDisplayName`, and `changedByUPN`. Power BI
should display `changedByDisplayName` and `changedByUPN` while retaining
`changedByObjectId` for audit traceability. Authorization remains based on
validated claims, Entra Object IDs, and ownership mappings.
Reports needing state at a historical point must select the latest applicable
revision for each key and document that history excludes the initial create.

### 8. Migration impact

Do not manufacture History version 1 for existing current rows: the approved
contract treats initial creation as having no history record. Existing current
rows become history-enabled when their next state-changing update occurs.

Before enabling writes, complete the B.5.4 duplicate reconciliation and current
uniqueness migration. Validate that every current row has one Initiative and a
normalized month. If historical workbook evidence is later required, import it
through a separately approved migration that preserves source provenance; do
not mix that decision into the initial entity deployment.

### Required implementation sequence

1. **Entity and schema:** add the typed entity, relationships, permissions,
	 foreign keys, version uniqueness guard, and retrieval indexes; deploy and
	 verify the migration.
2. **History write operation:** extend the authoritative `upsertMonthlyUpdate`
	 path with prior-state snapshotting, actor capture, and no-op detection while
	 keeping create behavior history-free.
3. **Atomic transaction:** add current-row serialization, version allocation,
	 history insert, current mutation, rollback behavior, conflict handling, and
	 transaction/concurrency tests.
4. **Revision retrieval:** add authorized, read-only, paginated retrieval by
	 Initiative/month and current update, ordered by version descending with a
	 stable tie-breaker; add authorization and reporting-contract tests.

Completion requires all four stages, migration verification, failure-path tests,
and confirmation that Power BI current and revision facts remain separate.

## Phase C implementation readiness and risk assessment

The audit contract is design-complete, but the implementation is not yet
production-ready. The following assessment separates decisions already fixed by
the contract from engineering work and remaining API policy decisions.

### 1. Version allocation

**Classification:** Resolved by contract; requires implementation. No new
business decision is required for the basic allocation rule.

| Risk | Likelihood | Impact | Recommended mitigation | Before Phase C implementation? |
| --- | --- | --- | --- | --- |
| Two updates calculate the same `MAX(versionNumber) + 1`. | High if implemented without serialization | High | Lock or serialize the current row, allocate and insert the version in the same transaction, and enforce `(initiative_id, reportingMonth, versionNumber)` uniqueness. | Yes |
| A failed transaction leaves a consumed or duplicated version. | Medium | High | Allocate only inside the transaction; verify rollback and retry tests prove that committed versions are contiguous and failed versions are not committed. | Yes |
| History versions are allocated for the wrong normalized month. | Medium | High | Normalize the month before lookup, locking, and allocation; test timezone boundary inputs. | Yes |

### 2. Concurrent MonthlyUpdate edits

**Classification:** Conflict policy is resolved by approval; implementation
and concurrency testing remain required.

| Risk | Likelihood | Impact | Recommended mitigation | Before Phase C implementation? |
| --- | --- | --- | --- | --- |
| Two edits capture the same prior state or overwrite each other while both appear successful. | High without row serialization | High | Serialize updates by current `(initiative_id, reportingMonth)` row and create exactly one history snapshot per committed state change. | Yes |
| A stale client silently wins with last-write-wins behavior. | Medium | High | Require the originally loaded `rowVersion` or `updatedAt` token and reject mismatches with the approved conflict response. | Yes |
| A create race produces a second current row. | Low after the B.5.4 guard, High before migration | High | Reconcile duplicates, deploy the current-row unique guard, and re-read after a unique-key conflict. | Yes |

### 3. Atomic current/history writes

**Classification:** Transaction boundary is resolved by contract; requires
implementation and database capability verification.

| Risk | Likelihood | Impact | Recommended mitigation | Before Phase C implementation? |
| --- | --- | --- | --- | --- |
| Current row commits but history insert fails, or history commits without the current mutation. | Medium | High | Use one database transaction covering prior-state read, version allocation, history insert, and current update; add forced-failure tests. | Yes |
| The Rayfin data client cannot provide the required transaction or locking semantics. | Medium | High | Prove the supported Fabric/MSSQL transaction API with a narrow spike before implementing the handler; use a database-side procedure or equivalent only if required. | Yes |
| Authorization or validation occurs after a mutation has started. | Low | High | Keep authorization, Initiative resolution, normalization, and validation before the mutation transaction. | Yes |

### 4. Retry handling

**Classification:** Requires implementation and a business decision on retry
semantics and idempotency.

| Risk | Likelihood | Impact | Recommended mitigation | Before Phase C implementation? |
| --- | --- | --- | --- | --- |
| A transient deadlock or serialization conflict causes a committed request to be retried and creates a duplicate revision. | Medium | High | Retry only known transient database errors, bound attempts, and re-read the authoritative current row after each failed attempt. | Yes |
| A client retries after a timeout although the original transaction committed. | Medium | High | Define whether the API uses an idempotency key or a deterministic state/version check; return the committed current result without appending a second revision. | Yes |
| Permanent validation or authorization failures are retried unnecessarily. | Medium | Medium | Classify errors into retryable transient failures and non-retryable input/access failures with stable error codes. | Yes |

### 5. Rollback handling

**Classification:** Resolved by contract; requires implementation and failure
path testing.

| Risk | Likelihood | Impact | Recommended mitigation | Before Phase C implementation? |
| --- | --- | --- | --- | --- |
| A partial failure leaves a current row without its prior snapshot. | Medium | High | Roll back the complete transaction and verify current/history counts and values after injected failures at each write step. | Yes |
| Application error handling reports failure after commit or success before commit. | Medium | High | Treat commit as the success boundary; return success only after commit and make post-timeout reconciliation observable. | Yes |
| Operational recovery retries a failed transaction with a changed payload. | Low to Medium | High | Persist a correlation ID, record structured outcome status, and require the retry path to re-read current state before mutation. | Yes |

### 6. Power BI history reporting

**Classification:** Reporting grain and source responsibilities are resolved;
requires implementation of views, refresh logic, and measures. No new business
decision is required for the approved current-versus-history split.

| Risk | Likelihood | Impact | Recommended mitigation | Before Phase C implementation? |
| --- | --- | --- | --- | --- |
| History rows are joined into current facts and inflate portfolio counts. | Medium | High | Publish separate `FactMonthlyUpdate` and `FactMonthlyUpdateRevision` objects and prohibit union-based current measures. | Yes, before reporting release |
| As-of reports interpret a prior snapshot as the current state or ignore that initial creates have no history row. | Medium | High | Provide a documented version-selection measure and explicitly label the initial-create coverage limitation. | Yes, before reporting release |
| Actor reporting joins on UPN or display name and breaks after profile changes. | Medium | Medium | Join and retain traceability through `changedByObjectId`; display the immutable name and UPN snapshots only as attributes. | Yes, before reporting release |
| Large revision volumes make unfiltered history queries or refreshes slow. | Medium | Medium | Use the approved retrieval indexes, paginated queries, incremental refresh where available, and Initiative/month filters. | Before production reporting |

### Readiness conclusion

**Can MonthlyUpdateHistory implementation begin now? Yes, conditionally.**

Entity and schema work can begin from the finalized contract, provided the
existing B.5.4 duplicate reconciliation and current-row uniqueness migration
are completed before enabling writes. The history write operation must not be
released until the team has also:

1. Verified Fabric/MSSQL transaction and row-serialization capabilities.
2. Chosen the retry/idempotency policy for ambiguous client timeouts.
3. Added failure-injection, concurrency, rollback, and version-allocation tests.
4. Defined and validated separate Power BI current and revision views.

There is no remaining ambiguity in the history fields, actor authority,
initial-create behavior, version scope, transaction contents, or reporting
grain. The remaining blockers are implementation capability, migration
readiness and the remaining retry/idempotency policy decision above.

## Duplicate reconciliation

Duplicate groups are identified by normalized Initiative UUID and reporting
month. Reconciliation is a controlled migration, not an application-time
choice. For each group:

1. Verify the Initiative exists; quarantine rows whose Initiative is missing.
2. Normalize and compare all component RAG values, commentary, next actions,
	 and audit metadata.
3. Select a survivor using an approved deterministic rule: prefer the row with
	 the latest valid `updatedAt`, then the latest valid `createdAt`, then the
	 stable smallest record UUID as the final tie-breaker.
4. Preserve the full pre-merge rows in an export or quarantine report.
5. Before deletion, record each discarded row as a migration exception. If
	 audit history is required for those rows, import it through the Phase C
	 history migration rather than silently deleting evidence.
6. Delete or archive non-survivors only after business review, then verify that
	 every key has at most one current row.

The migration must be idempotent and produce counts for duplicate groups,
survivors, discarded rows, quarantined rows, and unresolved conflicts. No
duplicate group may be resolved by arbitrary query ordering.

The UI must show **Edit update** when a current record exists. It must not show
a second-create path for the same Initiative/month.

## Recommendation

Do **not** remove `MonthlyUpdateHistory` from MVP scope. Native Rayfin metadata
should remain as supplemental current-record metadata, but it cannot satisfy
business or audit needs for old value, new value, ChangedBy, and ChangedAt
across multiple revisions.

The detailed option analysis, reporting implications, Power BI model, and
future general `AuditEvent` pattern are documented in
`docs/workbook-analysis/audit-pattern.md`.
