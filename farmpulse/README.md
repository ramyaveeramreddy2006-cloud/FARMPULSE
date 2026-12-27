# FARMPULSE — Smart Agriculture Management Platform

Full-stack MERN + FastAPI ML platform located inside `C:\WDMS\farmpulse`.

## Isolated Docker review (Windows PowerShell)
Run from `C:\WDMS\farmpulse`. The stack creates an ignored local JWT secret, MongoDB volume, seeded demo users, web, API, and sample crop-model service. Web and API bind only to loopback; demo credentials are evaluation-only. Never expose this demo stack or add real users, private farm records, or real data to it.

```powershell
Set-Location C:\WDMS\farmpulse
if (-not (Test-Path .env)) {
  $bytes = New-Object byte[] 48
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($bytes)
  $secret = [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+','-').Replace('/','_')
  [IO.File]::WriteAllText((Join-Path (Get-Location) '.env'), "JWT_SECRET=$secret`r`n")
  [Array]::Clear($bytes, 0, $bytes.Length)
  $rng.Dispose()
}
docker compose up --pull always -d
Invoke-WebRequest http://localhost:3002/api/health
```

Open **http://localhost:3002** or **http://localhost:3002/review**. Privacy draft: **http://localhost:3002/privacy.html**. Delete-account page: **http://localhost:3002/delete-account.html**. API health: **http://localhost:3002/api/health**. Stop this project only with `docker compose down` from this folder; keep its MongoDB data volume by not adding `-v`.

## Company review demo accounts
The local, loopback-only Docker review stack creates seeded role accounts in its isolated MongoDB volume. Select **Review as** a role on the company review screen; do not share demo passwords or enter real farm, customer, or payment information. Never expose the demo-mode stack to the public internet; create private reviewer access for company evaluation.

## Key Fixes & New Features
- Unified ports: Backend `5001`, Frontend `5173`, ML API `8000`.
- Auto MongoDB fallback: tries `MONGODB_URI` (Atlas) first, automatically falls back to local `mongodb://127.0.0.1:27017/farmpulse` if Atlas IP is unreachable.
- Fixed UTF-8 encoding/mojibake and multilingual voice assistant (`English`, `Telugu`, `Hindi`, `Kannada`, `Tamil`).
- Fixed FastAPI ML path (`ml/api.py`) + CORS, and integrated ML RandomForest predictions into `/api/suggest`.
- Added live Weather & Irrigation Advisory (`/api/weather` via Open-Meteo with offline fallback).
- Added one-click Demo Role Login, Toast notifications (replacing browser `alert()`), live Cart badge, Farmer Listing publisher + delete, CSV export on Finance & Reports, full 33-district + crop filter + Live Mandi toggle on Prices, Scan History gallery (`/api/disease/scans`), Advisory search/filter/delete, and direct MongoDB wiring for all 22 Lifecycle stages (with progress bar), Cold Storage, Transportation, and SMS Alerts.
