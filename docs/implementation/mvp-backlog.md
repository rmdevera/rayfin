# P&C Portfolio MVP Implementation Backlog

## Purpose

This backlog translates the approved Rayfin architecture and implementation plan
into executable work items. It is formatted for GitHub Issues, Azure DevOps
Product Backlog Items, and delivery planning.

Priority meanings:

- **P1**: Required before any testing
- **P2**: Required before business review
- **P3**: Nice to have for MVP
- **P4**: Future Phase 1

Estimate meanings:

- **Small**: less than 1 day
- **Medium**: 1-3 days
- **Large**: 3-5 days

## Delivery sequence

1. Establish the corrected data model and migration contracts.
2. Implement validation and server-side business rules.
3. Implement the Monthly Update audit workflow.
4. Build UI workflows against the stable API contracts.
5. Add reporting projections and business-review outputs.

P1 items are prerequisites for meaningful test execution. P2 items complete the
minimum business-review slice.

## Data Model

### DATA-001 - Add Initiative alignment and outcome MVP attributes

- **Priority:** P1
- **Estimate:** Medium
- **Dependencies:** Approved Alignment and Outcome validation; lookup-value mapping.
- **Files:** `data/entities.ts`, `data/schema.ts`, migration mapping documentation.
- **Breaking change risk:** High
- **Description:** Add controlled `serviceCategory`, `pCCategory`, `theme`, and
  `peopleOutcome` fields to `Initiative`.
- **Acceptance criteria:**
  - All four fields are represented in the Initiative contract.
  - Values are constrained to normalized workbook lookup values.
  - `priorityArea`, target values, actual values, and other deferred metrics are
    excluded from MVP.
  - Migration mapping exists for `Alignment_Categories` and `Outcomes_Metrics`.

### DATA-002 - Retire child Alignment and Outcome entities from the MVP schema

- **Priority:** P1
- **Estimate:** Medium
- **Dependencies:** DATA-001; consumer and migration impact review.
- **Files:** `data/entities.ts`, `data/schema.ts`, API/reporting compatibility layer.
- **Breaking change risk:** High
- **Description:** Remove or deprecate `InitiativeAlignment` and
  `InitiativeOutcome` as operational MVP entities and remove their Initiative
  collection relationships.
- **Acceptance criteria:**
  - The MVP schema has no active Alignment or Outcome child relationship.
  - Existing consumers have a documented migration path to Initiative fields.
  - No current reporting query depends on the retired entities without a
    compatibility view or migration update.

### DATA-003 - Add StageHistory entity

- **Priority:** P1
- **Estimate:** Medium
- **Dependencies:** Stage worksheet mapping; decision on current-stage ownership.
- **Files:** `data/entities.ts`, `data/schema.ts`, migration/seed mapping.
- **Breaking change risk:** Medium
- **Description:** Add appendable lifecycle history for Initiative stages.
- **Acceptance criteria:**
  - Entity contains Initiative relationship, stage, dates, notes, and audit fields.
  - Stage values support `Explore`, `Design`, `Deliver`, and `Close`.
  - Initiative has a one-to-many StageHistory relationship.
  - Stage history is distinct from Milestone.

### DATA-004 - Redesign Dependency target relationships and lifecycle

- **Priority:** P1
- **Estimate:** Large
- **Dependencies:** ExternalInitiative contract; database migration design; VAL-003.
- **Files:** `data/entities.ts`, `data/schema.ts`, migration scripts, compatibility view.
- **Breaking change risk:** High
- **Description:** Replace text-only `relatedEntityId` targeting with validated
  Initiative and ExternalInitiative target relationships. Add lifecycle status.
- **Acceptance criteria:**
  - Dependency has a required source Initiative relationship.
  - Dependency supports an Initiative target or ExternalInitiative target.
  - Exactly one target relationship is populated.
  - Status supports `Open`, `Resolved`, and `Archived`.
  - Existing dependency data can be migrated or reported as unresolved.

### DATA-005 - Reconcile controlled values and identifier fields

- **Priority:** P1
- **Estimate:** Medium
- **Dependencies:** Workbook lookup extraction; DATA-001, DATA-003, DATA-004.
- **Files:** `data/entities.ts`, migration mappings, lookup configuration.
- **Breaking change risk:** Medium
- **Description:** Align Initiative, ExternalInitiative, Dependency, and StageHistory
  value domains with the workbook and approved business rules.
