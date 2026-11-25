# UserRole Administration Design

## 1. Recommended architecture

Keep `UserRole` as the source of truth for business authorization. Keep `EmployeeRole` as the source of truth for elevated administration capabilities.

The bridge should be a protected Function boundary:

```text
Authenticated caller
  -> validate token and normalize email
  -> resolve active UserRole records and EmployeeRole grants
  -> authorize UserRole administration from EmployeeRole
  -> create/update/revoke UserRole through server-side Functions
  -> existing Initiative authorization reads UserRole unchanged
```

This is an additive administration layer, not a replacement for `UserRole`:

- `EmployeeRole = system-admin` grants access to the UserRole administration Functions.
- `EmployeeRole = business-admin` may optionally receive a narrower UserRole administration policy.
- `UserRole = Portfolio Administrator | Initiative Owner | Viewer` continues to determine business access.
- `InitiativeAssignment` continues to determine which Initiatives an Initiative Owner may update.

Recommended initial policy:

| EmployeeRole | List UserRole | Grant UserRole | Revoke UserRole | Administer InitiativeAssignment |
|---|---:|---:|---:|---:|
| `system-admin` | Yes | Yes | Yes | No, separate capability |
| `business-admin` | Optional, approved | Optional, limited | Optional, limited | No, separate capability |
| no escalated role | No | No | No | No |

`system-admin` must not be translated into a `Portfolio Administrator` UserRole automatically. It should manage that assignment explicitly through the UserRole Functions. This preserves a visible, revocable business-role record and avoids hidden authorization state.

## 2. Security implications

### Separation of duties

An employee's elevated administrative authority and business authority remain separate records. A system administrator can provision a Portfolio Administrator without automatically becoming one.

### Server-side enforcement

The direct `UserRole` entity should remain read-only to clients. Clients must not receive direct create, update, or delete access. All mutations must pass through Functions that:

- validate the authenticated token;
- normalize and validate the target email and role;
- authorize the caller's active EmployeeRole grant;
- enforce role-specific policy;
- prevent clients from supplying audit fields;
- perform the mutation server-side.

### Privilege escalation risks

The Functions must explicitly address:

- duplicate active grants;
- reactivation of previously revoked grants;
- self-granting or self-revocation, if prohibited by policy;
- revoking the last active Portfolio Administrator;
- granting or revoking `system-admin` through the application, if SQL-only lifecycle remains required;
- assigning roles to untrusted or malformed email addresses;
- stale or inactive EmployeeRole records;
- concurrent grants and revocations;
- audit-field spoofing;
- authorization checks that use the target record rather than only client-supplied values.

Recommended guardrails:

- Normalize emails to lowercase before lookup and write.
- Accept only the fixed UserRole role set.
- Use soft revocation (`active = false`) rather than deleting records.
- Reject duplicate active `(email, role)` grants.
- Protect the final active Portfolio Administrator from accidental revocation unless an explicit break-glass procedure exists.
- Keep `system-admin` grant/revoke SQL-only until the operational process is tested and approved.
- Record the authenticated actor, not a client-provided actor, in audit fields.

### Authorization cache and token timing

Authorization is database-backed and should be resolved on each protected Function invocation. Do not rely on a browser-held role or a long-lived cached authorization result. Revocation should take effect on the next authorization check.

## 3. Entity changes required

### UserRole

No role-model replacement is required. Retain the current fixed role set:

- `Portfolio Administrator`
- `Initiative Owner`
- `Viewer`

Retain the current audit fields and `active` flag. The entity may optionally gain a unique logical constraint or documented uniqueness rule for active `(normalized email, role)` pairs, subject to Rayfin's supported constraints.

No `managedByEmployeeRole` field is recommended. The relationship is authorization policy, not row ownership.

### EmployeeRole

The current entity is sufficient for the bridge:

- normalized `email`;
- free-form lower-case administrative role name;
- `active` flag;
- optional identity metadata;
- audit fields.

Consider adding a policy version or scope only if business-admin permissions become materially different across environments. Do not add it pre-emptively.

### InitiativeAssignment

No entity change is required for UserRole administration. Keep its ownership semantics unchanged.

If assignment administration is later approved, add protected Functions and tests first. An entity permission change alone is insufficient because it would create a direct mutation path.

