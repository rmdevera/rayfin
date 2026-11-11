# ADR-006: Application-Managed Authorization Model

## Status

Proposed. This ADR is ready for implementation planning and requires review,
implementation, authorization tests, and UAT validation before it becomes
Accepted.

This ADR supersedes the Workplan-specific Entra group authorization decision in
ADR-003. It retains ADR-003's requirements for server-side enforcement,
deny-by-default behavior, and resource-scoped ownership, but chooses a
normalized authenticated email as the application authorization key.

## Context

The Workplan application authenticates users through Microsoft Entra ID and
Fabric authentication. Rayfin creates and manages the authenticated session,
and the access token reliably provides `iss`, `aud`, `sub`, and `exp`. The
application must also receive a trusted email value through the Rayfin session
or an authenticated token claim before this authorization model can operate.

The deployed token does not provide `groups`, `roles`, `hasgroups`, or
`_claim_names.groups`. The current authorization implementation depends on
Entra group object IDs to derive these application roles:

- Portfolio Administrator
- Initiative Owner
- Viewer

The missing group claims prevent `createInitiative` and
`changeInitiativeStatus` from authorizing callers, which blocks UAT data
seeding and role-based validation.

The application is a small internal P&C application with a limited population
of approved users. Talent Mapping already uses Fabric authentication with
application-managed authorization. Group-based authorization is an
implementation choice, not a business requirement.

## Problem Statement

The current model couples business authorization to an Entra token claim that
is not present in the deployed authentication flow. Reconfiguring Entra group
claims may be possible, but it introduces an external provisioning dependency
for a small MVP and does not address the need for explicit Initiative
ownership records.

The application needs an authorization model that:

- retains Entra and Fabric as the identity provider;
- uses a normalized authenticated email as the application authorization key;
- works when group claims are unavailable;
- stores application roles in controlled application data;
- enforces Initiative ownership by Initiative UUID and normalized email;
- applies the same policy to direct function calls and UI workflows;
- preserves authenticated actor identity in audit records; and
- denies access when role or ownership data is missing.

## Decision

Use application-managed authorization behind Rayfin's existing authenticated
session:

```text
Fabric / Entra authentication
        |
        v
Rayfin session and validated token
        |
        v
normalized email from authenticated token
        |
        +--> active UserRole records
        |
        +--> active InitiativeAssignment records
        |
        v
server-side authorization policy
        |
        v
Rayfin function validation and mutation
```

Entra remains responsible for authenticating the person. The application is
responsible for assigning business roles and Initiative ownership.

Normalized email is authoritative for application role and ownership lookups.
The token `sub` is optional audit metadata and should be captured when
available. Display name is informational and an audit snapshot only.

Email is normalized by trimming surrounding whitespace and applying a
case-insensitive comparison policy. The normalized value must be stored
consistently for every `UserRole` and `InitiativeAssignment` lookup.

## Architecture Overview

The authorization layer has three separate concerns:

1. **Authentication** validates the Rayfin session and token claims needed to
  establish identity: issuer, audience, expiry, and a non-empty email claim.
  `sub` may be captured when present but is not required for authorization.
2. **Application role resolution** loads active roles for normalized email from
  `UserRole`.
3. **Resource ownership resolution** loads active assignments for the target
  Initiative UUID and normalized email from `InitiativeAssignment`.

The policy evaluates the resolved roles and ownership before business
validation-dependent mutation work. A client cannot grant itself a role,
assignment, or administrator override through a request payload.

## UserRole Entity Design

The proposed entity is:

```text
UserRole
--------
id
email
role
principalId
displayName
active
createdAt
updatedAt
createdBy
updatedBy
```

Recommended semantics:

- `id`: Rayfin UUID.
- `email`: normalized authenticated email; required and authoritative.
- `role`: one of `Portfolio Administrator`, `Initiative Owner`, or `Viewer`.
- `principalId`: optional token `sub` captured for audit and identity
  traceability; not required for authorization.
- `displayName`: optional display value; not authoritative.
- `active`: required; inactive records do not authorize a caller.
- audit fields: populated by a server-side administration function.

The logical uniqueness constraint is `(email, role)`. A person may hold
more than one role, and effective permissions are the union of active roles.
Role records must not be writable through direct client Data API mutations.
Role assignment and revocation must use a protected server-side function.

