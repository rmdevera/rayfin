# Initiative Implementation Plan

This plan closes the gap between the existing Initiative backend capability and the current frontend implementation. It focuses only on the Initiative user journey: finding initiatives, viewing one initiative, creating one, editing one, saving changes, and communicating validation and request state to the user.

## Current State

### Backend

The Initiative entity is registered in `PncPortfolioSchema` and is readable by authenticated users. It contains the portfolio fields required for a useful detail screen:

- Identifier and name: `initiativeId`, `initiativeName`
- Lifecycle: `status`, `currentStage`, `commissionedDate`, `closureDate`
- Classification: `type`, `changeScale`, `serviceCategory`, `pcCategory`, `theme`, `peopleOutcome`
- Ownership: `businessOwner`, `lead`
- Narrative: `description`, `problemOpportunity`, `changeDescription`, `expectedBenefits`
- Audit: `createdAt`, `updatedAt`, `createdBy`, `updatedBy`

The backend exposes these Initiative-specific Functions:

- `createInitiative`
- `updateInitiative`
- `changeInitiativeStatus`
- `validateInitiativeIdentifier`
- `validateInitiativeClassification`
- `authorizeMvpAction`

`createInitiative` applies authorization, validates the Initiative identifier and classification values, and supplies audit fields. `updateInitiative` loads the existing record, prevents changing the identifier, prevents status changes through the general update path, and updates audit fields. Status changes deliberately use `changeInitiativeStatus`, which writes both the Initiative change and a StatusHistory record.

The generated `AppFunctionsSchema` contains input and output types for these Functions. The current create and update output types are narrow (`id` and `initiativeId`), so the frontend should treat the response as a save acknowledgement and reload the record rather than assuming it contains the complete detail object.

Authorization is server-controlled. Portfolio Administrators may perform permitted portfolio actions. Initiative Owners may create Initiatives and update assigned Initiatives. Viewers can read but cannot perform write actions. The Initiative entity itself is read-only at the Data API layer, so persistence must use the protected Functions rather than direct entity writes.

### Frontend

`src/frontend.ts` currently:

- Initializes Fabric/Rayfin authentication.
- Loads up to 100 Initiative records through `client.data.Initiative`.
- Selects summary fields and orders records by `updatedAt` descending.
- Renders an Initiative table with name, identifier, status, stage, scale, business owner, lead, and updated date.
- Provides loading, empty, error, and retry states for the table.
- Dispatches `rayfin:initiatives-rendered` after rendering.

`src/dashboard.ts` currently:

- Filters the rendered table client-side by search text and status.
- Opens and closes the New workplan modal.
- Intercepts the modal submit event and inserts a browser-only table row.
- Does not invoke `createInitiative`, `updateInitiative`, or any validation Function.
- Marks the inserted row as `Not saved` and does not reload backend data.

The existing HTML provides one overview screen and one small New workplan form with only `name` and `team` fields. The table rows are not links and do not open an Initiative detail view. There is no Initiative detail, edit form, save state, validation summary, field-level error display, or success notification.

## Missing Components

### Initiative List

The current table is a partial Initiative list, not a complete list screen. It needs:

- A dedicated Initiative list view or route.
- A clear loading state for the complete list request.
- Pagination or an explicit maximum-record strategy beyond the current first 100 records.
- Empty, failed, and retry states that remain visible after filtering.
- A row or action that opens the selected Initiative detail.
- Consistent status counts and filters based on the loaded result set.
- A refresh action after create, edit, or status change.

The current search and status filtering can be retained as list behaviour, but they should operate on a defined list state rather than on table DOM rows alone.

### Initiative Detail

No detail screen exists. It must display all relevant Initiative fields, audit metadata where appropriate, and links or sections for future related Initiative capabilities without implementing those capabilities in this plan.

The detail view must distinguish read-only fields from actions available to the current user. It should provide Edit only when the server-authorized action is available and should handle a record that no longer exists.

### Initiative Create

The current New workplan form is not an Initiative form. A create screen must capture the full `createInitiative` input:

- `initiativeId`
- `initiativeName`
- `status`
- `type`
- `currentStage`
- `changeScale`
- `serviceCategory`
- `pcCategory`
- `theme`
- `peopleOutcome`
- `commissionedDate`
- `closureDate`
- `businessOwner`
- `lead`
- `description`
- `problemOpportunity`
- `changeDescription`
- `expectedBenefits`

The form should use controlled options for the enum-like values and should make required versus optional fields clear.

### Initiative Edit

No edit form exists. The edit screen must load an existing record, populate all editable fields, preserve the immutable `initiativeId`, and submit only the changed fields plus `initiativeRecordId` where practical.

Status must not be edited through the general update operation. It needs a separate status action using `changeInitiativeStatus`, with reason and notes captured when required.

