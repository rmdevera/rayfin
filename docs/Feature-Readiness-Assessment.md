# PNC Workplan Feature Readiness Assessment

## Assessment Context

Administrator provisioning is currently blocked by the Fabric/Rayfin platform authorization model. This assessment identifies which features can continue to be developed and validated without a Portfolio Administrator, and which features depend on administrator provisioning.

The assessment is based on the current frontend, data entities, backend functions, application schema, visible screens, and navigation links in the deployed application assets.

## Authentication

### Current Status

**Partially Implemented**

### Evidence

Authentication is integrated with Microsoft Fabric and Rayfin. The application initializes an authenticated session, provides sign-in and sign-in-again states, displays the signed-in user, and hides the application shell until authentication succeeds. Expired and unauthenticated states are represented in the interface.

The application also validates trusted token information on the server before protected operations. Temporary authentication diagnostics are still present in the frontend and expose session information for troubleshooting.

### Dependencies

- Fabric authentication and the Rayfin authentication service.
- External issuer and audience configuration.
- A valid signed-in user session.
- UserRole is required for application authorization after sign-in.
- Portfolio Administrator and Initiative Owner records are required for role-specific activities.

### Remaining Work

- Remove temporary authentication diagnostics before production validation.
- Complete testing of sign-in, session expiry, sign-out, and re-entry.
- Confirm the expected user identity details are displayed consistently.
- Confirm the deployed issuer and audience configuration in the target environment.

### Testability

**Yes**

Test sign-in, authenticated access, invalid or expired sessions, and session recovery with approved Fabric accounts. Role-specific tests may remain blocked until an administrator and role records exist.

## Dashboard

### Current Status

**Partially Implemented**

### Evidence

The overview screen contains summary cards for active workplans, on-track work, due items, and completed work. It also contains an activity chart, a team-focus panel, navigation, and a recent-workplans table.

The initiative table is loaded from the Rayfin Data API and supports loading, empty, and error states. The displayed metric cards and chart values are currently static screen content rather than being calculated from live records.

### Dependencies

- Authenticated access.
- Initiative read access.
- Available and representative Initiative data.
- Fabric/Rayfin data service availability.
- UserRole may affect which initiatives the user can read or operate on.

### Remaining Work

- Connect summary cards and charts to live data.
- Define and verify metric calculations with the Product Owner.
- Confirm dashboard access and data visibility by user role.
- Add loading and error handling for dashboard metrics.
- Remove or replace placeholder dates and static trend values.

### Testability

**Yes**

Test page loading, initiative loading, empty states, error handling, search, and status filters. Live metric accuracy cannot be fully validated until the metrics are connected to live data.

## Workplans

### Current Status

**Partially Implemented**

### Evidence

The current screen displays recent workplans using Initiative records. Users can search the displayed initiatives and filter them by status. The list shows initiative name, status, stage, scale, business owner, lead, and last update date.

The interface includes a View all link and workplan navigation, but these currently point to page anchors rather than separate implemented routes. The visible New workplan form creates a temporary row in the browser and labels it “Not saved”; it does not persist a Workplan or Initiative record.

### Dependencies

- Authenticated access.
- Initiative read access.
- Initiative data in the target environment.
- Rayfin Data API availability.
- Initiative Owner or Portfolio Administrator authorization for persistent creation and editing.

### Remaining Work

- Define whether Workplan is a separate business entity or a presentation of Initiatives.
- Connect the create form to the approved persistent create workflow.
- Add a workplan list or dedicated workplan route.
- Add workplan detail views.
- Confirm search and filter behaviour against the full approved data set.
- Replace temporary browser-only creation with saved records and clear success/error feedback.

### Testability

**Yes**

Test viewing, search, filters, loading, empty states, and responsive navigation with existing records. Persistent creation and editing require the relevant authorization and backend data path.

## Initiatives

### Current Status

**Partially Implemented**

### Evidence

The data model defines Initiative records with identifiers, status, type, stage, scale, ownership fields, classifications, descriptions, benefits, dates, and audit fields.

Backend Functions exist for creating and updating initiatives, validating initiative identifiers and classifications, and enforcing authorization and ownership rules. The frontend currently reads and displays initiative summaries but does not provide a complete initiative detail, create, or edit workflow. The New workplan form is a browser-only placeholder rather than a persistent Initiative creation screen.

