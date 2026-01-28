# AZIM — Projeyi GitHub'a Yükleme

Projeyi ilk kez GitHub'a atmak için aşağıdaki adımları kullanın.

---

## 1. GitHub'da yeni repo oluşturun

1. [github.com](https://github.com) → giriş yapın.
2. Sağ üst **+** → **New repository**.
3. **Repository name:** Örn. `azim-rezervasyon` veya `mgv-aile`.
4. **Public** seçin (isterseniz Private).
5. **"Add a README file"** işaretini **kapatın** (zaten projede README var).
6. **Create repository** deyin.

Oluşan sayfada repo adresiniz görünür, örn:  
`https://github.com/KULLANICI_ADINIZ/azim-rezervasyon.git`

---

## 2. Bilgisayarınızda Git'i açın

Proje klasörünü açın (örn. `mgv_aile` içinde çalışıyorsunuz).  
**Terminal / PowerShell** veya **VS Code / Cursor** içindeki terminali kullanın.

---

## 3. Proje klasörüne gidip Git'i başlatın

```bash
cd "c:\Users\ROG STRIX G\mgv_aile"
```

Eğer bu klasörde daha önce `git init` yapılmadıysa:

```bash
git init
```

---

## 4. Tüm dosyaları ekleyin

```bash
git add .
```

---

## 5. İlk commit'i atın

```bash
git commit -m "AZIM rezervasyon projesi - ilk yükleme"
```

---

## 6. GitHub repo'sunu bağlayın

Aşağıdaki `KULLANICI_ADINIZ` ve `REPO_ADI` kısımlarını kendi bilgilerinizle değiştirin:

```bash
git remote add origin https://github.com/KULLANICI_ADINIZ/REPO_ADI.git
```

Örnek:

```bash
git remote add origin https://github.com/ahmetkaya/azim-rezervasyon.git
```

---

## 7. Ana dalı gönderin

```bash
git branch -M main
git push -u origin main
```

Gerekirse GitHub kullanıcı adı ve şifre (veya **Personal Access Token**) ister. Şifre yerine token kullanıyorsanız, şifre sorusunda token'ı yapıştırın.

---

## Özet komutlar (baştan sona)

Proje klasöründe terminal açıp sırayla:

```bash
cd "c:\Users\ROG STRIX G\mgv_aile"
git init
git add .
git commit -m "AZIM rezervasyon projesi - ilk yükleme"
git remote add origin https://github.com/KULLANICI_ADINIZ/REPO_ADI.git
git branch -M main
git push -u origin main
```

`KULLANICI_ADINIZ` ve `REPO_ADI` yerine kendi GitHub kullanıcı adınızı ve repo adınızı yazın.

---

## Zaten Git varsa (daha önce `git init` yapıldıysa)

Sadece remote ekleyip push etmeniz yeterli:

```bash
cd "c:\Users\ROG STRIX G\mgv_aile"
git remote add origin https://github.com/KULLANICI_ADINIZ/REPO_ADI.git
git branch -M main
git push -u origin main
```

Eğer `origin` zaten tanımlıysa:

```bash
git remote set-url origin https://github.com/KULLANICI_ADINIZ/REPO_ADI.git
git push -u origin main
```

---

## Giriş / Token sorunu

- **Şifre** artık GitHub’da doğrudan kabul edilmiyor; **Personal Access Token (PAT)** kullanmanız gerekir.
- GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)** → **Generate new token**.
- `repo` yetkisi verin, token’ı kopyalayın.
- `git push` sırasında şifre istenince bu token’ı yapıştırın.

İsterseniz **GitHub Desktop** veya **VS Code / Cursor** içindeki “Source Control” ile de aynı işlemleri arayüzden yapabilirsiniz; mantık aynı: repo oluştur → klasörü repo ile eşle → commit + push.
