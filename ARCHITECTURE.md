# P&C Initiative Portfolio Management

## Architecture assessment

The original project was a static workplan prototype. It had hard-coded rows,
client-only search/filtering, and no data API calls. It could not be the system
of record for the requested portfolio, dependency, milestone, monthly reporting,
or security workflows.

The Rayfin data model in `data/entities.ts` is now the normalized operational
model. It uses UUID primary keys for Rayfin and business identifiers such as
`PRJ-###` and `EXT-###` for human-facing IDs. All string fields have explicit
MSSQL lengths to avoid `NVARCHAR(MAX)` metadata problems.
Authorization ownership is keyed by the Initiative record UUID; `PRJ-###` is
never an authorization key.

## Entity model

```mermaid
erDiagram
  Initiative ||--o{ MonthlyUpdate : reports
  Initiative ||--o{ StageHistory : progresses
  Initiative ||--o{ Milestone : plans
  Initiative ||--o{ Dependency : owns
  Initiative ||--o{ InitiativeOutcome : measures
  Initiative ||--o{ InitiativeAlignment : aligns
  Dependency }o..o| ExternalInitiative : target_external_initiative_id
  Dependency }o..o| Initiative : target_initiative_id

  Initiative {
    uuid id PK
    string initiativeId UK
    string initiativeName
    string status
    string currentStage
    string serviceCategory
    string pcCategory
    string theme
    string peopleOutcome
    string businessOwner
    string lead
  }
  ExternalInitiative {
    uuid id PK
    string externalInitiativeId UK
    string externalInitiativeName
  }
  Dependency {
    uuid id PK
    uuid initiative_id FK
    uuid target_initiative_id FK
    uuid target_external_initiative_id FK
    string target_type
    string criticality
    string status
  }
  MonthlyUpdate {
    uuid id PK
    uuid initiative_id FK
    date reportingMonth
    string overallRAG
  }
  StageHistory {
    uuid id PK
    uuid initiative_id FK
    string stage
    date startDate
    date endDate
    date actualDate
  }
  Milestone {
    uuid id PK
    uuid initiative_id FK
    date plannedDate
    date actualDate
  }
```

The MVP stores the current alignment and outcome classifications directly on
Initiative as `serviceCategory`, `pcCategory`, `theme`, and `peopleOutcome`.
The existing `InitiativeAlignment` and `InitiativeOutcome` child entities remain
registered temporarily for migration compatibility and are not removed in this
model correction. Rayfin currently does not support many-to-many relationships.
Dependencies are intentionally polymorphic: one relationship cannot target both
Initiative and ExternalInitiative, so Dependency now exposes optional native
relationships to each target type. `target_type` identifies which target is
active. The legacy `relatedEntityType` and `relatedEntityId` fields remain
temporarily for migration compatibility only. The API/function validation must
eventually enforce that exactly one native target relationship is populated and
that it agrees with `target_type`.

`StageHistory` records lifecycle progression independently from `Milestone`.
Each StageHistory record belongs to one Initiative, and each Initiative may
have many StageHistory records. The controlled workbook values are:

- Status: `Backlog`, `Active`, `On-hold`, `Cancelled`, `Completed`
- Type: `Change Initiative`, `Service Uplift`
- Change scale: `Small`, `Medium`, `Large`
- Lifecycle stage: `Explore`, `Design`, `Deliver`, `Closure`

ExternalInitiative uses the same lifecycle stage and change-scale domains. The
source `Stages` worksheet contains the legacy value `Close`; migration should
map it to the canonical `Closure` value.

## Page and navigation structure

- **Executive Dashboard**: KPI tiles, stage/status distributions, dependency
  risk, overdue milestones, and RAG distribution.
- **Initiative Portfolio**: searchable grid with filters for status, stage,
  owner, theme, service category, and people outcome; export action.
- **Initiative Details**: Overview, Dependencies, Milestones, Monthly Updates,
  Outcomes, and Alignment tabs.
- **External Initiatives**: create, edit, search, and dependency usage.
- **Dependency Dashboard**: blocking, high-criticality, and external views.
- **Monthly Reporting**: latest RAG by initiative and create-update workflow.

The primary navigation should be Dashboard, Portfolio, External Initiatives,
Dependencies, Monthly Reporting, and Administration. Initiative details should
open from both Portfolio and reporting tables, preserving the initiative ID in
the route for shareable Fabric links.

## Security model

Rayfin's deployed data permissions currently expose `anonymous` and
`authenticated` roles. The requested business roles should be mapped from Entra
claims in the application and enforced by server-side policies/functions:

| Business role | Allowed operations |
| --- | --- |
| Administrator | Full access and administration |
| Portfolio Manager | Create/edit initiatives, monthly updates, milestones |
| Business Owner | Update assigned initiatives |
| Viewer | Read only |

