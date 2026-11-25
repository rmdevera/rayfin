# Initiative Identifier Generation Design

## Current Identifier Lifecycle

`Initiative.initiativeId` is the human-facing business identifier. The entity defines it as a unique text field with a maximum length of 20 characters. The current application convention is `PRJ-###`, for example `PRJ-001`.

The current lifecycle is:

1. The user enters `initiativeId` in the Create Initiative form.
2. The frontend performs local format validation.
3. The frontend calls `validateInitiativeIdentifier`.
4. The validator checks the `PRJ-###` pattern and queries existing Initiative records for duplicates.
5. The frontend sends the supplied value to `createInitiative`.
6. `createInitiative` validates the same format, normalizes classifications, adds audit fields, and calls `Initiative.create`.
7. `updateInitiative` permits the identifier to be submitted only when it is unchanged. It rejects malformed values and any attempt to change the existing identifier.
8. The create response returns the persisted `id` and `initiativeId` to the UI.

The record UUID (`id`) is a separate identity. Child entities and authorization use the Initiative record UUID in fields such as `initiative_id`; they do not use the human-facing `PRJ-###` value.

## Risks With Manual Entry

Manual entry creates avoidable operational risk:

- Two users can select the same value before either create completes.
- Users can enter malformed, mistyped, or already-used values.
- Gaps and inconsistent numbering become normal rather than intentional.
- Imported `Projects_Core` IDs can collide with IDs selected by interactive users.
- The UI and server must maintain duplicate format and uniqueness validation paths.
- Retrying a failed request can create uncertainty about whether an identifier was already consumed.
- The current `PRJ-###` convention has a finite range of 999 values. Exhaustion is not currently surfaced as a planned operational state.

The unique constraint remains necessary even after server-side generation. It is the final integrity guard and must reject any duplicate introduced by an import, race, or unexpected integration path.

## Recommended Generation Strategy

### A. Query MAX(`PRJ-###`) and increment

This approach reads the largest numeric suffix, adds one, formats it with three digits, and creates the Initiative.

| Criterion | Assessment |
|---|---|
| Concurrency safety | Unsafe as a normal read-then-create sequence. Concurrent requests can both read the same maximum and choose the same next value. A unique constraint can reject one request, but that is collision recovery rather than deterministic allocation and requires retry logic. |
| Implementation complexity | Low initially. It becomes moderate or high when retries, imports, malformed legacy IDs, gaps, exhaustion, and concurrent failures are handled correctly. |
| Import compatibility | Good for existing imports if every import is complete before allocation and the maximum is recalculated. Later imports can still race with interactive creation unless imports use the same allocator or a controlled maintenance window. |
| Operational impact | Simple to inspect, but vulnerable at exactly the point where multiple users or import jobs operate concurrently. It also scans existing data and depends on every relevant ID being represented consistently. |

**Conclusion:** suitable only for a single-user migration utility or a controlled offline seed, not for the normal concurrent Create Initiative path.

### B. Sequence entity/table

Maintain a single allocator record or database sequence containing the next numeric value. A create operation obtains a number atomically, formats it as `PRJ-###`, and then creates the Initiative.

| Criterion | Assessment |
|---|---|
| Concurrency safety | Safe only if the increment/reservation is atomic at the database or platform boundary. A Rayfin entity `findById` followed by `update` is not sufficient unless Rayfin documents an atomic increment, compare-and-swap, row lock, or transaction for that operation. |
| Implementation complexity | Moderate. Requires allocator schema, initialization, exhaustion handling, import reconciliation, and failure semantics. A native SQL sequence is simpler than an application-managed counter row. |
| Import compatibility | Good. Initialize or advance the allocator above the highest imported numeric suffix. Explicit imported IDs remain unchanged. Future imports must either reserve IDs through the allocator or run under a controlled reconciliation process. |
| Operational impact | Adds one piece of state to monitor and back up. Sequence allocation may consume numbers when a subsequent Initiative write fails, producing gaps. Gaps are acceptable if identifiers are treated as immutable business keys rather than row counts. |

