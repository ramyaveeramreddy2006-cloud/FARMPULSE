# FARMPULSE — Smart Agriculture Management Platform

Full-stack MERN + FastAPI ML + Capacitor Android platform located inside `C:\WDMS\farmpulse`.

## Quick Start (Windows PowerShell)
Run from `C:\WDMS\farmpulse`:

### 1. Local Review Mode (Demo accounts enabled — loopback only)
```powershell
$env:DEMO_MODE="true"
$env:DEMO_RESET_TOKEN="true"
npm run seed
npm run dev:all
```

### 2. Production-Safe Local Mode (Demo login & seeding disabled)
```powershell
npm run dev:all
```

### 3. Provision a Private Admin / Staff Account
```powershell
$env:NEW_USER_NAME="Ops Admin"
$env:NEW_USER_EMAIL="ops@company.com"
$env:NEW_USER_PASSWORD="Use-A-Strong-16+-Char-Password!"
$env:NEW_USER_ROLE="admin"
npm run user:create
```

### 4. Production HTTPS Deployment (Docker + Caddy TLS)
Configure `farmpulse/.env` from `server/.env.production.example` and deploy:
```powershell
docker compose -f docker-compose.yml -f docker-compose.production.yml up -d --build
```

### 5. Build & Sync Android App
```powershell
npm run cap:sync
```
Then build the signed release `.aab` following [STORE_RELEASE_PACKET.md](file:///C:/WDMS/farmpulse/STORE_RELEASE_PACKET.md).

## Verification & Operations Scripts
| Command | Purpose |
|---|---|
| `npm run build` | Production Vite build |
| `npm run cap:sync` | Build web app & copy assets to `client/android/` |
| `npm run backup:verify` | Backup MongoDB + checksum + temp restore verification |
| `npm run retention:dry-run` | Preview expired tokens, alerts & uploads to purge |
| `npm run audit:config` | Validate base, review & production-TLS Compose configs |
| `npm run test:release` | Run full release smoke test against `localhost:3002` (or `$env:FARMPULSE_BASE_URL`) |
| `npm run test:security` | Run cross-role RBAC, token revocation & recovery smoke test |

## Market-Release Documentation
- [MOBILE_QA_CHECKLIST.md](file:///C:/WDMS/farmpulse/MOBILE_QA_CHECKLIST.md) — Real-device Android QA matrix
- [STORE_RELEASE_PACKET.md](file:///C:/WDMS/farmpulse/STORE_RELEASE_PACKET.md) — Signed AAB, listing & Data Safety draft
- [OPERATIONS_RUNBOOK.md](file:///C:/WDMS/farmpulse/OPERATIONS_RUNBOOK.md) — Monitoring, alerts, backups & rollback procedure

## Open Endpoints
- Web App: **http://localhost:5173**
- API Health: **http://localhost:5001/api/health**
- API Readiness: **http://localhost:5001/api/health/ready**
- Public Config/Flags: **http://localhost:5001/api/config/public**
- ML API Health: **http://127.0.0.1:8000/health**
