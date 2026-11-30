# UAT Environment Reset Report

## Pre-execution Status

The reset utility has been implemented but not executed in this session. A live count-only run requires an authenticated administrator environment with `RAYFIN_ACCESS_TOKEN` and `RAYFIN_PORTFOLIO_ADMIN_GROUP_ID`.

Run the dry run to replace this pre-execution report with live counts:

```bash
npm run reset:uat -- --dry-run
```

## Planned Deletion Order

1. StatusHistory
2. InitiativeAssignment
3. Dependency
4. MonthlyUpdate
5. StageHistory
6. Initiative

## Protected Entities

The utility does not query or delete:

- UserRole
- EmployeeRole
- UserRoleChangeHistory

## Expected Report Fields

- Records Found
- Records Deleted
- Errors
- Per-entity counts for all six resettable entities

No records were deleted while preparing this utility.