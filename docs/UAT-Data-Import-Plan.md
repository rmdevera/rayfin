# UAT Data Import Plan

## Purpose

Define a controlled, documentation-first import strategy for the `Projects_Core` worksheet in `PC_Workplan_Dataset.xlsx` into Rayfin `Initiative` records. This plan does not implement an importer or modify application code.

The workbook contains 103 canonical `Projects_Core` records. It must be treated as a source extract, not as a ready-to-submit payload: the current `createInitiative` contract requires all Initiative business fields, while the core sheet contains only 10 columns.

## Import Readiness

| Initiative field | Source | Readiness | Required action |
| --- | --- | --- | --- |
| `initiativeId` | `ProjectID` | Ready | Trim, validate `PRJ-###`, and enforce uniqueness. |
| `initiativeName` | `ProjectName` | Ready | Trim, preserve spelling for UAT review, and enforce the 200-character limit. |
| `status` | `Status` | Ready | Validate against `Backlog`, `Active`, `On-hold`, `Cancelled`, `Completed`. |
| `type` | `Type` | Ready | Validate against `Change Initiative` and `Service Uplift`. |
| `currentStage` | `Stage` | Ready | Validate against `Explore`, `Design`, `Deliver`, `Closure`. |
| `changeScale` | `ChangeScale` | Ready | Validate against `Small`, `Medium`, `Large`. |
| `businessOwner` | `PCBusinessOwner` | Ready | Trim and enforce the 200-character limit. |
| `lead` | `PCLead` | Ready | Trim and enforce the 200-character limit. |
| `commissionedDate` | `CommissionedDate` | Transform required | Convert Excel serials to ISO dates. Preserve blank values because the entity marks this field optional. |
| `closureDate` | `ClosureDate` | Transform required | Convert Excel serials to ISO dates. Preserve blank values because the entity marks this field optional. |
| `serviceCategory` | Supplemental `ServiceCatalogueAlignment` | Unavailable in core | Join by `ProjectID`; normalize to an approved value. Use the documented UAT default only where no reviewed source value exists. |
| `pcCategory` | Supplemental `Category1` | Unavailable in core | Join by `ProjectID`; map one value to the single Rayfin field. `Category2` has no separate target. |
| `theme` | Supplemental `Theme` | Unavailable in core | Join by `ProjectID`; normalize punctuation/casing and approved values. |
| `peopleOutcome` | Supplemental `PeopleOutcome1`/`PeopleOutcome2` | Unavailable in core | Select one governed outcome, or apply the documented UAT default after review. |
| `description` | Supplemental `InitiativeDescription` | Unavailable in core | Join by `ProjectID`; require source enrichment or an explicitly marked UAT placeholder. |
| `problemOpportunity` | Supplemental `ProblemOpportunity` | Unavailable in core | Join by `ProjectID`; require source enrichment or an explicitly marked UAT placeholder. |
| `changeDescription` | Supplemental `ChangeDescription` | Unavailable in core | Join by `ProjectID`; require source enrichment or an explicitly marked UAT placeholder. |
| `expectedBenefits` | No reliable canonical source column | Unavailable | Require manual UAT seed text or a governed derived value. Do not silently treat `PeopleOutcome` as benefits. |
| `id` | None | Service generated | Do not send. Rayfin generates the UUID. |
| `createdAt`, `updatedAt`, `createdBy`, `updatedBy` | None | Service generated | Do not send. `createInitiative` assigns audit fields from the authenticated caller and timestamp. |

## Exact Field Mappings

The first eight business mappings are direct from `Projects_Core`:

```text
ProjectID          -> initiativeId
ProjectName        -> initiativeName
Status             -> status
Type               -> type
Stage              -> currentStage
ChangeScale        -> changeScale
PCBusinessOwner    -> businessOwner
PCLead             -> lead
```

Date mappings are direct after Excel date conversion:

```text
CommissionedDate  -> commissionedDate
ClosureDate       -> closureDate
```

Required enrichment mappings are:

```text
ServiceCatalogueAlignment -> serviceCategory
Category1                 -> pcCategory
Theme                     -> theme
PeopleOutcome1/2          -> peopleOutcome
InitiativeDescription     -> description
ProblemOpportunity        -> problemOpportunity
ChangeDescription         -> changeDescription
Manual/UAT value          -> expectedBenefits
```

Do not map workbook-only fields such as `Workstream`, `Grouping`, `Governance`, `Portfolio`, priority flags, milestone summaries, dependency summaries, or additional role columns into Initiative. They belong to future entities or reporting structures.

## Required Transformations

### Text normalization