### Schema registration

`data/schema.ts` already registers `UserRole`, `EmployeeRole`, and `InitiativeAssignment`. The schema should continue to expose those entities as read-only to authenticated clients while Functions own mutations.

## 4. Function changes required

Add a dedicated Function group, separate from `authorizeWrite` and `authorizeMvpAction`:

- `listUserRoles`
- `grantUserRole`
- `revokeUserRole`

Suggested internal helpers:

- `authorizeUserRoleAdministration(context, operation)`;
- `normalizeUserRoleEmail(email)`;
- `normalizeUserRoleName(role)`;
- `validateUserRoleMutation(target, operation, caller)`;
- `hasActivePortfolioAdministrator(data)`.

### Authorization path

Each Function should call the existing caller resolution path, which already returns both:

- `roles` from active `UserRole` records;
- `escalatedRoles` from active `EmployeeRole` records.

The new administration authorization should inspect `escalatedRoles` only for access to these management Functions. It should not alter `isActionAllowed`.

Recommended policy implementation:

```text
system-admin -> list, grant, revoke all fixed UserRole values
business-admin -> list only initially
business-admin -> grant/revoke only after an explicitly approved narrowed policy
```

If business-admin mutation is approved, use an allowlist such as:

- may grant/revoke `Viewer`;
- may grant/revoke `Initiative Owner`;
- may not grant/revoke `Portfolio Administrator`;
- may not revoke the caller's own administration capability;
- may not revoke the last active Portfolio Administrator.

### Existing bootstrap Functions

`bootstrapAdministrator` and `temporaryRepairAdministrator` should remain isolated break-glass/bootstrap paths. They should not become the general UserRole administration mechanism.

After the bridge is deployed and a system-admin exists, normal Portfolio Administrator provisioning should use `grantUserRole`.

### Existing business authorization

Do not change:

- `authorizeWrite`;
- `isActionAllowed`;
- Initiative Owner assignment checks;
- status transition authorization;
- `authorizeMvpAction`'s business-role result contract.

This ensures `system-admin` administers business roles without silently acquiring business permissions.

## 5. UI changes required

Add a protected User roles administration view, separate from Employee roles administration.

### System-admin experience

Provide:

- list of active and optionally historical UserRole records;
- target email input;
- fixed role selector containing the three UserRole values;
- grant action;
- revoke action;
- clear result and error states;
- confirmation for revoking Portfolio Administrator or Initiative Owner;
- indication that the signed-in user is acting as a system administrator.

Do not expose a free-form role input for UserRole. Unlike EmployeeRole, UserRole is intentionally fixed.

### Business-admin experience

Hide mutation controls unless the server explicitly reports the approved capability. Do not infer this from the presence of a business-admin string in browser state.

If business-admin is list-only, render the same table without grant/revoke controls. If limited mutation is later approved, show only the allowed role options and actions returned by the server policy.

### UI security boundary

The UI is a convenience layer only. Hiding controls must never be treated as authorization. Every list, grant, and revoke request must be authorized again by the server.

## 6. Audit requirements

Every UserRole mutation should record:

- target email, normalized;
- target role;
- operation: grant, reactivate, or revoke;
- target record ID;
- previous active state, where applicable;
- new active state;
- authenticated actor principal ID;
- authenticated actor email/UPN;
- actor EmployeeRole used for authorization;
- timestamp;
- reason or change ticket, if required by governance.

The current UserRole audit fields are necessary but may not be sufficient for a complete administrative history because an update overwrites `updatedBy` and `updatedAt`.

Recommended design:

- retain UserRole audit fields for current-row provenance;
- add an append-only `UserRoleChangeHistory` entity or equivalent audit sink for every grant, reactivation, and revoke;
- make the audit entity read-only to clients;
- write the history row in the same Function operation as the UserRole mutation where transactional support permits;
- record failure or partial-completion behavior explicitly if transactions are unavailable.

EmployeeRole changes should follow the same append-only audit principle. SQL-only system-admin changes need database audit logging or an approved operator change record because they bypass the application Functions.

## 7. Can UserRole remain `@authenticated('read')`?

Yes, and it is recommended.

`@authenticated('read')` allows authenticated reads while preventing direct client mutation. The new Functions become the controlled write boundary.

