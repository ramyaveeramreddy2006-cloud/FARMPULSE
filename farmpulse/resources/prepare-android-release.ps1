param(
  [string]$KeystorePath = "C:\secure\farmpulse-upload.jks",
  [string]$Alias = "farmpulse-upload",
  [string]$ApiDomain = "api.your-company-domain.com",
  [string]$AppLinkHost = "app.your-company-domain.com"
)

$ErrorActionPreference = "Stop"

Write-Host "=== FarmPulse Android Release Preparation ==="
Write-Host "1. Checking keytool..."
$keytool = Get-Command keytool -ErrorAction SilentlyContinue
if (-not $keytool) {
  throw "keytool not found. Install JDK 17/21 and ensure keytool is in PATH."
}

$dir = Split-Path -Parent $KeystorePath
if (-not (Test-Path $dir)) {
  Write-Host "Creating keystore directory: $dir"
  New-Item -ItemType Directory -Path $dir -Force | Out-Null
}

if (-not (Test-Path $KeystorePath)) {
  Write-Host "Generating private RSA-4096 upload keystore at $KeystorePath..."
  & keytool -genkeypair -v -keystore $KeystorePath -alias $Alias -keyalg RSA -keysize 4096 -validity 10000
} else {
  Write-Host "Keystore already exists: $KeystorePath"
}

Write-Host "`n2. Certificate SHA-256 Fingerprint (paste into client/public/.well-known/assetlinks.json):"
& keytool -list -v -keystore $KeystorePath -alias $Alias | Select-String "SHA256:"

if (Get-Command openssl -ErrorAction SilentlyContinue) {
  Write-Host "`n3. Attempting SPKI Pin lookup for $ApiDomain..."
  try {
    $pem = "" | & openssl s_client -servername $ApiDomain -connect "${ApiDomain}:443" 2>$null | & openssl x509 -pubkey -noout 2>$null
    if ($pem) {
      Write-Host "Run this command to copy the exact Base64 SPKI pin for network_security_config.xml:"
      Write-Host "  openssl s_client -servername $ApiDomain -connect ${ApiDomain}:443 < NUL | openssl x509 -pubkey -noout | openssl pkey -pubin -outform der | openssl dgst -sha256 -binary | openssl base64"
    }
  } catch {
    Write-Host "Domain $ApiDomain not reachable yet; compute SPKI pin after HTTPS deployment."
  }
} else {
  Write-Host "`n3. Install OpenSSL to compute SHA-256 SPKI pins for network_security_config.xml."
}

Write-Host "`n4. Next steps:"
Write-Host "   - Copy client/android/keystore.properties.example to $env:USERPROFILE\.gradle\gradle.properties"
Write-Host "   - Replace appLinkHost=$AppLinkHost, apiDomain=$ApiDomain, SPKI pins, and signing passwords (NEVER commit)"
Write-Host "   - Build frontend: cd C:\WDMS\farmpulse\client; `$env:VITE_API_BASE_URL='https://$ApiDomain/api'; `$env:VITE_PUBLIC_URL='https://$AppLinkHost'; npm run build; npx cap copy android"
Write-Host "   - Build signed AAB: cd C:\WDMS\farmpulse\client\android; .\gradlew.bat bundleRelease"
