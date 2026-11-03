# Dependency, Alignment, and Outcome Model Validation

## Scope and evidence

This validation compares the proposed Rayfin entities with:

- `Project_Dependencies`
- `External_Initiatives`
- `Projects_Core`
- `Alignment_Categories`
- `Outcomes_Metrics`
- `Projects_AllFields`
- the workbook lookup tabs
- the schema CSVs, `entity-mapping.md`, and `business-rules.md`

The workbook contains 34 worksheets. The counts below exclude formatted blank
rows and use the populated business records only.

## Summary decision

| Area | Decision | MVP direction |
| --- | --- | --- |
| Dependency | **Approved with changes** | Keep a Dependency entity, but replace the polymorphic text target with validated target relationships and use an explicit lifecycle status. |
| Initiative Alignment | **Approved with changes** | Store the current one-record classification directly on Initiative. Retain a child entity only if future requirements prove that multiple alignment assignments are needed. |
| Initiative Outcome | **Approved with changes** | Store the current controlled People Outcome classification on Initiative. Defer a measurable outcome child entity until benefit tracking is confirmed. |

## Dependency validation

### Current design

The proposed `Dependency` entity has `dependencyId`, a source
`initiativeId`, `relatedEntityType`, `relatedEntityId`, `dependencyType`,
`criticality`, `isOpen`, and `notes`. `ExternalInitiative` is a separate
entity and the target is represented by a type discriminator plus an ID.

### Evidence from the workbook

- `Project_Dependencies` has 9 populated records.
- The populated dependency types are `Data`, `Capability`, `Resource`,
  `Policy`, and `Schedule`.
- The controlled lookup also permits `Technology`, `Decision`, `Funding`,
  and `External`; those values are not currently used but are valid future
  domain values.
- The populated criticalities are `High` and `Medium`. The lookup permits
  `Low` and `Blocking` as well.
- The populated normalized target fields identify P&C initiatives only.
  `External_Initiatives` has no populated records in this workbook.
- One dependency row has selector text but no normalized source/target fields.
  This is a data-quality issue, not evidence that the relationship is absent.
- One row has `Archived = Yes`; the other populated rows have no archive value.

The workbook therefore supports the intended domain of both initiative-to-
initiative and initiative-to-external-initiative dependencies, but the current
dataset demonstrates only initiative-to-initiative relationships.

### Risks or weaknesses

`relatedEntityId` as free text cannot enforce that the target exists, belongs to
the entity type named by `relatedEntityType`, or is not the source initiative.
It also makes Power BI joins and referential validation weaker. The current
`isOpen` boolean loses the distinction between an active dependency, a
resolved dependency, and an archived dependency. No workbook evidence supports
`targetStage`, `dueDate`, `dependencyOwner`, or `resolutionDate` as MVP fields.

The current model also omits a clear rule for whether a dependency is directed
from a source initiative to a target initiative. That direction is present in
the workbook and must remain explicit.

### Recommended design

Keep `Dependency` as a first-class MVP entity with:

- `sourceInitiativeId` as a required relationship to Initiative.
- `targetInitiativeId` as an optional relationship to Initiative.
- `targetExternalInitiativeId` as an optional relationship to
  ExternalInitiative.
- exactly one target relationship populated.
- `dependencyType` constrained to the nine workbook lookup values.
- `criticality` constrained to `Low`, `Medium`, `High`, or `Blocking`.
- `status` with at least `Open`, `Resolved`, and `Archived`.
- `notes` and the standard audit fields.

`relatedEntityType` can remain as a display/discriminator field during migration,
but it should not be the only mechanism that establishes the target. `isOpen`
may be retained as a derived compatibility field during migration, then removed
once reports use `status`. Add `targetStage`, `dueDate`, `dependencyOwner`, and
`resolutionDate` in a later phase when dependency workflow requirements are
confirmed.

### Power BI requirements

Power BI currently depends on dependency data for dependency counts and
portfolio risk context, including the denormalized `Projects_AllFields` field
`Dependencies`. The normalized model should support reporting by source
initiative, target initiative or external initiative, type, criticality,
status, and open/blocking counts. The workbook's free-text consolidated field
must not be treated as the authoritative dependency relationship.

### MVP and future phase

**MVP:** Implement Dependency and ExternalInitiative, migrate the nine
dependency records, validate both target types, and enforce exactly one target
relationship. Use `status` as the authoritative lifecycle field.

**Future Phase 1:** Add owner, due date, target stage, resolution date, and
workflow notifications if operational dependency management requires them.

## Initiative Alignment validation

### Current design

The proposed `InitiativeAlignment` child has one relationship to Initiative and
`serviceCategory`, `pCCategory`, `theme`, and `priorityArea` fields. The
mapping currently describes it as one-to-many.

### Evidence from the workbook

- `Alignment_Categories` has 103 populated records for 103 distinct
  initiatives.