This is preferable to changing UserRole to `@authenticated('*')`, which would allow clients to bypass the policy checks unless Rayfin adds an additional server-side permission layer that is independently verified.

The same principle should continue to apply to `EmployeeRole` and `InitiativeAssignment`.

## 8. Should InitiativeAssignment administration also be added?

Yes, but as a separate, explicitly scoped capability rather than an automatic consequence of UserRole administration.

Recommended design:

- add a distinct EmployeeRole capability such as `assignment-admin`, or add a server-side policy scope to `system-admin`;
- initially allow `system-admin` only if operational governance requires it;
- keep `business-admin` excluded unless separately approved;
- add Functions such as `listInitiativeAssignments`, `grantInitiativeAssignment`, and `revokeInitiativeAssignment`;
- preserve the existing `Initiative Owner` authorization rule: only active assignments with `assignmentRole = 'Owner'` grant ownership access;
- use soft revocation and append-only audit history;
- prevent assignment of invalid Initiative IDs and duplicate active owner assignments.

Do not make every system-admin a Portfolio Administrator or Initiative Owner as a shortcut. Assignment administration should manage assignments, not change their meaning.

## 9. Migration impact

The migration is additive and low risk if existing business authorization remains unchanged.

### Data migration

- No existing UserRole records need to change.
- Existing EmployeeRole records remain valid.
- Provision at least one system-admin through the approved SQL process.
- Verify normalized email values and active flags.
- Use the new UserRole Function to provision or repair Portfolio Administrator records after deployment.
- Do not bulk-convert `Person.role`; it is legacy and is not part of active authorization.

### Deployment sequence

1. Deploy the Function and UI changes that add UserRole administration.
2. Confirm schema metadata and entity permissions.
3. Confirm the EmployeeRole system-admin grant exists.
4. Test listing UserRole records as system-admin.
5. Grant a controlled test UserRole.
6. Verify the test identity's business authorization.
7. Verify revoke and reactivation behavior.
8. Remove or restrict temporary bootstrap paths according to the approved operational process.

### Compatibility

Existing clients that read UserRole continue to work. Existing Initiative authorization behavior remains unchanged. New Functions and UI are additive.

## 10. Implementation plan

### Phase 1: policy and tests

1. Approve the system-admin and business-admin policy matrix.
2. Decide whether system-admin lifecycle remains SQL-only.
3. Define the last-Portfolio-Administrator protection rule.
4. Add Function tests for list, grant, duplicate rejection, reactivation, revoke, invalid role, inactive caller, and unauthorized caller.

### Phase 2: server Functions

1. Add UserRole input/output contracts.
2. Add `authorizeUserRoleAdministration`.
3. Add normalization and fixed-role validation.
4. Add list, grant, and revoke Functions.
5. Add audit history writes.
6. Keep `authorizeWrite`, `isActionAllowed`, and `authorizeMvpAction` unchanged.

### Phase 3: UI

1. Add the User roles administration page.
2. Load capability state from the server.
3. Render list-only or mutation controls according to server policy.
4. Add confirmation and feedback states.
5. Test system-admin and business-admin experiences separately.

### Phase 4: InitiativeAssignment administration

1. Decide whether a separate `assignment-admin` capability is required.
2. Define scope and last-owner safeguards.
3. Add protected Functions and append-only audit history.
4. Add UI only after the server contract and policy are approved.

### Phase 5: rollout and validation

1. Run backend tests, typecheck, frontend build, and diff checks.
2. Deploy to a non-production environment.
3. Seed or verify system-admin access through SQL.
4. Validate UserRole grant and revoke using a test identity.
5. Confirm Initiative create, edit, ownership, and status behavior remains unchanged.
6. Review audit records.
7. Deploy to production under a documented change record.

## Decision summary

- Keep `UserRole` as the business authorization source of truth.
- Use `EmployeeRole` to authorize management Functions, not to silently grant business permissions.
- Keep `UserRole` as `@authenticated('read')`.
- Add protected UserRole list/grant/revoke Functions for system-admin.
- Start business-admin as list-only unless limited mutation is explicitly approved.
- Treat InitiativeAssignment administration as a separate capability and separate implementation.
- Preserve existing Initiative authorization logic and add audit history before broad rollout.
