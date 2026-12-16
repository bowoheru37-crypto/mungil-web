# GitHub Pages + Actions Secrets / Variables

Repository: **bowoheru37-crypto/mungil-web**  
Workflow: `.github/workflows/pages.yml`

---

## 1. Aktifkan GitHub Pages (wajib sekali)

1. Buka: https://github.com/bowoheru37-crypto/mungil-web/settings/pages  
2. **Source** → pilih **GitHub Actions** (bukan “Deploy from a branch”).  
3. Simpan.  
4. Setelah workflow `Deploy GitHub Pages` sukses, site akan hidup di:

   **https://bowoheru37-crypto.github.io/mungil-web/**

Environment `github-pages` dibuat otomatis oleh Actions saat deploy pertama.

---

## 2. Secrets (Actions) — hanya nama; value Anda yang isi

Path: **Settings → Secrets and variables → Actions → Secrets → New repository secret**

| Name (exact) | Dipakai untuk | Wajib? |
|--------------|---------------|--------|
| `MUNGIL_API_TOKEN` | Token server/API (tidak pernah di-inject ke file publik) | Opsional untuk shell statis |
| `MUNGIL_ANALYTICS_KEY` | Analytics / telemetry key (server-side saja) | Opsional |

**Aturan:**
- Jangan pernah tulis value secret ke `index.html`, `config.json`, atau artifact `_site`.
- Workflow hanya mengecek kehadiran secret; value **tidak** di-log.
- Tambah secret baru dengan nama yang sama persis jika nanti dibutuhkan job lain.

---

## 3. Variables (Actions) — non-secret config

Path: **Settings → Secrets and variables → Actions → Variables → New repository variable**

| Name (exact) | Contoh value | Dipakai untuk |
|--------------|--------------|---------------|
| `MUNGIL_API_BASE` | `https://api.example.com` | Base URL API publik (masuk `config.json`) |
| `MUNGIL_ENV` | `production` / `staging` | Label environment di config |
| `MUNGIL_FEATURE_FLAGS` | `lite,offline` | Flag fitur (string, di-parse client jika perlu) |

Variables boleh masuk file publik (`config.json`). Secrets tidak boleh.

---

## 4. Manual run

- Push ke `main` → deploy otomatis.  
- Atau: **Actions → Deploy GitHub Pages → Run workflow**.

---

## 5. Checklist setelah setup

- [ ] Pages source = **GitHub Actions**
- [ ] Secret `MUNGIL_API_TOKEN` (opsional, value diisi Anda)
- [ ] Secret `MUNGIL_ANALYTICS_KEY` (opsional, value diisi Anda)
- [ ] Variable `MUNGIL_API_BASE` / `MUNGIL_ENV` / `MUNGIL_FEATURE_FLAGS` (opsional)
- [ ] Workflow hijau di tab Actions
- [ ] Buka https://bowoheru37-crypto.github.io/mungil-web/

---

## Catatan keamanan

- Shell ini dirancang **static-first** untuk low-entry devices.  
- Jangan taruh API key / Firebase secret di frontend.  
- Gunakan backend atau edge function untuk secret; Pages hanya menyajikan HTML/CSS/JS publik.
