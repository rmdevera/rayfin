# P&C Initiative Portfolio Security Model

## Purpose and scope

This model is for a Rayfin application used only by managers in Service Group
P&C. It covers Initiative, ExternalInitiative, Dependency, Milestone,
StageHistory, MonthlyUpdate, and future MonthlyUpdateHistory access.

The workbook is a portfolio-management source, not an identity source. The
security boundary must come from Entra ID claims and server-side authorization,
not from hidden UI controls, workbook owner text, or the `Person.role` field.

The current Rayfin configuration enables authentication, protected static
hosting, data read/write scopes, and application-authenticated functions. The
current entities expose authenticated access broadly, so this document is a
security design and implementation target, not a claim that authorization is
already enforced.

B7 implements the MVP authorization foundation through the
`authorizeMvpAction` server function. It validates the authenticated token's
issuer, audience, expiration, `sub`, and `groups` claims, then maps Entra group
object IDs to the approved role groups through server-only configuration. It
also uses a server-configured Initiative ownership map. It does not use
free-text owner, lead, or email fields and does not change entity permissions
or add UI route protection.

## Security principles

1. Deny by default for data writes and privileged reads.
2. Scope every user to the P&C Service Group boundary before applying business
   permissions.
3. Use Entra object IDs or stable application principals for authorization;
   names and email addresses are display data only.
4. Enforce authorization in server-side functions and data policies. UI
   visibility is a usability feature, not a security control.
5. Keep ownership separate from administration. An Initiative Owner may manage
   assigned delivery data but cannot grant access or change security policy.
6. Treat MonthlyUpdateHistory as immutable once introduced.
7. Preserve least privilege for dependencies and external initiatives while
   allowing enough visibility to understand portfolio impact.
8. Log authorization decisions and security-sensitive changes in the future
   audit design without placing audit behavior in the UI.

## Entra ID group strategy

Use dedicated, security-enabled Entra groups for application roles. Prefer
assignment to role groups over assigning users directly to the application.
Group membership decisions should be owned by P&C Portfolio Administrators,
with periodic access review and an owner for every group. The actual Entra
changes may still be performed by delegated identity administrators under that
approved decision process.

### Example groups

| Group | Purpose | Recommended membership |
| --- | --- | --- |
| `SG-PC-Rayfin-Users` | Service Group P&C application boundary | All approved P&C managers who need access |
| `SG-PC-Rayfin-Portfolio-Administrators` | Portfolio-wide administration and controlled writes | Small number of P&C portfolio administrators |
| `SG-PC-Rayfin-Initiative-Owners` | Users who may own or update assigned Initiatives | P&C managers with Initiative ownership responsibilities |
| `SG-PC-Rayfin-Viewers` | Read-only portfolio access | P&C managers who inspect but do not edit |
| `SG-PC-Rayfin-Audit-Readers` | Future read-only access to audit history | Portfolio governance, assurance, or delegated reviewers |
| `SG-PC-Rayfin-Security-Administrators` | Future role/group administration, separate from content administration | Very small identity-administered group |

`SG-PC-Rayfin-Users` is the coarse application boundary. A user must be a
member of it and at least one role group. Membership in multiple role groups is
allowed; effective permissions are the union of allowed permissions, except
that no role can override immutable-history or deny rules.

Do not use a broad corporate `All Employees` group. Do not treat the current
Rayfin `Administrator` value or a user-entered Person row as proof of Entra
membership. If Fabric or Rayfin supports app roles, map these groups to app
roles and pass the resulting claims to server-side functions. Otherwise resolve
group membership through a trusted application registration or a controlled
claims mapping layer.

Production configuration must provide all of the following server-only
variables:

- `RAYFIN_ENTRA_ISSUER`: the exact HTTPS Entra issuer URL expected in `iss`.
- `RAYFIN_ENTRA_AUDIENCE`: the exact application audience expected in `aud`.
- `RAYFIN_ENTRA_GROUP_CLAIM_VALUES`: a JSON object mapping each approved group
  name to a non-empty array of Entra group object IDs.
- `RAYFIN_INITIATIVE_OWNERSHIP_MAP`: a JSON object mapping Initiative record
  UUIDs to arrays of Entra principal object IDs.

The required group configuration has this shape. The values must be Entra
object IDs, not display names:

