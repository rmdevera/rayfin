# Fabric SQL Stored Procedure Transaction PoC

## 1. Executive Summary (Non-Technical)

This proof of concept checks whether a deployed Rayfin function can ask a
Fabric SQL Database to perform a small, controlled database operation as one
complete unit of work.

The test does not use portfolio data. It creates a separate test table, asks a
stored procedure to add one test record, reads that record back, and commits
the change. A second test deliberately causes an error. In that case, the
stored procedure must undo the test insert so that no partial result remains.

A successful result shows that Rayfin can reach Fabric SQL Database, authenticate
as an approved application identity, execute a stored procedure, and receive a
result after a transaction commits. A successful rollback test shows that the
database can undo the test work when the procedure fails.

This is not an implementation of the audit solution. It does not write
`MonthlyUpdateHistory`, change `MonthlyUpdate`, apply business rules, or
produce Power BI data. It only provides evidence for whether the approved
future audit design is technically feasible.

## 2. What We Are Trying To Prove

The end-to-end success path is:

```text
Rayfin Function
    -> Fabric SQL Database
        -> Stored Procedure
            -> BEGIN TRANSACTION
                -> INSERT test row
                -> SELECT test row
                -> COMMIT
                    -> return result to Rayfin Function
```

The failure path is:

```text
Rayfin Function
    -> Stored Procedure with forced failure
        -> BEGIN TRANSACTION
            -> INSERT test row
            -> SELECT test row
            -> THROW
        -> ROLLBACK
            -> return controlled failure to Rayfin Function
```

The PoC must prove all of the following:

- the deployed function reaches the intended Fabric SQL Database;
- the function uses a supported Microsoft Entra authentication method;
- the function can execute a stored procedure rather than only run a query;
- the procedure can start and complete an explicit transaction;
- the procedure can insert and read a row within that transaction;
- a successful call commits the inserted row; and
- a failed call rolls back the inserted row.

## 3. Why This Matters

The approved audit design requires one database transaction to preserve two
related changes: inserting the prior Monthly Update snapshot and updating the
current Monthly Update. If the platform cannot execute a transaction-capable
stored procedure from a deployed Rayfin function, that design cannot safely be
implemented through the proposed path.

The PoC isolates the platform question from production data. It gives the team
a safe way to verify connectivity, identity, permissions, stored-procedure
execution, commit behavior, and rollback behavior before designing production
SQL objects or changing application writes.

The result must be treated as a capability finding, not as evidence that the
Monthly Update audit contract is complete.

## 4. Architecture Diagram

```mermaid
sequenceDiagram
    participant T as Test Client
    participant R as Deployed Rayfin Function
    participant F as Fabric SQL Database
    participant P as PoC Stored Procedure
    participant D as rayfin_poc_test_rows

    T->>R: Invoke transaction PoC
    R->>F: Connect using Entra identity
    R->>P: Execute procedure parameters
    P->>F: BEGIN TRANSACTION
    P->>D: INSERT test row
    P->>D: SELECT inserted row
    alt success mode
        P->>F: COMMIT
        P-->>R: committed result
    else forced failure mode
        P->>F: THROW
        P->>F: ROLLBACK
        P-->>R: controlled error
    end
    R-->>T: result or failure status
```

The runtime identity is the Rayfin function application identity. It is not the
human test caller. The test caller invokes the function; the function identity
connects to SQL; the stored procedure executes with the permissions granted to
that runtime identity.

## 5. SQL Objects

### 5.1 Dedicated test table

Create this table only in a non-production Fabric SQL Database or a dedicated
PoC schema. It contains no production entity data.

```sql
CREATE TABLE dbo.rayfin_poc_test_rows
(
    testRowId UNIQUEIDENTIFIER NOT NULL
        CONSTRAINT PK_rayfin_poc_test_rows PRIMARY KEY,
    probeValue INT NOT NULL,
    createdAt DATETIME2(7) NOT NULL
        CONSTRAINT DF_rayfin_poc_test_rows_createdAt DEFAULT SYSUTCDATETIME()
);
```

### 5.2 Transaction-capable stored procedure

The procedure inserts a test row, reads it back inside the transaction, and
returns the read values only after commit. Passing `@ForceFailure = 1` throws
an intentional error after the insert and read, allowing rollback to be
verified.

