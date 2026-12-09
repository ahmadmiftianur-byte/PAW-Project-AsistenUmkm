# Pengujian Keamanan Aplikasi — PPAW Week 12

**Project:** SahabatUMKM (melanjutkan repository praktikum sebelumnya)
**Nama / NIM:** Ahmad Miftianur Aqmal Aulia — 20250140117

---

## 1. Ringkasan Alur Data & Target Pengujian

Pengujian keamanan dilakukan langsung pada fitur aplikasi **SahabatUMKM** serta melalui halaman **Lab Keamanan (`/demo`)** yang terintegrasi untuk membandingkan mekanisme aman dan rentan secara terkontrol:

- **Validasi Server-Side:** `/produk` (`POST /api/produk`, `PUT /api/produk/:id`), `/pengaturan` (`PUT /api/usaha`), `/login` (`POST /api/login`), dan `/demo/validasi-server-side`.
- **Sanitasi Input:** `utils/sanitize.js`, `middlewares/validateChatInput.js`, dan `/demo/sanitasi`.
- **HTML Escaping:** Template EJS (`<%= %>` vs `<%- %>`) pada `/`, `/chat`, `/pemilik`, dan `/demo/escape-html`.
- **SQL Injection:** Pencarian katalog (`GET /?q=...` dan `GET /api/produk?q=...` menggunakan PostgreSQL parameterized query `$1`) serta perbandingan di `/demo/sql-injection`.
- **XSS & CSP:** Fitur Chat AI (`/chat`, `POST /api/chat`), pencarian katalog (`/?q=...`), header `Content-Security-Policy`, dan perbandingan di `/demo/xss`.

---

## 2. Temuan Sebelum Perbaikan & Perbaikan yang Dilakukan

