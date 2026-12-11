# DevFolio

```
DevFolio/
├── frontend/   React + Vite (dev: http://localhost:5173)
├── backend/    FastAPI + TiDB Cloud (dev: http://localhost:8000)  <- next step
└── prd.md
```

## Run frontend
```
cd frontend
npm install
npm run dev        # http://localhost:5173  (strict port, /api proxied to :8000)
npm run build      # outputs frontend/dist
```
Admin: http://localhost:5173/#/admin
