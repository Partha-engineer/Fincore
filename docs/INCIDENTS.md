# Incident Runbook

## Practice scenarios

### Duplicate transfer
Customer sends the same request twice. Replay the same `Idempotency-Key` and verify only one debit.

### Reconciliation mismatch
Send different provider and ledger amounts to `POST /api/reconcile`. Investigate the difference and create an audit entry.

### Unauthorized operation access
Use a customer token to call `POST /api/risk/alerts`. The API must return HTTP 403.

### Failed service
Stop FastAPI and verify the Node API and dashboard still return safe errors without stack traces.

## Response steps

1. Record time, affected users, and evidence.
2. Enable maintenance mode if money integrity is at risk.
3. Preserve logs and database snapshots.
4. Stop the faulty deployment.
5. Restore or retry safely.
6. Reconcile records and communicate status.
7. Write a short review of root cause and prevention.
