# Projects_Core Pilot Import Report

- Mode: **dry-run**
- Source: `PC_Workplan_Dataset.xlsx`
- Scope: first 10 populated `Projects_Core` records
- Records processed: **10**
- Records valid: **10**
- Records rejected: **0**
- Records created: **0**
- Records skipped as existing: **0**
- changeDescription placeholder warnings: **3**

## Validation Failures

- None

### changeDescription Placeholder Warnings

- PRJ-012: Legacy Projects_Core record imported for UAT. Expected Change to be Delivered was not available in the source data and requires business review.
- PRJ-014: Legacy Projects_Core record imported for UAT. Expected Change to be Delivered was not available in the source data and requires business review.
- PRJ-015: Legacy Projects_Core record imported for UAT. Expected Change to be Delivered was not available in the source data and requires business review.


### Mapping Warnings

- PRJ-001: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-002: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-005: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-006: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-011: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-012: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-013: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-014: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-015: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.
- PRJ-016: expectedBenefits uses the explicit UAT placeholder and requires business confirmation.


### Classification Warnings

- None


### Date and Lifecycle Warnings

- PRJ-001: Active record has a ClosureDate.
- PRJ-002: Active record has a ClosureDate.
- PRJ-005: CommissionedDate is blank.
- PRJ-005: ClosureDate is blank.
- PRJ-006: Active record has a ClosureDate.
- PRJ-011: Active record has a ClosureDate.
- PRJ-012: Active record has a ClosureDate.
- PRJ-013: Active record has a ClosureDate.
- PRJ-015: Active record has a ClosureDate.
- PRJ-016: Active record has a ClosureDate.


## Reconciliation Checks

- Confirm each valid `initiativeId` exists exactly once after import.
- Compare the final payload in the manifest with the Initiative projection for name, status, type, stage, scale, classifications, owners, leads, narratives, and dates.
- Confirm audit fields were assigned by Rayfin to the authenticated import identity.
- Confirm dashboard total and status counts equal the reconciled records.

## Rollback

This importer does not issue delete operations. For a failed pilot, use the approved UAT dataset reset/removal procedure with the manifest IDs, or discard the isolated UAT target and create a fresh one. Do not retry successful rows blindly.