The model therefore defaults to authenticated access. Before production, add
claim-aware policies for write operations and do not rely on hiding buttons for
authorization. Person records are the application directory, not the source of
truth for Entra identity claims.

## Validation and derived values

These rules belong in a Rayfin function or equivalent server-side validation
layer before enabling production writes:

- Validate `PRJ-###`, `EXT-###`, and dependency ID formats.
- Validate dependency target existence and prevent self-dependencies.
- Validate StageHistory Initiative ownership, lifecycle stage, date validity,
  and date ordering.
- Require a unique `(initiative_id, reportingMonth)` monthly update.
- Calculate `overallRAG`: Red if any measure is Red, otherwise Amber if any
  measure is Amber, otherwise Green. Ignore client-supplied values.
- Flag a milestone as overdue when `plannedDate < today` and `actualDate` is
  null. This should be calculated in queries/dashboard views rather than stored.
- Reject closure dates earlier than commissioned dates and actual milestone
  dates earlier than planned dates unless an explicit exception is recorded.

The current `rayfin.yml` enables `services.functions` with the Rayfin 1.36.2
requirements: an explicit `functions` path, an npm build command, and
application authentication. The `functions/` package is scaffolded with
`@microsoft/fabric-user-data-functions` 1.36.2. B2 registers only identifier
validation handlers for Initiative, ExternalInitiative, and Dependency.

The scaffold requires the Functions package to build with `npm run build`.
Local function settings are ignored from source control. The server-side
function host must be deployed and tested before production writes rely on its
behavior.

The identifier handlers enforce `PRJ-###`, `EXT-###`, and `DEP-###` formats,
check uniqueness through the typed data client, and verify that an existing
Initiative's identifier is unchanged. The Initiative entity's unique decorator
remains the database-level uniqueness backstop; the function checks provide
actionable validation before writes. The handlers do not validate dependency
targets, lifecycle stages, Monthly Updates, authorization, or audit history.

The B3 `validateDependency` handler now validates source and target existence,
exactly one native target relationship, `target_type` consistency, self-
dependency prevention, and the approved dependency type, criticality, and
status values. It does not migrate legacy selector fields or enforce
authorization. Remaining server-side work can add lifecycle-stage,
MonthlyUpdate, authorization, and audit handlers without changing these
identifier or dependency contracts. B4 adds `validateStageHistory`, which
checks one existing Initiative, canonical lifecycle values, valid dates, and
date ordering. B4 deliberately does not synchronize `currentStage` or detect
overlapping StageHistory periods; overlap detection is future validation work.

B5 adds `validateInitiativeClassification`, which validates the four
Initiative-level workbook classifications, normalizes known variants, and
returns canonical values. Unknown lookup values are rejected. `PriorityArea`,
outcome descriptions, success measures, target values, and actual values are
outside B5 scope.

B6 adds `validateMonthlyUpdate`, which normalizes `reportingMonth` to the first
day of its month, validates the four component RAG values, checks uniqueness
intent at `(initiative_id, reportingMonth)`, and calculates `overallRAG` as
Red > Amber > Green. Any client-supplied `overallRAG` is ignored. B6 does not
create a database index, perform an upsert, write history or audit records,
authorize callers, or handle concurrent writes.

B.5.4 establishes `upsertMonthlyUpdate` as the authoritative MonthlyUpdate
write entry point. It authorizes before validation and mutation, normalizes the
reporting month, calculates the server-side RAG result, and creates or updates
the single current row for `(initiative_id, reportingMonth)`. A database unique
constraint or index on that pair is required; the handler's pre-read is not a
concurrency guarantee. Existing duplicate groups must be reconciled before the
constraint is applied using a deterministic survivor rule and a migration
exception report. Direct client mutation of MonthlyUpdate is outside the
production contract.

Phase C1 finalizes the future integration contract: `MonthlyUpdateHistory`
stores immutable full snapshots of the prior current state, not field-level
deltas. Initial creation produces no history row. The first state-changing
update is version 1 for the Initiative/month key, with later updates numbered
sequentially. `changedByObjectId` is the authenticated Entra principal object
ID and source of truth; `changedByDisplayName` and `changedByUPN` are immutable
snapshots captured at update time. `changedAt` is server time. Profile changes
must not rewrite historical actor snapshots. Phase C will read the prior state,
allocate the next version, insert history, and mutate the current row in one
transaction. A no-op update creates no history row. Authorization continues to
use validated claims, Entra Object IDs, and ownership mappings; display name
and UPN are reporting attributes only. B.5.4 and C1 do not implement the
history entity, history writes, or transaction.

