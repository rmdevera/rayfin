# Business Rules


## Workbook Protection Rules

Do not rename tabs or column headers without reviewing Power BI dependencies.

Do not modify hidden formula fields.

Use controlled dropdown values.

Existing initiative IDs must not be changed.


---

## Initiative IDs

Format:

PRJ-###

Must be unique.

The server-side identifier validation function rejects any other format and
rejects an identifier already used by another Initiative. When updating an
existing Initiative, its stored identifier must match the submitted value;
existing Initiative IDs cannot be changed after creation.

---

## External Initiative IDs

Format:

EXT-###

Must be unique.

The server-side identifier validation function rejects any other format and
rejects an identifier already used by another External Initiative.


## Dependency IDs

Format:

DEP-###

Must be unique. The server-side identifier validation function rejects any
other format or an identifier already used by another Dependency. This rule
does not validate dependency targets, type, criticality, or status.


## Initiative Controlled Values

The workbook lookup worksheets define the following canonical values:

### Status

- Backlog
- Active
- On-hold
- Cancelled
- Completed

### Type

- Change Initiative
- Service Uplift

### Change Scale

- Small
- Medium
- Large

### Lifecycle Stage

- Explore
- Design
- Deliver
- Closure

These domains apply to Initiative. External Initiative uses the lifecycle stage
and change-scale domains. The `Stages` worksheet contains the legacy stage value
`Close`; map it to canonical `Closure` during migration. The separate
`Lookup_MilestoneName` worksheet contains `Planning Accepted` and `Close`, but
those are not additional Initiative lifecycle values.

---

## Dependency Types

Allowed values:

- Schedule
- Data
- Technology
- Policy
- Decision
- Funding
- Resource
- Capability
- External

---

## Dependency Criticality

Low
- Monitor only.

Medium
- Requires active management.

High
- Likely impact if unmanaged.

Blocking
- Currently preventing progress.


## Dependency Targets and Status

Dependencies are directed from a source Initiative to exactly one target:

- an Initiative, or
- an External Initiative.

The target must resolve to an existing record. A dependency must not target
itself.

Use `Open`, `Resolved`, or `Archived` as the authoritative dependency status.
The Dependency model provides optional native relationships to Initiative and
ExternalInitiative. Exactly one target relationship must be populated, and
`target_type` must match that relationship. The legacy `relatedEntityType` and
`relatedEntityId` fields are retained temporarily for migration compatibility.
`Archived = Yes` maps to `Archived`; a blank archive value does not by itself
prove that the dependency is resolved.

The B3 server-side validator enforces source and target existence, target
cardinality and type matching, self-dependency prevention, and the approved
dependency type, criticality, and status values. It does not migrate legacy
selector fields or enforce authorization.


## Alignment Grain

The current workbook has one populated Alignment record per Initiative. Store
the supported service category, P&C category, and theme as Initiative-level
controlled attributes for MVP. Do not require `PriorityArea` until its source
column, lookup values, and reporting meaning are confirmed.


## Outcome Grain

The current workbook has one controlled `PeopleOutcome` classification per
Initiative. Store it as an Initiative-level controlled attribute for MVP.
Target, actual, baseline, unit, owner, and measurement date are not workbook
fields and must not be presented as managed metrics until benefit tracking is
explicitly designed.

## Initiative Classification Validation

The B5 server-side validator accepts only these workbook lookup values.

Service categories: `Manage Workforce Capacity`, `Build Workforce Capability`,
`Enable People Management`, `Enable a Positive Workplace`, `Manage Pay and
Recognition`, `Enable and Assure the People System`, and `Communications and
Government Services`.

P&C categories: `People Policies & Protocols Uplift`, `P&C Digital Enablement
Modernisation`, `People Data Uplift In corporate people services`, `P&C Change`,
`Management Information Reporting`, `Bargaining`, `Talent Management Service
Enhancement`, `I&D Service Review`, `Support Org Change and Org Change Uplift`,
`TFR (Toal Fix REM)`, `Updating Job Descriptions Is up to JDs a P&C
Responsibility`, `Capability Uplift`, and `Miscellaneous`.

Themes: `Clear, Connected & Effective Services`, `Fair, Equitable and
Sustainable Employment Conditions`, `Safe, Positive & Respectful Workplaces`,
`Workforce, Mobility, Progression & Talent`, and `Capability & Leadership
Development`.

People Outcomes: `Improved Workforce Capacity Resilience`, `Decreased Reliance
on Overtime`, `Increased Workforce Professionalism`, `Improved Workforce
Capability`, `Improved Employee Engagement`, `Improved NPS`, and `Decrease in
Staff Inappropriate Behavior`.

