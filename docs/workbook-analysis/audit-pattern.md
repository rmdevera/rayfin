# Monthly Update Audit Pattern

## Decision

The application must maintain exactly one authoritative `MonthlyUpdate` record
for each `(InitiativeID, ReportingMonth)` pair. A Portfolio Manager revises that
record in place:

```text
Portfolio Manager
    -> Open September Update
    -> Edit
    -> Save
```

The application must never create a second current update for the same
initiative and reporting month. Revisions are retained separately for audit and
accountability.

## Why This Is Required

The workbook rule is one row per initiative per month. Workbook analysis found
five duplicate ProjectID/month groups, including rows with different RAG values
and commentary. These are data quality issues, not evidence that the business
intends multiple current monthly snapshots.

The reporting grain is therefore:

```text
one current MonthlyUpdate per Initiative per ReportingMonth
```

For the current model contract, `reportingMonth` is normalized to the first
calendar day of its month before storage or comparison. September 2026 is
represented as `2026-09-01`; October 2026 is represented as `2026-10-01`.
MonthlyUpdate records are edited in place rather than duplicated. The current
row remains authoritative, while `MonthlyUpdateHistory` will preserve prior
revisions in a later phase.

## Uniqueness Enforcement

`ReportingMonth` must be normalized to the first calendar day of its month
before comparison or storage. For example, any September 2026 input becomes
`2026-09-01`.

The uniqueness key is:

```text
(InitiativeID, NormalizedReportingMonth)
```

Rayfin's entity decorators support field-level uniqueness but do not support
composite constraints. Therefore, a client-side duplicate check alone is not
sufficient because two concurrent requests could pass the check.

The production write path must use a server-side function or database-backed
write operation that:

1. Authenticates the caller and checks the Portfolio Manager/Business Owner
   permission.
2. Normalizes `ReportingMonth` to the month start.
3. Looks up the existing `MonthlyUpdate` by Initiative and month.
4. Creates the record only when none exists.
5. Updates the existing record when one exists.
6. Calculates `OverallRAG` from the four component measures; never trusts a
   client-supplied overall value.
7. Writes the prior state to history before applying the update.
8. Uses a database unique index or equivalent serialized transaction on
   `(initiative_id, reportingMonth)` as the race-safe final guard.

A duplicate create attempt must return the existing update or an explicit
conflict that directs the UI to open and edit it. It must not create another
current row.

## Current MonthlyUpdate Record

The current record remains the source for application screens and current-state
Power BI reporting. It should include:

- Rayfin `id`
- `initiative_id`
- normalized `reportingMonth`
- four component RAG values
- calculated `overallRAG`
- commentary
- next actions
- `createdAt` and `createdBy`
- `updatedAt` and `updatedBy`

The UI should expose one command, **Edit update**, when a matching record
exists. The create form is shown only when no record exists for that initiative
and month.

## Audit Options

### Option 1: Native Rayfin fields only

Use `createdAt`, `createdBy`, `updatedAt`, and `updatedBy` on `MonthlyUpdate`.

**Advantages**

- Smallest schema and UI change.
- Works with the current entity model.
- Supports basic accountability for the latest state.

**Disadvantages**

- Does not preserve prior RAG values, commentary, or actions.
- Cannot answer who changed a field, what it was before, or when each revision
  occurred.
- Is not a historical audit trail.
- Does not solve the composite uniqueness requirement by itself.

**Reporting impacts**

- Current-state reporting works.
- Historical trend and revision analysis are unavailable.
- Corrections overwrite evidence of the prior submission.

**Power BI impacts**

- `FactMonthlyUpdate` can show only the latest snapshot.
- No revision count, change attribution, or as-submitted reporting is possible.

**Assessment**

Not sufficient for this requirement. Rayfin's documented entity model provides
field metadata and permissions, but no native before/after revision history
mechanism that can be relied on here.

### Option 2: Dedicated MonthlyUpdateHistory entity

Keep one current `MonthlyUpdate` row and append a full history snapshot before
every successful state-changing update. History stores the prior state rather
than a field-level delta. A history record contains:

- `id`
- `monthlyUpdate_id`
- `initiative_id`
- `reportingMonth`
- `versionNumber` (first update is version 1 per Initiative/month)
- all four component RAG values
- `overallRAG`
- `commentary`
- `nextActions`
- `changedAt` (server timestamp of the replacement)
- `changedByObjectId` (authoritative Entra principal object ID)
- `changedByDisplayName` (immutable display-name snapshot)
- `changedByUPN` (immutable UPN snapshot)

An initial create produces no history row. History rows are append-only. Users
edit the current update; they do not edit or delete history rows. A delete of
the current update should be disabled or represented as a controlled
status/action with an audit event.

`changedByObjectId` is the audit and authorization source of truth. Display
name and UPN are reporting attributes captured at update time and must not be
rewritten when a user's directory profile changes. Authorization continues to
use validated Entra claims, Entra Object IDs, and ownership mappings.

