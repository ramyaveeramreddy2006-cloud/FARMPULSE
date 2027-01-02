param(
  [Parameter(Mandatory = $true)][string]$DeviceToken,
  [Parameter(Mandatory = $true)][string]$UserSessionToken,
  [Parameter(Mandatory = $true)][string]$BatchId,
  [string]$BaseUrl = 'http://localhost:3002'
)

$ErrorActionPreference = 'Stop'
$headers = @{ Authorization = "Bearer $DeviceToken" }
$payload = @{
  temperature = 5.2
  humidity = 68.0
  soilMoisturePct = 22.0
  rainDetected = $true
  lightLux = 750.0
  source = 'powershell-device-smoke'
} | ConvertTo-Json

$response = Invoke-RestMethod -Method Post -Uri "$BaseUrl/api/next/iot/ingest" -Headers $headers -ContentType 'application/json' -Body $payload
if ($response.reading.source -ne 'hardware') { throw 'The API did not classify the test payload as hardware telemetry.' }
if ($response.irrigationAdvice -ne 'rain-lock') { throw 'Rain-lock advisory was not returned for wet-weather telemetry.' }

$status = Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/next/iot/status" -Headers @{ Authorization = "Bearer $UserSessionToken" }
$batch = $status | Where-Object { $_.batch.batch -and $_.batch.id -eq $BatchId } | Select-Object -First 1
if (-not $batch) { throw 'No matching batch status returned. Confirm the batch ID and device assignment.' }

[pscustomobject]@{
  Status = 'PASS'
  ReadingId = $response.reading._id
  Batch = $response.batch.batch
  TemperatureC = $response.reading.temperature
  HumidityPct = $response.reading.humidity
  SoilMoisturePct = $response.reading.soilMoisturePct
  RainDetected = $response.reading.rainDetected
  IrrigationAdvice = $response.irrigationAdvice
  HardwareStatus = $batch.status
  HardwareReadingTime = $batch.latestHardware.recordedAt
} | ConvertTo-Json -Depth 4
