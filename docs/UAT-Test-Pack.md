# PNC Workplan UAT Test Pack

## Purpose

This test pack guides user acceptance testing (UAT) for the PNC Workplan application. It gives business users and the project team a consistent way to confirm that the application supports the agreed day-to-day workplan activities before release.

UAT should be completed by representative business users using realistic, approved test information. Testers should record what they observe in the **Actual Result** column and mark each test **Pass** or **Fail**.

## Scope

### In scope

- Authentication
- Navigation
- Overview Dashboard
- Workplans
- Initiative Management
- Status Updates
- Reporting

### Out of scope

- Portfolio Administrator role management
- User role assignment
- Bootstrap administrator provisioning

These areas are currently dependent on Fabric/Rayfin platform provisioning and are tracked separately.

## Test Execution Guidance

Before testing begins:

- Use the agreed UAT environment.
- Confirm that the tester has an approved account and access to the application.
- Use only approved test data.
- Record the date, tester name, environment, and browser in the project test record.
- Do not use real confidential information unless it has been approved for UAT.

For every test, record the observed result and mark the outcome. A failed test should include enough detail for the project team to reproduce the issue, including the page, action, data used, and any message shown.

## Test Scenarios

### Authentication

#### AUTH-001: User can sign in

- **Objective:** Confirm that an approved business user can sign in.
- **Preconditions:** The tester has an approved account and is signed out.
- **Steps:**
  1. Open the UAT application link.
  2. Select the sign-in option.
  3. Complete the approved sign-in process.
  4. Return to the application.
- **Expected Result:** The tester is signed in and the application opens without an authentication error.
- **Actual Result:**
- **Pass/Fail:**

#### AUTH-002: User can access the application

- **Objective:** Confirm that a signed-in user can reach the application and see the main workplan experience.
- **Preconditions:** The tester has signed in successfully.
- **Steps:**
  1. Open the application home page.
  2. Wait for the page to finish loading.
  3. Confirm that the main navigation and page content are visible.
- **Expected Result:** The application is available and the tester can use the main navigation.
- **Actual Result:**
- **Pass/Fail:**

#### AUTH-003: Invalid session handling

- **Objective:** Confirm that an expired or invalid session is handled safely.
- **Preconditions:** The tester has an expired session or an approved test method for simulating one.
- **Steps:**
  1. Open the application with the invalid or expired session.
  2. Attempt to open a protected page or refresh the application.
  3. Follow any sign-in prompt.
- **Expected Result:** The application does not show protected information. The tester is asked to sign in again or receives a clear access message.
- **Actual Result:**
- **Pass/Fail:**

### Navigation

#### NAV-001: Main navigation works

- **Objective:** Confirm that a user can move between the main application areas.
- **Preconditions:** The tester is signed in.
- **Steps:**
  1. Select each available main navigation item in turn.
  2. Return to the dashboard or home view.
  3. Use the navigation on both desktop and mobile-sized screens if those views are supported.
- **Expected Result:** Each navigation item opens the correct area, the selected area is clear, and the user can return without losing work.
- **Actual Result:**
- **Pass/Fail:**

### Dashboard

#### DASH-001: Dashboard loads

- **Objective:** Confirm that the overview dashboard opens successfully.
- **Preconditions:** The tester is signed in and the UAT environment is available.
- **Steps:**
  1. Open the Overview Dashboard.
  2. Wait for the page to finish loading.
  3. Check the page for loading errors or blank sections.
- **Expected Result:** The dashboard loads with its headings, summary information, and available workplan content.
- **Actual Result:**
- **Pass/Fail:**

#### DASH-002: Metrics display

- **Objective:** Confirm that dashboard measures reflect the available UAT data.
- **Preconditions:** Approved UAT initiatives exist with known statuses.
- **Steps:**
  1. Note the expected totals from the approved test data.
  2. Open or refresh the dashboard.
  3. Compare the displayed measures with the expected totals.
- **Expected Result:** The displayed measures are present, readable, and consistent with the approved test data.
- **Actual Result:**
- **Pass/Fail:**

#### DASH-003: Empty state behaviour