**Advantages**

- Meets the requirement for a single authoritative current snapshot.
- Preserves complete monthly update revisions.
- Supports an understandable revision timeline in the UI.
- Can be queried through Rayfin and exported for audit review.
- Makes the write behavior explicit and testable.

**Disadvantages**

- Requires a new entity and server-side function.
- Every write must update current state and append history atomically.
- Requires retention, access-control, and pagination decisions.
- Existing duplicate workbook rows require a migration decision before import.

**Reporting impacts**

- Current dashboards use `MonthlyUpdate`.
- Audit and revision reports use `MonthlyUpdateHistory`.
- Historical business reporting must choose between latest-as-known and
  as-submitted snapshots; the choice must be documented in each report.

**Power BI impacts**

- Keep `FactMonthlyUpdate` at one row per initiative/month for current
  portfolio reporting.
- Add an optional `FactMonthlyUpdateRevision` at one row per history version
  for audit and change analysis, including display name and UPN snapshots while
  retaining Object ID for traceability.
- Relate both facts to `DimInitiative` and `DimDate`; do not union revisions
  into the current fact table.

**Assessment**

Recommended audit design. The first update after a current row is created is
version 1; creation itself is intentionally not represented in history.

### Option 3: General append-only AuditEvent entity

Create a reusable audit entity for all domain entities with entity name, record
ID, action, actor, timestamp, and before/after payloads. Monthly Update changes
are recorded as audit events.

**Advantages**

- Reusable for Initiative, Dependency, Milestone, Outcome, and other entities.
- Supports broad compliance and operational traceability.
- Avoids creating one history table for every entity.

**Disadvantages**

- JSON before/after payloads are harder to query and report.
- More complex retention, security, and payload-versioning design.
- Less convenient for a Monthly Update revision timeline.
- Requires robust server-side event generation and failure handling.

**Reporting impacts**

- Operational facts remain clean and current.
- Audit analytics require payload extraction or curated audit views.
- Revision-level business reporting is more complex than with a typed history
  entity.

**Power BI impacts**

- Suitable for compliance/audit reports through a curated view.
- Poor direct semantic-model usability unless typed projections are created.
- Additional ETL or SQL view work is likely required.

**Assessment**

Recommended future-state platform pattern after the Monthly Update history
workflow is proven and audit needs expand across the portfolio.

## Recommended Delivery Plan

### MVP

Implement Option 2 for Monthly Updates:

- Add a dedicated `MonthlyUpdateHistory` entity.
- Keep one current `MonthlyUpdate` per Initiative/month.
- Store immutable full snapshots in history rather than field-level deltas.
- Record the authenticated Entra principal object ID as `changedByObjectId`,
  with immutable `changedByDisplayName` and `changedByUPN` snapshots.
- Write the prior snapshot, next version, and current mutation in one transaction.
- Do not create a history row when the current record is initially created.
- Enable a server-side function for normalize, validate, calculate, update, and
  history append behavior.
- Add a race-safe database unique index or transaction guard for
  `(initiative_id, reportingMonth)`.
- Add an Edit flow that opens the existing record when the key already exists.
- Display revision metadata and a read-only revision timeline to authorized
  users.
- Migrate duplicate workbook rows through an explicit policy, such as selecting
  the final approved row as current and storing other source rows as history or
  rejected-import records.

Do not rely on native `createdAt`/`updatedAt` fields alone, and do not allow
client-side create operations to bypass the server-side upsert path.

### Future State

Extend Option 2 into Option 3:

- Retain the typed `MonthlyUpdateHistory` entity for efficient reporting and
  user-facing revision history.
- Add a reusable append-only `AuditEvent` entity or equivalent service for all
  domain entities.
- Publish curated views for current snapshots, revisions, and audit events.
- Add approval state, change reason, restore/revert, retention, and notification
  workflows as business requirements mature.
- Keep the current monthly snapshot separate from revision history in Power BI.

## Power BI Semantic Model

Maintain two distinct grains:

| Model object | Grain | Purpose |
| --- | --- | --- |
| `FactMonthlyUpdate` | One current row per Initiative/month | Current portfolio health and latest RAG reporting |
| `FactMonthlyUpdateRevision` | One row per prior Monthly Update snapshot/version | Audit, revision, and change analysis |

Measures for current dashboards must filter `FactMonthlyUpdate`, not the history
fact. Revision measures should explicitly use version fields and should not
change current KPI counts. A report that needs the state as submitted at a
historical point in time must select a revision using `versionNumber` and
`changedAt`, rather than treating all history rows as current updates.

## Final Recommendation

Use a single authoritative `MonthlyUpdate` row per Initiative and normalized
ReportingMonth, edited in place. Preserve each prior state in a dedicated,
append-only `MonthlyUpdateHistory` entity. Rayfin's native audit metadata is
useful as a supplement but is not sufficient as the audit solution. Add a
reusable general audit event pattern in the future when audit coverage expands
beyond monthly reporting.
