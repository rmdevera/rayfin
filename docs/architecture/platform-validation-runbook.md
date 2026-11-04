# Platform Validation Runbook: Rayfin to Fabric SQL Stored Procedures

## Document Status

This is the canonical runbook for validating the Rayfin-to-Fabric SQL stored
procedure path. It consolidates:

- `fabric-sql-procedure-spike-plan.md`; and
- `fabric-sql-procedure-poc.md`.

The transactional PoC is the authoritative test for the final PASS or FAIL
decision. The read-only connectivity procedure remains as an optional baseline
that helps isolate connection and permission failures before transaction tests
run.

This runbook is a technical validation exercise. It does not modify production
code, implement production audit writes, access `MonthlyUpdateHistory`, change
`MonthlyUpdate`, apply business rules, or create Power BI reporting.

## 1. Executive Summary (Non-Technical)

This runbook checks whether the deployed Rayfin application can safely ask a
Fabric SQL Database to complete a small database operation as one complete unit
of work.

The test uses a separate test table, not portfolio information. A stored
procedure adds a test record, reads it back, and saves it permanently. A second
run deliberately causes an error after the test record has been added. The
procedure must then undo that test record completely.

A successful result means that the deployed Rayfin function can reach the
correct Fabric database, prove its identity, run a stored procedure, save a
successful transaction, and undo a failed transaction. This is the platform
capability needed before the future audit design can be built.

The test does not prove that the audit solution itself is complete. It does not
write Monthly Update history, update Monthly Updates, decide who may edit a
portfolio record, allocate audit versions, or produce reports. Those decisions
still require separate implementation and testing after this runbook passes.

The final decision is:

- **PASS:** the platform evidence supports proceeding to production audit
  implementation, subject to the remaining production gates in this runbook.
- **FAIL:** document the exact blocker, its impact, and the remediation needed;
  do not enable production audit writes.

## 2. What We Are Trying To Prove

The primary success path is:

```text
Rayfin Function
    -> Fabric SQL Database
        -> Stored Procedure
            -> BEGIN TRANSACTION
                -> INSERT test row
                -> SELECT test row
                -> COMMIT
                    -> return result
```

The primary rollback path is:

```text
Rayfin Function
    -> Fabric SQL Database
        -> Stored Procedure
            -> BEGIN TRANSACTION
                -> INSERT test row
                -> SELECT test row
                -> forced failure
                -> ROLLBACK
                    -> return controlled failure
```

The validation must prove:

- the deployed Rayfin function reaches the intended Fabric SQL Database;
- a supported Microsoft Entra identity authenticates the connection;
- the function executes a stored procedure, not only an ad hoc query;
- the procedure can start an explicit transaction;
- the procedure can insert and read a row inside that transaction;
- a successful call commits the row; and
- a failed call removes the row through rollback.

## 3. Why This Matters

The approved audit design requires a history snapshot and a current-row update
to commit together. If the deployed Rayfin function cannot invoke a
transaction-capable Fabric SQL stored procedure, the proposed audit persistence
strategy cannot safely use that path.

This runbook isolates the platform question from production data. It provides
evidence about connectivity, identity, permissions, procedure execution,
commit, and rollback before any production audit object or write path is
introduced.

A PASS removes the platform connectivity and transaction-execution blocker. It
does not remove the remaining production design, schema, authorization,
concurrency, retry, privacy, retention, or reporting obligations.

## 4. Architecture Diagram

```mermaid
sequenceDiagram
    participant T as Test Operator
    participant R as Deployed Rayfin Function
    participant F as Fabric SQL Database
    participant P as PoC Stored Procedure
    participant D as rayfin_poc_test_rows

    T->>R: Invoke success or forced-failure test
    R->>F: Connect using Entra runtime identity
    R->>P: Execute parameterized procedure
    P->>F: BEGIN TRANSACTION
    P->>D: INSERT test row
    P->>D: SELECT inserted row
    alt success
        P->>F: COMMIT
        P-->>R: committed result
    else forced failure
        P->>F: THROW
        P->>F: ROLLBACK
        P-->>R: controlled error
    end
    R-->>T: result or failure status
```