### Dependencies

- Initiative entity and Rayfin Data API.
- UserRole for active application roles.
- InitiativeAssignment for Initiative Owner access.
- Portfolio Administrator access for portfolio-wide actions.
- Initiative Owner access for permitted assigned actions.
- Valid Fabric/Rayfin authentication and authorization configuration.

### Remaining Work

- Build a complete initiative create form using the backend Function contract.
- Build initiative detail and edit views.
- Connect save actions to `createInitiative` and `updateInitiative`.
- Display field validation messages and save failures.
- Confirm ownership and role behaviour with approved test users.
- Add refresh and retry behaviour after successful mutations.

### Testability

**Yes**

Backend validation and authorization can be tested with suitable fixtures and authorized test identities. End-to-end create and edit testing is only partially testable through the current UI and may require administrator provisioning and Initiative Owner records.

## Status Updates

### Current Status

**Partially Implemented**

### Evidence

The backend provides a status-change Function with valid status values, no-op handling, authorization checks, Initiative updates, and creation of a StatusHistory record containing the previous status, new status, time, and actor details.

The frontend does not currently expose a complete status-update control or status-history view. Status changes can therefore be validated through backend tests and controlled function calls, but not through a complete business-user screen.

### Dependencies

- Initiative records.
- UserRole for Portfolio Administrator and Initiative Owner authorization.
- InitiativeAssignment for Initiative Owner ownership checks.
- StatusHistory data access.
- Fabric/Rayfin authentication and Data API availability.

### Remaining Work

- Add a user-facing status update control.
- Display valid status choices and transition messages.
- Add reason and notes capture where required.
- Add status history to initiative details.
- Provide clear handling for no-op, invalid, unauthorized, and failed updates.
- Validate actor and audit information in the user interface and test evidence.

### Testability

**Yes**

Backend status transitions, invalid transitions, authorization, no-op behaviour, and audit history can be tested with controlled data. Full business-user testing is blocked by the missing frontend workflow and, for role-specific cases, administrator provisioning.

## Reporting

### Current Status

**Not Started**

### Evidence

The visible navigation includes a Reports link, but there is no implemented reporting route or report screen in the current frontend. No reporting entity, report query, filter workflow, or export workflow is present in the reviewed UI surface.

Some data entities could support future reporting, but that is not the same as an implemented reporting feature.

### Dependencies

- Agreed reporting requirements and measures.
- Initiative and related data availability.
- Fabric/Rayfin data service.
- Possible external reporting configuration or Fabric reporting artefact.
- Role-based data visibility rules.

### Remaining Work

- Confirm report requirements, audience, measures, and acceptance criteria.
- Design and implement reporting screens or approved Fabric reports.
- Connect report data to live records.
- Implement filters and refresh behaviour.
- Implement export if required and supported.
- Validate totals against agreed source data and access rules.

### Testability

**No**

Blocker: no implemented report screen or reporting workflow is currently available. Requirements and report design can still be prepared.

## Role Management

### Current Status

**Blocked by Administrator Provisioning**

### Evidence

The data model includes UserRole with Portfolio Administrator, Initiative Owner, and Viewer values. Backend authorization resolution reads active UserRole records and InitiativeAssignment records. Protected Functions enforce these roles and ownership rules.

However, UserRole is read-only through the current Data API permission model. The bootstrap and temporary repair Functions cannot create the first UserRole record because Rayfin Functions use the caller's permissions. No user-facing role-management screen is implemented.

### Dependencies

- UserRole data and permissions.
- A provisioned Portfolio Administrator.
- InitiativeAssignment data for ownership administration.
- A supported Fabric/Rayfin administrative provisioning process.
- External identity and email configuration.

### Remaining Work

- Provision the first Portfolio Administrator through the approved platform process.
- Define and implement protected role administration after the first administrator exists.
- Add audited role grant, change, deactivation, and review workflows.
- Prevent self-elevation and unauthorized role changes.
- Remove temporary bootstrap and repair utilities after provisioning.

### Testability

**No**

Blocker: the first Portfolio Administrator has not been provisioned and the current application has no supported in-app role administration workflow.

## User Administration

### Current Status

**Not Started**

### Evidence

The application can read UserRole records for authorization decisions and displays basic signed-in user information. It does not provide a user directory, user search, user activation/deactivation, user profile management, or an administrative user-management screen.