## InitiativeAssignment Entity Design

The proposed entity is:

```text
InitiativeAssignment
--------------------
id
initiative_id
email
principalId
assignmentRole
active
createdAt
updatedAt
createdBy
updatedBy
```

Recommended semantics:

- `id`: Rayfin UUID.
- `initiative_id`: the Rayfin Initiative record UUID, not `PRJ-###`.
- `email`: normalized assigned user's email; authoritative for ownership.
- `principalId`: optional assigned user's token `sub` captured for audit and
  traceability; not required for authorization.
- `assignmentRole`: initially `Owner`; future values may include `Lead`,
  `Contributor`, or `Observer`.
- `active`: inactive assignments do not authorize access.
- audit fields: populated by a server-side administration function.

The logical uniqueness constraint is `(initiative_id, email,
assignmentRole)` for active assignments. Ownership is never inferred from
`businessOwner`, `lead`, `initiativeId`, display name, or a Person row.

For MVP, a single active `Owner` assignment per Initiative is recommended.
Portfolio Administrators may manage assignments. Initiative Owners may not
assign themselves or other users.

## Authorization Flow

Every protected function follows this order:

1. Accept the authenticated Rayfin request.
2. Validate issuer, audience, expiry, and a non-empty authenticated email.
3. Normalize the email and resolve active `UserRole` rows for it.
4. Resolve the target Initiative by Rayfin UUID when the action is scoped.
5. Resolve active `InitiativeAssignment` rows for that Initiative and email.
6. Evaluate role and ownership policy.
7. Reject unauthorized requests before mutation-dependent validation.
8. Perform business validation and the approved mutation.
9. Write server-derived audit fields using the authenticated principal.

Missing role, inactive role, missing assignment, or invalid identity data is a
denial. It is never treated as Viewer or Administrator access.

### `createInitiative`

The proposed flow is:

1. Validate the authenticated principal and normalized email.
2. Resolve active `UserRole` records.
3. Require `Portfolio Administrator` or `Initiative Owner`.
4. Validate the Initiative payload, including `PRJ-###` and approved lookup
   values.
5. Create the Initiative with server-generated audit fields.
6. Create an ownership assignment in the same controlled workflow.

An Initiative Owner may create an Initiative only for their own normalized
email. A
Portfolio Administrator may create an Initiative for another principal, but
the owner must be supplied through a controlled assignment input or a separate
assignment function. The free-text `businessOwner` and `lead` fields do not
grant access.

If the MVP cannot provide an atomic transaction across Initiative and
InitiativeAssignment, `createInitiative` must fail closed if the required
assignment cannot be created and must report the incomplete operation for
operator remediation.

### `changeInitiativeStatus`

The proposed flow is:

1. Validate the authenticated principal and normalized email.
2. Resolve the target Initiative by record UUID.
3. Resolve active roles and active assignments.
4. Allow a Portfolio Administrator to operate on any Initiative.
5. Otherwise require an active `Owner` assignment for the caller's normalized
  email.
6. Validate the allowed status transition and supplied reason/notes.
7. Update the Initiative.
8. Append the immutable StatusHistory row using the authenticated actor.

An Initiative Owner assigned to one Initiative cannot change status on another
Initiative. A Viewer cannot change status. Direct status changes through
`updateInitiative` remain prohibited.

### Administrator override

Portfolio Administrator is a portfolio-wide application role. An active
Portfolio Administrator may create, update, and perform approved status
transitions for any Initiative without an InitiativeAssignment row.

This override does not permit changing the authenticated identity, bypass
audit fields, or directly mutating role records through the data API. Role and
assignment administration remains an explicit protected workflow.

### Viewer restrictions

Viewer is read-only. A Viewer may read data permitted by the application's
authenticated data policy but cannot:

- create or update an Initiative;
- change Initiative status;
- create or update StatusHistory;
- create or update delivery records;
- create roles or ownership assignments; or
- invoke administrator functions.

UI controls may reflect these restrictions, but server-side functions remain
the enforcement boundary.

## Security Considerations

### Identity

Normalized email is the authorization key. The resolver must use one defined
normalization policy, at minimum trimming whitespace and comparing without
case sensitivity. The backend must extract email from a trusted authenticated
claim or Rayfin session value, not from a request payload.