### Initiative Save

No frontend save path exists. The implementation needs:

- Function invocation through the typed Rayfin client.
- A disabled or pending submit state.
- Protection against duplicate submissions.
- Save response handling.
- Reload of the saved record or list.
- Navigation to the saved detail view or return to the list.
- Preservation of user input when a request fails.

### Validation Display

There is no Initiative validation display. The UI needs both client-side and server-side validation:

- Required field checks before submission.
- `PRJ-###` identifier format validation.
- Identifier uniqueness validation through `validateInitiativeIdentifier`.
- Classification normalization and validation through `validateInitiativeClassification`.
- Valid option values for status, type, stage, and scale.
- Date format and cross-field date checks where applicable.
- Field-level messages where the affected field is known.
- A form-level summary for authorization, duplicate, and unexpected errors.

Client validation improves feedback but must not replace the backend Functions as the source of enforcement.

### Error Handling

The current frontend only handles Initiative list loading failure. Create and edit need consistent handling for:

- Not authenticated or expired session.
- No active application role.
- Viewer attempting a write.
- Initiative Owner attempting to edit an unassigned Initiative.
- Duplicate or invalid identifier.
- Invalid classification or option value.
- Record deleted or changed since the form was opened.
- Network or Rayfin service failure.
- Unknown Function response or unexpected server error.

Errors should be safe for end users, logged with useful diagnostic context, and should not expose access tokens or raw sensitive request data.

### Success Messages

No success message exists. The UI should confirm:

- Initiative created, including the assigned identifier.
- Initiative updated.
- Status changed, including the new status.

A successful save should also update the visible list/detail state so the confirmation is consistent with persisted data.

### Loading States

The list has a loading state, but the create and edit workflows do not. Add states for:

- Loading a detail record.
- Loading initial form options if they become data-driven.
- Validating an identifier or classification.
- Saving a new Initiative.
- Saving an edit.
- Changing status.
- Reloading after a successful mutation.

## Backend Contract Mapping

| User Action | Function/API | Expected Response | Error Scenarios |
|---|---|---|---|
| Open Initiative list | `client.data.Initiative.select(...).orderBy({ updatedAt: 'desc' }).first(...).execute()` | Array of Initiative records, currently limited to the first 100 records | Unauthenticated request, Data API failure, no records, result limit reached, stale or incomplete list |
| Search or filter list | Existing client-side list state and filter logic | Visible subset of the loaded Initiative records; no backend mutation | Empty filtered result, filter counts not matching loaded data, search not covering records beyond the loaded page |
| Open an Initiative | `client.data.Initiative.findById(recordId)` or an equivalent selected-record query | Complete Initiative record for the detail screen | Record not found, unauthenticated request, Data API failure, record not visible to caller |
| Validate identifier | `client.functions.validateInitiativeIdentifier.invoke({ initiativeId, initiativeRecordId? })` | `{ valid: true }` | Identifier is not `PRJ-###`, duplicate identifier, record ID does not exist, identifier changed on an existing record, request failure |
| Validate classifications | `client.functions.validateInitiativeClassification.invoke({ serviceCategory, pcCategory, theme, peopleOutcome })` | `{ valid: true, serviceCategory, pcCategory, theme, peopleOutcome }` with normalized lookup values | Invalid lookup value, unsupported alias, missing input, request failure |
| Check a create action | `client.functions.authorizeMvpAction.invoke({ resource: 'Initiative', action: 'Create' })` or rely on the create Function as the authoritative check | `{ valid: true, allowed: true, role, principalId }` | No valid token, no active UserRole, Viewer role, authorization service failure |
| Create Initiative | `client.functions.createInitiative.invoke(fullInitiativeInput)` | Typed contract currently returns `{ id, initiativeId }`; reload the saved record for full detail | Invalid identifier or classification, missing/invalid field, unauthorized role, duplicate identifier, Rayfin write failure, session expiry |
| Open edit form | Data API read by Initiative record ID | Complete current Initiative record used to initialize the form | Record not found, stale record, unauthenticated request, Data API failure |
| Check an update action | `client.functions.authorizeMvpAction.invoke({ resource: 'Initiative', action: 'Update', initiative_id: recordId })` or rely on the update Function as the authoritative check | `{ valid: true, allowed: true, role, principalId }` | No active role, Viewer role, Initiative Owner without an active Owner assignment, record not found, authorization failure |
| Save Initiative edits | `client.functions.updateInitiative.invoke({ initiativeRecordId, ...changedFields })` | Typed contract currently returns `{ id, initiativeId }`; reload the saved record | Record not found, unauthorized update, immutable identifier change, status supplied through the wrong path, invalid field or classification, Rayfin write failure |
| Change Initiative status | `client.functions.changeInitiativeStatus.invoke({ initiativeRecordId, newStatus, reason?, notes? })` | `{ valid: true, noOp, initiative, statusHistory? }` | Invalid status, no active role, unassigned Initiative Owner, record not found, no-op, Initiative update failure, StatusHistory write failure |
| Refresh after save | Repeat the detail read or Initiative list query | Persisted server state shown in the UI | Read failure after successful mutation, stale list state, eventual consistency or service timeout |