The test operator is not the database identity. The operator invokes the
function. The function's configured application identity connects to Fabric
SQL Database. The stored procedure runs under the permissions granted to that
runtime identity.

## 5. SQL Objects and Deployment Scripts

Use a dedicated non-production Fabric SQL Database or isolated PoC schema. Do
not create these objects in a production database.

### 5.1 Read-only connectivity baseline

Run this baseline first if the transactional test fails and the failure needs
to be separated into connection, permission, and transaction causes.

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

The expected result is one row with `ProbeValue = 1`, the intended database
name, and a database-generated UTC timestamp. This procedure performs no write
and no transaction test.

### 5.2 Dedicated transactional test table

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

This table contains no portfolio, Monthly Update, or audit data.

### 5.3 Transaction-capable stored procedure

This is the authoritative PoC procedure. It inserts a test row, reads it back
inside the same transaction, and returns the read values only after commit.
`@ForceFailure = 1` deliberately throws after the insert and read so rollback
can be independently verified.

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

The procedure must not reference `MonthlyUpdate`,
`MonthlyUpdateHistory`, Rayfin-managed production tables, or production
business rules.

### 5.4 Rollback verification query

Use the exact test ID supplied to the forced-failure call:

```sql
SELECT COUNT_BIG(*) AS remainingRows
FROM dbo.rayfin_poc_test_rows
WHERE testRowId = '<failed-test-row-uuid>';
```

Expected result: `remainingRows = 0`.

### 5.5 Optional cleanup script

Run only after evidence is captured and only in the non-production PoC
Database:

```sql
DROP PROCEDURE IF EXISTS dbo.usp_RayfinTransactionPoc;
DROP PROCEDURE IF EXISTS dbo.usp_RayfinSqlConnectivitySpike;
DROP TABLE IF EXISTS dbo.rayfin_poc_test_rows;
```

Do not run this cleanup against a production database or a database containing
application data without explicit approval.

## 6. Rayfin Configuration

The existing project enables application-authenticated functions:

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
2. obtains a supported Fabric SQL connection;
3. invokes `dbo.usp_RayfinTransactionPoc` with parameterized values;
4. returns the committed result on success; and
5. returns a controlled failure classification for forced rollback.

Required non-secret configuration values are:

- Fabric SQL Database server/TDS endpoint;
- database name;
- selected Entra authentication mode;
- SQL audience/resource or supported connection reference; and
- PoC procedure name.

Use the supported Rayfin/Fabric connection or secret configuration mechanism.
Do not store client secrets, passwords, access tokens, or credential-bearing
connection strings in source control or function source.

The function may return only safe result fields:

- `committed`;
- `testRowId`;
- `probeValue`;
- `createdAt`;
- `databaseName`; and
- `serverUtcTime`.

It must not return credentials, tokens, complete connection strings, raw SQL
stack traces, or unrelated database metadata.

The installed Rayfin 1.36.2 API does not establish a public typed transaction
or stored-procedure API. Record the exact supported connector, SQL driver, or
Fabric resource connection used. A local build or direct SQL-client success is
not sufficient; the call must originate from the deployed Rayfin function.

Do not alter an existing Monthly Update handler, entity handler, production
write path, or production configuration for this PoC.

## 7. Fabric Configuration and Permissions

### 7.1 Environment setup

Record the following without recording secrets:

- Fabric workspace and SQL Database item identifiers;
- database name;
- transactional SQL Database TDS endpoint;
- deployment region;
- PoC environment name; and
- procedure and table names.

Confirm that the endpoint is the transactional SQL Database endpoint, not the
read-only SQL analytics endpoint.

### 7.2 Deployment identity

The identity deploying the SQL objects requires:

- access to the Fabric workspace or SQL Database item; and
- `CREATE PROCEDURE` and schema permissions, or an equivalent database
  deployment role, to create the procedure and table.

Do not grant these deployment permissions to the Rayfin runtime identity.

