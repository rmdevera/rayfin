# PNC Workplan Feature Readiness Assessment

## Assessment Context

Administrator provisioning is currently blocked by the Fabric/Rayfin platform authorization model. This assessment identifies which features can continue to be developed and validated without a Portfolio Administrator, and which features depend on administrator provisioning.

The assessment is based on the current frontend, data entities, backend functions, application schema, visible screens, and navigation links in the deployed application assets.

## Authentication

### Current Status

**Partially Implemented**

### Evidence

Authentication is integrated with Microsoft Fabric and Rayfin. The application initializes an authenticated session, provides sign-in and sign-in-again states, displays the signed-in user, and hides the application shell until authentication succeeds. Expired and unauthenticated states are represented in the interface.

The application also validates trusted token information on the server before protected operations. Temporary authentication diagnostics are intentionally retained for later bootstrap troubleshooting.

### Dependencies

- Fabric authentication and the Rayfin authentication service.
- External issuer and audience configuration.
- A valid signed-in user session.
- UserRole is required for application authorization after sign-in.
- Portfolio Administrator and Initiative Owner records are required for role-specific activities.

### Remaining Work

- Complete testing of sign-in, session expiry, sign-out, and re-entry.
- Confirm the expected user identity details are displayed consistently.
- Confirm the deployed issuer and audience configuration in the target environment.
- Remove temporary diagnostics only after bootstrap troubleshooting and the replacement operational process are complete.

### Testability

**Yes**

Test sign-in, authenticated access, invalid or expired sessions, and session recovery with approved Fabric accounts. Role-specific tests may remain blocked until an administrator and role records exist.

## Dashboard

### Current Status

**UAT Ready with Diagnostics Retained**

### Evidence

The overview screen contains live summary cards for Active, On hold, Completed, and Completion rate. The status chart and portfolio health panel are calculated from the loaded Initiative records. The initiative table supports loading, empty, and error states.

### Dependencies

- Authenticated access.
- Initiative read access.
- Available and representative Initiative data.
- Fabric/Rayfin data service availability.
- UserRole may affect which initiatives the user can read or operate on.

### Remaining Work

- Define and verify metric calculations with the Product Owner.
- Confirm dashboard access and data visibility by user role.
- Replace the fixed introductory date with a current or data-derived value.
- Add historical trend calculations if required by the agreed dashboard definition.

### Testability

**Yes**

Test page loading, initiative loading, empty states, error handling, search, status filters, and live metric accuracy against an approved UAT dataset.

## Workplans

### Current Status

**UAT Ready for Initiative-Based Workplans**

### Evidence

The interface presents Workplans as the Initiative list, with search, status filters, detail navigation, persistent create, edit, status change, and refresh behaviour. The former browser-only New workplan row path has been removed. Workplan navigation remains an in-page view because Workplan has not been established as a separate entity.

### Dependencies

- Authenticated access.
- Initiative read access.
- Initiative data in the target environment.
- Rayfin Data API availability.
- Initiative Owner or Portfolio Administrator authorization for persistent creation and editing.

### Remaining Work

- Confirm search and filter behaviour against the full approved data set.
- Add a dedicated route only if Workplan is approved as a separate presentation or entity.
- Confirm whether a separate Workplan entity is required beyond the Initiative presentation.

### Testability

**Yes**

Test viewing, search, filters, loading, empty states, responsive navigation, and persistent creation with existing records and approved authorization.

## Initiatives

### Current Status

**UAT Ready for Core Initiative Workflow**

### Evidence

The data model and backend Functions support Initiative validation, creation, updating, status changes, authorization, and audit fields. The frontend supports Initiative list, detail, create, edit, status history, validation feedback, save states, refresh, and retry behaviour. The persistent Initiative form is the only creation path.

### Dependencies

- Initiative entity and Rayfin Data API.
- UserRole for active application roles.
- InitiativeAssignment for Initiative Owner access.
- Portfolio Administrator access for portfolio-wide actions.
- Initiative Owner access for permitted assigned actions.
- Valid Fabric/Rayfin authentication and authorization configuration.

### Remaining Work

- Confirm ownership and role behaviour with approved test users.
- Confirm action visibility and denial messaging for Viewer and unassigned Initiative Owner accounts.
- Execute the Initiative create, edit, and refresh scenarios in the UAT environment.

### Testability

**Yes**

Backend validation and authorization can be tested with suitable fixtures and authorized test identities. End-to-end create and edit testing is ready for approved users, with role-specific cases dependent on administrator provisioning and role records.

## Status Updates

### Current Status

**UAT Ready for Core Status Workflow**

### Evidence

The backend provides valid status changes, no-op handling, authorization checks, Initiative updates, and append-only StatusHistory records. The frontend exposes the dedicated status workflow, captures reason and notes, handles no-op and failure states, refreshes the Initiative, and displays StatusHistory entries.

### Dependencies

- Initiative records.
- UserRole for Portfolio Administrator and Initiative Owner authorization.
- InitiativeAssignment for Initiative Owner ownership checks.
- StatusHistory data access.
- Fabric/Rayfin authentication and Data API availability.

### Remaining Work

- Confirm valid and invalid transition behaviour with approved role-specific UAT users.
- Validate actor and audit information in the deployed user interface and test evidence.

### Testability

**Yes**

Backend and frontend status behaviour can be tested with controlled data. Role-specific business testing remains dependent on approved role records and administrator provisioning.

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

Backend status-history creation and append-only behaviour can be tested today with controlled data. End-to-end user testing is ready for approved users, with role-specific cases dependent on administrator provisioning.

# Recommended Development Backlog

The following backlog is ordered by value while administrator provisioning is pending. Initiative CRUD, status history, persistent creation, and live dashboard summaries are now implemented and move into UAT preparation.

1. **Prepare UAT data and test users.** Create approved Initiative records covering each status and ownership scenario, with representative Viewer and Initiative Owner accounts where available.
2. **Execute the core UAT pack.** Run authentication, list, search, filters, detail, create, edit, validation, status, history, refresh, and responsive navigation scenarios.
3. **Verify dashboard measures.** Agree the live metric definitions with the Product Owner and reconcile displayed counts against the UAT dataset.
4. **Complete authentication hardening when approved.** Confirm session expiry, sign-out, re-entry, and deployment configuration. Temporary diagnostics remain intentionally enabled for bootstrap troubleshooting.
5. **Provision the first Portfolio Administrator.** Complete the platform-owned administrative provisioning step and verify the resulting access through the read-only diagnostic function.
6. **Remove temporary bootstrap and diagnostic utilities after provisioning.** Retire only after the approved replacement operational process is verified.
7. **Implement protected Role Management.** Add audited administrator-only role and ownership administration with self-elevation protection.
8. **Implement User Administration.** Add protected user lookup, active-state management, and access-lifecycle controls.
9. **Define and implement Reporting.** Agree measures, build report screens or Fabric reports, add filters and export where required, and reconcile totals.
10. **Implement Notifications.** Agree notification requirements and build the selected in-app or external delivery workflow.
11. **Expand Audit History.** Add user-facing history views and confirm audit coverage, retention, privacy, and reporting requirements across all mutation paths.

This backlog allows productive work to continue immediately while keeping administrator-dependent validation and security-sensitive changes controlled.
