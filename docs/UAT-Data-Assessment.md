# UAT Data Assessment

## Scope and source of truth

This assessment reviews `PC_Workplan_Dataset.xlsx` against the Rayfin `Initiative` entity and the `createInitiative` and `updateInitiative` contracts. The workbook contains 34 worksheets, including instructions, lookup lists, helper/formula sheets, historical or working tabs, and the canonical `Projects_Core` sheet.

The recommended candidate seed is `Projects_Core`, not a union of every worksheet. `Projects_Core` contains 103 non-empty initiative records and 10 columns. `Projects_AllFields` and the other tabs are supplemental or helper representations and must not be loaded as additional Initiative rows without a deliberate join and deduplication process.

## Spreadsheet columns

### Canonical `Projects_Core` columns

| Spreadsheet column | Purpose | Rayfin relevance |
| --- | --- | --- |
| `ProjectID` | Human-facing initiative ID | Initiative business key |
| `ProjectName` | Initiative name | Initiative name |
| `Status` | Current lifecycle status | Initiative status |
| `Type` | Initiative type | Initiative type |
| `Stage` | Current lifecycle stage | Initiative current stage |
| `ChangeScale` | Relative scale | Initiative change scale |
| `CommissionedDate` | Excel date serial | Optional commissioned date |
| `ClosureDate` | Excel date serial | Optional closure date |
| `PCBusinessOwner` | Accountable business owner | Initiative business owner |
| `PCLead` | Delivery lead | Initiative lead |

### Relevant supplemental columns

The workbook also contains related fields in `Projects_AllFields`, `Descriptions`, and `Alignment_Categories`: `Category1`, `Category2`, `Theme`, `ServiceCatalogueAlignment`, `InitiativeDescription`, `ProblemOpportunity`, `ChangeDescription`, `PeopleOutcome1`, `PeopleOutcome2`, and several workstream, governance, priority, dependency, milestone, and role columns. These are not a second canonical Initiative table. They require joining by `ProjectID` and resolving conflicting or multi-valued fields.

Lookup tabs contain the workbook's intended values for status, stage, scale, service category, category, theme, people outcome, and type. Instruction, audit, removed, working, and selector tabs are not seed records.

## Field Mapping