The exact Rayfin Function invocation syntax should follow the installed `@microsoft/rayfin-client` API and the generated `AppFunctionsSchema`. The implementation should not write directly to the Initiative entity because the entity is configured as read-only and the Functions own validation, audit, and authorization behaviour.

## Recommended UI Screens

### 1. Initiative List Screen

Purpose: provide a reliable starting point for finding and opening Initiatives.

Recommended content:

- Page title and Create Initiative action.
- Search by identifier, name, business owner, and lead.
- Status, stage, type, and scale filters.
- Sort by updated date, identifier, name, and status.
- Table columns for identifier, name, status, stage, scale, business owner, lead, and updated date.
- Row action or clickable identifier to open detail.
- Empty, filtered-empty, loading, failure, and retry states.
- Refresh after a successful create or edit.
- Pagination or load-more behaviour once the 100-record limit is no longer sufficient.

The existing overview table can be the first implementation slice, but list state should move out of DOM inspection so that detail navigation and mutation refreshes are predictable.

### 2. Initiative Detail Screen

Purpose: let a user understand one Initiative and access authorized actions.

Recommended content:

- Identifier, name, status, type, stage, and scale header.
- Ownership and classification fields.
- Narrative sections for problem/opportunity, change description, description, and expected benefits.
- Commissioned and closure dates.
- Created and last-updated metadata.
- Edit action when the caller can update the record.
- Separate status change action when authorized.
- Back-to-list navigation.
- Loading, not-found, unauthorized, and retry states.

Related dependencies, monthly updates, stage history, and other child views are outside this Initiative-only plan unless they are needed as future extension points.

### 3. Create Initiative Screen

Purpose: create a persisted Initiative through the protected backend contract.

Recommended content:

- Full create form matching `createInitiative` input.
- Select controls for status, type, stage, and scale.
- Lookup controls for service category, P&C category, theme, and people outcome.
- Date inputs with clear optionality and date validation.
- Narrative fields with length guidance and validation.
- Save and cancel actions.
- Unsaved changes protection.
- Client validation before submit.
- Server validation and authorization error display.
- Saving indicator and success confirmation.

The existing New workplan modal should be replaced or repurposed as an entry point to this screen. It should not continue to create a local-only row.

### 4. Edit Initiative Screen

Purpose: update an existing Initiative without bypassing server authorization or status-history rules.

Recommended content:

- Same field grouping as create, initialized from the persisted record.
- Immutable identifier display.
- Editable fields controlled by the update contract.
- Separate status-change control, not a status field submitted through `updateInitiative`.
- Save, cancel, and discard-changes actions.
- Conflict or stale-record handling.
- Saving indicator, success confirmation, and refreshed detail state.

The screen should derive action visibility from authorization outcomes, but the backend must remain authoritative if a user acts with a stale UI or direct request.

## Development Tasks

| Task | Description | Estimate |
|---|---|---|
| Define Initiative view model | Create frontend types for list rows, detail records, create input, update input, and Function errors. | Small |
| Define navigation state | Add list, detail, create, and edit screen state using the existing frontend approach or the project-approved routing pattern. | Medium |
| Extract Initiative list state | Replace DOM-derived row state with a typed collection, loading state, error state, and refresh operation. | Medium |
| Complete list interactions | Add detail navigation, robust search/filter state, empty filtered state, and refresh behaviour. | Medium |
| Implement detail read | Load an Initiative by record ID and render all Initiative fields with loading, not-found, and failure states. | Medium |
| Build create form shell | Add the full field set, select controls, date inputs, narrative fields, and cancel behaviour. | Medium |
| Add client validation | Implement required-field, format, option, date, and length validation before Function invocation. | Medium |
| Add server validation mapping | Call identifier and classification validation Functions where useful and map returned errors to fields. | Medium |
| Implement create save | Invoke `createInitiative`, prevent duplicate submits, handle response, reload the record, and show success. | Medium |
| Build edit form | Reuse create field components with persisted values, immutable identifier handling, and changed-field tracking. | Medium |
| Implement update save | Invoke `updateInitiative`, handle authorization and stale-record failures, reload detail, and show success. | Medium |
| Implement status action | Add a separate status-change interaction using `changeInitiativeStatus`, including reason and notes. | Medium |
| Add shared request feedback | Standardize pending, success, authorization, validation, network, and unexpected-error presentation. | Small |
| Add unsaved-change protection | Warn before leaving create or edit with unsaved values and preserve failed-submission input. | Small |
| Align generated contract types | Verify `AppFunctionsSchema` output types against runtime responses and use reload-after-save until full output typing is intentional. | Small |
| Add frontend tests | Cover list states, validation, create/update payloads, response handling, status separation, and error mapping. | Medium |
| Add end-to-end Initiative tests | Exercise create, detail, edit, and status journeys with approved authenticated role fixtures. | Large |

