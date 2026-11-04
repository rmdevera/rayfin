# Fabric SQL Stored Procedure Connectivity Spike

## Objective

Verify end to end that a deployed Rayfin function can execute a stored
procedure in a Microsoft Fabric SQL Database.

This spike is deliberately isolated. It must not implement production audit
logic, modify `MonthlyUpdate`, create or modify `MonthlyUpdateHistory`, or
change the production write path.

## Scope and Non-Goals

In scope:

- create one harmless Fabric SQL stored procedure;
- grant the minimum permissions required to execute it;
- deploy a server-side Rayfin function that invokes it;
- authenticate with a supported Microsoft Entra identity;
- return and validate a known result; and
- record the deployed configuration and outcome.

Out of scope:

- `MonthlyUpdate` or `MonthlyUpdateHistory` access;
- audit version allocation;
- transaction testing across multiple writes;
- optimistic concurrency;
- production retry or idempotency behavior;
- schema migration of Rayfin-managed entities; and
- production authorization or UI changes.

## 1. Minimal Stored Procedure Definition

Create the procedure in the target Fabric SQL Database under a dedicated
schema, preferably `dbo` for the spike:

```sql
CREATE OR ALTER PROCEDURE dbo.usp_RayfinSqlConnectivitySpike
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        CAST(1 AS int) AS ProbeValue,
        DB_NAME() AS DatabaseName,
        SYSUTCDATETIME() AS ServerUtcTime;
END;
```

The procedure is read-only. It does not begin a transaction, write data, read
application tables, or expose application records. `ProbeValue = 1` is the
stable success marker. `DatabaseName` proves that the call reached the intended
Fabric SQL Database, and `ServerUtcTime` proves that the result came from SQL
execution rather than a hard-coded function response.

The procedure should be created by the database deployment identity, not by the
Rayfin function identity. Do not grant the function identity permission to
create or alter procedures.

## 2. Required Fabric SQL Permissions

Separate deployment permissions from runtime permissions.

### Procedure deployment identity

The identity or deployment connection creating the procedure requires:

- access to the target Fabric workspace or SQL Database item; and
- `CREATE PROCEDURE` permission in the database plus the required schema
  permission, or an equivalent database deployment role.

These permissions are used only during the spike setup and should not be given
to the Rayfin runtime identity.

### Rayfin runtime identity

The runtime identity must have:

- Microsoft Fabric item access sufficient to connect to the target SQL
  Database;
- a database user representing the Entra identity, where native SQL
  permissions are used; and
- `EXECUTE` permission on `dbo.usp_RayfinSqlConnectivitySpike`.

A minimal native SQL permission shape is conceptually:

```sql
GRANT EXECUTE ON OBJECT::dbo.usp_RayfinSqlConnectivitySpike TO [<runtime-user>];
```

The exact user creation and role-management command depends on whether the
spike uses a managed identity or service principal and on the organization’s
Fabric access-control model. Fabric SQL Database supports Microsoft Entra
identities; SQL authentication is not supported.

For this read-only procedure, no permission should be granted to the runtime
identity for:

- `MonthlyUpdate`;
- `MonthlyUpdateHistory`;
- arbitrary table writes;
- `CREATE PROCEDURE`; or
- direct schema modification.

If the selected execution path requires broader permissions than procedure
execution, record that as a spike finding and do not silently carry it into the
production design.

## 3. Required Rayfin Function Configuration

The existing project already enables application-authenticated functions:

```yaml
services:
  functions:
    enabled: true
    path: rayfin/functions
    buildCommand: npm run build
    auth:
      type: application
```

The spike must add only the minimum isolated function surface needed to invoke
the procedure. It must not alter the existing Monthly Update handler or
production audit behavior.

The function configuration must identify or provide:

- the Fabric SQL Database server/TDS endpoint;
- the target database name;
- the selected Entra authentication mode;
- the connection audience/resource, using the SQL audience required by the
  Fabric function connection mechanism;
- any required Fabric resource connection or connector name; and
- a non-production function endpoint or test operation that invokes only the
  connectivity procedure.

Connection values must be supplied through the supported Rayfin/Fabric
connection or secret configuration mechanism. Do not place client secrets,
passwords, access tokens, or full credential-bearing connection strings in
source control or function source.

The exact configuration mechanism is a spike acceptance item. Local Rayfin
function declarations establish application-authenticated deployment and a
Fabric SQL resource audience path, but do not by themselves prove that a
Node.js SQL driver, stored-procedure command, or transaction-capable connector
is available. The implementation team must document the selected supported
API before treating the spike as successful.

The function should return a small typed result containing:

- `probeValue`;
- `databaseName`; and
- `serverUtcTime`.

It should not return credentials, access tokens, raw connection strings, SQL
error details, or unrelated database metadata.

## 4. Authentication Options

### Managed Identity

Preferred option when the deployed Rayfin/Fabric function platform provisions a
managed identity and supports presenting that identity to the Fabric SQL
Database TDS endpoint.

Required proof:

1. Identify the managed identity object or client ID assigned to the deployed
   function resource.
2. Grant that identity the required Fabric item access.
3. Create or configure the corresponding Fabric SQL Database user or database
   role according to Microsoft Entra identity requirements.
4. Obtain an access token for the SQL audience through the supported runtime
   connection mechanism.
5. Execute the probe procedure without storing a client secret.

Managed Identity is not considered available merely because Azure or Fabric
supports managed identities. The deployed Rayfin function must expose the
identity and a supported SQL connection path.

### Service Principal

Supported candidate when the Rayfin function deployment can use an Entra
application identity and the tenant permits service principals to access Fabric
APIs and the SQL Database.

Required proof:

1. Register or identify the application and service principal.
2. Enable any required Fabric tenant setting for service-principal access.
3. Grant the service principal the target Fabric SQL Database item access.
4. Create the corresponding database user using the service principal
   application/client ID as required by Fabric SQL authentication guidance.
5. Store the client secret or certificate only in the supported deployment
   secret store, or use a federated credential where supported.
6. Execute the probe procedure from the deployed Rayfin function.

The service principal is the function identity. It is not the human caller and
must not be used as the Monthly Update actor identity in a future audit
implementation.

### SQL credentials

Not a supported authentication option for this Fabric SQL Database spike.
Fabric SQL Database uses Microsoft Entra authentication and does not support
SQL authentication with a SQL username and password.

A SQL username/password must therefore be recorded as **rejected**, not
implemented as a fallback. If the selected Rayfin connector documentation
presents a generic SQL credential field, verify that it supports Entra token
authentication for Fabric SQL Database before using it.

## 5. Deployment Steps

1. Select a non-production Fabric workspace and target Fabric SQL Database.
2. Record the SQL Database item identifier, database name, TDS server endpoint,
   region, and environment name.
3. Select Managed Identity or Service Principal as the Entra runtime identity.
4. Grant the deployment identity permission to create the procedure.
5. Deploy `dbo.usp_RayfinSqlConnectivitySpike`.
6. Verify independently with Fabric Query Editor, SSMS, `sqlcmd`, or another
   supported SQL client that the procedure returns `ProbeValue = 1` and the
   expected database name.
7. Grant the Rayfin runtime identity only the required Fabric item access and
   procedure execution permission.
8. Add an isolated Rayfin function entry point or spike function that invokes
   the procedure using the supported SQL connection mechanism.
9. Configure the database endpoint, database name, authentication mode, and
   connection reference through deployment configuration or secret storage.
10. Build the function package with the repository's existing function build
    command.
11. Deploy the Rayfin function using the normal non-production deployment
    process.
12. Record the deployed function version, runtime identity, connection method,
    and procedure/database identifiers.
13. Invoke the deployed function from an authenticated test client or approved
    function test mechanism.
14. Remove the spike endpoint and temporary permissions after the evidence is
    captured, unless the team explicitly approves retaining the isolated
    diagnostic function.

No production audit tables, entities, or write handlers are part of these
steps.

## 6. Validation Steps

### Procedure validation

- Execute the procedure directly from a supported SQL client.
- Confirm exactly one result row.
- Confirm `ProbeValue` is `1`.
- Confirm `DatabaseName` is the intended Fabric SQL Database.
- Confirm no application tables were read or modified.

### Function validation

- Invoke the deployed Rayfin function, not only the local function process.
- Confirm the function returns `ProbeValue = 1`.
- Confirm the returned database name matches the direct SQL-client result.
- Confirm the returned server time is generated by the database.
- Confirm the function uses the intended Entra identity.
- Confirm no credential or token is present in the response or logs.

### Permission validation

- Invoke with the correctly configured runtime identity and confirm success.
- Temporarily remove `EXECUTE` permission and confirm the call fails with a
  permission error.
- Restore `EXECUTE` and confirm success returns.
- Confirm the runtime identity cannot create or alter the procedure.
- Confirm the runtime identity has no access to Monthly Update tables for this
  spike.

Permission-removal tests must be performed only in the non-production spike
Database.

### Failure and network validation

- Test an invalid database name or connection reference and confirm a clear,
  non-secret error classification.
- Test an unavailable or incorrect endpoint and confirm the function does not
  claim success from a fallback or cached value.
- Confirm the function timeout and error handling do not expose connection
  strings or access tokens.
- Confirm the deployed path uses the SQL Database endpoint rather than the
  read-only SQL analytics endpoint.

This spike does not test transaction rollback because the procedure performs
no writes. Transaction behavior belongs to the later stored-procedure audit
implementation spike.

## 7. Success Criteria

The spike succeeds only when all criteria below are demonstrated in the
non-production deployment:

1. A procedure exists in the intended Fabric SQL Database with the exact probe
   definition or an equivalent read-only definition.
2. The procedure can be executed directly with a supported SQL client.
3. A deployed Rayfin function invokes the procedure successfully over the
   supported connection path.
4. The function result contains `ProbeValue = 1` and the expected database
   name.
5. The result includes a database-generated UTC timestamp.
6. The authentication method is Microsoft Entra based and the runtime
   identity is documented.
7. The runtime identity has only the required Fabric item and procedure
   execution permissions for the spike.
8. Removing `EXECUTE` permission causes the function call to fail, proving the
   function is reaching the procedure rather than returning a hard-coded
   response.
9. No application data is read or changed.
10. No `MonthlyUpdateHistory` object is created, modified, or queried.
11. No credentials, tokens, or connection strings appear in source, function
    responses, or logs.
12. The exact Rayfin configuration and invocation API used are documented well
    enough to support a later production design review.
13. The team records whether Managed Identity, Service Principal, or both are
    viable in the deployed Rayfin environment.
14. SQL username/password authentication is recorded as unsupported for Fabric
    SQL Database.

## Evidence to Retain

Capture the following evidence with the spike result:

- procedure definition and database object name;
- Fabric SQL Database item and endpoint identifiers, without secrets;
- runtime identity type and non-secret identifier;
- granted Fabric and SQL permissions;
- Rayfin deployment configuration keys, with values redacted where sensitive;
- direct SQL-client result;
- deployed function result;
- permission-removal failure result;
- function and database error classification for an invalid endpoint; and
- the exact Rayfin package/runtime versions used.

The evidence proves connectivity and stored-procedure execution only. It must
not be used as evidence that the future Monthly Update audit transaction is
implemented or atomic.