- **Objective:** Confirm that the dashboard provides a clear message when no records are available.
- **Preconditions:** Use an approved empty-data account or an agreed empty UAT dataset.
- **Steps:**
  1. Open the dashboard with no available initiatives.
  2. Observe the workplan and metric areas.
  3. Confirm that no stale records from another account are shown.
- **Expected Result:** The application shows a clear empty state, does not appear broken, and does not display records the user should not see.
- **Actual Result:**
- **Pass/Fail:**

### Workplans

#### WORK-001: View workplans

- **Objective:** Confirm that a user can view the workplans available to them.
- **Preconditions:** Approved workplan or initiative records exist.
- **Steps:**
  1. Open the Workplans area.
  2. Review the list of available workplans.
  3. Check names, status, stage, scale, and other displayed summary information.
- **Expected Result:** Available workplans are displayed clearly and the information is understandable.
- **Actual Result:**
- **Pass/Fail:**

#### WORK-002: Search workplans

- **Objective:** Confirm that search finds matching workplans.
- **Preconditions:** At least two workplans exist, including one with a distinctive name.
- **Steps:**
  1. Enter a distinctive word from a workplan name in the search field.
  2. Review the displayed results.
  3. Replace the search text with a value that does not match any record.
  4. Clear the search field.
- **Expected Result:** Matching records remain visible, non-matching records are hidden, and clearing the search restores the available list.
- **Actual Result:**
- **Pass/Fail:**

#### WORK-003: Filter workplans

- **Objective:** Confirm that workplans can be filtered by status.
- **Preconditions:** Workplans exist in at least two statuses.
- **Steps:**
  1. Select each available status filter.
  2. Compare the results with the status shown on each workplan.
  3. Select the option to show all workplans.
- **Expected Result:** Only workplans matching the selected status are shown. The all-workplans option restores the full list.
- **Actual Result:**
- **Pass/Fail:**

#### WORK-004: Open workplan details

- **Objective:** Confirm that a user can open and understand workplan details.
- **Preconditions:** At least one workplan is available.
- **Steps:**
  1. Select a workplan from the list.
  2. Review its details.
  3. Return to the workplan list.
- **Expected Result:** The selected workplan opens, its details match the list entry, and the user can return to the list.
- **Actual Result:**
- **Pass/Fail:**

### Initiatives

#### INIT-001: Create initiative

- **Objective:** Confirm that an authorised user can create a complete initiative.
- **Preconditions:** The tester has the required business permission and a unique approved initiative reference.
- **Steps:**
  1. Select the option to create a new initiative.
  2. Enter all required information using approved test data.
  3. Save the initiative.
  4. Search for the new initiative.
- **Expected Result:** The initiative is saved once, appears in the workplan list, and displays the entered information correctly.
- **Actual Result:**
- **Pass/Fail:**

#### INIT-002: Edit initiative

- **Objective:** Confirm that an authorised user can update initiative information.
- **Preconditions:** An editable initiative exists.
- **Steps:**
  1. Open the initiative.
  2. Change one or more permitted fields.
  3. Save the changes.
  4. Close and reopen the initiative.
- **Expected Result:** The changes are saved and remain visible when the initiative is reopened.
- **Actual Result:**
- **Pass/Fail:**

#### INIT-003: Update status

- **Objective:** Confirm that an authorised user can change an initiative status through an approved transition.
- **Preconditions:** An initiative exists in a status with a known valid next status.
- **Steps:**
  1. Open the initiative.
  2. Select the approved next status.
  3. Confirm or save the change.
  4. Refresh or reopen the initiative.
- **Expected Result:** The new status is displayed and the change is reflected in the relevant workplan or dashboard view.
- **Actual Result:**
- **Pass/Fail:**

#### INIT-004: Save changes

- **Objective:** Confirm that changes are saved only when the user explicitly saves them.
- **Preconditions:** An editable initiative exists.
- **Steps:**
  1. Change a field.
  2. Leave the page without saving.
  3. Reopen the initiative and confirm the unsaved value was not applied.
  4. Change the field again and save.
  5. Reopen the initiative.
- **Expected Result:** Unsaved changes are not applied. Saved changes persist and are displayed correctly.
- **Actual Result:**
- **Pass/Fail:**