## Dependencies

### Administrator Dependency

Administrator provisioning is required to validate the full Portfolio Administrator path and to perform any portfolio-wide Initiative operations. It is not required to build the screens, form components, client validation, list/detail read path, error states, or Function invocation wiring.

The first Portfolio Administrator is currently blocked by the platform provisioning path. The frontend must not weaken entity permissions or add client-side elevation to work around this. Once an administrator is provisioned, validate the full create, edit, status, and authorization journeys with the real deployed identity.

### Initiative Owner Dependency

An Initiative Owner can create Initiatives according to the current authorization logic and can update an Initiative only when an active InitiativeAssignment exists for that user and Initiative. Initiative Owner test cases therefore need:

- An active UserRole row with role `Initiative Owner`.
- An active InitiativeAssignment row with assignment role `Owner`.
- An Initiative record for update and status tests.

The UI can be implemented and unit-tested without these records, but end-to-end write validation needs an approved Initiative Owner identity and assignment.

### UserRole Dependency

Every protected write resolves the caller's active UserRole. A user with no active role is rejected before create or update. A Viewer can read but cannot write. UserRole is read-only through the current Data API, so role setup must use the approved platform administration path and must not be implemented as direct client-side entity writes.

UserRole dependency by journey:

- List and detail read: authenticated session and Initiative read access.
- Create: Portfolio Administrator or Initiative Owner according to server authorization, plus active UserRole.
- Edit: Portfolio Administrator or assigned Initiative Owner, plus active UserRole.
- Status change: same update authorization and active UserRole.
- Authorization display: optional `authorizeMvpAction` check, with the backend Function remaining authoritative.

### Work That Can Proceed Immediately

The following work is not blocked by administrator provisioning:

- Define the Initiative view model and screen states.
- Refactor the current table into a typed Initiative list state.
- Build list search, filters, pagination strategy, and detail navigation.
- Build detail, create, and edit UI components.
- Implement client-side validation and field-level error presentation.
- Wire Function invocation and request-state handling using test doubles or controlled fixtures.
- Implement reload-after-save and success messaging.
- Add unit and component tests for payload construction and error mapping.
- Prepare approved Initiative Owner and Viewer test scenarios.
- Remove the browser-only placeholder-row behaviour as part of the create workflow implementation.

## Recommended Build Order

1. **Confirm the Initiative contract and view model.** Lock the frontend field definitions, enum options, date representation, Function invocation shape, and error categories against `entities.ts`, `function_app.ts`, and `AppFunctionsSchema`.
2. **Refactor the current list into a real Initiative list state.** Preserve the existing live read, search, filters, loading, empty, error, and retry behaviour while removing reliance on table DOM rows as application state.
3. **Add list navigation and the detail screen.** Make each Initiative selectable, load the complete record, and implement loading, not-found, unauthorized, and retry states.
4. **Build shared form controls and validation.** Create the full Initiative form model, enum controls, dates, narrative fields, client validation, and server-error mapping.
5. **Implement the Create Initiative screen.** Replace the browser-only New workplan submit path with `createInitiative`, then reload the saved record and show confirmation.
6. **Implement the Edit Initiative screen.** Load persisted values, preserve the immutable identifier, submit updates through `updateInitiative`, and refresh the detail view.
7. **Implement status changes separately.** Use `changeInitiativeStatus`, capture reason and notes, and expose the returned StatusHistory confirmation without routing status through general edit save.
8. **Add authorization-aware action states.** Use role/action checks to improve discoverability, but handle server rejection for stale or manipulated UI state. Test Viewer, Initiative Owner, assigned Owner, and Portfolio Administrator scenarios.
9. **Add automated frontend and integration coverage.** Test list states, validation, create/update/status payloads, success paths, authorization failures, duplicate identifiers, stale records, and service errors.
10. **Run role-backed UAT.** Execute the complete Initiative journey with a provisioned administrator, an assigned Initiative Owner, and a Viewer. Reconcile persisted results and audit fields before releasing the feature.

This sequence delivers useful read and form experiences immediately, keeps authorization enforcement in the backend, and postpones only the role-backed end-to-end proof that genuinely depends on administrator provisioning.