### 7.3 Rayfin runtime identity

The runtime identity requires:

- Fabric item access sufficient to connect to the target SQL Database;
- a database user or role representing the Entra identity where native SQL
  permissions are used; and
- `EXECUTE` permission on the PoC procedure.

Conceptually:

```sql
GRANT EXECUTE ON OBJECT::dbo.usp_RayfinTransactionPoc TO [<runtime-user>];
```

If the read-only baseline is used, grant its procedure permission separately:

```sql
GRANT EXECUTE ON OBJECT::dbo.usp_RayfinSqlConnectivitySpike TO [<runtime-user>];
```

The runtime identity should not receive permission to:

- access `MonthlyUpdate`;
- access `MonthlyUpdateHistory`;
- create or alter procedures;
- modify schema; or
- execute arbitrary SQL.

If the selected connection path requires broader access than procedure
execution, record that as a finding and do not carry it into production without
security review.

## 8. Authentication and Security Guidance

Fabric SQL Database authentication is Microsoft Entra based. Evaluate the two
supported application identity candidates below. SQL username/password
credentials are rejected unless Microsoft documents a compelling Fabric
requirement and the security review approves an exception.

### 8.1 Managed Identity

Managed Identity is preferred if the deployed Rayfin function platform exposes
a managed identity that can obtain a token for the Fabric SQL Database SQL
audience.

Practitioner steps:

1. Identify the deployed function's managed identity object or client ID.
2. Grant it the required Fabric SQL Database item access.
3. Create or configure its Fabric SQL Database user or role as required.
4. Grant `EXECUTE` on the PoC procedure.
5. Invoke the deployed function in success mode.
6. Invoke forced-failure mode and verify rollback.
7. Confirm no client secret is stored for the database connection.

Fabric support for managed identities is not enough by itself. The deployed
Rayfin runtime and selected connector must expose a supported TDS connection
using that identity.

### 8.2 Service Principal

Service Principal is the fallback candidate if Managed Identity is unavailable
but application authentication is supported.

Practitioner steps:

1. Identify or register the Entra application and service principal.
2. Enable any required Fabric tenant setting for service-principal access.
3. Grant the service principal access to the target SQL Database item.
4. Create the corresponding Fabric SQL Database user as required by Fabric.
5. Grant `EXECUTE` on the PoC procedure.
6. Store the client secret or certificate only in the approved secret store, or
   use a supported federated credential.
7. Invoke success and forced-failure modes from the deployed function.
8. Record the result without exposing credentials.

The service principal is the database runtime identity, not the human caller.
It must not become the future `changedByObjectId` for Monthly Update history.

### 8.3 SQL username/password credentials

Reject SQL username/password authentication for this validation. Fabric SQL
Database supports Microsoft Entra authentication and does not support SQL
authentication with a SQL username and password.

A generic connector field labelled `username` or `password` is not evidence
that SQL credentials are valid for Fabric SQL Database. Use an Entra token-based
mode supported by the deployed Rayfin connection path.

Only revisit this decision if Microsoft documents a compelling Fabric-specific
requirement and security review explicitly approves the exception.

## 9. Practitioner Execution Instructions

### Phase A: Prepare and record the environment

1. Create or select a non-production Fabric workspace and SQL Database.
2. Record the workspace, database, endpoint, region, and environment IDs.
3. Confirm the database endpoint is transactional, not the SQL analytics
   endpoint.
4. Select Managed Identity or Service Principal for the runtime identity.
5. Confirm the Rayfin package/runtime version and deployed environment.
6. Create an evidence folder or approved test record for outputs. Do not put
   secrets in it.

### Phase B: Deploy and verify SQL objects

1. Connect using the deployment identity.
2. Run the test-table script in section 5.2.
3. Run the transactional procedure script in section 5.3.
4. Optionally run the read-only baseline script in section 5.1.
5. Grant the runtime identity `EXECUTE` only on the required procedure.
6. Run the transactional procedure directly with a unique test ID,
   `@ProbeValue = 42`, and `@ForceFailure = 0`.
