# Projects_Core Import Readiness Review

## Executive Assessment

`Projects_Core` is suitable as the authoritative backbone for a controlled UAT import, but it is not ready for direct bulk creation through the current `createInitiative` contract.

The documented source contains 103 canonical records and 10 columns. Eight core fields can be mapped directly after trimming and validation, and the two date fields require Excel-date conversion. The current Initiative create input requires additional classifications and narrative fields that are not present in `Projects_Core`. Those values must come from reviewed supplemental joins, an approved UAT default policy, or explicit enrichment before any write occurs.

**Recommendation: B. Pilot import.** Implement a dry-run validator and manifest first, then import a small representative pilot into an isolated UAT target. Do not start with a 103-record bulk write.

## Import Readiness Assessment

### Blocking Issues

1. **The canonical sheet is incomplete for `createInitiative`.** `serviceCategory`, `pcCategory`, `theme`, `peopleOutcome`, `description`, `problemOpportunity`, `changeDescription`, and `expectedBenefits` are absent from `Projects_Core`.
2. **Supplemental coverage is incomplete and requires joins.** The relevant fields are distributed across `Projects_AllFields`, `Descriptions`, and `Alignment_Categories`; they must be joined by `ProjectID`, with duplicate and conflicting matches reported.
3. **`expectedBenefits` has no reliable canonical source.** It requires reviewed manual enrichment or an explicitly marked UAT placeholder. It must not be silently derived from `PeopleOutcome`.
4. **Classification values are governed by application allowlists.** Blank or unapproved values are rejected. Source variants such as punctuation, casing, spelling, and `and` versus `&` require deterministic normalization and review.
5. **Dates are source-format dependent.** Excel serial dates must be converted using the workbook date system. Invalid text, date ranges, and reversed date order must be rejected or manually resolved.
6. **Rollback is not transactional.** The Initiative entity exposes create/read/update but no documented delete or bulk rollback operation. A pilot must run only in an isolated/resettable UAT target, with returned Rayfin IDs recorded in a manifest.
7. **No production importer exists.** `scripts/seed-uat-initiatives.mjs` is a five-record, hard-coded UAT seed helper. It is not a suitable Projects_Core importer because it has no workbook extraction, enrichment, dry-run, batch manifest, or full reconciliation flow.

### Recommended Pre-Import Fixes

- Freeze the workbook version and record its hash, sheet name, extraction timestamp, and workbook date system.
- Implement a dry-run parser/validator that reads only the canonical `Projects_Core` data range and rejects helper, lookup, working, historical, and removed rows.
- Define the supplemental join contract: exact `ProjectID` key, duplicate handling, conflict handling, and missing-join reporting.
- Obtain business approval for classification defaults and narrative placeholders before the first write.
- Add deterministic normalization for whitespace, non-breaking spaces, HTML entities, punctuation, casing, and known source variants; preserve the original value and transformation decision in the manifest.
- Generate a durable manifest before writing, including source row, final payload hash, default flags, warnings, and result status.
- Confirm the authenticated import actor has Portfolio Administrator create permission and use a dedicated UAT import identity where possible.
- Establish an approved reset/removal procedure for the target before importing any records.
- Add importer tests for dates, duplicate IDs, missing enrichment, invalid classifications, text limits, idempotent reruns, and partial batch failure.

### Assumptions in the Existing Import Plan

- The documented count of 103 non-empty `Projects_Core` records is accurate for the frozen workbook; it has not been independently re-extracted by an importer in this repository.
- `ProjectID` is the canonical business key, is unique within `Projects_Core`, and follows `PRJ-###`.
- The supplemental sheets use the same `ProjectID` namespace and can be joined without requiring fuzzy matching.
- A single approved value can be selected for `peopleOutcome` when the source has `PeopleOutcome1` and `PeopleOutcome2`.
- `Category1` is the governed source for the single `pcCategory` target; `Category2` is intentionally not imported.
- Provisional defaults are acceptable for UAT only and will be visibly recorded as defaults rather than treated as business truth.
- Missing optional dates may remain missing. Completed or Cancelled records without closure dates still require explicit UAT-owner acceptance.
- Rayfin-generated audit fields represent import time and import actor, not historical workbook authorship.
- `Projects_Core` is a current snapshot, so no StatusHistory or StageHistory rows will be fabricated from it.

## Field Mapping Verification

