# FarmPulse — 20 Website Pages

All 20 pages are implemented as separate React Router routes in the React application.

| # | Route | Page | Purpose |
|---:|---|---|---|
| 1 | `/` | Home | Landing page and feature navigation |
| 2 | `/register` | Registration | Farmer/buyer registration |
| 3 | `/login` | Login | JWT login |
| 4 | `/dashboard` | Farmer Dashboard | MongoDB-backed farms, crops and finance totals |
| 5 | `/farms` | Farm & Soil Management | Farm and soil records |
| 6 | `/crops` | Crop Management | Crop lifecycle records |
| 7 | `/suggest` | Smart Crop Suggestion | Explainable rule-based recommendations |
| 8 | `/finance` | Expense, Sales & Profit/Loss | Financial records and calculations |
| 9 | `/prices` | Market Price Information | Market price trends (seed/demo data) |
| 10 | `/marketplace` | Buyer Marketplace | Produce search and ordering |
| 11 | `/interaction` | Farmer–Buyer Interaction | Image upload workflow and buyer links |
| 12 | `/orders` | Orders & Tracking | Order lifecycle |
| 13 | `/advisories` | Agricultural Advisories | Officer-published notices |
| 14 | `/officer` | Officer Dashboard | Platform counts and advisory publishing |
| 15 | `/admin` | Admin Dashboard | User management |
| 16 | `/catalog` | Fruits & Vegetables Library | 50 vegetables + 50 fruits |
| 17 | `/inputs` | Seeds & Fertilizers Library | 60 seeds + 70 fertilizers |
| 18 | `/soil-library` | Soil Intelligence | 20 soil categories |
| 19 | `/district-analytics` | District Agriculture Analytics | 33-district directory and available price records |
| 20 | `/dataset-lab` | Dataset & AI Training Centre | External sources, licences and model workflow |

## Data availability note

The five local catalog JSON files contain 250 reference entries. Their SVG thumbnails are illustrative drawings. External dataset links are listed separately in `resources/external-datasets/FARMPULSE_dataset_catalog.csv` and the in-app Dataset & AI Training Centre. The original third-party image archives are not copied into this project because they are large and carry separate licence/attribution obligations.
