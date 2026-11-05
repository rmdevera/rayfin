# ADR-004: Monthly Update Simplification

## Status

Accepted. This decision supersedes the MonthlyUpdate revision and history
requirements previously described by ADR-001 and the related Phase C design.

## Date

2026-11-05

## Decision Summary

Monthly Updates are monthly reporting snapshots. The system stores one current
MonthlyUpdate for each `(initiative_id, reportingMonth)` pair. Users may edit
that record during the month, but intermediate edits do not need to be
retained. The final saved record is the authoritative Monthly Update for that
reporting month.

Historical Monthly Update reporting is provided by the separate MonthlyUpdate
record for each reporting month. A dedicated MonthlyUpdateHistory revision
stream is not required.

Status changes are a separate audit requirement and will be addressed by the
StatusHistory MVP design.

## Business Context

The business has confirmed that:

- Monthly Updates occur once per reporting month.
- Only the final Monthly Update for the month is required.
- Intermediate edits within the month are not required for reporting or audit.
- Month-to-month MonthlyUpdate records provide the required history.
- Initiative status changes require an audit trail.

## MonthlyUpdate Contract

The current MonthlyUpdate remains one record per Initiative and normalized
reporting month:

```text
(initiative_id, reportingMonth)
```

The write path must:

1. normalize `reportingMonth` to the approved month boundary;
2. resolve the Initiative by UUID;
3. authorize the caller before mutation;
4. create the current record when no record exists;
5. update the existing record when one exists;
6. calculate `overallRAG` from the component RAG values; and
7. preserve the current record's authoritative update metadata.

Intermediate edits replace the current values. They do not create a second
record for the same month and do not create an audit revision.

## Retired MonthlyUpdate Requirements

The following are no longer requirements:

- MonthlyUpdateHistory;
- full prior MonthlyUpdate snapshots;
- MonthlyUpdate revision numbers;
- version allocation per Initiative/month;
- MonthlyUpdate revision timelines;
- MonthlyUpdate as-of reconstruction from intra-month edits;
- atomic insertion of MonthlyUpdateHistory plus current MonthlyUpdate;
- MonthlyUpdate history-specific rollback and failure-injection tests; and
- separate Power BI revision facts for MonthlyUpdateHistory.

The existing current-row uniqueness rule remains required. It prevents more
than one final MonthlyUpdate for the same Initiative and reporting month.

## Concurrency


Optimistic concurrency is no longer required to support MonthlyUpdate revision history.

However, optimistic concurrency remains the preferred mechanism for protecting the integrity of the current MonthlyUpdate record and preventing one user from silently overwriting another user's changes within the same reporting month.

If implemented, it serves as a current-record integrity control rather than an audit-history control.


## Status Audit Boundary

Status changes must be recorded separately from MonthlyUpdate persistence.
The current Initiative status remains authoritative. Each successful change
from one status to another creates one immutable StatusHistory record.

A status value that does not change creates no StatusHistory record.

The StatusHistory write should update the current Initiative status and append
the audit row as one logical operation. Whether that operation requires a
Fabric SQL stored procedure must be decided by the supported Rayfin write
capability and the StatusHistory MVP implementation.

StatusHistory becomes the primary MVP audit mechanism.

MonthlyUpdate does not require revision history. Audit requirements are limited to Initiative status transitions and any future governance events explicitly approved through a subsequent architecture decision.

## Consequences

### Positive consequences

- The MonthlyUpdate data model matches the actual business process.
- Monthly reporting remains simple and predictable.
- Intermediate edits do not create unnecessary data or reporting complexity.
- The MonthlyUpdate SQL transaction PoC is no longer a prerequisite for the
  monthly reporting workflow.
- Audit complexity is focused on the smaller status-change requirement.

### Negative consequences

- Intermediate MonthlyUpdate edits cannot be reconstructed.
- The latest `updatedAt` and `updatedBy` describe only the last saved monthly
  record.
- A future requirement for intra-month audit history would require a new
  architecture decision.
- Status changes still require an append-only audit design and controlled write
  boundary.

## Supersession and Document Impact

ADR-001 is superseded because its central decision is no longer required.
ADR-002 is superseded for MonthlyUpdate revision concurrency; its general
concurrency principles may be retained for other workflows. ADR-003 remains
applicable to authorization and actor identity.

The following specifications must be revised or marked superseded:

- `audit-pattern.md`;
- `audit-sql-architecture.md`;
- `fabric-sql-procedure-poc.md`;
- `fabric-sql-procedure-spike-plan.md`;
- `platform-validation-runbook.md`;
- `docs/implementation/mvp-backlog.md`; and
- workbook-analysis documents that describe MonthlyUpdateHistory as an MVP
  requirement.

The documents should remain available as historical design records until the
supersession is accepted and archived.

## Code and Backlog Impact

No production code should be changed by this ADR alone. Before implementation,
remove or deprecate the following planned or existing MonthlyUpdateHistory
surface:

- MonthlyUpdateHistory entity and relationships;
- MonthlyUpdateHistory schema registration;
- MonthlyUpdateHistory read permissions and reporting contracts;
- MonthlyUpdateHistory write handlers, if any; and
- MonthlyUpdateHistory-specific backlog items.

The existing MonthlyUpdate current-row upsert remains in scope. StatusHistory
implementation is governed by the separate MVP design.

The optimistic concurrency design remains a valid implementation candidate for MonthlyUpdate current-record protection and may be retained independently of any audit-history capability.


## Related Decisions

- [ADR-001 Audit Persistence Strategy](ADR-001-Audit-Persistence-Strategy.md)
- [ADR-002 Optimistic Concurrency Strategy](ADR-002-Optimistic-Concurrency-Strategy.md)
- [ADR-003 Authorization and Ownership Strategy](ADR-003-Authorization-and-Ownership-Strategy.md)
- [StatusHistory MVP Design](status-history-mvp-design.md)