### Canonical `Projects_Core` Fields

| Source Field | Target Field | Required | Transformation | Notes |
| --- | --- | --- | --- | --- |
| `ProjectID` | `initiativeId` | Yes | Trim whitespace; validate `^PRJ-\d{3}$`; enforce uniqueness against the target and within the source | Do not generate IDs or silently renumber records. The target field is unique and max 20 characters. |
| `ProjectName` | `initiativeName` | Yes | Trim and collapse repeated whitespace; preserve meaningful spelling and macrons; enforce max 200 characters | Reject blank or over-length values. Record any manual correction separately. |
| `Status` | `status` | Yes | Trim and normalize only approved exact values | Allowed values are `Backlog`, `Active`, `On-hold`, `Cancelled`, `Completed`. Do not import working-tab values such as `WIP` or `Planning`. |
| `Type` | `type` | Yes | Trim and normalize to an approved enum | Allowed values are `Change Initiative` and `Service Uplift`. |
| `Stage` | `currentStage` | Yes | Trim and normalize to an approved enum | Allowed values are `Explore`, `Design`, `Deliver`, `Closure`. Values such as `Implementation` or `Commissioning` require an approved mapping and must not be guessed. |
| `ChangeScale` | `changeScale` | Yes | Trim and normalize to an approved enum | Allowed values are `Small`, `Medium`, `Large`. |
| `CommissionedDate` | `commissionedDate` | No | Convert Excel 1900-system serials using the workbook date system to an ISO date; omit blanks | Reject invalid text and preserve missing values. Validate against `closureDate`. |
| `ClosureDate` | `closureDate` | No | Convert Excel serials to an ISO date; omit blanks | Reject a value earlier than `commissionedDate`. Flag missing dates on Completed/Cancelled records. |
| `PCBusinessOwner` | `businessOwner` | Yes | Trim and collapse whitespace; enforce max 200 characters | Core values are preferred over supplemental ownership strings. The target is one text field, not a multi-owner relationship. |
| `PCLead` | `lead` | Yes | Trim and collapse whitespace; enforce max 200 characters | Core values are preferred over supplemental ownership strings. Reject blank or over-length values. |

### Required Enrichment Not Present in `Projects_Core`

| Source / decision | Target Field | Required | Transformation | Notes |
| --- | --- | --- | --- | --- |
| Supplemental `ServiceCatalogueAlignment` | `serviceCategory` | Yes | Join by `ProjectID`; normalize to the seven approved service categories | Missing or ambiguous joins require review or the approved UAT default `Enable People Management`. |
| Supplemental `Category1` | `pcCategory` | Yes | Join by `ProjectID`; normalize to the approved P&C category list | `Category2` has no separate Initiative target. The approved UAT fallback is `Miscellaneous`. |
| Supplemental `Theme` | `theme` | Yes | Join by `ProjectID`; normalize punctuation/casing and known variants | Missing or ambiguous joins require review or the approved UAT default `Clear, Connected & Effective Services`. |
| Supplemental `PeopleOutcome1` / `PeopleOutcome2` | `peopleOutcome` | Yes | Select one governed outcome; normalize to the approved list | Do not concatenate two values into a field unless business-approved. The approved UAT fallback is `Improved Workforce Capability`. |
| Supplemental `InitiativeDescription` | `description` | Contract input | Join by `ProjectID`; trim and enforce max 4,000 characters | Source documentation describes this as initiative scope/intended purpose. Missing values require enrichment or a marked placeholder. |
| Supplemental `ProblemOpportunity` | `problemOpportunity` | Contract input | Join by `ProjectID`; trim and enforce max 4,000 characters | Blank values need explicit review because the entity field is non-optional. |
| Supplemental `ChangeDescription` | `changeDescription` | Contract input | Join by `ProjectID`; trim and enforce max 4,000 characters | Keep distinct from `description`; do not merge the two fields. |
| Reviewed manual/UAT enrichment | `expectedBenefits` | Contract input | Trim and enforce max 4,000 characters | No reliable canonical source exists. Do not infer benefits from outcomes without approval. |

Workbook metadata, row numbers, governance, portfolio, workstream/grouping, priority flags, dependency summaries, milestone summaries, and additional role columns have no current Initiative target and must remain outside the create payload.

## Validation Risk Assessment

### Identifier and Required Fields