Inputs are trimmed, repeated whitespace is collapsed, and matching is
case-insensitive. Known workbook variants, including `and` versus `&`,
`Enable an Positive Workplace`, punctuation variants, and line-broken labels,
are normalized to canonical values. Unknown values are rejected. `PriorityArea`,
outcome descriptions, success measures, target values, and actual values remain
deferred.

---

## Monthly Reporting

Business Rule:

One Monthly Update is permitted per Initiative per Reporting Month.

`reportingMonth` is stored as the first day of the reporting month. For
example, September 2026 is stored as `2026-09-01` and October 2026 is stored
as `2026-10-01`.

Required Database Constraint:

Unique:
`(initiative_id, reportingMonth)`

The current `MonthlyUpdate` row is the authoritative current-state record. An
existing record is edited rather than duplicated. `MonthlyUpdateHistory` will
preserve prior revisions in a later phase.

Rationale:

Workbook guidance states "one row per initiative per month".

Workbook analysis identified several duplicate records which appear to be data quality issues rather than an intentional versioning mechanism.

B6 validates the uniqueness intent before a write, but does not create the
database constraint yet. The required database uniqueness constraint remains
`(initiative_id, reportingMonth)`. B6 also normalizes the supplied month to the
first day, validates all four component RAG values, and calculates
`overallRAG` server-side using Red > Amber > Green. A client-supplied
`overallRAG` is never authoritative.

Phase B.5.4 establishes `upsertMonthlyUpdate` as the authoritative MonthlyUpdate
write path. It authorizes the caller, normalizes the month, validates the four
RAG values, calculates `overallRAG`, and locates the current row by Initiative
record UUID and normalized reporting month. It creates the row when absent and
updates the existing row when present. Direct client creates and updates are
outside the production write contract.

The database must enforce a unique constraint or unique index on
`(initiative_id, reportingMonth)`. The application lookup selects create versus
update for normal behavior, but the database guard is authoritative for racing
requests. A duplicate-create conflict must be re-read and returned as a
deterministic conflict or update result; it must never create a second current
row.

Before the constraint is deployed, duplicate groups must be normalized and
reconciled. The migration must verify the Initiative, choose a survivor by
latest valid `updatedAt`, then `createdAt`, then stable smallest record UUID,
preserve discarded rows in an export or quarantine report, and record unresolved
cases for business review. It must not depend on arbitrary query order.

Phase C1 finalizes the MonthlyUpdateHistory contract. History stores the full
prior current snapshot, not field-level deltas. Initial creation produces no
history row. The first state-changing update writes history version 1 for the
Initiative and normalized reporting month; later updates increment that version
by one. The authenticated Entra principal object ID is recorded as
`changedByObjectId`; the authenticated display name and UPN are captured as
`changedByDisplayName` and `changedByUPN` snapshots, with server time as
`changedAt`. Object ID remains the source of truth for audit and authorization.
Display name and UPN are reporting attributes only and are never rewritten when
the user's display name, email address, manager, or Entra profile changes.

Authorization continues to use validated Entra claims, Entra Object IDs, and
ownership mappings. Power BI may display the captured display name and UPN but
must retain the Object ID for audit traceability. Storing all three actor values
requires history access controls and retention consistent with organizational
privacy policy; profile changes must not rewrite historical snapshots.

MonthlyUpdate saves use optimistic concurrency control. The client receives a
server-issued `rowVersion` token when supported by Rayfin/Fabric; otherwise it
receives the current `updatedAt` value as the opaque concurrency token. Every
save must submit the originally loaded token. The server re-reads the current
row and rejects a mismatch before any history version is allocated or either
record is changed. The conflict response is:

```text
This Monthly Update has been modified by another user.

Current Version: {versionNumber}
Last Updated: {updatedAt}
Updated By: {changedByDisplayName}

Please reload before saving.
```

Only a token-matching successful authorized update may create one history row,
allocate a history version, and update the current MonthlyUpdate. A stale
rejection creates no audit history and does not modify current state.

Phase C will wrap the same write path with one transaction covering the prior
state read, version allocation, history insert, and current-row mutation. A
no-op update produces no history revision. Current and history writes must not
partially succeed. History is not implemented in B.5.4 or C1.


---

## RAG Dimensions

Monthly health reporting captures:

- Delivery Confidence
- Resourcing / Capacity
- Dependencies / Decisions
- Benefits / Change Impact

These are the only RAG measures captured.

---

# RAG Guidance

## Green

Delivery is on track.

Resources are available.

Dependencies and decisions are managed.

Benefits and change impacts are progressing as planned.

---

## Amber

Requires attention.

Examples:

