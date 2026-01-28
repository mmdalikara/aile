# AZIM — Sitenin İnternette Çalışması ve Hosting Seçenekleri

## Siteniz nasıl çalışır?

AZIM iki parçadan oluşur:

```
Kullanıcı (tarayıcı)
       │
       ▼
┌──────────────────────────────────────────────────────────┐
│  FRONTEND (React / Vite)                                  │
│  • HTML, CSS, JavaScript dosyaları (statik)               │
│  • Ana sayfa, rezervasyon formu, admin paneli             │
│  • Örnek adres: https://siteniz.netlify.app               │
└──────────────────────────────────────────────────────────┘
       │  API istekleri (veri al/gönder)
       ▼
┌──────────────────────────────────────────────────────────┐
│  BACKEND (Python / FastAPI)                               │
│  • Sunucu tarafında çalışan uygulama                      │
│  • Veritabanı (SQLite), rezervasyon kayıt, admin API      │
│  • Örnek adres: https://azim-api.onrender.com             │
└──────────────────────────────────────────────────────────┘
```

1. Kullanıcı **frontend adresini** açar (örn. `https://siteniz.netlify.app`).
2. Tarayıcı **HTML/JS/CSS** indirir, sayfa ekranda çizilir.
3. Sayfa açılınca JavaScript **backend adresine** istek atar (not, ücret, kontenjan, rezervasyon gönder vb.).
4. Backend veritabanından okuyup/yazıp cevap döner; frontend bu cevapla sayfayı günceller.

Yani sitenizin internette çalışması = **frontend’in bir yerde**, **backend’in bir yerde** yayında olması ve frontend’in `VITE_API_URL` ile backend adresini bilmesi.

---

## Hangi altyapıda nereyi kullanabilirsiniz?

Frontend ve backend’i **ayrı ayrı** seçebilirsiniz. Aşağıdaki servislerden biri frontend, biri backend için yeterli.

### Frontend (statik site) için seçenekler

| Servis | Ücretsiz kotası | Not |
|--------|------------------|-----|
| **Netlify** | Var | Şu an kullandığınız. Kolay, `netlify.toml` hazır. |
| **Vercel** | Var | React/Vite için çok uygun, Netlify’a benzer. |
| **Cloudflare Pages** | Cömert | Hızlı CDN, ücretsiz kotası yüksek. |
| **GitHub Pages** | Var | Repo GitHub’taysa tek tıkla site. |
| **Firebase Hosting** | Var | Google altyapısı, küçük projeler için uygun. |
| **AWS Amplify** / **S3 + CloudFront** | Kotası var | Kurulum biraz daha teknik. |

### Backend (API + veritabanı) için seçenekler

| Servis | Ücretsiz / düşük maliyet | Not |
|--------|---------------------------|-----|
| **Render** | Free tier var | Şu an önerdiğimiz. Python/FastAPI destekler. |
| **Railway** | Aylık kredi | Çok kolay deploy, SQLite veya PostgreSQL. |
| **Fly.io** | Küçük VM ücretsiz | Global bölgeler, biraz daha teknik. |
| **PythonAnywhere** | Ücretsiz plan | Özellikle Python için, basit. |
| **Google Cloud Run** | Kotası var | İstek başına ölçeklenir, ayar gerekir. |
| **DigitalOcean App Platform** | Ücretli | Basit arayüz, aylık sabit ücret. |
| **Heroku** | Artık ücretsiz yok | Eski tercih, ücretli. |

---

## Farklı bir alt yapı ile çalıştırmak isterseniz

### Örnek 1: Frontend Vercel, Backend Render

- **Frontend:** Repoyu Vercel’e bağlayın; root/ build path’i `azim/frontend`, build: `npm run build`, output: `dist`.  
  Ortam değişkeni: `VITE_API_URL` = backend URL’i (örn. `https://azim-xxx.onrender.com`).
- **Backend:** Render’da şu anki gibi (veya mevcut kurulumunuz) kalsın.  
  `CORS_ORIGINS` içine Vercel adresinizi ekleyin (örn. `https://siteniz.vercel.app`).

### Örnek 2: Frontend Cloudflare Pages, Backend Railway

- **Frontend:** Cloudflare Pages → Git’ten proje seçin, build: `cd azim/frontend && npm run build`, publish: `azim/frontend/dist`.  
  Environment variable: `VITE_API_URL` = Railway’daki API adresi.
- **Backend:** Railway’da “New Project” → GitHub repo, root: `azim/backend`, start: `uvicorn main:app --host 0.0.0.0 --port $PORT`.  
  `CORS_ORIGINS` = Cloudflare Pages adresiniz.

### Örnek 3: Hepsi bir sunucuda (VPS)

- **Sunucu:** DigitalOcean / Hetzner / Linode vb. bir Linux VPS.
- **Backend:** VPS’te `azim/backend` için systemd + gunicorn/uvicorn (örn. 8000 portu).
- **Frontend:** Vite ile `npm run build` → `dist` çıktısını Nginx’e verirsiniz; aynı Nginx 80/443’te hem statik dosyaları hem (isterseniz) `/api`’yi backend’e proxy eder.
- Bu durumda `VITE_API_URL` boş bırakılıp frontend’in `/api` kullanması ve Nginx’in `/api`’yi backend’e yönlendirmesi yeterli.

---

## Ortak ayarlar (nerede çalıştırırsanız çalıştırın)

1. **Frontend:**  
   Build sırasında mutlaka **`VITE_API_URL`** tanımlı olmalı (VPS’te proxy kullanıyorsanız boş bırakıp `/api` kullanılabilir).
2. **Backend:**  
   **`CORS_ORIGINS`** içinde frontend’in tam adresi olmalı (örn. `https://siteniz.netlify.app`). Birden fazla adres virgülle ayrılır.
3. **Veritabanı:**  
   Şu an SQLite (`azim.db`). Render/Railway vb. “ephemeral” disk kullandığı için yeniden deploy’da silinebilir; kalıcı veri isterseniz PostgreSQL (Render/Railway’da eklenebilir) veya VPS’te SQLite dosyasını kalıcı bir dizinde tutmak gerekir.

---

## Özet

- **Sitenin internette çalışması:** Frontend bir adreste (örn. Netlify), backend başka bir adreste (örn. Render) yayında; tarayıcı frontend’i açar, frontend backend’e istek atar.
- **Farklı alt yapı** = Frontend ve backend için yukarıdaki tablolardan farklı birer servis seçebilirsiniz; önemli olan `VITE_API_URL` ve `CORS_ORIGINS`’ı o seçime göre ayarlamak.
- **Tek sunucu** isterseniz VPS + Nginx + backend’i aynı makinede çalıştırarak da “farklı bir altyapı” ile çalıştırabilirsiniz.

Daha somut bir kombinasyon (örn. “Sadece Vercel + Railway kullanacağım”) derseniz, o senaryo için adım adım komutlar da yazılabilir.