```json
{
  "SG-PC-Rayfin-Users": ["11111111-1111-4111-8111-111111111111"],
  "SG-PC-Rayfin-Portfolio-Administrators": ["22222222-2222-4222-8222-222222222222"],
  "SG-PC-Rayfin-Initiative-Owners": ["33333333-3333-4333-8333-333333333333"],
  "SG-PC-Rayfin-Viewers": ["44444444-4444-4444-8444-444444444444"]
}
```

The function fails closed when any required variable is missing, malformed, or
contains an empty group mapping. The ownership mapping key is the Initiative
Rayfin record UUID, never the human-facing `PRJ-###` business identifier.

For example:

```json
{
  "6f2e7d2a-0e61-4d62-a4d3-7f4b4c0f1a20": [
    "entra-owner-object-id"
  ]
}
```

The authorization helper receives this same record UUID as `initiative_id` for
an Initiative or a child record whose ownership is inherited from its source
Initiative. `initiativeId` values such as `PRJ-013` remain business and display
identifiers only; they must not be used to resolve authorization ownership.

The function requires an exact trusted issuer and audience, a non-expired
numeric `exp`, a non-empty `sub`, and a non-empty `groups` array containing
Entra object IDs. Entra group overage indicators such as `hasgroups` or
`_claim_names.groups` are rejected because this MVP has no configured group
resolution endpoint. A caller must be provisioned with the required group
claims before authorization can succeed.

## Roles

The business roles are intentionally narrower than a generic platform
administrator:

- **Portfolio Administrator**: manages the P&C portfolio and security-safe
  operational data, but is not automatically an Entra or database administrator.
- **Initiative Owner**: accountable manager for an assigned Initiative and its
  delivery records.
- **Read-only Viewer**: can inspect permitted P&C portfolio data but cannot
  create, edit, delete, or administer records.
- **Audit Reader**: optional future role for immutable history and audit review;
  it does not grant current-record write access.
- **Security Administrator**: optional future identity role for group and
  policy administration; it does not imply portfolio editing rights.

Portfolio Administrator is the canonical administrative role for this
application. Do not expose separate `Administrator` or `Portfolio Manager`
business roles in the authorization model.

## Record ownership model

### MVP ownership

Use the existing Initiative `businessOwner` and `lead` fields as accountable
business data, but do not use their free-text values for authorization. At MVP:

- Portfolio Administrators own the assignment decision.
- Each Initiative has one accountable Initiative Owner represented by a stable
  Entra object ID in the authorization mapping layer.
- `businessOwner` may remain the human-readable display value and must be kept
  consistent with the assigned principal.
- `lead` identifies the operational lead and may be a second assigned principal,
  but it does not automatically receive administration rights.
- ExternalInitiative ownership follows the same pattern using
  `externalBusinessOwner` and `externalLead`.
- Assignment changes are Portfolio Administrator actions and must be included
  in the future audit trail.

Because the current entity does not contain principal-ID ownership fields, the
MVP authorization layer should maintain a controlled mapping keyed by the
Initiative Rayfin record UUID and Entra object ID, or use a trusted server-side
ownership registry. The mapping must resolve to an existing Initiative record;
its `initiativeId` value is not part of the authorization lookup. Do not infer
ownership by matching names, email strings, business identifiers, or the
current Person entity role.

### Future ownership

Add a first-class assignment model, for example an InitiativeAssignment
relation with:

- Rayfin record ID
- Entra object ID or application principal ID
- assignment role: Owner, Lead, Contributor, or Observer
- effective start and end dates
- assignment status
- assigned by and assigned at

Use effective-dated assignments if ownership changes need historical accuracy.
The server should resolve ownership from this model and reject stale or expired
assignments. A single Owner remains accountable; multiple Contributors may
edit only the records and fields allowed by policy.

## Final MVP permissions matrix

`C` means Create, `R` Read, `U` Update, `A` Archive, and `D` Delete. `Assigned`
means only for Initiatives owned by the user or records owned by those
Initiatives. `Server` means no direct interactive write; the server creates the
record as part of an authorized operation. A dash means no permission.