| Spreadsheet column | Initiative field | Importability assessment |
| --- | --- | --- |
| `ProjectID` | `initiativeId` | **Direct map after trim and format check.** All 103 canonical IDs are populated, unique, and match `PRJ-###`. |
| `ProjectName` | `initiativeName` | **Direct map after trim.** Check spelling, whitespace, and the 200-character limit. |
| `Status` | `status` | **Direct map in `Projects_Core`.** The 103 values are already `Backlog`, `Active`, `On-hold`, `Cancelled`, or `Completed`. Other workbook tabs contain non-contract values such as `WIP`, `Planning`, `Delivery`, and `Discovery`; those require a status mapping and must not be imported directly. |
| `Type` | `type` | **Direct map in `Projects_Core`.** Values are `Change Initiative` or `Service Uplift`. |
| `Stage` | `currentStage` | **Direct map in `Projects_Core`.** Values are `Explore`, `Design`, `Deliver`, or `Closure`. Other tabs use variants such as `Implementation`, `Commissioning`, `In progress`, and `To start`; those require a governed mapping. |
| `ChangeScale` | `changeScale` | **Direct map in `Projects_Core`.** Values are `Small`, `Medium`, or `Large`. |
| `CommissionedDate` | `commissionedDate` | **Transformation required.** Convert Excel serial numbers to ISO dates or valid date strings. Preserve blanks because the field is optional. Validate chronology. |
| `ClosureDate` | `closureDate` | **Transformation required.** Convert Excel serial numbers to ISO dates or valid date strings. Preserve blanks for open initiatives and validate chronology. |
| `PCBusinessOwner` | `businessOwner` | **Direct map after trim.** All 103 canonical rows have a value. Multi-person values in supplemental tabs require an ownership decision because the Initiative field is one text field. |
| `PCLead` | `lead` | **Direct map after trim.** All 103 canonical rows have a value. Multi-person or team values require normalization if taken from supplemental tabs. |
| `ServiceCatalogueAlignment` | `serviceCategory` | **Transformation required.** Join from supplemental data, normalize to one of the seven approved service categories, and reject blanks/unapproved values. It is absent from `Projects_Core`. |
| `Category1` | `pcCategory` | **Transformation required.** Join from supplemental data, trim and normalize to an approved `pcCategory`. It is absent from `Projects_Core`; `Category2` has no separate Initiative target. |
| `Theme` | `theme` | **Transformation required.** Join from supplemental data and normalize punctuation/casing variants such as `and` versus `&`. It is absent from `Projects_Core`. |
| `PeopleOutcome1` / `PeopleOutcome2` | `peopleOutcome` | **Transformation required.** Choose or combine the source outcomes into the single Rayfin field, then normalize to an approved value. The two source columns are multi-valued input, not a direct one-to-one map. |
| `InitiativeDescription` | `description` | **Direct map after joining by `ProjectID`, subject to enrichment and the 4,000-character limit.** Absent from `Projects_Core`. |
| `ProblemOpportunity` | `problemOpportunity` | **Direct map after joining by `ProjectID`, subject to blanks and the 4,000-character limit.** Absent from `Projects_Core`. |
| `ChangeDescription` | `changeDescription` | **Direct map after joining by `ProjectID`, subject to blanks and the 4,000-character limit.** Absent from `Projects_Core`. |
| Benefits columns | `expectedBenefits` | **No reliable direct target.** The workbook has people-outcome and metric-related fields, but no canonical `expectedBenefits` column. A governed transformation or manual enrichment is required. |
| `Workstream`, `Grouping`, `Governance`, `Portfolio`, priorities, flags, milestones, dependencies, other roles | None in Initiative | **No target field** in the current Initiative create/update contract. Keep for future entities or reporting only. |
| Excel row number / workbook metadata | `id`, audit fields | **No source target.** `id`, `createdAt`, `updatedAt`, `createdBy`, and `updatedBy` must be generated or assigned by the Rayfin service. |

## Importability Assessment

The `createInitiative` contract requires all Initiative business fields, including the four classifications and the description/benefit text fields. `updateInitiative` accepts a partial version of that shape but still delegates classification values to the same approved-value normalization. Blank classifications are rejected by the backend rather than silently accepted.

The canonical rows therefore have this status:

- **Direct map:** ID, name, status, type, stage, scale, business owner, and lead.
- **Transformation required:** commissioned and closure dates, all four classifications, descriptions from supplemental sheets, and any benefits derivation.
- **No target field:** workbook metadata, flags, governance, portfolio, workstream/grouping, dependency summaries, and other columns not represented by Initiative.

The spreadsheet cannot be imported into the current Initiative contract as-is. It can become an import source after enrichment, date conversion, classification normalization, and audit-field generation.

## Data quality findings

### Duplicate Initiative IDs

- `Projects_Core`: **0 duplicates** across 103 non-empty records; all 103 IDs are unique.
- The workbook repeats IDs in lookup, selector, working, and supplemental tabs by design. Those are not additional seed records and must not be unioned with `Projects_Core`.
- The `Removed` and historical/working tabs must be excluded from the canonical seed unless a specific reconciliation is approved.

### Missing classifications

All 103 `Projects_Core` rows lack `serviceCategory`, `pcCategory`, `theme`, and `peopleOutcome` because those columns are not present in the sheet. Supplemental coverage is incomplete and is stored in separate, differently shaped columns:

- Service alignment: 95 of 100 `Projects_AllFields` rows populated.
- Category 1: 91 of 100 populated.
- Theme: 89 of 100 populated.
- People outcome 1: 64 of 100 populated.
- People outcome 2: 1 of 100 populated.

These supplemental values do not cover all 103 core rows and require joins and approved-value normalization.

### Missing ownership fields

- `Projects_Core`: 0 missing business owners and 0 missing leads.
- Supplemental tabs contain team, multi-person, blank, and inconsistent ownership strings. Do not overwrite the complete core ownership values without reconciliation.