Email is less stable than an Entra object ID. Address changes, aliases,
duplicate addresses across identity types, and missing email claims can cause
access loss or misassignment. These are accepted MVP risks for the limited
internal population, provided that email changes are governed and role rows
are reviewed. The token `sub` is optional audit metadata and should be retained
when present, but it does not authorize access. Display name is mutable and is
only captured as an audit snapshot.

### Role administration

`UserRole` is security-sensitive authorization data. Direct GraphQL/Data API
create, update, and delete operations must not be exposed to ordinary
authenticated clients. Administration functions must:

- require an active Portfolio Administrator role;
- validate target principals and role values;
- prevent unauthorized self-elevation;
- audit every grant, change, and revocation; and
- support deactivation when a person leaves or changes responsibility.

### Ownership administration

Initiative assignments must be controlled, audited, and resolved using
Initiative UUID plus normalized email. Missing ownership is a deny, not an
open permission. Assignment changes must not rewrite historical actor
identity. A changed email requires a controlled role and assignment update
before the user can continue operating.

### Token validation

The application should continue validating `iss`, `aud`, and `exp`, and must
require a trusted non-empty email value. Removing group authorization does not
mean accepting arbitrary unsigned or wrong-audience tokens. `sub` may be
validated and recorded when present, but it is not required for authorization
under this ADR.

### Data protection

Role and assignment entities contain identity and authorization data. Their
read access should be limited to the application needs, and their writes
should be server-only. Audit records should retain normalized email and,
when available, the token `sub` as a correlation value.

## Migration Strategy

### Phase 1: Add the model

Add `UserRole` and `InitiativeAssignment`, their schema registrations, server
types, and authorization tests. Keep the existing group resolver available
behind a migration flag if a rollback path is required.

### Phase 2: Backfill access

Create controlled role rows for approved users using their normalized
authenticated email values. Create active Owner assignments for the
Initiatives they may manage. Capture `sub` when available. Use an
administrative migration or protected server function, not direct client
mutations.

### Phase 3: Dual-read validation

Temporarily resolve application roles first and compare the result with the
legacy group-based result in privacy-conscious diagnostic logging. Do not let
diagnostic comparison grant additional access. Resolve and fix mismatches
before cutover.

### Phase 4: Cut over functions

Change `createInitiative`, `updateInitiative`, `changeInitiativeStatus`, and
all Initiative-scoped delivery functions to use `UserRole` and
`InitiativeAssignment`. Retain token identity validation and server-side audit
fields.

### Phase 5: Remove the dependency

After UAT and production validation:

- remove group claim parsing from authorization;
- remove `RAYFIN_ENTRA_GROUP_CLAIM_VALUES`;
- remove `RAYFIN_INITIATIVE_OWNERSHIP_MAP`;
- update deployment and operational runbooks;
- retain migration evidence and audit history; and
- mark the group-based decision superseded.

Rollback should be a deployment decision, not a client-controlled switch.

## Impacted Components

### Data model

- `data/entities.ts`: add `UserRole` and `InitiativeAssignment`.
- `data/schema.ts`: register both entities.
- Generated/deployed schema metadata: regenerate through the normal Rayfin
  deployment process.

### Backend functions

- `functions/src/function_app.ts`: replace group resolution with application
  role and ownership resolution.
- `functions/src/types.ts`: regenerate function contracts if role or assignment
  administration functions are added.
- Existing authorization tests: replace group fixtures with role and assignment
  fixtures; retain token identity validation tests.

Functions requiring policy review include:

- `createInitiative`;
- `updateInitiative`;
- `changeInitiativeStatus`;
- dependency create/update/archive functions;
- StageHistory create/update functions;
- MonthlyUpdate create/update functions; and
- future role and assignment administration functions.

### Frontend

Frontend authentication and Rayfin session handling remain unchanged. The UI
may later load the caller's effective application role for presentation, but
it must not make authorization decisions or expose role-management controls
without a protected backend function.

### Documentation and operations

Update ADR-003 or mark it superseded, `security-model.md`, `ARCHITECTURE.md`,
deployment configuration documentation, access-provisioning runbooks, and UAT
procedures.

## Benefits

- Works with the current authentication flow once a trusted email value is
  available through the Rayfin session or token claims.