- The backend requires `initiativeId` when creating and validates the exact `PRJ-###` pattern. Trim before validation; a valid-looking ID with surrounding whitespace must be canonicalized before uniqueness checks.
- The entity and `InitiativeCreateInput` require all Initiative business fields. The explicit `validateInitiativeInput` routine checks `initiativeName`, status, type, stage, scale, and classifications, but the importer must independently validate business owner, lead, and all narrative fields before calling the function.
- IDs must be unique both within the 103-row source and against existing Initiative records. Existing records make a rerun a skip or reconciliation case, not a second create attempt.

### Classifications and Enums

- `status`, `type`, `currentStage`, and `changeScale` are exact enums. Any source value outside the approved lists is a blocking row error.
- `serviceCategory`, `pcCategory`, `theme`, and `peopleOutcome` are required strings normalized against fixed approved arrays. Blank, ambiguous, or unapproved values are blocking errors unless an approved UAT default is explicitly applied and recorded.
- Supplemental working tabs contain values such as `WIP`, `Planning`, `Delivery`, `Discovery`, `Implementation`, and `Commissioning`. These are not valid direct values for the current Initiative contract.

### Dates

- Blank `commissionedDate` and `closureDate` are structurally allowed.
- Numeric Excel dates must be converted before API submission; do not pass serial numbers as date strings.
- Reject invalid text, ranges, year-only values, and reversed chronology.
- Flag Completed/Cancelled rows without closure dates and open rows with closure dates for business review. Do not infer dates from status, stage, row order, or import time.

### Likely Failure Groups

Based on the documented workbook assessment, likely failure or review groups are:

- All 103 rows until required classifications and narrative fields are supplied.
- Rows without supplemental matches for service category, P&C category, theme, or people outcome.
- Rows with multiple outcomes or conflicting supplemental values.
- Rows with missing `expectedBenefits`.
- The 52 documented rows without commissioned dates and 53 without closure dates, where date coverage is needed for UAT or lifecycle review.
- Any row whose supplemental text exceeds 200 characters for short fields or 4,000 characters for narratives.
- Any duplicate ID introduced by joining or by a prior partial import.

## Import Strategy

### Recommendation: B. Pilot Import

Use a **10-record pilot** after dry-run approval. Ten records are large enough to exercise enrichment, joins, and reconciliation while remaining manually inspectable. Select records to cover:

- every status, including at least one Cancelled and one Completed record;
- both types;
- all stages and scales where available;
- at least one missing commissioned date;
- at least one missing closure date;
- at least one record using each approved/defaulted classification path;
- at least one record with supplemental narrative enrichment.

If the source cannot provide a 10-record set satisfying those dimensions, choose a smaller pilot only with an explicit coverage-gap note. Do not proceed directly to all 103 records.

### Pilot Validation Gates

1. Dry-run produces zero unapproved blocking errors for the selected rows.
2. Every payload contains the complete create contract and no service-generated fields.
3. Every default, placeholder, normalization, and manual correction is present in the manifest.
4. Identifier preflight confirms no collision with existing Initiative records.
5. The authenticated actor is authorized to create Initiatives in the target UAT workspace.
6. Pilot creates return an `id` and `initiativeId` for every attempted success.
7. Reconciliation confirms source-to-target values for every field in the final manifest.
8. Dashboard, detail, status history, edit, and status-change checks pass before expanding the import.

## Reconciliation Strategy

### Expected Counts

- Source scope: 103 canonical `Projects_Core` records, subject to revalidation against the frozen workbook.
- Pilot scope: 10 approved records, or an explicitly documented alternate count.
- Target count after full import: existing baseline plus the number of successfully created, non-skipped source IDs.
- The importer must report attempted, created, skipped-existing, rejected, failed, defaulted, and manually reviewed counts separately.

### Verification Queries

After each batch, query Initiative records by the manifest's `initiativeId` values using an explicit projection. Verify:

- every expected ID exists exactly once;
- returned IDs and Initiative IDs match the manifest;
- name, status, type, stage, scale, owners, leads, dates, classifications, and narrative fields match the final payload;
- missing dates remain missing;
- no source-only or audit fields were submitted;
- `createdAt`, `updatedAt`, `createdBy`, and `updatedBy` were assigned by Rayfin.

Retain the query result with the workbook hash, payload hash, batch number, and import timestamp.