```sql
CREATE OR ALTER PROCEDURE dbo.usp_RayfinTransactionPoc
    @TestRowId UNIQUEIDENTIFIER,
    @ProbeValue INT,
    @ForceFailure BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        INSERT INTO dbo.rayfin_poc_test_rows
        (
            testRowId,
            probeValue
        )
        VALUES
        (
            @TestRowId,
            @ProbeValue
        );

        DECLARE @ReadTestRowId UNIQUEIDENTIFIER;
        DECLARE @ReadProbeValue INT;
        DECLARE @ReadCreatedAt DATETIME2(7);

        SELECT
            @ReadTestRowId = testRowId,
            @ReadProbeValue = probeValue,
            @ReadCreatedAt = createdAt
        FROM dbo.rayfin_poc_test_rows
        WHERE testRowId = @TestRowId;

        IF @ReadTestRowId IS NULL
        BEGIN
            THROW 51000, 'PoC row could not be read inside the transaction.', 1;
        END;

        IF @ForceFailure = 1
        BEGIN
            THROW 51001, 'Intentional Fabric SQL transaction PoC failure.', 1;
        END;

        COMMIT TRANSACTION;

        SELECT
            CAST(1 AS BIT) AS committed,
            @ReadTestRowId AS testRowId,
            @ReadProbeValue AS probeValue,
            @ReadCreatedAt AS createdAt,
            DB_NAME() AS databaseName,
            SYSUTCDATETIME() AS serverUtcTime;
    END TRY
    BEGIN CATCH
        IF XACT_STATE() <> 0
        BEGIN
            ROLLBACK TRANSACTION;
        END;

        THROW;
    END CATCH;
END;
```

The procedure must not reference `MonthlyUpdate`, `MonthlyUpdateHistory`, any
Rayfin-managed production table, or any production business rule.

### 5.3 Rollback verification query

After a forced-failure call, verify that the inserted test row does not exist.
Use the same `@TestRowId` supplied to the failed procedure call:

```sql
SELECT COUNT_BIG(*) AS remainingRows
FROM dbo.rayfin_poc_test_rows
WHERE testRowId = '<failed-test-row-uuid>';
```

Expected result: `remainingRows = 0`.

### 5.4 Optional cleanup

After evidence is captured, remove only the PoC objects from the non-production
Database:

```sql
DROP PROCEDURE IF EXISTS dbo.usp_RayfinTransactionPoc;
DROP TABLE IF EXISTS dbo.rayfin_poc_test_rows;
```

Do not run cleanup against a production database or against any database that
contains application data without explicit approval.

## 6. Rayfin Configuration

The existing project configuration establishes application-authenticated
functions and the function build path:

```yaml
services:
  functions:
    enabled: true
    path: rayfin/functions
    buildCommand: npm run build
    auth:
      type: application
```

The PoC requires an isolated, non-production Rayfin function operation that:

1. accepts a generated `testRowId`, `probeValue`, and `forceFailure` value;
2. obtains the configured Fabric SQL connection through a supported Rayfin or
   Fabric connection mechanism;
3. invokes `dbo.usp_RayfinTransactionPoc` with parameterized values;
4. returns the committed result on success; and
5. returns a controlled failure classification for the forced rollback test.

The function must return only safe result fields such as:

- `committed`;
- `testRowId`;
- `probeValue`;
- `createdAt`;
- `databaseName`; and
- `serverUtcTime`.

It must never return access tokens, client secrets, passwords, complete
credential-bearing connection strings, or raw SQL diagnostics.

Required non-secret configuration values are:

- Fabric SQL Database server/TDS endpoint;
- database name;
- selected Entra authentication mode;
- SQL audience/resource or supported connection reference; and
- the name of the PoC procedure.

The installed Rayfin 1.36.2 API does not establish a public typed transaction
or stored-procedure API. The PoC must therefore record the exact supported
connector, SQL driver, or Fabric resource connection used. A local build or a
successful direct SQL-client call is not sufficient; the call must originate
from the deployed Rayfin function.

No existing Monthly Update function, entity handler, or production write path
may be changed for this PoC.

## 7. Fabric Configuration

Use a dedicated non-production Fabric workspace and SQL Database where
possible. Record the following without recording secrets:

- Fabric workspace and SQL Database item identifiers;
- database name;
- SQL Database TDS server endpoint;
- deployment region;
- PoC environment name; and
- procedure and table names.

