# FarmPulse — Android Store Release Packet

> [!IMPORTANT]
> Do **NOT** submit to Google Play until every `[COMPANY_APPROVAL_REQUIRED]` item is replaced with real company-owned assets, domains, signing keys, and legal approvals.

## 1. Signed Android Release Build Steps
1. **Generate private upload keystore** (store OUTSIDE the repo, back up in company secrets vault):
   ```powershell
   keytool -genkeypair -v -keystore C:\secure\farmpulse-upload.jks -alias farmpulse-upload -keyalg RSA -keysize 4096 -validity 10000
   ```
2. **Compute SHA-256 certificate fingerprint** (for `client/public/.well-known/assetlinks.json`):
   ```powershell
   keytool -list -v -keystore C:\secure\farmpulse-upload.jks -alias farmpulse-upload
   ```
3. **Compute primary & backup SPKI pins** for your live HTTPS API certificate (`network_security_config.xml`):
   ```powershell
   openssl s_client -servername api.your-company-domain.com -connect api.your-company-domain.com:443 < NUL | openssl x509 -pubkey -noout | openssl pkey -pubin -outform der | openssl dgst -sha256 -binary | openssl base64
   ```
4. **Configure private Gradle properties** (copy `client/android/keystore.properties.example` to `~/.gradle/gradle.properties` — NEVER commit):
   - `appLinkHost`, `apiDomain`, `apiCertPin`, `apiBackupCertPin`
   - `releaseStoreFile`, `releaseStorePassword`, `releaseKeyAlias`, `releaseKeyPassword`
5. **Build frontend pointed at public HTTPS API & sync Android**:
   ```powershell
   cd C:\WDMS\farmpulse\client
   $env:VITE_API_BASE_URL="https://api.your-company-domain.com/api"
   $env:VITE_PUBLIC_URL="https://app.your-company-domain.com"
   npm run build
   npx cap copy android
   ```
6. **Build signed Android App Bundle (`.aab`)**:
   ```powershell
   cd C:\WDMS\farmpulse\client\android
   .\gradlew.bat bundleRelease
   ```
   Output: `client/android/app/build/outputs/bundle/release/app-release.aab`

## 2. Store Listing Draft (`[COMPANY_APPROVAL_REQUIRED]`)
- **App name:** AgriConnect — FarmPulse *(confirm final trademark)*
- **Short description (<=80 chars):** Farm records, Telangana mandi prices, crop guidance & cold-storage logistics.
- **Full description:** Manage farms, soil test logs, crops, expenses/sales, 22-stage lifecycle records, marketplace listings, cold storage, and transportation. Crop suggestions are indicative only; online payments, live SMS delivery, and automated plant-disease diagnosis are **not enabled** in this release.
- **Privacy Policy URL:** `[COMPANY_APPROVAL_REQUIRED]` (e.g. `https://app.your-company-domain.com/privacy.html`)
- **Account Deletion URL:** `[COMPANY_APPROVAL_REQUIRED]` (e.g. `https://app.your-company-domain.com/delete-account.html`)
- **Support Email / Phone:** `[COMPANY_APPROVAL_REQUIRED]`
- **Graphics required:** 512x512 icon, 1024x500 feature graphic, 4–8 phone screenshots captured from the production (non-demo) build.

## 3. Google Play Data Safety Disclosure Draft
Verify against deployed backend/analytics before submitting:
| Data Type | Collected | Shared | Purpose | Encrypted in Transit | User Can Delete |
|---|---|---|---|---|---|
| Name, Email, optional Phone | Yes | No | Account management, recovery | Yes (HTTPS) | Yes (`/accounts` + web link) |
| Farm / Crop / Finance records | Yes | No (owner-scoped) | Core app functionality | Yes (HTTPS) | Yes |
| Uploaded crop photos | Optional | Officer review only | Support/extension review (no AI diagnosis) | Yes (HTTPS) | Yes |
| Approximate/precise location | Only when user taps "Use My Live GPS" | Opens Google Maps externally | Navigation helper | Yes | Not stored on server |
| Audio / Microphone | Only when user taps assistant mic | Browser/OS speech engine | Voice input | N/A (not stored) | N/A |
| Payment info / Financial cards | **No** (payments disabled) | No | N/A | N/A | N/A |
| Ads / Tracking SDKs | **No** | No | N/A | N/A | N/A |

## 4. Required Policy Notes
- **Demo credentials policy:** Google Play app-review credentials (if needed) must be a dedicated, isolated reviewer account provisioned via `npm run user:create` — **never** shared public `@farmpulse.in` demo login buttons.
- **Health/Agriculture disclaimer:** State clearly that crop suggestions and weather advisories are indicative, and emergency numbers are reference dial links only (not dispatched by FarmPulse).
- **Digital Asset Links:** Publish verified `/.well-known/assetlinks.json` at `https://<appLinkHost>/.well-known/assetlinks.json` before release.
