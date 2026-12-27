# FarmPulse architecture

```mermaid
flowchart LR
  F[Farmers and Buyers] --> R[React.js application]
  S[Officers and Admins] --> R
  R -->|HTTPS / JSON| API[Node.js + Express REST API]
  API --> AUTH[JWT authentication + RBAC + ownership checks]
  API --> LOGIC[Crop rules + finance reports + marketplace]
  API --> DB[(MongoDB Atlas / Local MongoDB)]
  API --> UP[Image upload storage]
  R --> CAT[Local agriculture catalog and SVG assets]
  R --> VOICE[Browser speech recognition / synthesis]
```

The uploaded report specifies a separate Angular staff portal. This implementation consolidates all 20 pages into one React application, as requested in the React-only frontend requirement to use React.js as the frontend. The shared Express API still enforces staff roles.


## Expanded data pages

The React client includes separate routes for Fruits & Vegetables, Seeds & Fertilizers, Soil Intelligence, District Agriculture Analytics and Dataset & AI Training Centre. Catalog data is served from the local JSON files in `server/data`; external dataset source links and download notes are stored in `resources/external-datasets`.