- **Acceptance criteria:**
  - `PRJ-###`, `EXT-###`, and dependency identifiers have explicit rules.
  - Status, stage, type, and change-scale mappings are documented.
  - Known whitespace, case, punctuation, and naming variants have normalized values.

### DATA-006 - Add MonthlyUpdateHistory entity

- **Priority:** P1
- **Estimate:** Large
- **Dependencies:** DATA-007; AUD-001 design; database transaction strategy.
- **Files:** `data/entities.ts`, `data/schema.ts`, database migration.
- **Breaking change risk:** Medium
- **Description:** Add typed, append-only revision storage for Monthly Updates.
- **Acceptance criteria:**
  - History stores the Monthly Update relationship, Initiative, month, version,
    all RAG values, commentary, next actions, Entra actor object ID, and server timestamp.
  - History stores full prior snapshots rather than field-level deltas.
  - Initial current-row creation produces no history row.
  - The first state-changing update is version 1 per Initiative/month and later versions are sequential.
  - History records are exposed as read-only to normal users.
  - Current and history entities have distinct reporting grains.
  - The C2 implementation sequence is entity/schema, history write, atomic transaction, then retrieval.

### DATA-007 - Add MonthlyUpdate composite uniqueness support

- **Priority:** P1
- **Estimate:** Medium
- **Dependencies:** Duplicate-data migration decision; database deployment access.
- **Files:** Database migration/index definition; `data/entities.ts` if required.
- **Breaking change risk:** High
- **Description:** Enforce one current MonthlyUpdate per Initiative and normalized
  reporting month.
- **Acceptance criteria:**
  - Reporting month is normalized to the first calendar day.
  - A unique guard exists for `(initiative_id, reportingMonth)`.
  - Existing duplicate workbook rows are reconciled before the guard is applied.

### DATA-007a - Phase B.5.4 MonthlyUpdate write contract

- **Priority:** P1
- **Estimate:** Medium
- **Dependencies:** VAL-004; VAL-005; duplicate migration decision; database deployment access.
- **Files:** `functions/src/function_app.ts`, database migration/runbook, `docs/architecture/audit-pattern.md`.
- **Description:** Establish the authoritative current-row write path before Phase C audit implementation.
- **Acceptance criteria:**
  - `upsertMonthlyUpdate` is the only supported MonthlyUpdate write entry point.
  - The operation normalizes the month before lookup and mutation.
  - Missing current rows create one record; existing rows update in place.
  - A database unique guard enforces `(initiative_id, reportingMonth)`.
  - Duplicate groups are reconciled, reported, and verified before the guard is deployed.
  - The transaction boundary required for the future current-plus-history write is documented.

## Validation

### VAL-001 - Create shared identifier and controlled-value validation

- **Priority:** P1
- **Estimate:** Medium
- **Dependencies:** DATA-005; Rayfin function conventions.
- **Files:** New server-side validation/function modules; tests.
- **Breaking change risk:** Low
- **Description:** Validate Initiative, ExternalInitiative, Dependency, stage,
  alignment, outcome, status, type, and criticality values.
- **Acceptance criteria:**
  - Invalid identifiers and controlled values are rejected server-side.
  - Existing IDs cannot be changed after creation.
  - Validation errors are actionable for UI callers.

### VAL-002 - Implement date and StageHistory rules

- **Priority:** P1
- **Estimate:** Medium
- **Dependencies:** DATA-003; VAL-001.
- **Files:** StageHistory write handler; tests.
- **Breaking change risk:** Medium
- **Description:** Validate Initiative stage membership and stage date ordering.
- **Acceptance criteria:**
  - StageHistory requires an existing Initiative.
  - Dates are valid and chronologically consistent.
  - Current stage is derived or synchronized by one documented rule.
  - Invalid overlapping or contradictory transitions are handled explicitly.

### VAL-003 - Implement Dependency target and lifecycle validation

- **Priority:** P1
- **Estimate:** Large
- **Dependencies:** DATA-004; VAL-001; enabled server-side functions.
- **Files:** Dependency write handler; tests.
- **Breaking change risk:** High
- **Description:** Validate source, target, type, criticality, status, and
  self-dependency rules.
- **Acceptance criteria:**
  - Source and target records must exist.
  - Exactly one target type is set.
  - Initiative self-dependencies are rejected.
  - Dependency type and criticality use approved lookup values.
  - Status transitions are controlled.