### Deployment steps

1. Create or select the non-production Fabric SQL Database.
2. Confirm that the endpoint is the transactional SQL Database endpoint, not
   the read-only SQL analytics endpoint.
3. Deploy the test table.
4. Deploy the stored procedure.
5. Execute the procedure directly from Fabric Query Editor, SSMS, `sqlcmd`, or
   another supported SQL client with `@ForceFailure = 0`.
6. Confirm the direct success result and that the row remains in the test table.
7. Execute with `@ForceFailure = 1` using a new test-row identifier.
8. Confirm the direct call fails and the rollback verification query returns
   zero rows.
9. Create or configure the Rayfin runtime identity.
10. Grant the runtime identity only the required Fabric item and procedure
    permissions.
11. Deploy the isolated Rayfin PoC function.
12. Invoke the deployed function in success mode and then forced-failure mode.
13. Capture the results and permission evidence.
14. Remove the PoC objects and temporary permissions when the spike is complete,
    unless retention is explicitly approved.

## 8. Authentication Options

Fabric SQL Database authentication is Microsoft Entra based. The PoC must
evaluate Managed Identity and Service Principal as runtime identity options.
SQL username/password credentials are explicitly rejected unless Microsoft
provides a compelling, documented Fabric requirement that changes this
constraint.

### 8.1 Managed Identity

Managed Identity is the preferred option if the deployed Rayfin function
platform exposes a managed identity that can obtain a token for the Fabric SQL
Database SQL audience.

Required setup and proof:

1. Identify the deployed function's managed identity object or client ID.
2. Grant that identity the required Fabric SQL Database item access.
3. Create or configure its Fabric SQL Database user or role as required.
4. Grant `EXECUTE` on the PoC procedure.
5. Invoke the deployed function and confirm the committed result.
6. Invoke forced-failure mode and confirm rollback.
7. Confirm no client secret is stored for the database connection.

Fabric support for managed identities is not enough on its own. The Rayfin
runtime and selected connector must expose a supported way to use that identity
for a TDS SQL connection.

### 8.2 Service Principal

Service Principal is the fallback candidate if Managed Identity is not exposed
by the deployed Rayfin function platform but application authentication is
supported.

Required setup and proof:

1. Identify or register the Entra application and service principal.
2. Enable any required Fabric tenant setting for service-principal access.
3. Grant the service principal access to the target Fabric SQL Database item.
4. Create the corresponding Fabric SQL Database user using the application
   identity details required by Fabric.
5. Grant `EXECUTE` on the PoC procedure.
6. Store the client secret or certificate only in the approved deployment
   secret store, or use a supported federated credential.
7. Invoke success mode and forced-failure mode from the deployed Rayfin
   function.
8. Record the result without exposing credentials.

The service principal is the database runtime identity. It is not the human
caller and must not be used as the future `changedByObjectId` for Monthly
Update audit history.

### 8.3 SQL username/password credentials

Rejected for this PoC. Fabric SQL Database supports Microsoft Entra
authentication and does not support SQL authentication with a SQL username and
password.

A generic connector field labelled `username` or `password` must not be treated
as evidence that SQL credentials are valid for Fabric SQL Database. Use an
Entra token-based mode supported by the deployed Rayfin connection path.

Only revisit this decision if Microsoft documents a compelling Fabric-specific
requirement and the security review explicitly approves the exception.

## 9. Test Procedure

### 9.1 Direct SQL baseline

1. Generate a unique `testRowId`.
2. Call `dbo.usp_RayfinTransactionPoc` with a known `@ProbeValue`, for example
   `42`, and `@ForceFailure = 0`.
3. Confirm one committed result row.
4. Confirm the returned test ID and probe value match the inputs.
5. Query the test table and confirm the row exists.
6. Generate a second unique `testRowId`.
7. Call the procedure with `@ForceFailure = 1`.
8. Confirm the procedure returns an error.
9. Query the test table using the second ID and confirm no row exists.

This establishes that the SQL objects and transaction behavior work before
Rayfin is introduced.

### 9.2 Deployed Rayfin success path

1. Deploy the isolated Rayfin function and configuration.
2. Generate a unique test-row identifier in the test request.
3. Invoke the deployed function with `probeValue = 42` and
   `forceFailure = false`.
