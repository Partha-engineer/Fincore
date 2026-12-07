# Deployment and Recovery

## Local validation

```bash
docker compose up --build
curl http://localhost:4000/health
curl http://localhost:8000/health
```

Open `http://localhost:3000` and `http://localhost:4000/api-docs`.

## Production checklist

1. Replace demo JWT secrets and enable HTTPS.
2. Use managed PostgreSQL and Redis.
3. Store secrets in the host secret manager.
4. Run migrations before application startup.
5. Set resource limits and health checks.
6. Configure automated daily database backups.
7. Confirm restore procedures in a non-production environment.
8. Publish application logs and alert on elevated error rates.

## Recovery

1. Stop new traffic if a bad deployment is active.
2. Roll back to the previous container image.
3. Restore PostgreSQL only from a verified backup.
4. Reconcile provider events using idempotency keys.
5. Verify wallets and ledger totals after recovery.