### VAL-004 - Implement MonthlyUpdate normalization and RAG calculation

- **Priority:** P1
- **Estimate:** Large
- **Dependencies:** DATA-007; server-side write path; database uniqueness guard.
- **Files:** Monthly Update write handler; tests.
- **Breaking change risk:** High
- **Description:** Implement normalized-month upsert and authoritative RAG calculation.
- **Acceptance criteria:**
  - All month inputs normalize to month start.
  - Existing Initiative/month opens for edit rather than creating a duplicate.
  - `overallRAG` is calculated server-side with Red-over-Amber-over-Green precedence.
  - Client-supplied overall RAG is ignored or rejected.
  - Concurrent duplicate creates resolve safely.

### VAL-005 - Implement authorization and write policies

- **Priority:** P1
- **Estimate:** Large
- **Dependencies:** Authentication claims; enabled functions; stable entity contracts.
- **Files:** Server-side authorization handlers; `rayfin.yml` claims/config if needed; tests.
- **Breaking change risk:** High
- **Description:** Enforce Administrator, Portfolio Manager, Business Owner, and
  Viewer permissions on server-side operations.
- **Acceptance criteria:**
  - Viewer is read-only.
  - Business Owners can update assigned Initiatives only.
  - Portfolio Managers can perform approved portfolio writes.
  - History records cannot be edited or deleted by normal users.
  - Authorization is enforced independently of UI visibility.

### VAL-006 - Add migration and data-quality validation

- **Priority:** P1
- **Estimate:** Medium
- **Dependencies:** DATA-001 through DATA-007; workbook migration policy.
- **Files:** Migration scripts/reports; data-quality issue output.
- **Breaking change risk:** High
- **Description:** Validate workbook records before production import.
- **Acceptance criteria:**
  - Duplicate Monthly Update groups have an explicit resolution.
  - Unresolved Dependency targets are reported.
  - Alignment and Outcome values are normalized.
  - Invalid or incomplete records are quarantined rather than silently discarded.

## Audit

### AUD-001 - Define MonthlyUpdateHistory version and change contract

- **Priority:** P1
- **Estimate:** Small
- **Dependencies:** Approved audit pattern; DATA-006.
- **Files:** `docs/workbook-analysis/audit-pattern.md`, API contract documentation.
- **Breaking change risk:** Low
- **Description:** Finalize version numbering, `Created` versus `Updated`, actor,
  timestamp, and optional change-reason semantics.
- **Acceptance criteria:**
  - Full-snapshot versus delta storage is defined as full snapshots.
  - Initial create behavior is defined as no history row.
  - Version ordering is unambiguous.
  - Actor identity is the authenticated Entra principal object ID.
  - Current and history reporting responsibilities are separate.
  - The transaction covers prior-state read, version allocation, history insert, and current mutation.
  - History immutability and retention rules are documented.

### AUD-002 - Implement atomic MonthlyUpdate plus history write

- **Priority:** P1
- **Estimate:** Large
- **Dependencies:** DATA-006, DATA-007, VAL-004, VAL-005, AUD-001.
- **Files:** Monthly Update server-side handler; transaction tests.
- **Breaking change risk:** High
- **Description:** Append the prior state before updating the current row in one
  serialized or transactional operation.
- **Acceptance criteria:**
  - Every successful state-changing edit produces exactly one history revision.
  - A no-op edit produces no history revision.
  - Current and history writes cannot partially succeed.
  - Actor and timestamp are captured server-side.
  - Failure leaves current and history data consistent.
  - Concurrent updates serialize prior-state capture and version allocation.
  - Transient conflicts have bounded retry or deterministic conflict behavior.

### AUD-003 - Add read-only revision queries and permissions

- **Priority:** P2
- **Estimate:** Medium
- **Dependencies:** AUD-002; VAL-005.
- **Files:** History query handler; API contract; tests.
- **Breaking change risk:** Medium
- **Description:** Expose paginated, ordered revision history to authorized users.
- **Acceptance criteria:**
  - Revisions are ordered by version and change time.
  - Retrieval is paginated and supports Initiative/month and current-update filters.
  - History cannot be edited through the API.
  - Unauthorized users cannot read restricted history.

### AUD-005 - Execute Phase C2 MonthlyUpdateHistory implementation plan