**Conclusion:** preferred if Rayfin provides a documented atomic sequence or transaction primitive that can be invoked from the Function. The repository does not currently demonstrate such a native Rayfin allocator API, so an ordinary sequence entity should not be implemented without confirming that capability.

### C. Database-native sequence or stored procedure allocator

Use a database-native sequence, or a narrowly scoped stored procedure that atomically reserves the next number and optionally creates the Initiative in the same transaction. The protected Function remains the authorization and validation boundary; it does not accept a client-supplied ID for normal creation.

| Criterion | Assessment |
|---|---|
| Concurrency safety | Strongest option. Database sequence allocation is concurrency-safe by design. A stored procedure can also lock/reconcile allocator state and perform the reservation and insert transactionally. A unique constraint remains the final guard. |
| Implementation complexity | Moderate operationally and higher than a simple MAX query. It requires an approved database object, deployment permissions, runtime identity permissions, and a tested Function integration. The procedure must have a fixed contract and must not accept arbitrary SQL or table names. |
| Import compatibility | Strong. Existing imported IDs remain unchanged. The allocator can be initialized or advanced from the imported maximum, and a controlled import path can reserve explicit IDs or reconcile the high-water mark afterward. |
| Operational impact | Requires database-object lifecycle, monitoring, backup, and a documented rollback/retry policy. Sequence values may have gaps after failed transactions; this must be accepted and documented. |

**Conclusion:** best fit for the concurrency requirement, provided the Fabric/Rayfin deployment supports the required database sequence or stored procedure integration for the Function runtime. This repository contains SQL procedure design and validation material, but no implemented allocator or proven production invocation path yet.

## Recommended Approach

Adopt **C: a database-native sequence or narrowly scoped allocator procedure**, exposed only through the protected `createInitiative` Function.

The preferred allocation contract is:

1. Authorize the caller as the existing Initiative Create policy requires.
2. Validate all non-identifier Initiative fields and normalize classifications.
3. Reserve the next numeric suffix atomically from the database allocator.
4. Reject allocation when the suffix would exceed `999` under the `PRJ-###` contract.
5. Format the value as `PRJ-${suffix padded to three digits}`.
6. Create the Initiative with the generated identifier and server-derived audit fields.
7. Return the persisted record acknowledgement, including `id` and generated `initiativeId`.

A database-native sequence may reserve a value before the Initiative insert succeeds. This can leave gaps after failed creates, which is acceptable. The identifier must never be reused because reuse would make logs, imports, audit references, and external records ambiguous.

A stored procedure that reserves and inserts in one transaction can reduce abandoned allocations, but it must still treat the identifier as consumed if the database sequence itself is non-transactional. The important property is uniqueness and concurrency safety, not gaplessness.

Do not use a normal `MAX` query in the interactive create path. Do not implement a Rayfin counter entity using separate read and update calls unless Rayfin confirms atomic update/transaction semantics for that operation.

## Migration Impact

### Existing records

- Do not update existing `initiativeId` values.
- Existing UUIDs and all child `initiative_id` relationships remain unchanged.
- `updateInitiative` should continue rejecting identifier changes.
- Existing records with valid `PRJ-###` IDs become the baseline for allocator initialization.
- Existing records outside the canonical pattern must be identified before migration; they must not be silently renamed.

### Allocator initialization

Before enabling generated IDs:

1. Query all existing Initiative IDs.
2. Parse only valid `PRJ-###` values.
3. Record the highest numeric suffix and any malformed, duplicate, or out-of-range values.
4. Initialize the allocator to the next suffix above the highest valid existing value.
5. Confirm the unique constraint is active.
6. Confirm the allocator cannot return a value above `999` under the current format.

If the highest existing value is `PRJ-999`, automatic creation must be blocked and a format/version decision must be made before further creates.

### Imported records

The existing import contract must retain an explicit `ProjectID -> initiativeId` mapping for canonical `Projects_Core` records. Imported IDs are source-controlled business identifiers and must not be replaced by generated values.

The import process must choose one of these controlled modes:

- **Preload mode:** import all approved explicit IDs before enabling interactive generation, then initialize the allocator above the imported maximum.
- **Coordinated mode:** reserve or register imported IDs through the same allocator service before writing them.
- **Maintenance mode:** pause interactive creates, import explicit IDs, reconcile the allocator, and resume creates.

The import must fail clearly on collision. It must not silently renumber a source `ProjectID`, because that would break workbook reconciliation and external references.

## UI Changes

The Create Initiative form should no longer render an editable `initiativeId` field. The UI should:

- remove the identifier input, required-field rule, and local `PRJ-###` validation from the create form;
- submit only the Initiative business fields;
- show a pending state while the server allocates and persists the record;
- display the generated identifier from the successful response;
- link the confirmation to the newly created record where the detail view supports it;
- preserve the existing update behavior, where the identifier is displayed as read-only and never changed;
- map allocator exhaustion and duplicate/constraint errors to explicit user messages rather than the generic save failure.

The client must not predict the next ID. The server response is authoritative.

## Create Function Changes

The normal `createInitiative` input should remove `initiativeId` or make it unavailable to ordinary callers. The Function should:

- retain the existing authentication, role, classification, field, and audit validation;
- obtain the identifier from the allocator after authorization;
- format and validate the generated value against `PRJ-###`;
- write the generated identifier in the same protected create path;
- return `{ id, initiativeId }` after successful persistence;
- translate allocator exhaustion into a stable business error;
- treat a unique-constraint conflict as an allocator/integration failure and retry only under a bounded, documented policy;
- never accept a client-provided identifier as an override in the normal UI path.

A separate privileged import Function or import-only path may continue to accept an explicit `initiativeId`, because imported `ProjectID` values must remain supported. That path must enforce the same format, uniqueness, authorization, and audit rules and must not be exposed as the ordinary Create Initiative operation.

`updateInitiative` should retain its immutable-ID protection. Its input contract should not use an identifier supplied by the UI to identify the record; it should continue to use `initiativeRecordId` (the UUID) and reject any attempted identifier change.

`validateInitiativeIdentifier` should be repositioned as an import/admin validation operation or retained only for explicit imported IDs. It should not be called by the normal create UI because there is no user-entered identifier to validate. It remains useful for preflight import validation and update immutability checks.

## UAT Impact

Update the UAT plan and test pack as follows:

- Replace manual entry of an Initiative ID with an assertion that the server generates one.
- Verify every generated ID matches `PRJ-###`.
- Verify the create response and detail view show the same generated ID.
- Create two Initiatives from separate sessions or near-concurrent requests and verify their IDs are distinct.
- Verify existing imported `Projects_Core` IDs remain unchanged after allocator initialization.
- Verify an imported high-water mark causes the next generated ID to be above it.
- Verify a collision or duplicate import is rejected without modifying the source ID.
- Verify retry behavior after a failed create does not produce a duplicate ID.
- Verify `PRJ-999` exhaustion produces a clear operational error if the three-digit contract is retained.
- Verify edit operations cannot change an existing identifier.
- Verify dependencies, MonthlyUpdate, StageHistory, StatusHistory, and InitiativeAssignment continue to use the Initiative record UUID rather than the generated business identifier.

The UAT import plan currently marks `initiativeId` as a required direct mapping from `ProjectID` and validates uniqueness. That remains correct for import mode. It should be explicitly documented as an exception to interactive generated-ID behavior, not removed.

## Decision Summary

- Keep `initiativeId` immutable and unique.
- Stop asking ordinary users to enter it.
- Generate it server-side through a concurrency-safe database allocator.
- Preserve explicit `ProjectID -> initiativeId` values for imports.
- Initialize and reconcile the allocator against existing and imported IDs.
- Keep `updateInitiative` identifier immutability unchanged.
- Retain `validateInitiativeIdentifier` for import/admin validation, not normal interactive create.
- Treat three-digit exhaustion as a planned limit requiring a future identifier-version decision.
- Do not implement the change until Rayfin/Fabric support for the atomic allocator or stored procedure path is confirmed in a deployment proof of concept.
