# Projects_Core Pilot Import Report

- Mode: **dry-run**
- Pilot mode: **uat**
- Source: `PC_Workplan_Dataset.xlsx`
- Scope: 10 selected `Projects_Core` records mapped to the UAT-only range PRJ-900 to PRJ-999
- Records processed: **10**
- Records valid: **10**
- Records rejected: **0**
- Records created: **0**
- Records skipped as existing: **0**
- Existing active records skipped: **0**
- Existing archived records skipped: **0**
- changeDescription placeholder warnings: **3**
- expectedBenefits placeholder warnings: **10**

## Source to UAT Identifier Mapping

| Source ID | UAT ID | Status | UAT name |
| --- | --- | --- | --- |
| PRJ-001 | PRJ-910 | Active | [UAT] Sexual Harrassment Elimination Response |
| PRJ-003 | PRJ-911 | Backlog | [UAT] HRQMS - Phase 2 |
| PRJ-005 | PRJ-912 | Backlog | [UAT] End2End |
| PRJ-012 | PRJ-913 | Active | [UAT] People Plan Refresh |
| PRJ-014 | PRJ-914 | Completed | [UAT] Functional Planning |
| PRJ-015 | PRJ-915 | Active | [UAT] B22 Closure |
| PRJ-017 | PRJ-916 | Completed | [UAT] New Code of Conduct |
| PRJ-032 | PRJ-917 | Cancelled | [UAT] Kōrero Whakawhanke P2 |
| PRJ-070 | PRJ-918 | On-hold | [UAT] Learning Approach |
| PRJ-091 | PRJ-919 | On-hold | [UAT] Staff Awards & Recognition System |

## Validation Failures

- None

### changeDescription Placeholder Warnings

- PRJ-012: Legacy Projects_Core record imported for UAT. Expected Change to be Delivered was not available in the source data and requires business review.
- PRJ-014: Legacy Projects_Core record imported for UAT. Expected Change to be Delivered was not available in the source data and requires business review.
- PRJ-015: Legacy Projects_Core record imported for UAT. Expected Change to be Delivered was not available in the source data and requires business review.


### Expected Benefits Placeholder Warnings

- PRJ-910 | [UAT] Sexual Harrassment Elimination Response
- PRJ-911 | [UAT] HRQMS - Phase 2
- PRJ-912 | [UAT] End2End
- PRJ-913 | [UAT] People Plan Refresh
- PRJ-914 | [UAT] Functional Planning
- PRJ-915 | [UAT] B22 Closure
- PRJ-916 | [UAT] New Code of Conduct
- PRJ-917 | [UAT] Kōrero Whakawhanke P2
- PRJ-918 | [UAT] Learning Approach
- PRJ-919 | [UAT] Staff Awards & Recognition System


### Mapping Warnings

- PRJ-001: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-003: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-005: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-012: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-014: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-015: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-017: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-032: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-070: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-091: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.


### Classification Warnings

- None


### Date and Lifecycle Warnings

- PRJ-001: Active record has a ClosureDate.
- PRJ-003: CommissionedDate is blank.
- PRJ-003: ClosureDate is blank.
- PRJ-005: CommissionedDate is blank.
- PRJ-005: ClosureDate is blank.
- PRJ-012: Active record has a ClosureDate.
- PRJ-015: Active record has a ClosureDate.
- PRJ-070: On-hold record has a ClosureDate.
- PRJ-091: On-hold record has a ClosureDate.


## Reconciliation Checks

- Confirm each valid `initiativeId` exists exactly once after import.
- Compare the final payload in the manifest with the Initiative projection for name, status, type, stage, scale, classifications, owners, leads, narratives, and dates.
- Confirm audit fields were assigned by Rayfin to the authenticated import identity.
- Confirm dashboard total and status counts equal the reconciled records.

### Import Reconciliation

| initiativeId | status | action |
| --- | --- | --- |
| None | Not queried in dry-run | validation-only |

## Rollback

This importer does not issue delete operations. For a failed pilot, use the approved UAT dataset reset/removal procedure with the manifest IDs, or discard the isolated UAT target and create a fresh one. Do not retry successful rows blindly.