- **Priority:** P1
- **Estimate:** Large
- **Dependencies:** DATA-006, DATA-007, AUD-001, AUD-002, AUD-003.
- **Files:** Entity/schema definitions, database migration, Monthly Update write handler, revision query handler, transaction and migration tests, Power BI views.
- **Description:** Implement the approved C2 sequence for typed history storage, atomic current-plus-history writes, and authorized revision retrieval.
- **Acceptance criteria:**
  - Entity and schema migration are deployed and verified before history writes are enabled.
  - History stores full prior snapshots; initial creates produce no history row.
  - Version allocation is serialized per Initiative/month and failed transactions consume no version.
  - Current and history writes commit or roll back together.
  - Revision retrieval is read-only, authorized, paginated, and stable-ordered.
  - Power BI current and revision facts remain separate.
  - Existing current rows are not assigned fabricated history version 1.

### AUD-004 - Separate current and revision reporting facts

- **Priority:** P2
- **Estimate:** Medium
- **Dependencies:** DATA-006; AUD-002; reporting model.
- **Files:** SQL views or Power BI query definitions; reporting documentation.
- **Breaking change risk:** Medium
- **Description:** Keep current Monthly Update reporting separate from revision analytics.
- **Acceptance criteria:**
  - Current KPIs use one row per Initiative/month.
  - Revision reporting uses version and changed-time fields.
  - Revisions do not inflate current portfolio counts.

## UI

### UI-001 - Build Initiative create/edit/details workflow

- **Priority:** P2
- **Estimate:** Large
- **Dependencies:** DATA-001, DATA-003, DATA-005; VAL-001, VAL-002, VAL-005.
- **Files:** Frontend Initiative routes, forms, data-access modules, navigation.
- **Breaking change risk:** Medium
- **Description:** Provide Initiative maintenance and details with alignment,
  outcome, stage history, dependency, and monthly-update summaries.
- **Acceptance criteria:**
  - Alignment and People Outcome are Initiative fields.
  - Stage History is distinct from Milestone.
  - Controls respect server-side permissions.
  - Deferred child Alignment and Outcome workflows are not exposed.

### UI-002 - Build External Initiative management

- **Priority:** P2
- **Estimate:** Medium
- **Dependencies:** ExternalInitiative contract; VAL-001; VAL-005; UI-003.
- **Files:** Frontend External Initiative routes, forms, data-access modules.
- **Breaking change risk:** Medium
- **Description:** Create, edit, search, and view External Initiatives used by dependencies.
- **Acceptance criteria:**
  - External IDs and controlled values are validated.
  - Dependency usage is visible.
  - Access follows role rules.

### UI-003 - Build Dependency management and dashboard

- **Priority:** P2
- **Estimate:** Large
- **Dependencies:** DATA-004; VAL-003; UI-002.
- **Files:** Dependency form, target selector, list, filters, dashboard, API client.
- **Breaking change risk:** High
- **Description:** Support typed targets, lifecycle status, criticality, and risk views.
- **Acceptance criteria:**
  - User selects Initiative or External Initiative target.
  - Self-targeting and invalid target states are prevented server-side.
  - Filters include status, type, criticality, and target type.
  - Blocking and high-criticality dependencies are clearly reportable.

### UI-004 - Build Monthly Reporting and revision workflow

- **Priority:** P2
- **Estimate:** Large
- **Dependencies:** VAL-004, VAL-005, AUD-002, AUD-003.
- **Files:** Monthly Reporting route, form, API client, revision timeline.
- **Breaking change risk:** High
- **Description:** Implement create/edit behavior around the unique Initiative/month record.
- **Acceptance criteria:**
  - Existing updates show **Edit update**.
  - New updates can only be created when no current row exists.
  - Overall RAG is read-only and server-calculated.
  - Revision history is read-only and visible to authorized users.
  - Conflict responses direct users to the existing update.

### UI-005 - Add portfolio and executive dashboard views

- **Priority:** P2
- **Estimate:** Large
- **Dependencies:** UI-001, UI-003, UI-004; REP-001 and REP-002.
- **Files:** Portfolio grid, dashboard routes, filter/query modules.
- **Breaking change risk:** Medium
- **Description:** Surface current stage, status, alignment, outcome, dependency risk,
  and latest RAG reporting.
