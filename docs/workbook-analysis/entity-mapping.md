# P&C Initiative Portfolio Entity Mapping

This mapping consolidates the workbook schema CSVs, worksheet reconciliation,
and the `Stages` analysis into the proposed Rayfin domain model. Workbook
selector and denormalized name columns are migration/display aids; the future
application should use relationships to the owning Initiative or External
Initiative records.

Workbook source does not necessarily imply a one-to-one application entity.
Note: 
Schema CSV - Describe Workbook structure, not necessarily Final Rayfin Structure hence the workbook can have Alignment_categories and Outcome_Metrics but app puts these fields directly in Initiative

The workbook's Stage History mapping is implemented by the `StageHistory` entity
and its one-to-many relationship from Initiative. Status changes are represented
by the read-only `StatusHistory` entity; it is an operational audit stream and
has no direct end-user write operations.




| Future Entity | Business Purpose | Source Worksheet(s) | Key Fields | Relationships | MVP or Future Phase |
| --- | --- | --- | --- | --- | --- |
| **Initiative** | System-of-record record for a P&C-owned initiative, including identity, status, lifecycle position, alignment, outcome classification, ownership, change scale, dates, and narrative. | `Projects_Core`; `Descriptions`; `Alignment_Categories`; `Outcomes_Metrics` | `initiativeId` / ProjectID (`PRJ-###`), `initiativeName`, `status`, `type`, `currentStage`, `changeScale`, `serviceCategory`, `pcCategory`, `theme`, `peopleOutcome`, `businessOwner`, `lead`, `commissionedDate`, `closureDate`, `description`, `problemOpportunity`, `changeDescription` | One Initiative has many Stage History records, Status History records, Milestones, Monthly Updates, and Dependencies. The existing Initiative Alignment and Initiative Outcome child entities remain temporarily registered for migration compatibility, but the approved MVP fields are stored directly on Initiative. | **MVP** |
| **External Initiative** | Tracks non-P&C initiatives that are relevant to dependency management but are not owned by the P&C portfolio. | `External_Initiatives` | `externalInitiativeId` (`EXT-###`), `externalInitiativeName`, `externalBusinessOwner`, `externalLead`, `currentStage`, `changeScale`, `notes` | Can be the related target of a Dependency. It does not own P&C-specific updates, alignments, or outcomes in the MVP. | **MVP** |
| **Stage History** | Records an Initiative's progression through lifecycle stages, including planned and actual stage timing and contextual notes. The workbook values are lifecycle stages, not standalone milestone events. | `Stages`; canonical lifecycle values are defined by `Lookup_Stage` and `Projects_Core` | `initiativeId`, `stage`, `startDate`, `endDate`, `actualDate`, `notes` | Many Stage History records belong to one Initiative. Canonical stage values are `Explore`, `Design`, `Deliver`, and `Closure`; legacy `Stages` rows using `Close` require mapping to `Closure`. | **MVP** |
| **Milestone** | Provides structured tracking for significant delivery events with planned and actual dates, status, and notes. This separates milestone reporting from lifecycle-stage history. | No dedicated worksheet exists. Initial migration candidates are milestone-like text in `Stages.StageNotes` and `Projects_AllFields.KeyDatesMilestones`. | `initiativeId`, `milestoneName`, `plannedDate`, `actualDate`, `milestoneNotes` | Many Milestones belong to one Initiative. A Milestone is not a Stage History record. | **Future Phase 1**, after MVP Stage History; recommended because the workbook embeds milestone content as unstructured text. |
| **Monthly Update** | Stores the authoritative current monthly health snapshot per Initiative for delivery, capacity, dependencies/decisions, benefits/change impact, commentary, and next actions. | `RAG_Reporting_History` | `initiativeId`, normalized `reportingMonth` (first day of month), `deliveryConfidence`, `resourcingCapacity`, `dependenciesDecisions`, `benefitsChangeImpact`, calculated `overallRAG`, `commentary`, `nextActions` | Many Monthly Updates belong to one Initiative, with one current record per `(initiative_id, reportingMonth)`. Existing records are edited rather than duplicated; intermediate monthly revisions are not retained. | **MVP** |
| **Status History** | Provides an append-only operational audit trail for Initiative status changes. | Future server-side status-change workflow | `id`, `initiative_id`, `oldStatus`, `newStatus`, `changedAt`, `changedByObjectId`, `changedByDisplayName`, `changedByUPN`, optional `reason`, optional `notes` | Many Status History records belong to one Initiative. The entity is readable by authorized users but has no direct end-user create, update, or delete operations. | **MVP Phase D1 schema; future status workflow** |
| **Dependency** | Records a directed relationship or constraint affecting an Initiative, including type, criticality, notes, target, and lifecycle status. | `Project_Dependencies`; `External_Initiatives` | `dependencyId`, `initiative_id`, `target_initiative_id` or `target_external_initiative_id`, `target_type`, `dependencyType`, `criticality`, `status`, `notes`; legacy `relatedEntityType` and `relatedEntityId` retained temporarily | One source Initiative owns many Dependencies. Dependency has optional native Initiative and ExternalInitiative target relationships; exactly one must eventually be populated. | **MVP**, with workflow fields such as due date and owner in a future phase |
| **Initiative Alignment** | Stores the current initiative-level portfolio classifications used for slicing and grouping. | `Alignment_Categories`; related columns in `Projects_AllFields` | `serviceCategory`, `pCCategory`, `theme` on Initiative | Current workbook grain is one alignment row per Initiative. A child entity is deferred unless multiple, dated, or many-to-many assignments are approved. | **MVP** as Initiative attributes |
| **Initiative Outcome** | Stores the controlled People Outcome classification currently assigned to an Initiative. | `Outcomes_Metrics`; narrative outcome content in `Projects_AllFields` | `peopleOutcome` on Initiative | Current workbook grain is one outcome classification per Initiative. A measurable benefit child is deferred until target/actual tracking is defined. | **MVP** as an Initiative attribute; **Future Phase 1** for measurable benefits |

## Delivery Recommendation

Implement **both Stage History and Milestone**, but sequence them deliberately:

1. **MVP:** Initiative (including the supported alignment classifications and
    People Outcome), External Initiative, Stage History, Monthly Update, and
    Dependency with validated target relationships.
2. **Future Phase 1:** Structured Milestone, dependency workflow fields, and
    measurable benefit tracking. Reintroduce child Alignment or Outcome entities
    only if their multiplicity and management requirements are confirmed.

This preserves the current workbook's lifecycle history without losing the
milestone information currently hidden in `StageNotes` and
`Projects_AllFields.KeyDatesMilestones`. It also keeps milestone due-date and
overdue reporting possible without parsing narrative text at query time.

## Workbook Artifacts Not Mapped To Entities

`Projects_AllFields` is a consolidated reporting view, not a transactional
entity. `New_Project_Form` becomes an Initiative create screen. `Lookup_*`
worksheets become controlled values, enum configuration, or live relationship
selectors. `RAG_Guidance`, `Instructions`, `Validation_Audit`, and
`Dropdown_Audit` are reference or reporting artifacts. `Removed`, `Sharn
Workings`, and `Sharn Notes` are historical/temporary worksheets and should
not become application tables.
