# AZIM — Rezervasyon Sitesi Şartnamesi

## Genel
Basit bir internet sitesi; siteden rezervasyon yapılacak. **Dekont yüklenmeyecek.**

## İş Kuralları

### Aile / Katılımcı
- Aile **kaç kişi geleceğini** seçecek (sayı olarak).
- **0–11 yaş:** ücretsiz.
- **12 yaş ve üzeri:** ücretli (kişi başı ücret, admin tarafından belirlenir).

### Kontenjan
- Kontenjan **bay**, **bayan** ve **çocuk** olarak **ayrı ayrı** tutulacak.
- **Herhangi bir kategorinin kontenjanı dolduğunda** sistem **yeni kayıt kabul etmeyecek** (o kategori için doldu mesajı / genel “kontenjan dolu” davranışı).

### Admin
- Admin giriş yaparak:
  - **Ücret** (kişi başı ücret),
  - **Not** (site notu / duyuru),
  - **Kontenjan** (bay / bayan / çocuk max sayıları)
  gibi düzeltmeleri yapabilecek.

---

## Teknik Mimari

| Katman | Seçim | Açıklama |
|--------|--------|----------|
| **Veri / backend** | **Python** | FastAPI + SQLite; hızlı, sade, dokümantasyon otomatik. |
| **Frontend** | **React + Vite** | Mevcut projeyle uyumlu, SPA, form ve admin için verimli. |
| **Veritabanı** | **SQLite** | Kurulum yok, tek dosya, küçük/orta ölçek için yeterli. |

### Backend (Python FastAPI)
- **`/api/public/`** — Site notu, ücret, kontenjan durumu (okuma).
- **`/api/reservations`** — Rezervasyon oluşturma (POST): iletişim bilgileri + bay / bayan / çocuk sayıları; dekont alanı yok.
- **`/api/admin/`** — JWT ile korumalı; ücret, not, kontenjan CRUD ve rezervasyon listesi.

### Kontenjan Mantığı
- **bay:** yetişkin erkek sayısı.
- **bayan:** yetişkin kadın sayısı.
- **çocuk:** 0–11 yaş sayısı (ücretsiz, ama kontenjan hesabında).
- Rezervasyon anında, girilen bay/bayan/çocuk sayılarına göre mevcut doluluk + kapasite kontrol edilir; birinde yer yoksa kayıt alınmaz.

### Veri Modelleri (özet)
- **reservations:** id, contact_name, contact_phone, contact_email, count_bay, count_bayan, count_cocuk, total_amount, status, created_at, ...
- **capacity:** category (bay / bayan / cocuk), max_capacity, current_count.
- **settings:** key (örn. fee_per_person, site_note), value.

---

## Proje Yapısı (AZIM uygulaması)

```
azim/
├── backend/                 # Python FastAPI
│   ├── main.py
│   ├── requirements.txt
│   ├── database.py
│   ├── models.py
│   ├── routers/
│   │   ├── public.py
│   │   ├── reservations.py
│   │   └── admin.py
│   └── azim.db             # SQLite (gitignore’da)
└── frontend/               # React + Vite
    ├── src/
    │   ├── pages/
    │   │   ├── Home.jsx
    │   │   ├── AdminLogin.jsx
    │   │   └── AdminDashboard.jsx
    │   ├── components/
    │   │   └── ReservationForm.jsx   # bay/bayan/çocuk sayı, dekont yok
    │   ├── services/
    │   │   └── api.js
    │   └── ...
    └── package.json
```

---

## Durum

- [x] Şartname ve mimari (bu dosya)
- [x] Python backend (FastAPI, SQLite)
- [x] Frontend (rezervasyon formu, admin paneli)

---

## Çalıştırma

### Backend (Python)
```bash
cd azim/backend
pip install -r requirements.txt
python main.py
# veya: uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
API: http://localhost:8000 — Dokümantasyon: http://localhost:8000/docs

### Frontend (React)
```bash
cd azim/frontend
npm install
npm run dev
```
Site: http://localhost:5173

Varsayılan admin: `admin` / `admin123` (ortam değişkenleriyle değiştirilebilir).