| Area | Temuan Sebelum Perbaikan | Perbaikan yang Diterapkan |
|---|---|---|
| Validasi Produk & Usaha | Tidak ada batas maksimal `harga` (`NUMERIC(12,2)`) dan `stok` (`INTEGER`), serta belum ada pengecekan `typeof` string sehingga input ekstrem/objek berisiko memicu error DB 500 | Menambahkan validasi ketat `typeof`, panjang karakter, serta batas atas `harga <= 9999999999.99` dan `stok <= 2147483647` pada `controllers/produkController.js` dan `controllers/usaha.controller.js` |
| DOM Output | `views/reservasi.ejs` dan `views/pengaturan.ejs` menyisipkan pesan server via `.innerHTML` | Mengganti dengan `textContent` / node DOM aman dan memindahkan inline `<script>` ke `public/js/` |
| Content Security Policy | Belum ada header `Content-Security-Policy` dan security header lainnya | Menambahkan `middlewares/securityHeaders.js` (`script-src 'self'`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`) |
| Pencarian Produk | Belum tersedia fitur pencarian produk untuk menguji query SQL | Menambahkan `ProdukModel.search(q)` berparameter (`ILIKE $1`) beserta form pencarian pada `views/index.ejs` |
| Kebersihan Kode | Konflik merge & password plaintext di `README.md`, typo `poduckFormFields.ejs`, selisih timezone UTC pada modal reservasi, spasi ekstra `<textarea>` di `alat.ejs` | Dibersihkan dan diperbaiki pada seluruh file terkait |

---

## 3. Hasil Pengujian Keamanan

### A. Validasi Input Server-Side

- **Target:** `POST /api/produk` dan `POST /demo/validasi-server-side` (dengan opsi bypass validasi HTML `novalidate`).
- **Skenario yang Diuji:**
  1. Memasukkan angka sangat besar: `harga = 99999999999999`, `stok = 999999999999`.
  2. Mengosongkan salah satu field wajib (`nama = ""`, `kategori = ""`).
  3. Memasukkan tipe data tidak sesuai (`nama = { bad: true }` via API JSON atau teks non-angka pada `harga`).
  4. Mengirim request langsung ke backend dengan menonaktifkan validasi HTML frontend (`novalidate` / `curl` / Supertest).
- **Hasil Pengamatan:**
  - Backend menolak seluruh input tidak valid dengan status **HTTP 400** (`Bad Request`) dan pesan kesalahan spesifik per aturan (mis. batas harga `1`–`9.999.999.999,99` dan stok `0`–`2.147.483.647`).
  - Data tidak valid **tidak tersimpan** ke PostgreSQL dan tidak menimbulkan error 500.
  - Validasi tetap berjalan meski atribut `required`, `min`, dan `max` di HTML dilewati.
- **Status:** **AMAN**
- **Screenshot:**
  - Simpan screenshot pengujian form dengan `novalidate` aktif & respons error HTTP 400 pada `tugas/screenshots/01-validasi-server-side.png` lalu sisipkan di bawah ini:
  - `![Validasi Server-Side](screenshots/01-validasi-server-side.png)`

---

### B. Sanitasi Input

- **Target:** `POST /demo/sanitasi` (`utils/sanitize.js`) serta `trimText` pada controller produk/usaha/chat.
- **Payload yang Diuji:**
  1. `   Rizki Ramadan   ` (spasi berlebih di awal, tengah, dan akhir)
  2. `<b>tes</b>` (mengandung simbol markup HTML)
  3. `Budi.Santoso+promo@GMAIL.com` (normalisasi email)
- **Hasil Pengamatan:**
  - Input `"   Rizki Ramadan   "` (19 karakter) dibersihkan menjadi `"Rizki Ramadan"` (13 karakter) tanpa mengubah makna teks valid.
  - Input `"<b>tes</b>"` dikonversi menjadi entity HTML aman (`&lt;b&gt;tes&lt;&#x2F;b&gt;`) saat disanitasi untuk konteks teks HTML.
  - Input email `"Budi.Santoso+promo@GMAIL.com"` dinormalisasi menjadi `"budisantoso@gmail.com"`.
- **Status:** **AMAN**
- **Screenshot:**
  - Simpan screenshot perbandingan **Sebelum vs Sesudah Sanitasi** pada `tugas/screenshots/02-sanitasi-input.png`:
  - `![Sanitasi Input](screenshots/02-sanitasi-input.png)`

---

### C. HTML Escaping (`<%= %>` vs `<%- %>`)

- **Target:** `GET /demo/escape-html` (hanya aktif lokal saat `ENABLE_VULN_DEMO=true` di `.env`).
- **Payload yang Diuji:**
  1. `<b>apa gitu</b>`
  2. `<img src=x onerror=alert(1)>`
- **Hasil Pengamatan:**
  - **Auto-Escape (`<%= input %>`):** Tag `<b>apa gitu</b>` ditampilkan apa adanya sebagai teks biasa, dan `<img src=x onerror=alert(1)>` tidak diproses sebagai elemen `<img>` oleh browser sehingga `alert(1)` tidak pernah berjalan.
  - **Raw HTML (`<%- input %>`):** Browser memproses markup HTML secara langsung—teks menjadi tebal pada payload pertama, dan pada payload kedua browser mencoba memuat gambar `src=x` lalu mengeksekusi handler `onerror=alert(1)`.
  - **Alasan:** Output dari input pengguna wajib menggunakan auto-escape `<%= %>` secara default agar karakter `<`, `>`, `"`, `'`, dan `&` diubah menjadi HTML entities dan tidak ditafsirkan sebagai DOM/script oleh browser.
- **Status:** **AMAN** pada seluruh halaman aplikasi utama (memakai `<%= %>` dan `textContent`). Halaman `/demo/escape-html` menonaktifkan mode rentan secara default (`ENABLE_VULN_DEMO=false`).
- **Screenshot:**
  - Simpan screenshot perbandingan dua kotak output di `/demo/escape-html` pada `tugas/screenshots/03-html-escaping.png`:
  - `![HTML Escaping](screenshots/03-html-escaping.png)`

---

### D. SQL Injection

- **Target:** Pencarian katalog produk utama (`GET /?q=...`, `GET /api/produk?q=...`) dan halaman perbandingan `/demo/sql-injection` (saat `ENABLE_VULN_DEMO=true`).
- **Payload yang Diuji:**
  - `' OR '1'='1`
- **Hasil Pengamatan:**
  - **Fitur Pencarian Utama (AMAN):** `ProdukModel.search(q)` menggunakan parameterized query PostgreSQL (`WHERE nama ILIKE $1 OR kategori ILIKE $1 OR COALESCE(deskripsi, '') ILIKE $1` dengan parameter `["%' OR '1'='1%"]`). Payload diperlakukan sebagai teks pencarian literal sehingga mengembalikan **0 produk** (karena tidak ada produk bernama `' OR '1'='1`).
  - **Kolom Rentan pada Lab Demo (`/demo/sql-injection`):** Query dibangun dengan string concatenation (`SELECT ... WHERE nama ILIKE '%' OR '1'='1%'`), sehingga kondisi `'1'='1'` selalu bernilai `TRUE` dan menampilkan **seluruh data produk** pada tabel `produk`.
- **Status:** **AMAN** pada seluruh query aplikasi SahabatUMKM (`pg` parameterized query `$1, $2, ...`).
- **Screenshot:**
  - Simpan screenshot hasil pencarian dengan `' OR '1'='1` (pada katalog `/` maupun perbandingan di `/demo/sql-injection`) pada `tugas/screenshots/04-sql-injection.png`:
  - `![SQL Injection](screenshots/04-sql-injection.png)`

---

### E. Cross-Site Scripting (XSS) & Content Security Policy (CSP)

- **Target:** Halaman Chat AI (`/chat`), Pencarian Katalog (`/?q=...`), dan perbandingan di `/demo/xss` (saat `ENABLE_VULN_DEMO=true`).
- **Payload yang Diuji:**
  - `<script>alert('XSS dari ' + document.cookie)</script>`
- **Hasil Pengamatan:**
  - **Pada Halaman Chat AI (`/chat`):** Input pengguna dirender ke DOM menggunakan `bubble.textContent = text` di `public/js/chat.js`, dan balasan bot melewati `escapeHtml()` sebelum diformat. Script tidak dieksekusi dan tampil sebagai teks biasa.
  - **Pada Pencarian Katalog (`/?q=...`):** Query dirender dengan `<%= safeSearch %>` sehingga tag `<script>` tampil sebagai teks literal.
  - **Perlindungan Tambahan (CSP):** Middleware `middlewares/securityHeaders.js` mengirimkan header `Content-Security-Policy: default-src 'self'; script-src 'self'; ...` sehingga inline script yang tidak berasal dari berkas JS resmi diblokir oleh browser, dan cookie session juga menggunakan flag `httpOnly: true` serta `sameSite: 'strict'` sehingga tidak dapat dibaca oleh `document.cookie`.
  - **Pada Lab Demo (`/demo/xss` kotak rentan):** Ketika `ENABLE_VULN_DEMO=true`, kotak `<%- input %>` mengeksekusi script (menunjukkan risiko Reflected XSS bila output tidak di-escape dan CSP tidak diterapkan).
- **Status:** **AMAN** pada seluruh aplikasi utama.
- **Screenshot:**
  - Simpan screenshot pengujian pada `/chat` (dan/atau `/demo/xss`) pada `tugas/screenshots/05-xss.png`:
  - `![XSS Testing](screenshots/05-xss.png)`

---

## 4. Hasil Pengujian Otomatis (Vitest & Supertest)

Pengujian unit dan integrasi dijalankan menggunakan `npm test` (Vitest dengan mock database & Gemini pada batas eksternal):

- **Total File Test:** `12 passed (12)`
- **Total Kasus Uji:** `90 passed (90)` — mencakup pengujian keamanan Week 12 baru di `tests/unit/utils/sanitize.test.js` (3 test) dan `tests/integration/security-week12.test.js` (4 test).
- **Kompilasi Template EJS:** `17/17` file `.ejs` (termasuk `views/demo/*`) terkompilasi tanpa error.

---

## 5. Catatan Menjalankan Pengujian Lokal & Mengambil Screenshot

1. Pastikan PostgreSQL lokal berjalan dan migrasi sudah diterapkan (`npm run db:migrate`, serta `npm run owner:create` bila belum ada akun pemilik).
2. Untuk menguji Lab Topik #1 & #2 serta fitur utama yang aman, jalankan `npm run dev` dengan `.env` normal (`ENABLE_VULN_DEMO=false`).
3. Khusus saat mengambil screenshot perbandingan rentan pada Topik #3 (`/demo/escape-html`), #4 (`/demo/sql-injection`), dan #5 (`/demo/xss`), ubah sementara di `.env`:
   ```env
   ENABLE_VULN_DEMO=true
   ```
   lalu restart `npm run dev`, login sebagai pemilik di `/login`, dan buka `/demo`. Setelah selesai mengambil screenshot, kembalikan ke `ENABLE_VULN_DEMO=false`.