7. Confirm the returned database name and committed result.
8. Query the test table and confirm the successful row exists.
9. Run the procedure directly with a new test ID and `@ForceFailure = 1`.
10. Confirm the call fails with the intentional error.
11. Run the rollback verification query and confirm zero rows remain.

Do not proceed to the Rayfin test until the direct SQL baseline works. This
separates SQL object or permission errors from Rayfin connectivity errors.

### Phase C: Configure the isolated Rayfin function

1. Add or select a non-production function operation dedicated to this PoC.
2. Do not edit Monthly Update or audit handlers.
3. Configure the endpoint, database, Entra mode, audience/resource, and
   supported connection reference using deployment configuration.
4. Store any Service Principal secret or certificate in the approved secret
   store only.
5. Build using the existing function build command.
6. Deploy to the non-production Rayfin environment.
7. Record the deployed function version, connection mechanism, runtime
   identity, procedure name, and configuration key names with values redacted.

### Phase D: Execute the deployed success test

1. Generate a unique `testRowId`.
2. Invoke the deployed function with `probeValue = 42` and
   `forceFailure = false`.
3. Confirm the response has `committed = true`.
4. Confirm the response test ID and probe value match the request.
5. Confirm the database name is the intended Fabric SQL Database.
6. Confirm the timestamp is database-generated.
7. Query the test table directly and confirm the row exists.

### Phase E: Execute the deployed rollback test

1. Generate a new unique `testRowId`.
2. Invoke the deployed function with `probeValue = 43` and
   `forceFailure = true`.
3. Confirm the function returns the expected controlled failure classification.
4. Query the test table directly with the failed test ID.
5. Confirm `remainingRows = 0`.
6. Confirm no unrelated rows changed.

### Phase F: Validate permissions and failure behavior

In the non-production PoC database only:

1. Remove `EXECUTE` from the runtime identity.
2. Invoke the function and confirm a permission failure.
3. Restore `EXECUTE` and confirm both transaction paths work again.
4. Confirm the runtime identity cannot create or alter the procedure.
5. Confirm it cannot access `MonthlyUpdate` or `MonthlyUpdateHistory`.
6. Test an invalid endpoint or database configuration.
7. Confirm the error is clear but contains no token, secret, or full connection
   string.
8. Confirm the call is made by the deployed function, not only a local process.

### Phase G: Retain evidence and clean up

1. Capture the SQL definition and object names.
2. Capture direct SQL success and rollback results.
3. Capture deployed Rayfin success and rollback results.
4. Capture permission-denied evidence.
5. Capture runtime identity and non-secret configuration details.
6. Record any blocker and remediation owner.
7. Remove PoC objects and temporary permissions after approval.

## 10. Test Procedure and Expected Results

### Success call

Expected result shape:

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

The row must remain in `dbo.rayfin_poc_test_rows` after the call.

### Forced-failure call

The function must return a controlled failure classification and must not
report committed success. The row identified by the failed request must be
absent after the call.

### Required transaction evidence

Success evidence must support this logical sequence:

```text
BEGIN TRANSACTION
INSERT
SELECT
COMMIT
```

Failure evidence must support:

```text
BEGIN TRANSACTION
INSERT
SELECT
THROW
ROLLBACK
```

The response alone is insufficient. Direct database verification of the
committed and rolled-back rows is required.

## 11. Evidence Collection Requirements

Retain the following in the approved evidence location, with secrets and
personal data minimized:

- PoC table and procedure definitions;
- Fabric workspace and SQL Database identifiers;
- transactional TDS endpoint identifier;
- runtime identity type and non-secret object/client ID;
- deployment identity and runtime SQL permissions;
- Rayfin configuration key names with sensitive values redacted;
- exact Rayfin package and runtime versions;
- direct SQL-client success result;
- direct SQL-client forced-failure and rollback result;
- deployed Rayfin success result;
- deployed Rayfin forced-failure and rollback result;
- permission-removal failure result;
- invalid endpoint or database error classification;
- confirmation that no production object was accessed; and
- the selected authentication option and viability assessment.

