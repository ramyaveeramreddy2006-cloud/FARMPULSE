# FarmPulse — Android Real-Device QA Checklist

Run these checks on **at least 2 physical Android devices** (one small/low-RAM screen, one recent Android 14/15 device) using a signed or staging build connected to the **HTTPS staging API** (`VITE_API_BASE_URL=https://staging-api.your-company-domain.example/api`).

## 1. Authentication & Security
- [ ] Cold start on production build: no demo login buttons, no `@farmpulse.in` hints, no `REVIEW MODE` banner.
- [ ] Sign in with a private account; force-close and reopen app; verify session persistence policy (`sessionStorage`).
- [ ] Request password reset (`Forgot your password?`); verify email arrives over HTTPS and clicking link opens Android App Link (`/reset-password#reset=...`).
- [ ] Reset password; confirm old session token is revoked (`401`) and old password fails.
- [ ] Change password from `Accounts`; confirm old password fails and new session works.
- [ ] Export personal data (`GET /api/auth/me/export`) downloads valid JSON with no password/reset hashes.
- [ ] Delete a disposable test account (`Accounts` → type `DELETE` + confirm password); verify login fails afterward and uploaded photo is deleted.

## 2. Small Screens & Layout
- [ ] Test at 360x640, 390x844, and 200% Android system font scale.
- [ ] Header, bottom nav, forms, tables, and toast notifications do not overlap or clip.
- [ ] Edge-to-edge display insets (`MainActivity.java`) do not cover top header or bottom navigation buttons under system bars/gesture bar.
- [ ] Landscape rotation does not lose form state or clip dialogs.

## 3. Poor Connectivity & Offline Handling
- [ ] Airplane mode: offline banner appears immediately (`You are offline...`).
- [ ] Toggle Airplane mode off: banner clears cleanly and requests succeed.
- [ ] Throttle to Slow 3G (Chrome DevTools remote debugging): requests timeout gracefully after 15s with clear retryable error message (no infinite spinners or white screen).
- [ ] Trigger a forced error (backend unreachable): `ErrorBoundary` / error notices render cleanly.

## 4. Accessibility
- [ ] Navigate Login, Dashboard, Marketplace, Accounts, and Emergency using Android **TalkBack**.
- [ ] All icon-only buttons (`menu`, `notifications`, `close assistant`, `mic`) announce meaningful labels.
- [ ] Focus outline visible on keyboard/switch navigation (`:focus-visible`).
- [ ] Touch targets meet >=44dp minimum height on mobile (`style.css` mobile rules).
- [ ] Reduced-motion preference disables slide animations cleanly.

## 5. Permissions & Media
- [ ] File picker upload accepts real JPG/PNG/WEBP under 8 MB; rejects spoofed non-image files cleanly.
- [ ] Denying camera/location/microphone permission shows a friendly notice and does not crash.
- [ ] Direct `tel:108`, `tel:100`, `tel:101` links open Android dialer cleanly without claiming automated dispatch.
- [ ] Confirm `AndroidManifest.xml` requests only `INTERNET` (no background location, contacts, or unnecessary storage permissions).