- Removes a deployment-critical dependency on missing group claims.
- Makes roles and Initiative ownership explicit application data.
- Supports deterministic local and backend authorization tests.
- Aligns with the existing Talent Mapping operating model.
- Supports controlled UAT provisioning without Entra manifest changes.
- Preserves server-side authorization and stable audit identity.

## Risks

- The application becomes responsible for role lifecycle and deprovisioning.
- A compromised or incorrectly protected role function can grant broad access.
- Role data can become stale when employment or responsibilities change.
- Email-based administrative processes can introduce identity mismatches if
  they do not use the same normalized email policy as request authorization.
- Assignment administration requires an audit and review process.
- Multiple authorization sources during migration can produce confusing
  mismatches unless the cutover is time-bounded and observable.

These risks are acceptable for a small internal MVP only if role and
assignment writes are server-controlled, audited, and periodically reviewed.

## Alternative Approaches Considered

### Configure Entra group claims

This would preserve the current implementation but keeps the application
dependent on Entra token configuration and group provisioning. It is deferred,
not required for this MVP.

### Use Entra app roles

App roles are a sound enterprise option and would produce a `roles` claim, but
the current backend does not consume `roles`. Adopting them would require a
different authorization resolver and Entra app-role provisioning. It is a
future integration path, not the immediate solution.

### Email-only `UserRole`

Accepted for this limited MVP despite its weaker identity stability. It is
simple and resembles the Talent Mapping model, but email is mutable and is not
guaranteed in every token. A trusted session or token email is therefore a
hard prerequisite, and email changes require controlled role and assignment
updates.

### Person entity as the authorization source

Rejected. Person is application directory data and is not the authenticated
identity authority. It may display user information but must not grant roles
without a server-controlled role record keyed to normalized email.

### Client-side role checks

Rejected. UI checks cannot protect direct function calls or API requests.

### Static environment role maps

Rejected as the long-term model. They are difficult to audit and update, and
they do not provide first-class ownership records. They may be used only as a
temporary migration bridge.

## Future Entra Group Integration Path

The application-managed model can later accept Entra groups without changing
business policy if role resolution is abstracted behind a common interface:

```text
resolveEffectiveRoles(normalizedEmail, tokenClaims)
```

A future resolver could:

1. map validated Entra group object IDs to application roles;
2. map Entra app-role values from `roles` to application roles; or
3. use application roles as the canonical source and groups only as an Entra
   provisioning mechanism.

The preferred enterprise path is to assign Entra groups to app roles and have
the token contain stable `roles` values. If implemented, the backend must
explicitly validate and consume `roles`; configuring Entra app roles alone is
not sufficient.

The persisted `UserRole` model can remain the final application policy layer,
with Entra claims used to provision or reconcile access rather than bypassing
ownership checks. If a future integration restores stable Entra claims, the
application may migrate back to `sub` or use a dual-key identity registry.

## Consequences

### Positive consequences

- Authorization no longer depends on unavailable group claims.
- Fabric and Entra remain the authentication boundary.
- Role and ownership state becomes visible, testable, and auditable in the
  application.
- Initiative Owners are limited to explicitly assigned Initiatives.
- Portfolio Administrators retain a clear, controlled override.
- Viewers remain read-only regardless of UI behavior.

### Negative consequences

- New security-sensitive entities and administration workflows are required.
- Access lifecycle management moves partly into the application.
- UAT and production need role backfill and ownership provisioning.
- The application must protect and review authorization data.
- A future Entra integration will require reconciliation rules.

## Implementation Plan

1. Confirm this ADR and define the role-management operating owner.
2. Add `UserRole` and `InitiativeAssignment` with server-only writes.
3. Implement a shared authorization resolver keyed by normalized authenticated
  email.
4. Refactor all protected functions, beginning with `createInitiative` and
   `changeInitiativeStatus`.
5. Add authorization, ownership, denial, and audit tests.
6. Backfill approved UAT users and Initiative assignments.
7. Validate create, update, status transition, administrator override, owner
   restriction, and Viewer denial paths.
8. Deploy and perform UAT without direct data writes.
9. Remove the group-based configuration after successful cutover.
10. Update ADR-003, security documentation, and operational runbooks.

Estimated effort:

- Minimal MVP/UAT path: 3 to 5 engineering days.
- Complete production-ready path with administration, audit, migration, and
  access review tooling: 6 to 11 engineering days.

The estimate excludes Entra administration and organizational approval of
application role assignments.