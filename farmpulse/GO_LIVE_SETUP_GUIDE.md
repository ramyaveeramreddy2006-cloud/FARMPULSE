# FarmPulse — Go-Live Deployment, API Keys & Login Guide

> I cannot log into your personal cloud accounts, generate private API keys, or invent legal contact details. Everything in code is ready — follow the steps below to go live safely.

---

## 1. Check What Keys Are Currently Set
Run from `C:\WDMS\farmpulse`:
```powershell
npm run env:check
```
This prints `OK` or `MISS` for every key and legal file without ever printing your secret values.

---

## 2. Where to Put Your API Keys
- **Local PC:** Edit `C:\WDMS\farmpulse\server\.env` (already gitignored — never commit it).
- **Cloud Host (Render / Railway / VPS):** Paste them into the service's **Environment Variables** dashboard.

### Where to Get Each Key (Free Tiers First)
| Key(s) | Where to Get It | Cost / Tier |
|---|---|---|
| `MONGODB_URI` | [MongoDB Atlas](https://cloud.mongodb.com) → Connect → Drivers *(add your IP / `0.0.0.0/0` for Render)* | Free M0 |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/app/apikey) → Create API Key | Free tier |
| `DATA_GOV_API_KEY` | [data.gov.in](https://data.gov.in) → Register → My Account → API Key (Agmarknet mandi prices) | Free |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Gmail → Security → 2FA → **App Passwords** (`smtp.gmail.com`, port `587`) | Free |
| `IOT_INGEST_TOKEN` | Any random secret (e.g. `node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`) | Free |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | [Razorpay Dashboard](https://dashboard.razorpay.com) → Settings → API Keys (start in **Test Mode**) | Free test mode |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | [Stripe Dashboard](https://dashboard.stripe.com) → Developers → API Keys | Free test mode |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` | [Twilio Console](https://console.twilio.com) *(or use MSG91)* | Trial credit |
| `PLANT_HEALTH_API_KEY` | [Kindwise / Plant.id](https://admin.kindwise.com) | Free trial |
| `FCM_SERVER_KEY` | [Firebase Console](https://console.firebase.google.com) → Project Settings → Cloud Messaging | Free |

---

## 3. Deploy a Live HTTPS URL (Fastest: Render.com Blueprint)
1. Sign in to [Render.com](https://render.com) with your GitHub account.
2. Click **New → Blueprint**, select **`ramyaveeramreddy2006-cloud/FARMPULSE`**.
3. Render automatically reads `farmpulse/render.yaml` and creates 3 services:
   - `farmpulse-api` (Node/Express backend + `/api/health/ready`)
   - `farmpulse-ml` (Python FastAPI crop model)
   - `farmpulse-web` (React static site)
4. Fill in `MONGODB_URI`, `CLIENT_ORIGIN` (the `farmpulse-web` HTTPS URL), `VITE_API_BASE_URL` (`https://<farmpulse-api>.onrender.com/api`), `COMPANY_NAME`, `SUPPORT_EMAIL`, and any optional API keys you want.
5. Share the live `https://<farmpulse-web>.onrender.com` URL (or generate a QR code for judges to open on their phones!).

---

## 4. Replace Legal & Support Placeholders
Before public/store launch, replace `[Insert ...]` / `[Replace ...]` in:
- `farmpulse/client/public/privacy.html`
- `farmpulse/client/public/support.html`
- `farmpulse/client/public/delete-account.html`
- `farmpulse/client/public/security.txt`

---

## 5. How to Create & Log In With Your Personal Account
Never use shared `@farmpulse.in` demo logins in production. Create your private admin/user account directly in MongoDB:
```powershell
cd C:\WDMS\farmpulse
$env:NEW_USER_NAME="Ramya"
$env:NEW_USER_EMAIL="your-real-email@gmail.com"
$env:NEW_USER_PASSWORD="YourStrongPassword12+"
$env:NEW_USER_ROLE="admin"
$env:NEW_USER_DISTRICT="Hyderabad"
npm run user:create
```
Then open the app `/login` page and sign in with your email and password.

*(For local Monday rehearsal only, you can still run with `$env:DEMO_MODE="true"; $env:DEMO_RESET_TOKEN="true"; npm run dev:all` to use one-click demo role buttons.)*