4. Confirm the function returns `committed = true`.
5. Confirm the returned database name is the intended Fabric SQL Database.
6. Confirm the returned row ID and probe value match the request.
7. Query the test table directly and confirm the row exists.

### 9.3 Deployed Rayfin rollback path

1. Generate a new unique test-row identifier.
2. Invoke the deployed function with `probeValue = 43` and
   `forceFailure = true`.
3. Confirm the function returns the expected controlled failure classification.
4. Query the test table directly using the failed row ID.
5. Confirm zero rows remain.
6. Confirm no unrelated rows were changed.

### 9.4 Permission checks

In the non-production PoC database only:

1. Remove `EXECUTE` on the procedure from the runtime identity.
2. Invoke the function and confirm it fails with a permission classification.
3. Restore `EXECUTE`.
4. Confirm the success and rollback paths work again.
5. Confirm the runtime identity cannot create or alter the procedure.
6. Confirm the runtime identity has no access to `MonthlyUpdate` or
   `MonthlyUpdateHistory` for this PoC.

### 9.5 Connection and authentication checks

- Confirm the function uses the intended Managed Identity or Service Principal.
- Confirm the target is the transactional SQL Database endpoint.
- Confirm invalid endpoint or database configuration fails clearly.
- Confirm logs and responses contain no token, secret, or full connection
  string.
- Confirm the call is made by the deployed function, not only a local process.

## 10. Expected Results

### Success call

The function should return a result equivalent to:

```json
{
  "committed": true,
  "testRowId": "<requested-uuid>",
  "probeValue": 42,
  "createdAt": "<database-generated-time>",
  "databaseName": "<expected-fabric-database>",
  "serverUtcTime": "<database-generated-time>"
}
```

The row must be present in `dbo.rayfin_poc_test_rows` after the call.

### Forced-failure call

The function should return a controlled failure result or error classification
for the intentional SQL exception. It must not report a committed success. The
row identified by the failed request must not be present after the call.

### Transaction sequence

Evidence must demonstrate the logical sequence:

```text
BEGIN TRANSACTION
INSERT
SELECT
COMMIT
```

for success, and:

```text
BEGIN TRANSACTION
INSERT
SELECT
THROW
ROLLBACK
```

for failure.

The result of the PoC must not be inferred solely from the function response.
The direct table checks are required to prove commit and rollback effects.

## 11. Risks

- Rayfin 1.36.2 may not expose a supported stored-procedure invocation path,
  even though Fabric SQL Database supports stored procedures.
- A connector may support individual SQL writes but not preserve transaction
  semantics or procedure execution.
- The function may be able to authenticate to Fabric but not to the SQL
  Database TDS endpoint with the required audience.
- Managed Identity may be supported by Fabric but unavailable to the deployed
  Rayfin function runtime.
- Service Principal setup may require tenant settings, item permissions, and
  database user configuration that are not enabled in the environment.
- A permission that is broader than `EXECUTE` could mask the intended least
  privilege result.
- A local success could conceal a deployment-only network, identity, or
  configuration failure.
- A response timeout after commit could make the function result ambiguous,
  although this PoC does not implement production idempotency.
- Test objects or credentials could accidentally be deployed to production.

The PoC must be stopped and reviewed if it requires access to production
entities, production audit tables, or broad unrestricted SQL permissions.

## 12. Exit Criteria

The PoC succeeds only when all of the following are true:

1. The dedicated test table and stored procedure exist in a non-production
   Fabric SQL Database.
2. The procedure starts an explicit transaction, inserts a test row, reads that
   row, and commits successfully.
3. The deployed Rayfin function invokes the procedure and returns the committed
   result.
4. The committed row is independently verified in the database.
5. The forced-failure path throws after the insert and read.
6. The forced-failure row is independently verified to be absent after rollback.
7. At least one supported Entra authentication method is proven from the
   deployed Rayfin function.
8. Managed Identity and Service Principal viability are recorded separately,
   including any environment-specific blocker.
9. SQL username/password credentials remain rejected unless an approved Fabric
   requirement changes the decision.
10. Runtime permissions are limited to the PoC procedure and required Fabric
    connection access.
11. No production table, production entity, MonthlyUpdateHistory object,
    business rule, or Power BI model is accessed or changed.
12. The exact deployed Rayfin connection mechanism and configuration are
    recorded with secrets redacted.
13. The direct SQL result, deployed function result, commit verification,
    rollback verification, and permission failure evidence are retained.