- **Acceptance criteria:**
  - Filters work against normalized Initiative attributes.
  - Current RAG counts use current Monthly Updates only.
  - Dependency risk views support blocking and high-criticality records.

### UI-006 - Add administration and controlled-value maintenance

- **Priority:** P3
- **Estimate:** Medium
- **Dependencies:** VAL-001, VAL-005; agreed configuration ownership.
- **Files:** Administration routes and configuration API.
- **Breaking change risk:** Medium
- **Description:** Provide controlled-value and role administration if required
  for MVP operations.
- **Acceptance criteria:**
  - Configuration changes are permission-protected.
  - Lookup changes do not silently invalidate existing records.

## Reporting

### REP-001 - Build current portfolio reporting projection

- **Priority:** P2
- **Estimate:** Medium
- **Dependencies:** DATA-001, DATA-003, DATA-004, VAL-004.
- **Files:** SQL views or Power BI query definitions; semantic model documentation.
- **Breaking change risk:** Medium
- **Description:** Produce Initiative, Stage, Dependency, and current Monthly Update
  reporting at the approved grains.
- **Acceptance criteria:**
  - Initiative alignment and People Outcome are available as Initiative attributes.
  - Current Monthly Update is one row per Initiative/month.
  - Dependency joins resolve to Initiative or External Initiative.
  - No retired child Alignment/Outcome joins are required.

### REP-002 - Build audit and revision reporting projection

- **Priority:** P2
- **Estimate:** Medium
- **Dependencies:** AUD-002, AUD-004.
- **Files:** Power BI views/model; audit reporting documentation.
- **Breaking change risk:** Medium
- **Description:** Add revision-level reporting without mixing it into current KPIs.
- **Acceptance criteria:**
  - Revision fact supports version, actor, timestamp, and prior values.
  - Current and revision facts remain separate.
  - Historical snapshots can be selected explicitly.

### REP-003 - Add export and data-quality reporting

- **Priority:** P3
- **Estimate:** Medium
- **Dependencies:** REP-001; VAL-006.
- **Files:** Export query/service; validation report definitions.
- **Breaking change risk:** Low to Medium
- **Description:** Support typed portfolio export and visibility of unresolved or
  quarantined migration records.
- **Acceptance criteria:**
  - Export is paginated and uses normalized fields.
  - Data-quality exceptions are traceable to source records.

### REP-004 - Add structured milestone reporting

- **Priority:** P4
- **Estimate:** Large
- **Dependencies:** Confirmed milestone MVP need; StageHistory implementation.
- **Files:** Future Milestone model, UI, migration, and Power BI views.
- **Breaking change risk:** Medium
- **Description:** Replace milestone-like narrative with structured milestone
  tracking and overdue analysis.
- **Acceptance criteria:**
  - Milestone source and allowed names are confirmed.
  - Planned versus actual dates are reportable.
  - Overdue logic is queryable without parsing narrative text.

### REP-005 - Add measurable InitiativeBenefit reporting

- **Priority:** P4
- **Estimate:** Large
- **Dependencies:** Business agreement on baseline, target, unit, owner, cadence,
  and measurement semantics.
- **Files:** Future benefit model, UI, migration, and Power BI views.
- **Breaking change risk:** Medium
- **Description:** Introduce multiple measurable benefits per Initiative.
- **Acceptance criteria:**
  - Benefit ownership and measurement cadence are defined.
  - Baseline, target, actual, unit, and as-of date are supported.
  - Classification outcomes remain distinct from measured benefits.

## MVP gates

### Gate 1 - Testable model

Complete all P1 Data Model, Validation, and Audit items. The model must compile,
Rayfin dry-run must pass, and migration validation must produce no unreviewed
critical exceptions.

### Gate 2 - Business review

Complete all P2 items. Business reviewers must be able to create and inspect an
Initiative, manage a dependency, submit/edit a Monthly Update, inspect revision
history, and review current portfolio reporting.

### Gate 3 - MVP hardening

Complete selected P3 items based on business review feedback. P3 scope should
not delay the P2 business-review gate.

## Definition of done for all items

- Acceptance criteria are met.
- Relevant unit, integration, or migration tests pass.
- TypeScript compilation and Rayfin dry-run pass where applicable.
- Documentation and reporting contracts are updated when behavior changes.
- Breaking changes have a migration or compatibility decision.
- No unresolved P1 security, uniqueness, referential-integrity, or audit findings remain.