### Dependencies

- Portfolio Administrator access.
- UserRole and possibly Person data.
- Trusted Fabric/Rayfin identity information.
- Approved business rules for user lifecycle and access removal.

### Remaining Work

- Define user administration requirements and ownership.
- Decide whether Person or UserRole is the authoritative user directory.
- Build a protected user list and user detail view.
- Add role and active-state administration through approved server-side workflows.
- Add audit evidence, validation, and deactivation controls.

### Testability

**No**

Blocker: the feature is not implemented. Administrator provisioning is also required before protected user administration can be validated.

## Notifications

### Current Status

**Not Started**

### Evidence

The interface contains a notifications button and visual notification indicator, but no notification data model, notification service, message list, read/unread behaviour, or notification workflow was found. The button does not currently provide a completed notification experience.

### Dependencies

- Agreed notification requirements and delivery channels.
- Possible external email or messaging configuration.
- Initiative and status event sources.
- User identity and notification preferences.
- Fabric/Rayfin platform services if external delivery is required.

### Remaining Work

- Define notification events, recipients, content, and retention.
- Decide whether notifications are in-app, email, or both.
- Add a notification entity or approved external notification service.
- Implement delivery, read/unread state, failure handling, and user preferences.
- Add notification tests and privacy review.

### Testability

**No**

Blocker: notification behaviour is not implemented beyond a visual placeholder.

## Audit History

### Current Status

**Partially Implemented**

### Evidence

The data model includes audit fields on many entities: created time, updated time, created by, and updated by. StatusHistory records are created when an Initiative status changes and include the old status, new status, actor identity, time, reason, and notes.

The backend tests cover append-only status history and complete history rows. The current frontend does not provide a user-facing audit-history view, and there is no general audit search or export feature.

### Dependencies

- StatusHistory entity and Initiative relationships.
- Initiative status-change Function.
- Authenticated user identity and actor details.
- UserRole and InitiativeAssignment for authorized changes.
- Fabric/Rayfin data service.

### Remaining Work

- Add an initiative history view.
- Decide the scope of general audit reporting.
- Add filtering, sorting, and export if required.
- Confirm retention, privacy, and access rules for audit information.
- Validate audit records across all mutation workflows, not only status changes.

### Testability

**Yes**

Backend status-history creation and append-only behaviour can be tested today with controlled data. End-to-end user testing is limited until the status update UI and administrator-dependent authorization setup are available.

# Recommended Development Backlog

The following backlog is ordered by value while administrator provisioning is pending.

1. **Complete authentication hardening and cleanup.** Remove temporary authentication diagnostics, confirm session expiry behaviour, and verify deployment configuration. This protects all later testing and avoids exposing sensitive session details.
2. **Finish the Initiative user journey.** Build initiative detail, create, edit, and save screens using the existing backend Functions and validation contracts.
3. **Finish Status Updates in the user interface.** Add status controls, valid transition handling, reasons and notes, errors, and status-history display.
4. **Replace placeholder Workplan creation.** Connect the New workplan experience to persistent backend data and define the relationship between workplans and initiatives.
5. **Connect Dashboard metrics to live data.** Replace static values and charts with agreed calculations, live queries, loading states, and error handling.
6. **Create initiative and status UAT data.** Prepare approved test records and test users so business workflows can be validated as soon as access is available.
7. **Provision the first Portfolio Administrator.** Complete the platform-owned administrative provisioning step and verify the resulting access through the read-only diagnostic function.
8. **Remove temporary bootstrap and diagnostic utilities.** Retire the bootstrap, repair, and temporary diagnostic paths after successful provisioning and retain only approved operational tooling.
9. **Implement protected Role Management.** Add audited administrator-only role and ownership administration with self-elevation protection.
10. **Implement User Administration.** Add protected user lookup, active-state management, and access-lifecycle controls.
11. **Define and implement Reporting.** Agree measures, build report screens or Fabric reports, add filters and export where required, and reconcile totals.
12. **Implement Notifications.** Agree notification requirements and build the selected in-app or external delivery workflow.
13. **Expand Audit History.** Add user-facing history views and confirm audit coverage, retention, privacy, and reporting requirements across all mutation paths.

This backlog allows productive work to continue immediately while keeping administrator-dependent validation and security-sensitive changes controlled.