- Schedule slippage emerging
- Resource or capability gaps developing
- Dependencies or decisions becoming a risk
- Benefits or adoption not fully defined

---

## Red

Off track.

Examples:

- Delivery materially at risk
- Critical resource shortage
- Blocking dependency or decision
- Benefits unlikely to be realised without intervention

---

## RAG Calculation

OverallRAG is automatically calculated.

Red overrides Amber and Green.

Amber overrides Green.

---

## Overall RAG

OverallRAG is system calculated.

Users do not manually enter this value.

The B6 validator returns the calculated value. For example, Red + Green +
Green + Green returns Red; Amber + Green + Green + Green returns Amber; four
Green values return Green.


---


## Milestones

Users must select approved milestone names from the drop-down list.

Narrative text belongs in MilestoneNotes.


---

## Milestone Overdue

A milestone is overdue when:

PlannedDate < Today

AND

ActualDate is blank.

---

## Initiative Lifecycle Stages

Allowed values:

- Explore
- Design
- Deliver
- Closure

Stages represent lifecycle progression and are not milestones.

Each initiative may have multiple stage records over time.

Each StageHistory record must identify exactly one existing Initiative through
`initiative_id`. `stage` must be one of `Explore`, `Design`, `Deliver`, or
`Closure`. `startDate` is required and must be a valid date; supplied `endDate`
and `actualDate` values must also be valid dates and must not precede
`startDate`.

The B4 server-side validator rejects unknown lifecycle values and invalid date
ordering. It does not synchronize `Initiative.currentStage` and does not yet
detect overlapping StageHistory periods. Future overlap validation should
prevent conflicting periods for the same Initiative.

## MVP Authorization (B7)

The application boundary is membership in the Entra group
`SG-PC-Rayfin-Users`. A caller must also belong to one or more approved role
groups: `SG-PC-Rayfin-Portfolio-Administrators`,
`SG-PC-Rayfin-Initiative-Owners`, or `SG-PC-Rayfin-Viewers`.

`Portfolio Administrator` is the canonical administrative role. Portfolio
Administrators have portfolio-wide access. Initiative Owners may create
Initiatives, read the full portfolio, and create or update assigned
Initiatives, Monthly Updates, Dependencies, and StageHistory. Viewers may read
the full P&C portfolio only. External Initiatives use the same visibility
rules as Initiatives.

Authorization is resolved from validated token claims and controlled
server-side ownership mappings. The mapping is keyed by the Initiative Rayfin
record UUID and Entra principal ID. The human-facing `initiativeId` value,
which follows the `PRJ-###` format, is a business and display identifier only
and must not be used as an authorization key. Free-text `businessOwner`,
`lead`, and email fields are display/accountability data only and are never
authorization keys. The same source-Initiative ownership rule applies to
Dependencies, Monthly Updates, and StageHistory.

The ownership mapping uses this shape:

```json
{
	"6f2e7d2a-0e61-4d62-a4d3-7f4b4c0f1a20": ["entra-owner-object-id"]
}
```

The B7 authorization helper's `initiative_id` input must contain that Initiative
record UUID. For child resources, it is the source Initiative record UUID, not
the child record ID and not a `PRJ-###` value.

B7 exposes `authorizeMvpAction` for the resource/action matrix. It validates
the exact configured issuer and audience, a non-expired `exp`, a non-empty
`sub`, and a non-empty `groups` claim containing Entra group object IDs. It
requires the P&C Users group, maps configured object IDs to the three MVP
roles, and rejects unsupported `MonthlyUpdateHistory` operations. Production
configuration must provide `RAYFIN_ENTRA_ISSUER`, `RAYFIN_ENTRA_AUDIENCE`, and
`RAYFIN_ENTRA_GROUP_CLAIM_VALUES`; all four approved group names must map to
non-empty object-ID arrays. Missing or malformed configuration fails closed.
Group overage indicators (`hasgroups` or `_claim_names.groups`) are rejected
because no trusted group-resolution endpoint is configured. Group claim values
and ownership mappings are server configuration, not client input. The
authorization function is a foundation for write handlers; existing data
entities remain broadly authenticated until production data policies and write
paths are narrowed.


---

## Milestone Management

Current workbook state:

Milestone information is recorded as free text within StageNotes and reporting fields.

Future application state:

Milestones will be managed as a structured entity.

Benefits:

- Overdue milestone reporting
- Planned vs actual analysis
- Notification support
- Workflow automation
- Dashboard reporting

---

## Project Selector

Users select initiatives using ProjectSelector.

Display format:

PRJ-013 | P&C Service Performance Report

Future implementation:

Rayfin lookup relationship to Initiative.