MonthlyUpdate uses optimistic concurrency control. Use a true Rayfin/Fabric
`rowVersion` field if the platform supports one; otherwise use the server-issued
`updatedAt` value as the opaque token. Reads return the token, and every save
must submit the originally loaded token. The write operation re-reads the
current row and rejects a mismatch before history allocation or mutation. The
approved response is: "This Monthly Update has been modified by another user.
Current Version: {versionNumber}. Last Updated: {updatedAt}. Updated By:
{changedByDisplayName}. Please reload before saving." A rejected stale update
creates no MonthlyUpdateHistory record and changes no current state. Only a
successful token-matching authorized update may allocate a history version,
create history, and update MonthlyUpdate.

Phase C3 adds the `MonthlyUpdateHistory` entity and schema only. The entity uses
`historyId`, relates each row to one `MonthlyUpdate` and one `Initiative`, and
is exposed as read-only to normal application workflows. `versionNumber` is a
documented field but is not allocated or validated in C3. C3 does not implement
history writes, atomic transactions, optimistic concurrency, revision
retrieval, Power BI views, or UI changes.

B7 validates the access token's exact issuer, audience, expiration, `sub`, and
`groups` claims, requires `SG-PC-Rayfin-Users`, maps configured Entra group
object IDs to the three approved role groups, and evaluates the MVP
resource/action matrix. Portfolio Administrators have portfolio-wide
current-record access. Initiative Owners may create Initiatives, read the full
portfolio, and write only records assigned through the controlled server-side
Initiative ownership mapping. That mapping is keyed by Initiative record UUID
and Entra principal ID. The helper's `initiative_id` value is therefore the
source Initiative record UUID for Initiative-owned child resources;
`initiativeId` values such as `PRJ-013` are business identifiers only. Viewers
are read-only. ExternalInitiative uses the same visibility as Initiative.

Production requires server-only `RAYFIN_ENTRA_ISSUER`,
`RAYFIN_ENTRA_AUDIENCE`, and `RAYFIN_ENTRA_GROUP_CLAIM_VALUES` configuration.
The group configuration must define non-empty Entra object-ID arrays for
`SG-PC-Rayfin-Users`, `SG-PC-Rayfin-Portfolio-Administrators`,
`SG-PC-Rayfin-Initiative-Owners`, and `SG-PC-Rayfin-Viewers`. Missing or
malformed authorization configuration fails closed. Group overage indicators
(`hasgroups` or `_claim_names.groups`) are rejected until a trusted group
resolution mechanism is introduced.

B7 does not use `businessOwner`, `lead`, email, or other free-text fields for
authorization. Entra group claim values and ownership mappings are supplied by
server configuration. B7 does not implement MonthlyUpdateHistory, Audit
Readers, Security Administrators, Contributors, UI route protection, database
permissions, future policy authorization, row-level security, or audit writes.

## Power BI semantic model

Use the operational entities as the source and expose curated SQL views or
Power BI queries with these names:

| Semantic object | Source | Grain |
| --- | --- | --- |
| FactMonthlyUpdate | MonthlyUpdate | One initiative per reporting month |
| FactMonthlyUpdateRevision | MonthlyUpdateHistory | One prior snapshot per committed update version |
| FactStageHistory | StageHistory | One stage history record |
| FactMilestone | Milestone | One milestone |
| DimInitiative | Initiative | One initiative |
| DimExternalInitiative | ExternalInitiative | One external initiative |
| DimPerson | Person/Entra mapping | One person |
| DimDate | DateDimension | One calendar date |
| DimAlignment | Initiative | Initiative-level alignment attributes |
| DimOutcome | Initiative | Initiative-level People Outcome classification |

Use `initiative_id`, `reportingMonth`, `plannedDate`, and `actualDate` as
relationships to the relevant dimensions. Keep RAG as a snapshot in
`FactMonthlyUpdate`; calculate current portfolio KPIs from the latest update
per initiative, not from historical rows.

`MonthlyUpdate` is the authoritative current-state record at the grain of one
Initiative per reporting month. Store `reportingMonth` as the first day of its
month, such as `2026-09-01` or `2026-10-01`. Existing MonthlyUpdate records are
edited rather than duplicated. B6 validates this intent; a future upsert
operation will implement the create-or-edit behavior. `MonthlyUpdateHistory`
will preserve revisions in a later phase; no history entity or database
uniqueness index is implemented in the current model.

## Audit, export, and extensibility

The entities include created/updated metadata for operational traceability. For
Monthly Updates, the authoritative current row must be edited in place and
each prior state appended to a dedicated `MonthlyUpdateHistory` entity. The
full uniqueness, upsert, and revision workflow is specified in
`docs/workbook-analysis/audit-pattern.md`. A reusable append-only `AuditEvent`
store for all entities is a future-state extension, populated by a server-side
function or database trigger with entity, record ID, actor, action, timestamp,
and before/after payloads. Excel export should be a server-side or client
typed-query export, with pagination for portfolios larger than 100 records.

The normalized child entities leave room for future approval records,
notifications, workflow state transitions, and configurable alignment
taxonomies without changing the Initiative contract. Add those as separate
entities and functions rather than adding workflow columns to the core table.