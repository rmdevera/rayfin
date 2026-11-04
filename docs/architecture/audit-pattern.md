# Rayfin Native Auditing Assessment

## Decision

Native Rayfin auditing is **not sufficient** for the P&C Monthly Update audit
requirement. Keep `MonthlyUpdateHistory` in MVP scope.

The application must maintain one authoritative `MonthlyUpdate` record for each
`(InitiativeID, ReportingMonth)` and edit that record in place. Before a
successful update, the prior state must be appended to an immutable
`MonthlyUpdateHistory` record.

## B6 validation boundary

B6 currently validates the write intent without implementing the write
operation. It normalizes `reportingMonth` to the first day of the month,
checks the four component RAG values, calculates `overallRAG` using Red > Amber
> Green, and checks for an existing row at
`(initiative_id, reportingMonth)`. A supplied `overallRAG` is ignored in favor
of the server-calculated value.

The required database uniqueness constraint is `(initiative_id,
reportingMonth)`, but B6 does not create an index. The future upsert operation
must locate the normalized current row, create it when absent, and edit it when
present. Concurrency locking, history writes, audit writes, authorization, and
UI behavior remain outside B6.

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
