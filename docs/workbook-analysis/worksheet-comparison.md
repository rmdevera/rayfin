# Worksheet Inventory Reconciliation

Compared the worksheet names in `PC_Workplan_Dataset.xlsx` with
`worksheet-inventory.md`.

## Summary

- Workbook worksheets: 34
- Inventory worksheet entries: 11 (excluding the document-level `Purpose` heading)
- Operational schema CSVs present: 9
- Missing inventory entries: 25
- Obsolete inventory entry: 1
- Additional operational schema CSVs required: none


## Milestones Mapping Status

The workbook does not contain a worksheet named Milestones.

A milestones-schema.csv file exists in workbook-analysis based on an earlier architectural assumption.

Action:
Review worksheet "Stages" to determine whether milestone tracking has been replaced by stage tracking or whether milestone functionality is embedded within Stages.

Status:
Pending validation.


## Missing From Inventory

These worksheet tabs exist in the workbook but are absent from the inventory:

| Worksheet | Classification | Schema action |
| --- | --- | --- |
| Instructions | Documentation/help | Reporting/reference only; no schema |
| Stages | Operational stage history | Schema already exists: `stages-schema.csv` |
| RAG_Guidance | RAG reference guidance | Reporting/reference only; no schema |
| Lookup_Status | Controlled lookup | No schema; migrate values to validation/configuration |
| Lookup_Stage | Controlled lookup | No schema; migrate values to validation/configuration |
| Lookup_ChangeScale | Controlled lookup | No schema; migrate values to validation/configuration |
| Lookup_ServiceCategoryAlignment | Controlled lookup | No schema; migrate values to validation/configuration |
| Lookup_ServiceAlignment | Controlled lookup | No schema; migrate values to validation/configuration |
| Lookup_MilestoneName | Controlled lookup | No schema; migrate values to validation/configuration |
| Lookup_PeopleOutcome | Controlled lookup | No schema; migrate values to validation/configuration |
| Lookup_Category1 | Controlled lookup | No schema; migrate values to validation/configuration |
| Lookup_Theme | Controlled lookup | No schema; migrate values to validation/configuration |
| Lookup_RAG | Controlled lookup | No schema; migrate values to validation/configuration |
| Lookup_DependencyType | Controlled lookup | No schema; migrate values to validation/configuration |
| Lookup_DependencyCriticality | Controlled lookup | No schema; migrate values to validation/configuration |
| Validation_Audit | Workbook QA output | Reporting/audit only; no schema |
| Lookup_Type | Controlled lookup | No schema; migrate values to validation/configuration |
| Lookup_ProjectID | Controlled lookup | No schema; generated from Initiative records |
| Dropdown_Audit | Workbook QA output | Reporting/audit only; no schema |
| Removed | Historical archive | Obsolete/archive only; no schema |
| Sharn Workings | Temporary analysis/workings | Obsolete/workings only; no schema |
| Sharn Notes | Temporary notes | Obsolete/workings only; no schema |
| Lookup_InitiativeType | Controlled lookup | No schema; migrate values to validation/configuration |
| Lookup_ProjectSelector | Controlled lookup | No schema; generated from Initiative records |
| Lookup_AllInitiativeSelector | Controlled lookup | No schema; generated from Initiative and ExternalInitiative records |

The count above is 25 rows because `Stages` and all supporting tabs are listed
individually; the inventory file also contains the truncated
`Lookup_Project_Selector` heading, which is not an exact workbook name. Treat it
as an incomplete reference to `Lookup_ProjectSelector`, not as a separate
workbook worksheet.

## Obsolete Inventory Entries

| Inventory entry | Reason |
| --- | --- |
| Milestones | No worksheet named `Milestones` exists in the workbook. The current workbook tab is `Stages`. The existing `milestones-schema.csv` therefore has no matching worksheet source and should be reviewed as legacy mapping. |

## Operational Schema Coverage

These workbook tabs represent persisted or migrated application data and have
schema files already:

| Worksheet | Schema file | Future entity |
| --- | --- | --- |
| Projects_Core | `projects-core-schema.csv` | Initiative |
| External_Initiatives | `external-initiatives-schema.csv` | ExternalInitiative |
| Project_Dependencies | `dependencies-schema.csv` | Dependency |
| Descriptions | `descriptions-schema.csv` | Initiative |
| Stages | `stages-schema.csv` | InitiativeStage |
| RAG_Reporting_History | `rag-reporting-history-schema.csv` | MonthlyUpdate |
| Alignment_Categories | `alignment-categories-schema.csv` | InitiativeAlignment |
| Outcomes_Metrics | `outcomes_metrics-schema.csv` | InitiativeOutcome |

`Projects_AllFields` is intentionally excluded from entity schemas because it
is a consolidated reporting view. `Milestones` remains a legacy schema file,
but it does not correspond to an actual worksheet in this workbook. Decide
whether to rename/reconcile it with `Stages` before implementation.

## Reporting-Only and Non-Entity Worksheets

The following tabs should not become Rayfin tables:

- `Instructions`: workbook user guide.
- `New_Project_Form`: data-entry form; becomes an application screen.
- `RAG_Guidance`: explanatory RAG guidance; becomes application help/configuration.
- `Projects_AllFields`: consolidated reporting view for Power BI.
- `Validation_Audit`: workbook validation output.
- `Dropdown_Audit`: workbook dropdown-validation output.
- `Lookup_*`: controlled values or generated selectors; replace with enum fields,
  configuration, or live entity queries.
- `Removed`: historical workbook archive.
- `Sharn Workings` and `Sharn Notes`: temporary analysis and notes.

## Recommended Inventory Corrections

1. Replace the incomplete `Lookup_Project_Selector` section with the exact
   `Lookup_ProjectSelector` and `Lookup_AllInitiativeSelector` names.
2. Add `Stages` and the supporting/reference tabs to the inventory with the
   classifications above.
3. Remove or mark `Milestones` as legacy because it is not a current worksheet.
4. Keep `milestones-schema.csv` only if milestone data is expected to be
   reintroduced; otherwise reconcile it with the current `Stages` model.