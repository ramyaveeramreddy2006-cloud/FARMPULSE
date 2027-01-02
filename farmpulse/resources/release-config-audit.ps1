$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

# Production-safe base file must parse without starting any services.
docker compose -f docker-compose.yml config --quiet
if ($LASTEXITCODE -ne 0) { throw 'Production-safe base Compose file is invalid.' }

# Review profile must opt into seeding/demo explicitly and bind the host UI/API to loopback.
docker compose -f docker-compose.yml -f docker-compose.review.yml config --quiet
if ($LASTEXITCODE -ne 0) { throw 'Local review Compose profile is invalid.' }
$review = docker compose -f docker-compose.yml -f docker-compose.review.yml config --format json | ConvertFrom-Json
if ($review.services.api.environment.DEMO_MODE -ne 'true') { throw 'Review overlay must explicitly enable DEMO_MODE.' }
if ($review.services.api.ports -notmatch '127\.0\.0\.1') { throw 'Review API must bind to loopback only.' }
if ($review.services.web.ports -notmatch '127\.0\.0\.1') { throw 'Review web must bind to loopback only.' }
if ($review.services.api.environment.IOT_STALE_AFTER_MS -ne '120000') { throw 'Review IoT freshness threshold must be explicit.' }
if ($review.services.api.environment.IOT_SOIL_DRY_THRESHOLD -ne '35') { throw 'Review soil advisory threshold must be explicit.' }

# Test production profile using harmless values only; do not start it.
$auditEnvFile = Join-Path $env:TEMP ('farmpulse-release-audit-' + [guid]::NewGuid().ToString('N') + '.env')
Set-Content -LiteralPath $auditEnvFile -Value @('JWT_SECRET=release-audit-not-a-real-secret', 'SMTP_HOST=smtp.example.invalid', 'SMTP_PORT=587', 'SMTP_SECURE=false', 'SMTP_USER=release-audit-user', 'SMTP_PASSWORD=release-audit-placeholder', 'SMTP_FROM=release-audit@example.invalid', 'CLIENT_ORIGIN=https://release-audit.example.invalid', 'PASSWORD_RESET_URL=https://release-audit.example.invalid', 'NODE_ENV=production', 'DEMO_MODE=false', 'FORCE_HTTPS=true')
$required = @{
  PRODUCTION_ENV_FILE = $auditEnvFile
  SITE_ADDRESS = 'release-audit.example.invalid'
  ACME_EMAIL = 'release-audit@example.invalid'
  CLIENT_ORIGIN = 'https://release-audit.example.invalid'
  PASSWORD_RESET_URL = 'https://release-audit.example.invalid'
  SMTP_HOST = 'smtp.example.invalid'
  SMTP_PORT = '587'
  SMTP_SECURE = 'false'
  SMTP_USER = 'release-audit-user'
  SMTP_PASSWORD = 'non-secret-config-test-only'
  SMTP_FROM = 'release-audit@example.invalid'
  JWT_SECRET = 'not-a-real-secret-used-only-for-compose-config-validation'
  ALERT_WEBHOOK_URL = ''
  ALERT_WEBHOOK_TOKEN = ''
  FORCE_HTTPS = 'true'
}
$previous = @{}
try {
  foreach ($key in $required.Keys) {
    $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
    [Environment]::SetEnvironmentVariable($key, $required[$key], 'Process')
  }
  docker compose -f docker-compose.yml -f docker-compose.production.yml config --quiet
  if ($LASTEXITCODE -ne 0) { throw 'TLS production Compose profile is invalid.' }
  $production = docker compose -f docker-compose.yml -f docker-compose.production.yml config --format json | ConvertFrom-Json
  if ($production.services.api.environment.DEMO_MODE -ne 'false') { throw 'Production DEMO_MODE must be false.' }
  if ($production.services.api.ports -and $production.services.api.ports.Count -gt 0) { throw 'Production API must only be reachable through the TLS edge.' }
  if ($production.services.web.ports -and $production.services.web.ports.Count -gt 0) { throw 'Production web must only be reachable through the TLS edge.' }
  if ($production.services.api.environment.CLIENT_ORIGIN -notmatch '^https://') { throw 'Production frontend origin must use HTTPS.' }
  if ($production.services.api.environment.JWT_SECRET -ne 'release-audit-not-a-real-secret') { throw 'Production private env file must supply JWT_SECRET without an empty base override.' }
  if ($production.services.api.environment.SMTP_PASSWORD -ne 'release-audit-placeholder') { throw 'Production private env file must supply SMTP credentials without an empty base override.' }
  if ($production.services.api.environment.SITE_ADDRESS -ne 'release-audit.example.invalid') { throw 'Production HTTPS domain must be enforced by the production overlay.' }
} finally {
  foreach ($key in $required.Keys) { [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process') }
  Remove-Item -LiteralPath $auditEnvFile -Force -ErrorAction SilentlyContinue
}
Write-Output 'PASS: base, local-review and production-TLS Compose configurations validate.'
if (-not (Test-Path 'client/public/.well-known/assetlinks.json')) { throw 'Android Digital Asset Links endpoint placeholder is missing.' }
$assetLinks = Get-Content 'client/public/.well-known/assetlinks.json' -Raw | ConvertFrom-Json
$fingerprint = [string]$assetLinks[0].target.sha256_cert_fingerprints[0]
Write-Output 'PASS: production has demo mode off and API/web behind the HTTPS proxy.'
if ($fingerprint -match 'REPLACE|PLACEHOLDER|EXAMPLE') { Write-Warning 'Production/store release is blocked until the real company signing-certificate fingerprint and company-owned App Links domain are configured.' }
else { Write-Output 'PASS: Android App Links fingerprint has been replaced with company configuration.' }