### Missing dates

- `CommissionedDate`: 52 of 103 missing.
- `ClosureDate`: 53 of 103 missing.
- Dates that are present are Excel serial numbers and require conversion. Missing dates are allowed by the Initiative entity, but closure dates should be reviewed against status and stage.

### Validation issues

- Core enum values are valid and provide complete status/type/stage/scale coverage.
- Supplemental tabs contain non-canonical status and stage values, including `WIP`, `Planning`, `Delivery`, `Discovery`, `Implementation`, `Commissioning`, and `In progress`.
- Classification strings contain spelling, punctuation, casing, and naming variants. Examples include `Clear, Connected and effective P&C Services`, `Enable an Positive Workplace`, and source category typos. The backend only has a small set of explicit known variants, so workbook normalization must be performed before import.
- Some source cells contain non-breaking spaces, trailing spaces, HTML entities, typographical apostrophes, and spelling errors in names or descriptions.
- Several dates are represented as serial values, while other workbook tabs use text such as years or date ranges. These require separate parsing rules.
- The workbook contains formulas, helper sheets, lookup sheets, and preformatted blank rows. An importer must use values from the approved canonical source range rather than scanning every non-empty cell in the file.

## Recommended UAT Dataset

### Records suitable for immediate UAT

- **103 `Projects_Core` records** are suitable for list, detail, status-history, status-change, dashboard-count, and filtering UAT after the eight direct fields are mapped and dates are converted.
- The core dataset covers all five supported statuses, all four lifecycle stages, both types, and all three scales.
- No core record should be treated as immediately ready for full create/update contract UAT until the missing classifications and text fields are supplied.

### Records requiring cleansing

- All 103 canonical records require classification and description/benefit enrichment for full Initiative creation.
- The 52 records without commissioned dates and 53 without closure dates require a business decision, although blank optional dates are technically valid.
- Any row enriched from supplemental tabs requires a `ProjectID` join, field-level conflict review, classification normalization, and multi-valued owner/outcome handling.
- Records using supplemental status/stage values require explicit mapping before use.

### Records that should be excluded

Exclude instruction text, lookup rows, audit rows, selector rows, formula/helper rows, `Removed`, and working/history tabs from the seed. Do not import `Projects_AllFields` as a second set of Initiatives, because it has a different row count and would create duplicate or conflicting representations.

No `Projects_Core` row is recommended for permanent exclusion solely because of its ID, status, type, stage, scale, or ownership values; those fields are structurally usable after transformation.

## UAT Coverage

| Coverage area | Supplied? | Evidence / qualification |
| --- | --- | --- |
| Backlog | Yes | 50 core records |
| Active | Yes | 39 core records |
| On Hold | Yes | 4 core records (`On-hold`) |
| Completed | Yes | 6 core records |
| Small | Yes | 72 core records |
| Medium | Yes | 6 core records |
| Large | Yes | 25 core records |
| Multiple owners | Partial | Core has separate business-owner and lead roles for every row; supplemental data includes multi-person strings, but there is no normalized multi-owner Initiative field. |
| Multiple categories | Partial | Supplemental data has `Category1` and `Category2`, but the Initiative contract has one `pcCategory` field and the core sheet has no category columns. |

The core status counts also include 4 Cancelled records, which are useful for negative/status filtering UAT even though Cancelled was not in the requested coverage list.

## Recommendation

**No, not as-is.** The workbook should not become the primary UAT seed dataset without preparation because the canonical sheet omits all four required classifications and all description/benefit fields required by the current create contract.

**Yes, as a controlled source after cleansing and enrichment.** Use `Projects_Core` as the authoritative 103-row backbone for list, detail, dashboard, status, and history UAT. Join only the required supplemental fields by `ProjectID`, normalize dates and approved values, manually resolve missing classifications and expected benefits, generate audit fields through the Rayfin service, and retain a documented exclusion list for helper and historical tabs. This produces a representative UAT seed without conflating workbook reporting structures with the Initiative entity.