### Validation

#### VAL-001: Required fields

- **Objective:** Confirm that required information must be provided before an initiative can be saved.
- **Preconditions:** The tester can open the create or edit initiative form.
- **Steps:**
  1. Leave one required field empty.
  2. Attempt to save.
  3. Repeat with other required fields as appropriate.
- **Expected Result:** The application identifies the missing information, gives a clear message, and does not save an incomplete initiative.
- **Actual Result:**
- **Pass/Fail:**

#### VAL-002: Invalid dates

- **Objective:** Confirm that invalid or contradictory dates are rejected.
- **Preconditions:** The tester can enter dates in an initiative-related form.
- **Steps:**
  1. Enter an invalid date format or an impossible date.
  2. Where applicable, enter an end date before a start date.
  3. Attempt to save.
- **Expected Result:** The application identifies the invalid date, explains what needs correction, and does not save the invalid information.
- **Actual Result:**
- **Pass/Fail:**

#### VAL-003: Invalid status transitions

- **Objective:** Confirm that a user cannot move an initiative through an invalid status change.
- **Preconditions:** An initiative exists and the test data includes a transition that is not allowed.
- **Steps:**
  1. Open the initiative.
  2. Attempt the invalid status transition.
  3. Observe the response and the initiative status.
- **Expected Result:** The change is rejected with a clear message, the original status remains unchanged, and no incorrect history is created.
- **Actual Result:**
- **Pass/Fail:**

### Reporting

#### REP-001: Reports load

- **Objective:** Confirm that the reporting area opens and displays available information.
- **Preconditions:** Reporting is enabled in the UAT environment and approved report data exists.
- **Steps:**
  1. Open the Reporting area.
  2. Wait for the report to load.
  3. Review the displayed charts, tables, or summaries.
- **Expected Result:** Reports load without errors and the information is readable and consistent with the approved data.
- **Actual Result:**
- **Pass/Fail:**

#### REP-002: Report filters work correctly

- **Objective:** Confirm that report filters change the displayed information correctly.
- **Preconditions:** A report with available filters is accessible.
- **Steps:**
  1. Record the initial report results.
  2. Apply one filter.
  3. Apply a second filter if available.
  4. Clear the filters.
- **Expected Result:** Each filter updates the report to show only matching information. Clearing filters restores the original view.
- **Actual Result:**
- **Pass/Fail:**

#### REP-003: Export functionality, if available

- **Objective:** Confirm that users can export report information when export is provided by the application.
- **Preconditions:** A report is loaded and an export option is visible.
- **Steps:**
  1. Select the export option.
  2. Choose the available format.
  3. Open the downloaded file.
  4. Compare the exported information with the filtered report view.
- **Expected Result:** The export completes successfully, opens in the selected format, and contains the expected filtered information. If export is not available, record this as **Not Applicable** rather than a failure.
- **Actual Result:**
- **Pass/Fail:**

## Known Limitations

The first Portfolio Administrator has not yet been provisioned. Provisioning is dependent on an approved Fabric/Rayfin platform process because the application’s normal security controls prevent ordinary users from creating administrator records.

Portfolio Administrator role management, user role assignment, and bootstrap administrator provisioning are therefore outside this UAT pack. Some tests that require administrator access may remain blocked until platform provisioning is complete.

The project team should record any blocked test as **Blocked** with the reason, rather than marking it as passed or failed.

## Exit Criteria

UAT is complete when all of the following are true:

- Every in-scope test has been executed, or has an agreed **Not Applicable** or **Blocked** outcome.
- All critical authentication, navigation, workplan, initiative, status, validation, and reporting defects are resolved or formally accepted by the Product Owner.
- No unresolved defect prevents a business user from completing the agreed core workplan activities.
- The expected results for approved create, edit, status, and save journeys have been confirmed.
- Invalid input and invalid status changes are rejected without corrupting data.
- Report results and filters are acceptable to the business users.
- Test evidence, actual results, defect references, and retest outcomes are recorded.
- The Product Owner confirms that the application is suitable for the next release decision.

Administrator provisioning must be completed separately before administrator-dependent operational activities or role-management testing are accepted.
