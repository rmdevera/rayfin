# Employee Role Administration

## Purpose

`EmployeeRole` is the escalated-permission grant layer for the application. It is additive to the existing `UserRole` authorization model, which continues to hold the application roles used by Initiative workflows.

The initial escalated roles are:

- `business-admin`: may use the Employee roles administration page and may grant or revoke application-defined roles except `system-admin`.
- `system-admin`: may administer employee roles, but may only be granted, changed, or revoked through the approved SQL administration process.

Role names are stored as normalized lowercase strings so future roles do not require a schema enum change. The application accepts lowercase letters, numbers, and hyphens.

## Application boundary

The `EmployeeRole` entity is read-only to direct clients. The following protected Functions are the only application mutation path:

- `listEmployeeRoles`
- `grantEmployeeRole`
- `revokeEmployeeRole`

All three resolve the caller's active `EmployeeRole` grants. A caller must have `business-admin` or `system-admin`.

The application rejects `system-admin` in `grantEmployeeRole` and `revokeEmployeeRole`. This prevents a business administrator from escalating or changing system administrator access through the UI or client API.

Grants are soft-revoked by setting `active` to false. Audit fields are written by the Function from the authenticated caller; clients cannot supply them.

## SQL seed command

Run this only through the approved database administration channel, after the schema has been deployed and the physical table name has been confirmed:

```sql
INSERT INTO employee_roles
    (email, role, active, principalId, displayName, createdAt, updatedAt, createdBy, updatedBy)
VALUES
    (
        LOWER('admin@example.govt.nz'),
        'system-admin',
        1,
        NULL,
        NULL,
        SYSUTCDATETIME(),
        SYSUTCDATETIME(),
        'approved-sql-administrator',
        'approved-sql-administrator'
    );
```

The repository entity is named `EmployeeRole` because Rayfin schema registrations use TypeScript entity names. Confirm whether the deployed Rayfin SQL mapping exposes the physical table as `employee_roles` before executing the statement. Do not guess or create a parallel table outside the Rayfin-managed schema.

Before inserting, check for an existing active grant:

```sql
SELECT id, email, role, active
FROM employee_roles
WHERE LOWER(email) = LOWER('admin@example.govt.nz')
  AND role = 'system-admin'
  AND active = 1;
```

## Administration workflow

1. Deploy the schema and Functions.
2. Confirm the physical table mapping and SQL permissions.
3. Insert the first `system-admin` row through SQL.
4. Sign in as that identity and verify the Employee roles page.
5. Grant `business-admin` to approved administrators through the page or protected Function.
6. Use a business administrator to grant future non-system roles.
7. Use SQL for all `system-admin` lifecycle changes.
8. Review active grants and audit fields after each change.

The repository does not yet include a database migration or an automated SQL deployment mechanism. SQL provisioning therefore remains an operator-controlled prerequisite.
