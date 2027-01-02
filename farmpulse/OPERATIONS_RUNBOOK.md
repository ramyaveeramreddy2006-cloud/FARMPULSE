# FarmPulse — Operations, Monitoring & Rollback Runbook

## 1. Health & Monitoring Endpoints
- **Liveness:** `GET /api/health` (always `200` when API process responds; shows DB, ML API, `demoMode`, integration flags).
- **Readiness (for load balancer / uptime monitor):** `GET /api/health/ready` (`200` when MongoDB responds to ping, **`503`** when DB is down).
- **Detailed Ops Diagnostics (officer/admin JWT):** `GET /api/metrics/health` (DB mode + disconnect count, ML health, SMTP verify, request/5xx/client error counters, latency, uptime, recent sanitized errors, and recent `AuditEvent` records).
- **Client Error Telemetry:** `POST /api/client-errors` (fed automatically by React `ErrorBoundary`).
- **Webhook Alerts:** Set `ALERT_WEBHOOK_URL` (HTTPS) and optional `ALERT_WEBHOOK_TOKEN` in `server/.env`. Fires on `api-error` (5xx), `database-disconnected`, `database-connect-failed`, `unhandled-rejection`, and `uncaught-exception` (5-minute cooldown).

## 2. Recommended External Alert Thresholds
- `GET /api/health/ready` != `200` for 2 consecutive checks -> **Page on-call immediately (P1)**.
- 5xx error rate > 2% over 5 minutes -> **Alert engineering (P2)**.
- API p95 latency > 1500 ms for 10 minutes -> **Warning (P3)**.
- Scheduled `npm run backup:verify` fails -> **Alert ops (P2)**.
- SSL certificate expiration < 14 days (Caddy auto-renews; verify logs).

## 3. Backups, Restore Verification & Data Retention
Run from `C:\WDMS\farmpulse`:
```powershell
# Create timestamped NDJSON + SHA-256 manifest backup in server/backups/
npm run backup:create

# Backup AND test-restore into an isolated temp DB, verify counts, drop temp DB
npm run backup:verify

# Inspect retention purge candidates (dry run — deletes nothing)
npm run retention:dry-run

# Apply retention purge (deletes expired reset tokens, old alerts, expired uploads)
npm run retention:apply
```
> [!NOTE]
> Schedule `backup:create` daily to **off-host encrypted storage** (e.g. S3/GCS/Atlas Continuous Backups) and run `backup:verify` weekly. `server/backups/` is gitignored.

## 4. Private Account Provisioning (Production)
Never enable `DEMO_MODE=true` or run `npm run seed` in production. Create private accounts with:
```powershell
$env:NEW_USER_NAME="Ops Admin"
$env:NEW_USER_EMAIL="ops@your-company-domain.com"
$env:NEW_USER_PASSWORD="Use-A-Unique-16+-Char-Password!"
$env:NEW_USER_ROLE="admin"
$env:NEW_USER_DISTRICT="Hyderabad"
npm run user:create
```

## 5. Faulty Release Fix / Rollback Procedure
1. **Halt rollout immediately:**
   - **Android Play Console:** Pause the staged rollout in Play Console → Production → Manage rollout → Halt rollout.
   - **Web/API (Docker):** Keep previous immutable image tag handy (`farmpulse-api:<prev-sha>`, `farmpulse-web:<prev-sha>`).
2. **Rollback API & Web containers:**
   ```powershell
   git checkout <last-known-good-tag>
   docker compose -f docker-compose.yml -f docker-compose.production.yml up -d --build
   ```
3. **Verify recovery:**
   - Confirm `GET /api/health/ready` returns `200` and `GET /api/metrics/health` reports `healthy`.
   - Confirm login, `/api/dashboard`, and `/api/auth/me/export` succeed with a smoke-test account.
4. **If database corruption occurred:**
   - Stop writes (`docker compose stop api`).
   - Restore latest verified backup into a fresh target DB first (`node server/src/backup-restore.js --restore <backup-dir> --target-db farmpulse_recovered`), verify counts, then swap `MONGODB_URI` to `farmpulse_recovered`.
5. **Post-incident:** Record timeline, root cause, affected users, and preventive test in incident log; rotate `JWT_SECRET` if compromise is suspected.

## 6. Marketplace and Device Integrations
- Put provider credentials only in the deployment secret store or a private server environment file. Never put them in `client/.env*` or source control.
- Configure Razorpay webhook `https://<api-host>/api/payments/webhooks/razorpay` for captured payments and Stripe webhook `https://<api-host>/api/payments/webhooks/stripe` for completed Checkout sessions. Checkout creation is blocked until the matching webhook secret is configured.
- Payment transactions and farmer payout references are stored in MongoDB. The current integration records a held payment and tracks admin-entered payout status/reference; it does not transfer funds to a farmer bank account or provide a regulated escrow account. Configure a compliant marketplace/escrow arrangement and payout provider before describing funds as legally escrowed or automating disbursement.
- Twilio/MSG91, WhatsApp sender, FCM service account, licensed plant vision API, DATA_GOV key, ClamAV host, and IoT bearer token are configured through the corresponding `server/.env.example` variables. Provider status is visible at `/api/metrics/health`.
- Use `POST /api/iot/readings` with `Authorization: Bearer <IOT_INGEST_TOKEN>` for cold-storage sensor samples. Shipment owners can post GPS updates to `/api/transportation/:id/gps`.
- Mandi sync runs immediately at API startup and every `MANDI_SYNC_HOURS`; officers/admins can trigger a sync with `POST /api/market/sync`. Price alerts are user-configurable in MongoDB via `/api/price-alerts`.
- Phone KYC OTP routes are `/api/auth/phone/send-otp` and `/api/auth/phone/verify-otp`; profile KYC fields are set through `/api/auth/profile`, then an officer/admin reviews `/api/admin/users/:id/kyc`.