- No initiative has duplicate alignment rows.
- Each populated row has one service category, one P&C category, and one theme.
- The lookup tabs provide controlled values for service category, service
  alignment, Category1, and Theme.
- `Projects_AllFields` contains related reporting columns: `Category1`,
  `Category2`, `Theme`, `ServiceCatalogueAlignment`, and
  `StrategicAlignmentConnectedServices`.
- `PriorityArea` is not a column in `Alignment_Categories`, its schema CSV,
  or a clearly corresponding lookup. `PeoplePriority` and `OtherPriority` in
  `Projects_AllFields` are sparse reporting fields, not evidence of a stable
  alignment attribute.
- Workbook values contain spelling, case, punctuation, and whitespace variants
  in the denormalized reporting sheet. Controlled values should therefore be
  normalized during migration.

### Risks or weaknesses

The child entity suggests multiple alignment records are currently supported,
but the workbook behaves as one Initiative to one Alignment record. It adds a
join and creates duplicate-risk without current business evidence for temporal
or many-to-many alignment. `priorityArea` is not supported by the source
schema and should not be implemented as a required field. `Category2` is also
not represented in the current child model and needs an explicit reporting
decision if it remains required.

### Recommended design

For MVP, move the supported current attributes onto `Initiative`:

- `serviceCategory`
- `pCCategory`
- `theme`

Treat them as controlled values or reference data, not free text. Do not add
`priorityArea` until its source, allowed values, and reporting meaning are
confirmed. Decide separately whether `Category2` is a second classification or
an obsolete workbook artifact; do not silently discard it if Power BI still
uses it.

If a later requirement allows multiple categories, historical alignment, or
many-to-many tagging, introduce an `InitiativeAlignment` child with an
alignment type/value structure and a uniqueness rule. That is not justified by
the current workbook grain.

### Power BI requirements

Power BI consumes alignment as initiative-level slicing and grouping. The
reporting view currently combines alignment columns with the initiative row.
Flattening the three supported attributes onto Initiative preserves that shape
and removes a join. A migration view can expose the same legacy column names.

### MVP and future phase

**MVP:** Store the three supported classifications directly on Initiative,
normalize them against controlled values, and document Category2 and priority
fields as unresolved reporting decisions.

**Future Phase 1:** Reintroduce a child alignment entity only if multiple
assignments, effective dates, or user-managed taxonomy are approved.

## Initiative Outcome validation

### Current design

The proposed `InitiativeOutcome` child contains `outcomeName`, description,
success measure, target value, and actual value. It is currently mapped as an
MVP one-to-many entity, although the mapping also says full measurement is
future work.

### Evidence from the workbook

- `Outcomes_Metrics` has 103 populated records for 103 distinct initiatives.
- Each populated record contains one `PeopleOutcome` value.
- The lookup provides seven controlled People Outcome values.
- There is no success measure, target, actual value, baseline, unit, owner,
  status, or measurement date in the outcome worksheet.
- `Projects_AllFields.PeopleOutcome1` contains 64 populated narrative values;
  `PeopleOutcome2` is empty. This is supporting narrative/reporting content,
  not an active measurement series.
- The workbook uses the sheet name `Outcomes_Metrics`, but no metric data is
  present in that tab.

### Risks or weaknesses

The current child design overstates the maturity of outcome management and
introduces empty measurement fields that have no source or business rule.
Calling the field `outcomeName` also obscures that the current value is a
controlled classification. The model would imply multiple actively managed
outcomes when the workbook provides one classification per initiative.

### Recommended design

For MVP, add a controlled `peopleOutcome` attribute to Initiative and map the
single `PeopleOutcome` value to it. Keep narrative benefit text in the existing
Initiative narrative fields where appropriate; do not invent metric values.

If the business confirms benefit tracking, introduce a future child entity such
as `InitiativeBenefit` with `name`, `description`, `measure`, `unit`, `baseline`,
`target`, `actual`, `asOfDate`, `owner`, and `status`. That entity should allow
multiple measures per initiative and should be designed around a confirmed
reporting cadence.

### Power BI requirements

Current Power BI use is classification and grouping by People Outcome, with
some narrative outcome text in the consolidated view. A direct Initiative
attribute preserves the existing reporting grain. A future benefit entity can
feed a separate fact table without confusing classification with measured
benefit performance.

### MVP and future phase

**MVP:** Store one controlled People Outcome classification on Initiative and
retain the source lookup values. Defer `InitiativeOutcome` unless the product
requires editing multiple outcome statements independently.

**Future Phase 1:** Add measurable benefits only after target/actual ownership,
units, baseline, dates, and reporting cadence are agreed.

## Final sign-off

**Would I sign off this model for Rayfin implementation? Yes with minor
changes.**

The workbook supports a real Dependency entity, but its target relationships
need referentially valid modeling and a status lifecycle. Alignment and Outcome
are currently one-row-per-initiative classifications, so the proposed child
entities should be flattened or explicitly deferred for MVP. These are bounded
model corrections, not a redesign of the overall portfolio architecture.