# FARMPULSE — Smart Agriculture Management Platform

Full-stack MERN + FastAPI ML platform located inside `C:\WDMS\farmpulse`.

## Quick Start (Windows PowerShell)
Run from `C:\WDMS\farmpulse`:

```powershell
# Seed database (uses Atlas if reachable, else local MongoDB automatically)
npm run seed

# Start Backend (5001) + Frontend (5173)
npm run dev

# OR start Backend (5001) + Frontend (5173) + FastAPI ML API (8000) together
npm run dev:all
```

Open:
- Frontend: **http://localhost:5173**
- Backend Health: **http://localhost:5001/api/health**
- ML API Health: **http://127.0.0.1:8000/health**

## Demo Accounts
| Role | Email | Password |
|---|---|---|
| Farmer | farmer@farmpulse.in | farmer123 |
| Buyer | buyer@farmpulse.in | buyer123 |
| Middleman | middleman@farmpulse.in | middleman123 |
| Cold Storage | cold@farmpulse.in | cold1234 |
| Officer | officer@farmpulse.in | officer123 |
| Admin | admin@farmpulse.in | admin123 |

## Key Fixes & New Features
- Unified ports: Backend `5001`, Frontend `5173`, ML API `8000`.
- Auto MongoDB fallback: tries `MONGODB_URI` (Atlas) first, automatically falls back to local `mongodb://127.0.0.1:27017/farmpulse` if Atlas IP is unreachable.
- Fixed UTF-8 encoding/mojibake and multilingual voice assistant (`English`, `Telugu`, `Hindi`, `Kannada`, `Tamil`).
- Fixed FastAPI ML path (`ml/api.py`) + CORS, and integrated ML RandomForest predictions into `/api/suggest`.
- Added live Weather & Irrigation Advisory (`/api/weather` via Open-Meteo with offline fallback).
- Added one-click Demo Role Login, Toast notifications (replacing browser `alert()`), live Cart badge, Farmer Listing publisher + delete, CSV export on Finance & Reports, full 33-district + crop filter + Live Mandi toggle on Prices, Scan History gallery (`/api/disease/scans`), Advisory search/filter/delete, and direct MongoDB wiring for all 22 Lifecycle stages (with progress bar), Cold Storage, Transportation, and SMS Alerts.