| Resource | Portfolio Administrator | Initiative Owner | Viewer |
| --- | --- | --- | --- |
| Initiative | C/R/U/A/D, all P&C records | C; R full portfolio; U assigned; A/D - | R full portfolio |
| External Initiative | C/R/U/A/D, all records | R full portfolio; U assigned; C/A/D - | R full portfolio |
| StageHistory | C/R/U/A/D, all records | R full portfolio; C/U assigned; A/D - | R full portfolio |
| Dependency | C/R/U/A/D, all records | R full portfolio; C/U/A assigned source; D - | R full portfolio |
| MonthlyUpdate | C/R/U/A/D, all records | R full portfolio; C/U assigned Initiative; A/D - | R full portfolio |
| MonthlyUpdateHistory (future) | R; append via Server; U/A/D - | R assigned; append via Server; U/A/D - | - |

Initiative Owners may create Initiatives. The server must assign the creator as
owner, validate the P&C application boundary, and prevent scope elevation.
All P&C managers may read the full portfolio; no business-area segmentation is
required for MVP. External Initiatives and Monthly Updates have the same read
visibility as internal Initiatives and are not sensitive for MVP.

No role has direct control over `overallRAG`: it is always
calculated server-side from the four component RAG values. Viewers can read
that result but cannot submit or override it.

## Portfolio Administrator permissions

Portfolio Administrators may:

- create, read, and update all P&C Initiative and ExternalInitiative records;
- assign and reassign Initiative Owners and Leads;
- approve and make Entra group membership decisions for the P&C application;
- create, update, resolve, and archive Dependencies across the P&C portfolio;
- create and edit Milestones, StageHistory, and MonthlyUpdates;
- correct controlled classifications and identifiers through approved server
  validation;
- view all current portfolio records and future audit history; and
- approve or perform controlled delete/cancel operations where deletion is
  supported by the data-retention policy.

They may not bypass server validation, rewrite immutable history, directly
perform identity-platform administration, or grant themselves elevated
privileges. They own the membership decisions for the application groups, but
the future Security Administrator role remains separate from portfolio access.
Destructive actions should be archive/cancel by default, with hard delete
restricted to a separate retention process.

## Initiative Owner permissions

Initiative Owners may create Initiatives and read the full P&C portfolio. They
may update records assigned to them.
For an assigned Initiative they may:

- update Initiative delivery fields, narrative, classifications, status, and
  lifecycle data subject to validation;
- create and update Milestones and StageHistory;
- create and update the Initiative's MonthlyUpdate for the reporting month;
- create and update Dependencies whose source Initiative is assigned to them;
- resolve or archive those source Dependencies when appropriate; and
- read related target Initiative or ExternalInitiative data needed to understand
  the dependency.

They may not reassign ownership, alter another owner's Initiative, delete
history, change group membership, or create a dependency that exposes more data
than the target's read policy permits. An Owner should not update a monthly
record after reassignment unless the effective assignment policy explicitly
allows it.

## Read-only viewer permissions

Viewers may read the full P&C portfolio data needed for management reporting:

- Initiative and ExternalInitiative summaries;
- current classifications, status, stage, milestones, and current RAG values;
- dependency summaries, including target identifiers and criticality; and
- approved dashboards and exports.

Viewers may not invoke write functions, create comments or updates, edit
filters into a data-export bypass, read security mappings, read confidential
assignment metadata, or view future audit history unless separately assigned
the Audit Reader role. API authorization must reject writes even if a viewer
calls the endpoint directly.

## Monthly Update permissions

Monthly Updates are current-state records at one `(initiative_id,
reportingMonth)` grain.

- Portfolio Administrators may create or edit any MonthlyUpdate.
- Initiative Owners may create or edit only the update for an assigned source
  Initiative.
- Viewers have read-only access.
- The server normalizes the month, validates the four component RAG values,
  calculates `overallRAG`, and ignores client-supplied overall RAG.
- The eventual upsert must enforce the database uniqueness constraint and
  safely resolve concurrent creates.
- Once MonthlyUpdateHistory exists, ordinary users edit the current row through
  the upsert function; they do not edit history directly.
- Audit Readers may inspect history but cannot alter the current MonthlyUpdate
  unless they also hold an operational role. Audit Reader is deferred from the
  MVP role set.

Monthly commentary and next actions should follow the same Initiative scope as
RAG fields. If the application later distinguishes sensitive commentary, add a
separate field-level policy rather than broadening all portfolio access.

## Dependency permissions

Dependencies are owned by their source Initiative. The owner of the source may
create, update, resolve, and archive the Dependency. The target owner does not
need write access to the dependency, but can read the dependency if the target
is in the user's permitted P&C scope.

