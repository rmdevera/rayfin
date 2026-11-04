# ADR-002: Optimistic Concurrency Strategy

## Plain-English Summary

Two people can open the same Monthly Update, make different edits, and try to
save them. Without a protection rule, the last save could quietly erase the
other person's work and make the history misleading.

This decision requires each save to prove that it started from the latest
version of the update. If someone else has already changed it, the later save
is refused and the user is asked to reload before trying again. This avoids
long-held locks while protecting the accuracy of the current update and its
audit history.

## Status

Accepted. Implementation remains subject to the Fabric SQL stored-procedure
proof and the future concurrency and failure-path tests.

## Context

Monthly Updates are edited in place. There is one current row for each
`(initiative_id, reportingMonth)`, while `MonthlyUpdateHistory` stores the full
prior snapshot for each successful state-changing update.

The approved audit contract requires the history insert and current-row update
to occur atomically. It also requires a stale save to create no history row and
to change no current data.

The current Rayfin 1.36.2 API does not expose a public transaction or
unit-of-work abstraction for coordinating entity mutations. The future
implementation therefore places the concurrency-sensitive sequence inside the
Fabric SQL stored procedure defined by the audit SQL architecture.

## Problem Statement

A client can hold an old copy of a Monthly Update while another user changes
the authoritative row. If the old copy is accepted without checking, the
system can:

- silently lose the newer user's changes;
- capture the wrong prior state in `MonthlyUpdateHistory`;
- allocate history versions for an invalid sequence; and
- report an audit trail that does not match what users actually saw.

The system needs a concurrency policy that detects this condition at save time,
works across multiple clients and function instances, and does not hold a
database lock throughout the user's editing session.

## Decision

Use optimistic concurrency for Monthly Update revisions.

The client must submit the server-issued token it received when it loaded the
current row. The approved fallback token is `updatedAt`, treated as an opaque
server value. If Fabric or Rayfin later provides a supported true row-version
field, that field may replace `updatedAt`.

For an existing row, the authoritative server operation must:

1. authenticate and authorize the caller;
2. validate and normalize the request;
3. begin the database transaction;
4. locate and serialize the current row for the Initiative/month key;
5. compare the submitted token with the current token;
6. reject a mismatch before any history or current-row mutation;
7. detect a no-op before allocating a history version;
8. capture the prior full snapshot;
9. allocate and insert the next history version;
10. update the current row using the expected token in the final predicate;
11. verify that exactly one current row was affected; and
12. commit the history insert and current update together.

The create path remains separate: it creates the current row only, creates no
history row, and relies on the database uniqueness guard for concurrent create
attempts.

## Alternatives Considered

### Last-write-wins

Rejected. It is simple but silently overwrites changes and cannot provide a
trustworthy audit sequence.

### Pessimistic locking during editing

Rejected for the user workflow. Holding a database lock from read through UI
editing would increase contention, complicate abandoned sessions, and make
availability depend on client behavior.

### Field-level merge

Rejected for the initial contract. Automatic merging of RAG values, comments,
and next actions can produce a result no user explicitly reviewed and makes
the audit meaning harder to explain. A future domain-specific merge policy
would require a separate decision.

### Client-only version checks

Rejected. A browser check or disabled save button cannot protect against
multiple clients, retries, direct requests, or service restarts. The check must
be authoritative on the server and database path.

### Timestamp supplied by the client

Rejected. A client-generated timestamp is not an authoritative concurrency
token and can be altered, rounded, or generated in a different time zone.

## Rationale

Optimistic concurrency fits the expected access pattern: Monthly Updates are
read, edited, and saved after an unpredictable interval, while simultaneous
edits are possible but not continuous high-volume transactions.

It provides a clear user outcome, avoids long-held locks, and composes with the
Fabric SQL transaction. The token comparison prevents stale writes; the short
database transaction serializes the final prior-state read, version allocation,
history insert, and current update.

The final update predicate must still include the expected token and verify one
affected row. Token comparison alone is not sufficient if another writer can
change the row between the comparison and update.

## Stale-Update Policy

A stale update is rejected whenever the submitted token does not match the
current authoritative token.

The rejected request must not:

- insert `MonthlyUpdateHistory`;
- allocate or consume a history version;
- change `MonthlyUpdate`;
- change current actor metadata; or
- be presented as a successful revision in Power BI.

The client receives the approved conflict message:

```text
This Monthly Update has been modified by another user.

Current Version: {versionNumber}
Last Updated: {updatedAt}
Updated By: {changedByDisplayName}

Please reload before saving.
```

The user must reload, review the current values, and submit a new save with the
new token. The system must not silently retry a stale request with a refreshed
token because that would convert an explicit conflict into an unreviewed
overwrite.

## Consequences

### Positive consequences

- Newer edits cannot be silently overwritten by stale clients.
- Every accepted revision has a token-checked current-row replacement.
- Failed stale saves produce no misleading audit history.
- User editing sessions do not hold database locks.
- The policy works across browser sessions, function instances, and clients.

### Negative consequences

- Users may need to reload and re-enter work after a conflict.
- The system depends on a reliable server-issued token.
- The stored procedure must classify stale, transient, and unknown outcomes
  correctly.
- Timeout recovery requires a re-read before retry because commit status may be
  unknown.
- `updatedAt` is weaker than a native row-version token if timestamp precision
  or generation semantics are not guaranteed; this must be verified before
  production approval.

## Future Considerations

- Replace `updatedAt` with a verified native row-version token if Rayfin/Fabric
  exposes one reliably.
- Add a durable idempotency key if the API must safely recover from ambiguous
  post-execution timeouts without a re-read-only reconciliation step.
- Define a separate business decision for field-level merge or collaborative
  editing if user feedback shows that reload-and-retry is insufficient.
- Add deadlock and transient retry handling around the complete stored-procedure
  invocation, never around individual history or current-row mutations.
- Test timezone boundaries, timestamp precision, concurrent saves, duplicate
  creates, forced history failures, forced current-update failures, and unknown
  commit outcomes.
- Keep the concurrency token as operational metadata; it is not a Power BI
  revision number or an authorization key.

## Related Specifications

- [ADR-001-Audit-Persistence-Strategy.md](ADR-001-Audit-Persistence-Strategy.md)
- [audit-sql-architecture.md](audit-sql-architecture.md)
- [audit-pattern.md](audit-pattern.md)
- [business-rules.md](../workbook-analysis/business-rules.md)