Do not retain access tokens, client secrets, passwords, complete credentialed
connection strings, or unnecessary commentary and personal data in test logs.

## 12. Risks and Blocker Handling

Key risks:

- Rayfin 1.36.2 may not expose a supported stored-procedure invocation path.
- A connector may support individual SQL writes but not procedure execution or
  transaction semantics.
- The function may authenticate to Fabric but not to the SQL Database TDS
  endpoint with the required audience.
- Managed Identity may be supported by Fabric but unavailable to Rayfin.
- Service Principal setup may require tenant settings, item permissions, and
  database user configuration.
- Broad permissions may mask whether least privilege is workable.
- Local success may conceal deployment-only network or identity failures.
- A timeout after commit may produce an ambiguous response; this PoC does not
  implement production idempotency.
- Test objects or credentials may accidentally reach production.

Stop and escalate if the test requires production entities, production audit
tables, or unrestricted SQL permissions.

For every failure, record:

- observed symptom;
- exact environment and identity;
- operation and procedure name;
- error classification without secrets;
- likely root cause;
- remediation owner;
- remediation action; and
- retest evidence.

## 13. Architecture Validation

The PoC is evidence for one platform capability. It does not replace the
architecture decisions or production implementation reviews.

| Approved decision or specification | What the PoC proves | What the PoC does not prove | Remaining implementation gaps | Remaining production-readiness gaps |
| --- | --- | --- | --- | --- |
| **ADR-001 Audit Persistence Strategy** | A deployed Rayfin function can invoke a Fabric SQL stored procedure and the database can commit or roll back controlled work. | It does not prove that `MonthlyUpdateHistory` and `MonthlyUpdate` can be safely changed together, that generated Rayfin tables are addressable, or that production audit permissions are correct. | Implement and test the production procedure, schema mapping, actor contract, error contract, and atomic audit writes. | Complete schema migration, least-privilege review, retry/idempotency policy, observability, retention, privacy, and operations. |
| **ADR-002 Optimistic Concurrency Strategy** | The Rayfin-to-procedure path can execute a transaction, which is a prerequisite for future token-checked writes. | It does not test `updatedAt` or row-version comparison, stale rejection, concurrent edits, version allocation, or retry behavior. | Implement token checking, affected-row verification, row serialization, and concurrency tests in the production procedure. | Verify token semantics and precision; define unknown-commit recovery and bounded transient retry. |
| **ADR-003 Authorization and Ownership Strategy** | The runtime identity can authenticate and execute a permission-controlled procedure. | It does not prove human caller authorization, issuer/audience validation, role mapping, Initiative ownership, or actor snapshot correctness. | Keep human authorization in Rayfin before SQL; pass verified human Object ID and reporting snapshots to production SQL. | Establish group/claim operations, ownership administration, access reviews, privacy controls, and human/runtime identity separation. |
| **audit-sql-architecture.md** | A stored procedure is a callable database boundary from Rayfin with explicit commit/rollback behavior. | It does not prove production parameters, locking, no-op detection, history version allocation, or production error mapping. | Implement `dbo.usp_ApplyMonthlyUpdateRevision` only after this connection path is accepted; add failure-injection and concurrency tests. | Verify connector/driver support, schema deployment, permissions, timeout handling, monitoring, and recovery. |
| **MonthlyUpdateHistory transaction requirements** | Fabric SQL can preserve or undo a test insert as one unit. | It intentionally does not create, read, or write `MonthlyUpdateHistory` or prove audit snapshot/version correctness. | Implement history insert and current update in one transaction; enforce history uniqueness and immutable history access. | Complete duplicate reconciliation, migration, retention/privacy, Power BI separation, and production rollback/recovery procedures. |

## 14. Decision: PASS or FAIL

### PASS: Proceed to production audit implementation

Record **PASS** only when all exit criteria are satisfied:

1. The deployed Rayfin function executes the transactional stored procedure.
2. Success mode returns the expected result and the row is independently
   confirmed committed.
