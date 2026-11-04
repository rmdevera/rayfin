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
5. Append the old state, `changedBy`, and `changedAt` to history before the
	current row changes.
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

Phase C will add the history boundary around this same operation: for an update,
read the prior current state, append one immutable history revision, and update
the current row in one transaction. For a create, the Phase C contract must
explicitly define whether the initial state is recorded as version 1; that
decision is not implemented in B.5.4.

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