## Alignment to Approved Architecture

The PoC is evidence for one platform capability only. It must not be treated
as production implementation approval.

| Approved decision or specification | What the PoC proves | What it does not prove | Remaining implementation gaps | Remaining production-readiness gaps |
| --- | --- | --- | --- | --- |
| **ADR-001 Audit Persistence Strategy** | Fabric SQL stored procedures can be invoked from a deployed Rayfin function and can commit or roll back controlled database work. | It does not prove that `MonthlyUpdateHistory` and `MonthlyUpdate` can be safely changed together, that generated Rayfin tables can be addressed, or that audit permissions are correctly modeled. | Design and deploy the production procedure; map authoritative tables; implement actor and error contracts; add atomic audit tests. | Schema migration, least-privilege review, observability, retry/idempotency policy, retention, and operational support remain. |
| **ADR-002 Optimistic Concurrency Strategy** | The function-to-procedure path can execute a database transaction, which is a prerequisite for serializing a future token-checked write. | It does not test `updatedAt` or row-version comparison, stale rejection, concurrent edits, version allocation, or retry behavior. | Implement token checking and affected-row verification in the production procedure; test concurrent updates and stale saves. | Verify token precision/semantics, define unknown-commit recovery, and approve bounded transient retries. |
| **ADR-003 Authorization and Ownership Strategy** | The deployed function can authenticate as its runtime application identity and reach a permission-controlled stored procedure. | It does not prove human caller authorization, Entra issuer/audience validation, group-to-role mapping, Initiative ownership, or actor snapshot correctness. | Keep human authorization in Rayfin before SQL invocation; pass verified actor Object ID and reporting snapshots to production procedure. | Configure access reviews, group/claim operations, ownership administration, privacy controls, and separation of human/runtime identities. |
| **audit-sql-architecture.md** | A stored procedure can be a callable database boundary from Rayfin and can provide explicit commit/rollback behavior. | It does not prove the proposed procedure parameters, row locking, history version allocation, no-op detection, or production error mapping. | Implement `dbo.usp_ApplyMonthlyUpdateRevision` only after the PoC connection path is accepted; add failure injection and concurrency tests. | Verify Rayfin connector/driver support, schema deployment, database permissions, timeout handling, and monitoring in the target environment. |
| **MonthlyUpdateHistory transaction requirements** | The underlying Fabric SQL transaction mechanism can preserve or undo a test insert as one unit. | It does not create, read, or write `MonthlyUpdateHistory`, and intentionally provides no evidence about history snapshots or versions. | Build the production history insert and current update in one transaction; enforce history uniqueness and immutable history access. | Complete migration readiness, duplicate reconciliation, retention/privacy review, Power BI separation, and production rollback/recovery procedures. |

## Final Assessment

### Can the approved MonthlyUpdateHistory architecture be implemented safely?

**Conditionally yes, but not yet approved for implementation based on this PoC
alone.**

If the deployed Rayfin function successfully executes the test procedure and
proves both commit and rollback using a supported Microsoft Entra connection,
the central platform blocker is removed: Rayfin can reach Fabric SQL Database
and invoke transaction-capable stored-procedure work.

The PoC does not itself prove the full MonthlyUpdateHistory architecture. The
remaining blockers before production implementation are:

- the exact supported Rayfin SQL connector, driver, or resource connection
  mechanism must be documented and approved;
- the runtime identity and Fabric SQL permissions must be reduced to the
  production procedure boundary;
- the production stored procedure must be implemented against verified
  Rayfin-managed schema objects;
- authorization must remain in the Rayfin function and pass a verified human
  actor identity to SQL;
- optimistic token checking, row serialization, version allocation, and stale
  rejection must be implemented and tested;
- failure injection must prove that history and current-row changes roll back
  together;
- retry and unknown-commit handling must be designed; and
- migration, privacy, retention, monitoring, and Power BI readiness must be
  completed.

If the PoC cannot execute from the deployed Rayfin function, the approved
MonthlyUpdateHistory architecture cannot safely use that Rayfin-to-Fabric SQL
path. The blocker is then the missing supported connection or stored-procedure
invocation capability, not the SQL transaction model itself. The alternatives
would be to obtain a supported Rayfin/Fabric integration, place the procedure
behind an approved server-side service, or revise the architecture before any
production audit writes are enabled.
