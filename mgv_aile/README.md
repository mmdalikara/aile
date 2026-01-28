# AZIM — Milli Gençlik Vakfı Rezervasyon

MGV Aile çalışmaları için rezervasyon sitesi. Frontend (React/Vite) + Backend (Python FastAPI).

## Yapı

```
mgv_aile/
├── azim/
│   ├── backend/     # FastAPI, SQLite
│   └── frontend/    # React, Vite
├── netlify.toml     # Netlify deploy ayarları
├── NETLIFY_DEPLOY.md
└── AZIM.md          # Şartname
```

## Yerel çalıştırma

**Backend:**  
`cd azim/backend && pip install -r requirements.txt && python main.py`  
→ http://localhost:8000

**Frontend:**  
`cd azim/frontend && npm install && npm run dev`  
→ http://localhost:5173

Admin girişi: **nakabre** / **Erbakan1453** (varsayılan, `azim/backend/database.py`).

## Netlify’da yayınlama

Backend’i Render/Railway vb. deploy edin; frontend’i Netlify’a bağlayıp `VITE_API_URL` environment variable’ı ekleyin.  
Ayrıntılar: **NETLIFY_DEPLOY.md**