3. Forced-failure mode returns a controlled failure and the row is independently
   confirmed absent.
4. At least one supported Entra authentication option works from the deployed
   function.
5. Runtime permissions are limited to the required PoC procedure and database
   connection access.
6. The exact Rayfin connection mechanism is documented and reproducible.
7. No production table, MonthlyUpdate, MonthlyUpdateHistory, or business rule
   was accessed or changed.
8. Evidence is retained and reviewed.

A PASS authorizes the team to begin the separate production audit
implementation. It does not authorize production audit writes by itself. The
production implementation must still satisfy the architecture and readiness
gaps in section 13.

### FAIL: Document blocker and remediation

Record **FAIL** if any required proof is missing, especially if:

- the deployed function cannot invoke the procedure;
- the database endpoint is not transactional;
- authentication cannot be established with a supported Entra identity;
- the stored procedure cannot execute under least-privilege permissions;
- commit cannot be independently verified;
- rollback cannot be independently verified; or
- the connection mechanism is undocumented or unsupported.

For FAIL, document the blocker, impact, remediation, owner, and retest date.
Do not implement or enable production audit writes. If the blocker is a missing
Rayfin stored-procedure or SQL connection capability, consider an approved
server-side integration or revise the architecture before proceeding.

## 15. Exit Criteria Checklist

- [ ] Non-production Fabric workspace and SQL Database confirmed.
- [ ] Transactional SQL Database endpoint confirmed.
- [ ] Dedicated PoC table deployed.
- [ ] Transactional PoC procedure deployed.
- [ ] Optional read-only connectivity baseline tested.
- [ ] Direct SQL commit path passed.
- [ ] Direct SQL rollback path passed.
- [ ] Deployed Rayfin success path passed.
- [ ] Deployed Rayfin rollback path passed.
- [ ] Managed Identity viability recorded.
- [ ] Service Principal viability recorded.
- [ ] SQL username/password rejected or approved by documented exception.
- [ ] Permission-denied test passed.
- [ ] Runtime identity cannot access production entities.
- [ ] No production code or audit object changed.
- [ ] Evidence package retained with secrets redacted.
- [ ] Architecture validation completed.
- [ ] PASS or FAIL decision recorded.

## 16. Documents to Retire or Archive

After this runbook is reviewed and accepted as canonical:

- `fabric-sql-procedure-spike-plan.md` can be archived as the superseded
  read-only connectivity plan. Its baseline procedure and guidance are
  preserved in sections 5.1, 7, 8, 9, 11, and 12 of this runbook.
- `fabric-sql-procedure-poc.md` can be archived as the superseded transactional
  PoC document. Its transactional SQL, rollback flow, authentication guidance,
  test steps, evidence requirements, and exit criteria are preserved here.

Do not delete either source document until the team has confirmed that this
runbook contains all required historical context and has recorded the archive
location. No production code is affected by archiving these documents.

## Final Assessment

The approved MonthlyUpdateHistory architecture can be implemented safely using
Fabric SQL stored procedures invoked from Rayfin functions **only if this
runbook passes and the remaining production gaps are closed**.

A PASS proves the previously unverified platform capability: a deployed Rayfin
function can invoke a transaction-capable Fabric SQL stored procedure and
observe both commit and rollback behavior. It does not prove the production
audit implementation itself.

The remaining blockers after a PASS are production-specific:

- verified mapping to Rayfin-managed production tables;
- implementation of the audit procedure and its parameters;
- Entra-based human authorization before SQL invocation;
- optimistic token checking and stale rejection;
- row serialization and history version allocation;
- atomic history/current failure-injection tests;
- retry and unknown-commit handling;
- least-privilege production permissions;
- migration, duplicate reconciliation, retention, privacy, monitoring, and
  Power BI readiness.

If the runbook FAILs because the deployed Rayfin function cannot reach or invoke
the stored procedure, the architecture is not safe through the tested path.
The blocker is the missing supported Rayfin/Fabric SQL integration, and
production audit writes must remain disabled until the integration is fixed or
the architecture is revised.
