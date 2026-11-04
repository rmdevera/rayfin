# ADR-003: Authorization and Ownership Strategy

## Plain-English Summary

The application must decide who may view or change a record using a trusted
identity, not by relying on which buttons happen to be visible on screen. A
person's directory ID is the stable identity used for that decision. Names and
email addresses are useful for display, but they can change and should not
control access.

This decision puts the access check on the server. Broad business roles such
as administrator, portfolio manager, business owner, and viewer are mapped
from trusted Entra information. Initiative ownership is checked against the
specific Initiative being changed. A user who is allowed to work on one
Initiative is not automatically allowed to change every Initiative.

## Status

Accepted. Implementation remains subject to deployment configuration review,
claim-mapping validation, and authorization test coverage.

## Context

The portfolio contains Initiatives, Monthly Updates, dependencies,
milestones, stage history, and audit history. Access decisions need both a
person's role and, for ownership-scoped actions, the Initiative involved.

The current Rayfin deployment exposes authenticated access and uses server-side
functions for business authorization. The approved model maps Entra claims to
application roles and ownership mappings. The Person entity is an application
directory and is not the source of truth for Entra identity claims.

The audit contract also records `changedByObjectId`,
`changedByDisplayName`, and `changedByUPN`. The Object ID is authoritative;
the display name and UPN are immutable reporting snapshots only.

## Problem Statement

Client-side controls cannot enforce authorization. A hidden or disabled button
does not prevent a direct API request, a replayed request, or a request made by
another client. Conversely, using a mutable name or UPN as an access key can
break when directory information changes or when values are not unique.

The system needs a consistent server-side policy that:

- authenticates the caller;
- validates the token issuer and audience;
- maps trusted Entra group or claim values to business roles;
- checks ownership for Initiative-scoped operations;
- applies the same policy to direct function calls and UI workflows; and
- preserves a reliable actor identity in audit history.

## Decision

Use server-side, claim-aware authorization based on Microsoft Entra identity.

### Authoritative identity

Use the authenticated Entra principal Object ID as the stable identity key for:

- authorization decisions;
- Initiative ownership mappings;
- audit actor identity; and
- traceability across current and historical records.

Use display name and UPN only as reporting attributes captured at write time.
Never use them as the sole authorization key, ownership key, or durable audit
identity.

### Role model

The approved business roles and broad permissions are:

| Business role | Allowed operations |
| --- | --- |
| Administrator | Full access and administration |
| Portfolio Manager | Create and edit Initiatives, Monthly Updates, and milestones |
| Business Owner | Update assigned Initiatives and their applicable records |
| Viewer | Read only |

The deployed function implementation may use its current internal role names
and group mappings, but the externally approved business meaning must remain
consistent. Role membership must be derived from validated Entra claims or
configured Entra group Object IDs, not from request payload values or UI state.

### Resource-scoped ownership

For an ownership-scoped write, the server must resolve the target Initiative
record and verify that the caller's Object ID is mapped to that Initiative or
has a broader role that grants the operation.

The human-readable `PRJ-###` identifier is not an authorization key. The
Initiative record UUID is the resource identity used for lookup and ownership
comparison.

Ownership mappings must be explicit, auditable, and environment-specific. A
missing mapping denies an ownership-scoped operation; it must not be interpreted
as unrestricted access.

### Authorization order

The authoritative write path must perform checks in this order:

1. authenticate the request;
2. validate issuer and audience;
3. extract the principal Object ID and trusted role/group claims;
4. resolve the target resource by record UUID and normalized business key;
5. evaluate the role and ownership policy;
6. reject unauthorized requests before validation-dependent mutation work; and
7. only then perform business validation and the approved database mutation.

For Monthly Update revisions, authorization occurs before the Fabric SQL stored
procedure is invoked. The SQL procedure receives the verified actor snapshot
and performs controlled data mutation; it does not replace the human-facing
application authorization policy.

### Deny-by-default behavior

Unauthenticated callers cannot perform protected operations. Authenticated
callers without the required role or ownership mapping are denied. Missing,
malformed, expired, wrong-issuer, wrong-audience, or ambiguous claims are not
silently treated as viewer or administrator access.