### Dashboard and Workflow Checks

- Total Initiative count equals the reconciled target count.
- Recent Workplans includes representative pilot records with the expected current status.
- Metric totals, active/planned/on-hold/completed counts, completion rate, status distribution, pipeline, scale breakdown, and data-quality signals match the imported snapshot.
- Open representative records from every status and at least every pilot scale/type; confirm Detail shows all mapped fields.
- Exercise one permitted edit without changing status and one permitted status change with a StatusHistory row.
- Confirm imported records have audit identities from the import actor and no fabricated historical StatusHistory.

### Status Distribution

The documented core assessment reports: Backlog 50, Active 39, On-hold 4, Completed 6, and 4 Cancelled records, totalling 103. Treat these as expected values only after re-extracting and validating the frozen workbook. Reconcile both the five-status total and the per-status counts; do not rely only on the dashboard's displayed aggregate.

## Technical Implementation Plan

### 1. Script Changes Required

Create a dedicated importer rather than expanding the five-record seed script in place. The importer should:

- read `Projects_Core` from a pinned workbook path and validate the header contract;
- preserve raw rows and source coordinates;
- join only approved supplemental sheets by exact `ProjectID`;
- normalize text, classifications, dates, and known variants;
- support `--dry-run`, `--pilot N` or an explicit ID list, and a full-import mode;
- emit a machine-readable manifest and human-readable validation report;
- check existing IDs before create and remain idempotent on rerun;
- call the existing `createInitiative` function with bounded sequential or rate-limited batches;
- never submit `id`, audit fields, or status-history fields;
- persist returned Rayfin IDs and per-row response/error details immediately;
- stop on unexpected responses or systemic authorization/schema failures;
- reconcile each successful row before proceeding to the next batch.

The existing `seed-uat-initiatives.mjs` can remain as a small workflow smoke test. It should not be used as the production-shaped Projects_Core importer.

### 2. Deployment Changes Required

- No entity, schema, function contract, frontend, or Initiative ID generation change is required for the planned data-only import.
- The existing deployed `createInitiative` function and authorization configuration must be available in the target UAT workspace.
- If the importer runs locally, no static app deployment is required for data creation; only the importer dependencies/configuration need to be installed and supplied.
- If the importer is packaged as a deployable service, add its runtime, secret handling, and operational logging separately; do not put workbook data or access tokens in the repository.
- Deploy backend changes only if importer-supporting functions or validation changes are intentionally added. Validate the deployed function before pilot execution.

### 3. Rollback Approach

- Import only into an isolated UAT target with an approved reset or removal procedure.
- Record source hash, target workspace, batch, `initiativeId`, returned Rayfin `id`, payload hash, and result before the next write.
- Stop on the first systemic failure and quarantine partial results.
- For a failed pilot, use the platform-approved reset/removal process from the manifest. Do not invent delete calls against the Initiative API.
- If reset/removal is unavailable, do not proceed to full import; use a fresh UAT target for the next run.
- Resume only from manifest-confirmed failures after checking whether a record already exists. Never blindly retry all rows.

### 4. Import Execution Steps

1. Confirm isolated UAT target, import actor, reset procedure, and workbook version.
2. Hash and freeze the workbook; confirm the workbook date system.
3. Extract exactly the `Projects_Core` header and 103 expected records, then stop if the count or header differs.
4. Run direct-field validation for IDs, names, owners, leads, enums, lengths, duplicates, and dates.
5. Join supplemental classifications and narrative data; produce missing, duplicate, conflict, default, and placeholder reports.
6. Obtain business approval for all defaults, placeholders, and unresolved date/state warnings.
7. Run the dry-run validator and review the manifest; no blocking rows may remain in the pilot set.
8. Run the 10-record pilot with bounded writes and immediate reconciliation.
9. Execute dashboard and representative workflow checks; record the results.
10. Approve expansion, then import remaining validated records in bounded batches.
11. Reconcile full counts, IDs, field values, dates, status distribution, dashboards, and audit fields.
12. Archive the workbook hash, manifest, reports, approvals, logs, and reconciliation output.

## Decision

The system is **not ready for an as-is Projects_Core bulk import**. It is ready to support a controlled pilot once the importer supplies the missing required fields, validates every transformed value, and establishes an approved rollback path. The first implementation milestone should be the dry-run validator and manifest generator, followed by the 10-record pilot.