# AZIM — Netlify’da Çalıştırma

Frontend Netlify’da, backend ayrı bir serviste (Render / Railway / Fly.io vb.) çalışacak.

---

## 1. Backend’i deploy et

Python FastAPI backend’i bir PaaS’a koymanız gerekir. Örnek: **Render**.

### Render ile backend

1. [render.com](https://render.com) → **New** → **Web Service**
2. Repo: bu projenin Git repo’su
3. Ayarlar:
   - **Root Directory:** `azim/backend`
   - **Runtime:** Python 3
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type:** Free (veya ihtiyaca göre)

4. **Environment Variables** ekle:
   - `CORS_ORIGINS` = Netlify sitenizin adresi, örn: `https://siteniz-adı.netlify.app`  
     (Birden fazla adres: virgülle ayırın.)
   - `ADMIN_USERNAME` = admin kullanıcı adı (isteğe bağlı)
   - `ADMIN_PASSWORD` = admin şifresi (isteğe bağlı)

5. Deploy’dan sonra **URL’i kopyalayın**, örn: `https://azim-api.onrender.com`  
   Sonunda `/` olmamalı.

---

## 2. Netlify’da frontend’i deploy et

1. [netlify.com](https://netlify.com) → **Add new site** → **Import an existing project**
2. Git provider’ı seçip bu repo’yu bağlayın.
3. Netlify otomatik olarak **root** içindeki `netlify.toml`’u kullanır. Ek ayar gerekmez; aşağıdaki değişkeni eklemeniz yeterli.

### Environment variable (zorunlu)

- **Site settings** → **Environment variables** → **Add variable** → **Add one variable**
  - **Key:** `VITE_API_URL`
  - **Value:** Backend URL’i (sondaki `/` olmadan), örn: `https://azim-api.onrender.com`

4. **Deploy site** (veya bir sonraki push’ta otomatik deploy).

---

## 3. Kontrol

- Site: `https://siteniz-adı.netlify.app`
- Admin: `https://siteniz-adı.netlify.app/admin/login`  
  Varsayılan: **nakabre** / **Erbakan1453** (backend’de değiştirmediyseniz).

---

## Özet

| Nerede        | Ne yapılır |
|--------------|------------|
| **Backend**  | Render / Railway vb. üzerinde çalışır. `CORS_ORIGINS` ile Netlify adresinizi ekleyin. |
| **Netlify**  | `netlify.toml` ile build/publish zaten ayarlı. Sadece `VITE_API_URL` environment variable’ı ekleyin. |

Build ayarları `netlify.toml` içinde:

- **Base:** `azim/frontend`
- **Command:** `npm ci && npm run build`
- **Publish:** `dist`

Bu yapı ile Netlify’a yükleyip çalıştırabilirsiniz.
