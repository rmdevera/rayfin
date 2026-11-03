# P&C Workplan Workbook Inventory

## Purpose

Source workbook for the P&C Initiative Portfolio Management application and Power BI reporting.

---

## Projects_Core

Purpose:
Master list of P&C-owned initiatives.

Future Entity:
Initiative

Primary Key:
ProjectID (PRJ-###)

---

## External_Initiatives

Purpose:
Non-P&C initiatives tracked for dependency management.

Future Entity:
External Initiative

Primary Key:
ExternalInitiativeID (EXT-###)

---

## Project_Dependencies

Purpose:
Dependency register.

Future Entity:
Dependency

---

## RAG_Reporting_History

Purpose:
Monthly health reporting.

Future Entity:
Monthly Update

---

## Stages

Purpose:
Planned and actual stage tracking.

Future Entity:
Stage History

Notes:

The Stages worksheet represents lifecycle stage history.

Observed stage values:

- Explore
- Design
- Deliver
- Close

StageNotes currently contain milestone-like information.

Future design will separate:

1. Stage History
2. Milestones

into distinct entities.



---

## Alignment_Categories

Purpose:
Supporting dashboard classifications.

Future Entity:
Initiative Alignment

---

## Outcomes_Metrics

Purpose:
Supporting dashboard metrics.

Future Entity:
Initiative Outcome

---

## Descriptions

Purpose:
Supporting initiative narrative information.

Future Entity:
Initiative

Notes:
Merged into Initiative in the future application because there is one description per initiative.

---

## Projects_AllFields

Purpose:
Consolidated reporting view containing initiative information from multiple worksheets.

Future Entity:
None

Future Usage:
Reporting view only.

Notes:
Does not become a Rayfin table.

---

## New_Project_Form

Purpose:
Workbook data entry form.

Future Entity:
Create Initiative screen.

Notes:
Does not become a database table.

---

## Lookup_ProjectSelector

Purpose:
Excel 

---

## Projects_AllFields

Purpose:
Consolidated reporting dataset combining initiative information from multiple worksheets.

Future Entity:
None

Future Usage:
Reporting view / Power BI dataset.

Notes:
Derived data only. Does not become a Rayfin table.

---

## Validation_Audit

Purpose:
Workbook integrity and validation checking.

Future Entity:
None

Notes:
Operational workbook support only.

---

## Dropdown_Audit

Purpose:
Validation of dropdown values and lookup consistency.

Future Entity:
None

Notes:
Operational workbook support only.

---









---

## Supporting Worksheets

The workbook contains additional worksheets used for:

- Data validation
- Dropdown lists
- Lookup support
- Audit reporting
- Guidance and instructions
- Power BI reporting support

These worksheets are not expected to become Rayfin entities.

---