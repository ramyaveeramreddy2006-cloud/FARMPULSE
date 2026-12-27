$ErrorActionPreference = 'Stop'
$root = Join-Path $PSScriptRoot 'downloads'
New-Item -ItemType Directory -Force -Path $root | Out-Null
Write-Host 'FarmPulse external dataset downloader' -ForegroundColor Green
Write-Host 'Large datasets may require substantial disk space.'
Write-Host 'Kaggle datasets require Kaggle CLI credentials; Mendeley downloads are completed in a browser.'
$items = @(
  @{Name='Fruits-360'; Url='https://github.com/fruits-360/fruits-360-100x100/archive/refs/heads/main.zip'; File='fruits-360-100x100.zip'},
  @{Name='VegAnn'; Url='https://zenodo.org/records/7636408/files/VegAnn_dataset.zip?download=1'; File='VegAnn_dataset.zip'},
  @{Name='Soil-Classification-Dataset'; Url='https://github.com/Phantom-fs/Soil-Classification-Dataset/archive/refs/heads/main.zip'; File='Soil-Classification-Dataset.zip'},
  @{Name='Fertilizer-CSV'; Url='https://raw.githubusercontent.com/TinTurtle/Fertilizer-Classification/master/dataset/fertilizer.csv'; File='fertilizer.csv'}
)
foreach ($item in $items) {
  $target = Join-Path $root $item.File
  if (Test-Path $target) { Write-Host "Already downloaded: $($item.File)"; continue }
  try {
    Write-Host "Downloading $($item.Name)..."
    Invoke-WebRequest -Uri $item.Url -OutFile $target
    Write-Host "Saved: $target" -ForegroundColor Green
  } catch {
    Write-Warning "Could not download $($item.Name): $($_.Exception.Message)"
  }
}
Write-Host ''
Write-Host 'Kaggle datasets (run after installing/configuring Kaggle CLI):'
Write-Host '  kaggle datasets download -d atharvaingle/crop-recommendation-dataset -p downloads/crop-recommendation --unzip'
Write-Host '  kaggle datasets download -d abhinand05/crop-production-in-india -p downloads/india-crop-production --unzip'
Write-Host ''
Write-Host 'Mendeley datasets: open each source, select Download All, then extract into downloads:'
Write-Host '  https://data.mendeley.com/datasets/zh73hz8sr9/1'
Write-Host '  https://data.mendeley.com/datasets/vynxnppr7j/1'
Write-Host 'Review the included dataset catalogue and licences before redistribution or training.'
