# External agricultural datasets

The uploaded resource pack was a **catalogue of source links**, not a copy of the original datasets. The original CSV and README are preserved in this folder. The app's own local catalogue (50 vegetables, 50 fruits, 20 soils, 60 seeds, 70 fertilizers and 33 Telangana districts) is already included under `server/data/`.

## Download source archives on Windows
Run PowerShell from this folder:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\download-datasets.ps1
```

The script attempts direct downloads for Fruits-360, VegAnn, the Soil Classification repository and the fertilizer CSV. Kaggle datasets require a Kaggle account/API token and Kaggle CLI. Mendeley datasets should be downloaded with **Download All** from the source pages.

## Sources and intended use

| Dataset | Intended use | Source / licence note |
|---|---|---|
| Fruits-360 | Fruit/vegetable/nut/seed image classification | [GitHub](https://github.com/fruits-360/fruits-360-100x100), CC BY-SA 4.0; attribution and ShareAlike |
| VegAnn | Field/crop images and segmentation | [Zenodo](https://zenodo.org/records/7636408), CC BY 4.0 per supplied catalogue |
| Soil Classification | Seven soil image classes | [GitHub](https://github.com/Phantom-fs/Soil-Classification-Dataset); check repository licence before use |
| Indian Edible Oil Seed | Seed image classification | [Mendeley](https://data.mendeley.com/datasets/zh73hz8sr9/1), CC BY 4.0 |
| Crop Recommendation | N/P/K, temperature, humidity, pH, rainfall and crop labels | [Kaggle](https://www.kaggle.com/datasets/atharvaingle/crop-recommendation-dataset); check current terms |
| India Crop Production | State/district/season/crop/area/production | [Kaggle](https://www.kaggle.com/datasets/abhinand05/crop-production-in-india); check current terms |
| Fertilizer Recommendation | Soil/crop/nutrients/fertilizer fields | [GitHub](https://github.com/TinTurtle/Fertilizer-Classification); check licence |
| Mendeley Crop Recommendation | Soil, climate, nutrient and crop factors | [Mendeley](https://data.mendeley.com/datasets/vynxnppr7j/1), CC BY 4.0; source notes CTGAN-generated/augmented data and Tamil Nadu origin |

## Important limitations

- These sources have different schemas, class definitions, locations and licences. Do not merge them blindly into one training set.
- The Fruits-360 repository documents 182,945 images and 260 classes in its current README; it is large and is not bundled in this ZIP.
- The seed dataset is 14,745 JPGs according to the Mendeley source page; download it separately.
- Kaggle credentials may be required. Do not put API tokens in the project ZIP or GitHub.
- No openly licensed fertilizer product-image set was confirmed in the supplied catalogue.
- Crop recommendation records must be checked for India/Telangana relevance. Synthetic/augmented records must be labelled.
- No disease-classification dataset was supplied in the resource pack. The current app stores uploaded leaf images but does not return a disease diagnosis.
- Keep source attribution and original licence files beside every downloaded dataset. Obtain agronomist review before giving farmers fertilizer/pesticide prescriptions.