Dependency creation must be server-validated for:

- source Initiative ownership or Portfolio Administrator privilege;
- exactly one Initiative or ExternalInitiative target;
- target existence and target type consistency;
- no self-dependency;
- approved dependency type, criticality, and status; and
- visibility of the target record to the caller.

A target's owner may be notified of an incoming dependency in the future, but
notification does not grant permission to edit the source dependency. Archive
and status changes remain source-owner or Portfolio Administrator operations.

## Audit history permissions

The future MonthlyUpdateHistory is append-only and server-managed.

- The write path appends the previous current state before changing the current
  MonthlyUpdate.
- No interactive role may update or delete a history row.
- Portfolio Administrators may read all history for P&C portfolio governance.
- Initiative Owners may read history for assigned Initiatives.
- Viewers cannot read history by default; this is a future-state control for
  immutable history. Monthly Updates themselves are readable by all authorized
  users in the MVP.
- Audit Readers may read immutable history across the approved P&C scope but
  cannot edit current records unless separately assigned another role.
- Security Administrators may review authorization events, not necessarily
  business commentary, unless separately granted Audit Reader access.

History reads should be filtered by P&C scope and assignment. Retention,
legal-hold, export, and redaction rules need a formal information-governance
decision before production audit history is enabled.

## Recommended MVP model

1. Require membership in `SG-PC-Rayfin-Users` plus one of the three MVP role
  groups: Portfolio Administrator, Initiative Owner, or Viewer.
2. Use Portfolio Administrator as the sole canonical administrative role.
3. Enforce all writes through server-side functions that resolve Entra claims and
   reject unauthorized calls independently of the UI.
4. Use a controlled server-side ownership mapping keyed by Initiative Rayfin
  record UUID for Initiative assignments because current free-text owner fields
  and `PRJ-###` business identifiers are not authorization keys.
5. Give Portfolio Administrators portfolio-wide operational access; scope
   Initiative Owners to assigned source Initiatives; make Viewers read-only.
6. Scope Dependencies to their source Initiative and require target visibility.
7. Keep MonthlyUpdate `overallRAG` server-calculated and use the normalized
   `(initiative_id, reportingMonth)` uniqueness rule.
8. Treat Monthly Updates, External Initiatives, and the full portfolio as
  readable by all authorized P&C users.
9. Do not expose MonthlyUpdateHistory until its immutable append-only write path
  and read policy are implemented.
10. Narrow the current broad authenticated entity permissions before production;
   authenticated access alone is not sufficient for this model.

B7 implements the group/role mapping, P&C boundary check, ownership-aware
resource/action decision helper, and `authorizeMvpAction` function. Individual
data write paths must call this authorization decision before performing
writes.

This MVP intentionally does not implement field-level confidentiality,
self-service access requests, business-area segmentation, special retention or
legal-hold handling, concurrent-write locking, or automated audit history.

## Recommended future-state model

Move to policy-based authorization combining:

- Entra role/group claims for application-wide roles;
- first-class effective-dated InitiativeAssignment records for ownership;
- P&C organizational scope and optional future portfolio or business-unit
  boundaries;
- field-level policies for sensitive commentary and assignment metadata;
- immutable MonthlyUpdateHistory and general AuditEvent records;
- database uniqueness and concurrency-safe upsert for MonthlyUpdate;
- periodic Entra access reviews, joiner/mover/leaver automation, and emergency
  access procedures; and
- monitored authorization decisions with alerting for repeated denials or
  privilege changes.

Future roles may include Portfolio Administrator, Initiative Owner, Contributor,
Audit Reader, Security Administrator, and Viewer. Use role separation so no
single business role can silently grant access, alter history, and approve its
own privileged changes.

## Decisions required before authorization implementation

- Confirm the authoritative Entra group owner and access-review cadence; MVP
  ownership is assigned to P&C Portfolio Administrators.
- Confirm the technical mechanism for mapping Entra object IDs to Initiative
  record UUIDs before B7 authorization is implemented. The mapping must not be
  keyed by `PRJ-###` business identifiers.
- Confirm whether Monthly commentary or next actions should remain non-sensitive
  if their content changes after MVP.
- Confirm the future retention policy for MonthlyUpdateHistory when audit
  history is introduced; no special MVP retention or legal-hold requirement is
  currently identified.