- Trim leading and trailing whitespace.
- Collapse repeated spaces.
- Preserve meaningful Māori macrons and punctuation.
- Convert HTML entities and non-breaking spaces to ordinary text where present.
- Reject values longer than the Initiative limits: 20 for `initiativeId`, 200 for short text, and 4,000 for narrative fields.
- Do not silently correct names or titles; record any manual correction in the import manifest.

### Excel dates

- Treat numeric workbook dates as Excel 1900-system serial dates.
- Convert using the workbook date system and emit `YYYY-MM-DD` or another unambiguous ISO date string.
- Preserve blank cells as omitted optional fields.
- Reject non-date text such as years, ranges, or notes unless manually resolved.
- Validate that `closureDate` is not earlier than `commissionedDate`.
- Review date/state conflicts, especially open statuses with closure dates and completed/cancelled rows without closure dates.

### Enumerated values

Validate before calling the function. The allowed values are:

- Status: `Backlog`, `Active`, `On-hold`, `Cancelled`, `Completed`.
- Type: `Change Initiative`, `Service Uplift`.
- Stage: `Explore`, `Design`, `Deliver`, `Closure`.
- Scale: `Small`, `Medium`, `Large`.
- Service category, P&C category, theme, and people outcome: the approved arrays in `functions/src/function_app.ts`.

Do not import values from working tabs such as `WIP`, `Planning`, `Delivery`, `Discovery`, `Implementation`, or `Commissioning` without an approved mapping.

## Default Values for Missing Classifications

The core sheet has no classification columns. Supplemental coverage is incomplete, and the create function rejects blank or unapproved classification values. For a UAT-only seed, use the following provisional defaults only after business-owner approval:

| Field | Proposed UAT default | Reason / restriction |
| --- | --- | --- |
| `serviceCategory` | `Enable People Management` | Broad P&C service classification; provisional and not suitable as production truth. |
| `pcCategory` | `Miscellaneous` | Explicit approved catch-all category. Use only when no reviewed Category1 value exists. |
| `theme` | `Clear, Connected & Effective Services` | Broad approved theme for unclassified work; provisional. |
| `peopleOutcome` | `Improved Workforce Capability` | Approved generic outcome; provisional and requires later review. |

Defaulting rules:

1. Prefer a reviewed supplemental value joined by exact `ProjectID`.
2. Normalize the value against the approved lookup list.
3. Apply the default only when the source value is blank or cannot be reconciled, and record `defaulted` plus the reason in the manifest.
4. Never overwrite a reviewed source value with a default.
5. Keep these defaults visibly marked as UAT seed values because the Initiative entity has no field for source provenance.

For missing narrative fields, use a separate UAT placeholder policy rather than inventing business content. A placeholder such as `UAT seed: source narrative unavailable; confirm with business owner.` may satisfy the text contract, but should be flagged for cleanup and must not be presented as approved business content.

## Handling Missing Commissioned Dates

- Omit `commissionedDate` from the create payload when the source cell is blank.
- Do not infer it from status, stage, row order, or workbook modification time.
- Do not use the import timestamp as a business date.
- Maintain a missing-date count and list of affected `initiativeId` values in the import manifest.
- Optionally enrich dates from an approved source before import; otherwise retain them as unknown.

The entity explicitly makes `commissionedDate` optional, so missing values do not block a structurally valid create request.

## Handling Missing Closure Dates

- Omit `closureDate` when the source cell is blank.
- Do not infer a closure date for `Backlog`, `Active`, or `On-hold` records.
- For `Completed` and `Cancelled` records without a closure date, flag them for review. They may be imported for UAT with the date absent only after the seed owner accepts the gap.
- Reject a populated closure date that is earlier than the commissioned date.
- Do not use the import date as a closure date.

The field is optional in the entity, but its absence affects date and lifecycle UAT coverage and must remain visible in the manifest.

## Audit Field Strategy

The importer must not manufacture or submit audit fields as if the historical workbook were a Rayfin audit source.

- `id`: generated by Rayfin.
- `createdAt` and `updatedAt`: assigned by `createInitiative` at import time.
- `createdBy` and `updatedBy`: assigned from the authenticated import actor's principal ID or email.
- Preserve original workbook row, source filename, source sheet, extraction timestamp, and transformation/default decisions in an external import manifest, not in Initiative fields.
- Use a dedicated UAT import identity where possible so all seed records are clearly attributable.
- Do not create StatusHistory or StageHistory records from this import unless a separate, approved historical migration plan exists; `Projects_Core` contains current snapshots, not reliable event history.

## Import Script Design

The future importer should be a dry-run-first, idempotent pipeline with these conceptual stages:

1. **Extract:** read only `Projects_Core` rows 2 through 104; treat the header row as a contract and ignore helper/lookup/history sheets.
2. **Stage raw data:** retain original cell values and source coordinates without mutation.
3. **Join enrichment:** join supplemental classification and narrative data by `ProjectID`; report missing, duplicate, and conflicting joins.
4. **Transform:** normalize text, convert dates, canonicalize enum values, and apply approved UAT defaults/placeholders with provenance flags.
5. **Validate:** run all local checks and produce a report without writing records.
6. **Create:** submit one `createInitiative` payload per validated row, with bounded batches and a durable result log.
7. **Reconcile:** compare returned record IDs and fields with the staged manifest; stop on unexpected responses.
8. **Report:** emit imported, skipped, failed, defaulted, and manually-reviewed counts.

Recommended payload shape:

```text
initiativeId
initiativeName
status
type
currentStage
changeScale
serviceCategory
pcCategory
theme
peopleOutcome
commissionedDate?  // omit when blank
closureDate?       // omit when blank
businessOwner
lead
description
problemOpportunity
changeDescription
expectedBenefits
```

The importer should not call `updateInitiative` for initial seeding. Use update only for an explicitly identified correction/retry after the record ID has been recorded. Never send a status change through `updateInitiative`; status changes use the separate workflow.

## Recommended Import Sequence

1. Confirm the target is an isolated UAT workspace or dataset and freeze the workbook version.
2. Record a file hash, source filename, workbook date system, and extraction timestamp.
3. Extract `Projects_Core` and validate its 103 expected records.
4. Validate IDs, required direct fields, enum values, text lengths, and duplicate keys.
5. Convert dates and produce missing-date review lists.
6. Join and validate supplemental classifications and narrative fields.
7. Obtain approval for provisional classification defaults and narrative placeholders.
8. Run a dry-run report and resolve all blocking errors.
9. Import a small pilot batch covering each status, scale, type, and at least one missing-date case.
10. Verify the pilot through list, detail, dashboard, create/update, and status workflows.
11. Import the remaining approved records in bounded batches.
12. Reconcile counts and field values, then retain the manifest and validation report with the workbook hash.

## Validation Steps

### Preflight validation

- Confirm exactly 103 non-empty `Projects_Core` records are in scope.
- Confirm all `initiativeId` values are unique and match `PRJ-###`.
- Confirm all direct enums are approved.
- Confirm `initiativeName`, owner, and lead are non-empty and within length limits.
- Confirm no transformed narrative exceeds 4,000 characters.
- Confirm all classification values are approved after normalization or explicitly defaulted.
- Confirm dates parse and chronology is valid.
- Confirm every required Initiative field is present in the final payload.
- Confirm no `id` or audit fields are supplied by the workbook.

### Post-import validation

- Compare attempted, succeeded, skipped, and failed counts with the manifest.
- Query by every imported `initiativeId` and confirm uniqueness.
- Compare status, type, stage, scale, ownership, dates, and classification values against the final manifest.
- Confirm dashboard totals and status counts match the imported records.
- Open representative detail records from every status and scale.
- Exercise one permitted edit and one status change separately; confirm status is not changed by update.
- Confirm missing dates remain missing rather than being replaced by import timestamps.
- Confirm audit fields are populated by the import actor and service timestamp.
- Confirm no helper, lookup, removed, or historical rows were imported.

## Rollback Strategy

The current `createInitiative` contract has no documented bulk transaction or delete/undo operation. Therefore rollback must be designed before the first write:

1. Import only into an isolated UAT target that can be reset or cleared through the approved platform administration process.
2. Persist an import manifest containing source hash, `initiativeId`, returned Rayfin `id`, batch number, payload hash, and result status before proceeding to the next batch.
3. Stop immediately on schema, authorization, duplicate, or reconciliation failures.
4. For a failed pilot, use the platform-approved dataset reset or authorized record-removal procedure using the manifest. Do not improvise destructive API calls.
5. If records cannot be removed, mark the run as contaminated, quarantine the target, and create a fresh UAT target rather than silently importing over the records.
6. For a partial run, resume only from manifest-confirmed failures after determining whether the original record exists; do not blindly retry successful rows.
7. Use `updateInitiative` only for approved compensating corrections, never as a substitute for deletion or as a way to alter status history.

A production import should be blocked until an approved reversible operation, isolated target, or platform-level restore path is available. The absence of a delete/transaction contract is a material rollback risk.

## Decision

`Projects_Core` is importable as a controlled UAT backbone after transformation and enrichment. It is not ready for an as-is bulk create. The first implementation should be a dry-run validator and manifest generator, followed by a small pilot using approved UAT defaults and explicit review of all unavailable classifications, narrative fields, and missing dates.