Read and write permissions remain distinct. `MonthlyUpdateHistory` is
read-only through normal client APIs, and only the approved server-side write
path may append history.

## Alternatives Considered

### Client-side role checks only

Rejected. UI checks improve usability but do not protect function endpoints,
GraphQL calls, or direct requests.

### Person record as the identity authority

Rejected. The Person entity can support application directory data but is not
the source of truth for authenticated Entra claims. Directory records can be
stale or incomplete.

### Display name or UPN as the identity key

Rejected. Names and UPNs can change, may not be unique over time, and are not
as stable as the Entra principal Object ID.

### Human-readable Initiative ID as ownership key

Rejected. `PRJ-###` is a business identifier, not the database resource identity
and should never be the authorization join key.

### Database identity as the human actor

Rejected for business audit attribution. The Fabric SQL connection uses the
function application identity, while the history row must identify the
validated human caller. Both identities may be logged for different purposes,
but they represent different actors.

### Broad authenticated-role access

Rejected for writes. Authenticated access may support baseline reading, but
role and ownership checks are required for business-sensitive mutations.

## Rationale

Entra Object ID provides a stable, machine-verifiable identity that aligns with
the platform authentication model and remains useful when a person's name,
email address, or organizational assignment changes.

Server-side authorization is the only control that applies consistently across
clients and cannot be bypassed by manipulating the UI. Combining broad roles
with resource ownership expresses the business rule accurately: administrators
and designated managers may have broad access, while business owners are
limited to assigned Initiatives.

Keeping authorization in the Rayfin function before SQL mutation also preserves
separation of concerns. The function understands the authenticated human and
business policy; the database procedure provides a narrow, atomic persistence
operation and does not become an alternative authorization API.

Capturing immutable display-name and UPN snapshots alongside the Object ID
supports readable audit and Power BI reports without allowing mutable directory
attributes to change historical attribution.

## Consequences

### Positive consequences

- Direct API calls receive the same authorization policy as UI actions.
- Ownership is tied to the correct Initiative resource rather than a display
  identifier.
- Audit history has a stable actor key and readable historical attributes.
- SQL procedure permissions can be kept narrow and separate from human role
  evaluation.
- Role and ownership decisions can be tested independently from persistence.
- Deny-by-default behavior reduces accidental over-permissioning.

### Negative consequences

- Entra claim configuration and group Object ID mappings must be maintained per
  environment.
- Group overage, missing claims, token expiry, and issuer/audience mistakes
  require explicit error handling.
- Ownership changes need a controlled administration process and auditability.
- Display name and UPN snapshots introduce duplicated personal data and require
  retention and access controls.
- A function using a service principal or managed identity has a different
  database identity from the human caller, so both identities must be kept
  conceptually separate.
- Authorization failures can be difficult to diagnose without structured,
  privacy-conscious correlation logs.

## Future Considerations

- Replace configuration-only ownership mappings with a governed persisted
  ownership model if the number of Initiatives or owners grows.
- Define the exact Entra group-to-business-role mapping and administration
  workflow for production.
- Add explicit support and tests for group overage claims if group membership
  can exceed token limits.
- Consider a policy service or centralized authorization helper if additional
  server-side functions must share the same decisions.
- Review whether Portfolio Manager and Administrator should be split into
  separate technical roles with narrower permissions.
- Establish access review, retention, and privacy controls for immutable UPN
  and display-name snapshots.
- Define how ownership transfers affect future writes while preserving the
  original actor attribution in existing history rows.
- Ensure Power BI row-level security, if introduced, uses stable Object IDs or
  approved security groups rather than names or UPNs.
- Verify that the Fabric SQL runtime identity has only procedure execution
  rights and cannot bypass the Rayfin authorization boundary through direct
  table access.

## Related Specifications

- [ADR-001-Audit-Persistence-Strategy.md](ADR-001-Audit-Persistence-Strategy.md)
- [audit-sql-architecture.md](audit-sql-architecture.md)
- [audit-pattern.md](audit-pattern.md)
- [ARCHITECTURE.md](../../ARCHITECTURE.md)
