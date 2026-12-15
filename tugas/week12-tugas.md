# Pengujian Keamanan Aplikasi — PPAW Week 12

## 1. Identitas dan lingkungan

- Nama Ahmad Miftianur Aqmal Aulia
- NIM 20250140117
- Kelas D, pengerjaan individu
- Tanggal pengujian 15 Desember 2026
- [Repository SahabatUMKM](https://github.com/ahmadmiftianur-byte/PAW-Project-AsistenUmkm)
- [Referensi dosen](https://github.com/Kakonoomoide/PAW-ANTARA-WEEK12)

Proyek ini melanjutkan SahabatUMKM dengan Express, EJS, PostgreSQL, dan Gemini. Referensi dosen digunakan untuk memahami lima jenis pengujian. Struktur proyek dan fitur usaha tetap digunakan.

**Batas hasil pengujian.** Pengujian otomatis menggunakan HTTP Supertest dengan model PostgreSQL dan Gemini yang dimock. Respons HTML disimpan, kemudian benar-benar dibuka dan diuji di Chrome. Screenshot diberi label lingkungan pengujian. Perbandingan EJS dibuat menggunakan template asli dan dibuka dalam browser. Screenshot tersebut bukan hasil koneksi ke database utama. Eksekusi SQL pada PostgreSQL nyata dan pengujian ulang secara langsung di server utama masih perlu dilakukan karena koneksi lokal dari lingkungan pengerjaan tidak dapat dijangkau.

Tidak ada data usaha utama yang dipakai untuk payload, dihapus, atau dinyatakan berhasil berubah.

## 2. Alur data yang diperiksa

| Fitur | Alur input sampai output |
|---|---|
| Produk | Form/JSON → autentikasi → controller → validateProduct → model dengan parameter SQL → JSON → textContent/EJS |
| Pencarian | Parameter q → trim dan batas panjang → ProdukModel.search → ILIKE $1 dengan nilai terpisah → EJS auto-escape |
| Chat | Pesan → validasi server → konteks usaha → Gemini atau jawaban lokal → output browser yang di-escape |
| Lab sanitasi | Form POST → trim/normalisasi → hasil sebelum–sesudah dengan auto-escape |
| Lab HTML mentah | Mode lokal khusus → EJS raw → iframe sandbox tanpa akses origin aplikasi |

## 3. Temuan awal dan perbaikan

| Temuan dari kode awal | Perbaikan | Bukti |
|---|---|---|
| Number([18000]) menjadi 18000 sehingga tipe array bisa lolos sebagai harga | Validasi jenis data sebelum konversi. Tolak array, objek, boolean, teks kosong, desimal berlebih, dan angka melampaui kapasitas kolom | Uji controller awal menghasilkan 201 dan satu panggilan model. Setelah perbaikan menghasilkan 400 dan nol panggilan model |
| ID produk berupa angka sangat panjang hanya diperiksa dengan regex | ID dibatasi hingga batas INTEGER positif PostgreSQL | Integration test mengharapkan 400 tanpa query |
| Lab dan CRUD memiliki aturan validasi sendiri | Keduanya menggunakan utils/validateProduct.js | Payload yang sama melewati validator yang sama |
| Query demo rentan diarahkan ke tabel produk utama | Demo memakai tabel TEMP berisi tiga produk dummy, transaksi ROLLBACK, pembatasan input contoh, dan statement timeout | Unit test memastikan rollback dan pelepasan koneksi saat terjadi kegagalan |
| Raw HTML ditampilkan dalam origin aplikasi utama | Raw HTML ditempatkan di iframe sandbox. Halaman frame juga memiliki CSP sandbox dan koneksi jaringan diblokir | Header diperiksa otomatis. Perilaku HTML mentah diamati di browser |
| Flag demo rentan hanya bergantung pada konfigurasi | Tambahan pemeriksaan bukan production dan sumber koneksi loopback | Unit test menolak akses jaringan luar dan mode production |
| Permintaan DELETE dari UI bisa tidak membawa body JSON | Helper API mengirim objek kosong untuk mutasi tanpa body | Pemeriksaan kode helper frontend dan pengujian endpoint |

[Bukti sebelum–sesudah validasi](evidence/week12-before-after.json) berasal dari eksekusi controller dengan model mock. Bukti ini menunjukkan keputusan controller, bukan bukti penulisan PostgreSQL.

## 4. Validasi input server-side

Target utama adalah POST /api/produk dan PUT /api/produk/:id. Lab POST /demo/validasi-server-side memakai validator yang sama.

| Input | Hasil otomatis |
|---|---|
| harga 99999999999999 atau stok 999999999999 | HTTP 400 |
| Nama kosong atau field nama tidak dikirim | HTTP 400 |
| nama berupa objek, harga berupa array/boolean, stok berupa objek/array | HTTP 400 |
| Body kosong | HTTP 400 |
| Harga dengan lebih dari dua desimal | HTTP 400 |
| ID angka melebihi INTEGER PostgreSQL | HTTP 400 |

Request dikirim langsung melalui Supertest sehingga atribut required, min, max, dan maxlength pada HTML tidak menentukan hasilnya. Spy database tidak dipanggil setelah login untuk input tidak valid. Artinya input ditolak sebelum proses penyimpanan.

![Input tidak valid dan respons HTTP 400](screenshots/week12/01-validasi-server-side.png)

Screenshot menampilkan HTML respons server dari POST pada lab dengan nama kosong dan angka terlalu besar. Nilai payload dan pesan penolakan terlihat bersama. Tampilan checkbox yang tidak dicentang tidak berarti validasi HTML dipakai. Request ini dikirim langsung lewat Supertest.

**Penilaian.** Input yang diuji berhasil ditolak pada sisi server. Ketahanan terhadap input lain perlu tetap diperiksa ketika fitur berubah.

## 5. Sanitasi input

Payload pertama adalah tiga spasi di depan dan belakang Rizki Ramadan. Panjang awal 19 karakter dan panjang setelah normalisasi 13 karakter.

![Perbandingan spasi sebelum dan sesudah sanitasi](screenshots/week12/02-sanitasi-spasi.png)

Payload kedua adalah dua spasi, <b>tes</b>, lalu dua spasi. Panjang awal 14 karakter dan hasil trim 10 karakter. Bentuk entity HTML ditampilkan terpisah untuk menjelaskan perlindungan pada konteks HTML.

![Perbandingan teks HTML dan bentuk entity](screenshots/week12/02b-sanitasi-html.png)

Pada CRUD, nama dan deskripsi dibersihkan dengan trim, tetapi markup tetap disimpan sebagai teks. Pengubahan menjadi entity dilakukan ketika output masuk ke HTML. Integration test memastikan nama menjadi Rizki Ramadan dan deskripsi tetap <b>tes</b> dalam parameter model. Pendekatan ini menghindari encoding ganda.

Normalisasi email Gmail dalam lab merupakan contoh tambahan sesuai referensi dosen. Normalisasi tersebut tidak diterapkan secara otomatis pada kontak pelanggan.

**Penilaian.** Spasi yang tidak diperlukan berhasil dibersihkan. Markup dipertahankan sebagai data dan di-escape sesuai konteks penampilan. Sanitasi dan output escaping memiliki fungsi berbeda.

## 6. HTML escaping

Payload yang diuji bersama adalah:

```html
<b>apa gitu</b> <img src=x onerror=alert(1)>
```

![Perbandingan output EJS aman dan mentah](screenshots/week12/03-html-escaping.png)

- Keluaran <%= input %> menampilkan tag sebagai teks. Tulisan tidak berubah menjadi elemen b dan elemen img tidak terbentuk dari payload.
- Keluaran <%- input %> pada template frame memproses markup. Tulisan menjadi tebal dan browser sempat menampilkan dialog alert dengan isi 1.
- Screenshot perbandingan diambil setelah dialog ditutup agar kedua keluaran dapat dilihat bersama.

![Alert dari output mentah dalam sandbox](screenshots/week12/03b-alert-raw.png)

Pengamatan ini dilakukan pada hasil render template asli di file offline. Untuk file bukti offline, sumber frame diganti menjadi data URL dari hasil render raw-frame.ejs. Pada aplikasi HTTP, frame menggunakan endpoint terpisah dan tetap dibatasi sandbox.

**Penilaian.** Auto-escape memberi perlindungan untuk output teks HTML. Raw HTML dapat menjalankan kode dari payload dan hanya digunakan pada demonstrasi lokal yang terisolasi. Input pengguna pada aplikasi utama harus menggunakan auto-escape atau textContent.

## 7. SQL Injection

Target pencarian katalog adalah GET /?q=... dan GET /api/produk?q=....

Payload wajib:

```text
' OR '1'='1
```

Query aplikasi yang diperiksa:

```sql
SELECT ...
FROM produk
WHERE nama ILIKE $1
   OR kategori ILIKE $1
   OR COALESCE(deskripsi, '') ILIKE $1
ORDER BY id ASC
```

Nilai parameter dikirim secara terpisah:

```json
["%' OR '1'='1%"]
```

![Pencarian payload SQL dalam lingkungan mock](screenshots/week12/04-sql-injection.png)

Dalam integration test, SQL tetap mengandung placeholder $1. Payload hanya muncul dalam array nilai parameter. Respons halaman menampilkan nol produk sesuai hasil model mock. Pengujian login dengan payload yang sama juga menghasilkan HTTP 401 dan tidak membuka akses reservasi pemilik.

**Batas pengamatan.** Nol produk dalam screenshot merupakan hasil model mock. Screenshot ini tidak membuktikan eksekusi pada mesin PostgreSQL. Bukti otomatis memastikan struktur query dan parameter dipisahkan.

Demo rentan yang diperbaiki menggunakan tabel sementara week12_produk. Contohnya memakai pencocokan nama dengan tanda sama dengan agar payload wajib benar-benar membentuk kondisi '1'='1'. Pada penyambungan pola LIKE yang salah, teks '1'='1%' tidak selalu benar. Karena itu laporan ini tidak mengklaim query lama pasti mengembalikan semua produk.

**Penilaian.** Query pencarian utama menggunakan parameterisasi. Perbandingan hasil aman dan rentan pada PostgreSQL nyata belum dapat diverifikasi dalam lingkungan pengerjaan ini.

## 8. Cross-Site Scripting (XSS)

Payload pengguna:

```html
<script>alert('XSS dari ' + document.cookie)</script>
```

Output Gemini mock juga memuat payload untuk menguji keamanan balasan:

```html
<img src=x onerror=alert(1)>
```

![Pesan pengguna dan balasan mock ditampilkan sebagai teks](screenshots/week12/05-xss-chat.png)

Kode chat asli public/js/chat.js dijalankan di Chrome. Pesan pengguna dimasukkan melalui kolom chat dan dikirim. Tidak muncul dialog XSS. Tag script dan img tampil sebagai teks dalam percakapan. Respons API yang diputar ulang berasal dari pengujian Express dengan Gemini mock, bukan dari Gemini nyata.

Mekanisme perlindungan yang diperiksa:

- Pesan pengguna dipasang melalui textContent.
- Balasan bot melewati escapeHtml sebelum pemformatan.
- EJS memakai <%= %> untuk nilai pengguna.
- Header HTTP memiliki script-src 'self', X-Content-Type-Options nosniff, dan X-Frame-Options DENY.
- Cookie sesi aplikasi memakai HttpOnly dan SameSite Strict. Cookie HttpOnly tidak dapat dibaca oleh document.cookie. Cookie non-HttpOnly tetap memerlukan perlindungan dari XSS.

**Batas pengamatan.** Halaman screenshot dibuka offline sehingga header CSP HTTP tidak berlaku di sana. Perlindungan DOM diuji di browser, sedangkan keberadaan header CSP dibuktikan melalui Supertest. Tidak ada cookie akun sungguhan yang digunakan atau dikirim ke server eksternal.

**Penilaian.** Kedua payload yang diuji tidak dieksekusi pada chat. Ini bukan jaminan bahwa seluruh bentuk XSS sudah tercakup.

## 9. Hasil pengujian otomatis

Jalankan perintah secara terpisah pada PowerShell:

```powershell
npm test
npm run test:coverage
npm run week12:evidence
```

Hasil akhir adalah **98 test lulus, 0 gagal dalam 14 file**. Seluruh 23 template EJS berhasil dikompilasi. Coverage backend keseluruhan adalah Statements 83.16%, Branches 73.21%, Functions 79.67%, dan Lines 85.63%. Nilai ini mencakup seluruh test aplikasi, tidak hanya keamanan.

Ringkasan akhir tersimpan dalam [hasil tes](evidence/week12-tests.json). File HTML hasil uji berada di evidence/week12/. Perintah week12:evidence merekam ulang hasil pengujian dan dapat memperbarui berkas HTML tersebut.

Model database dan layanan Gemini dimock. Pengujian otomatis tidak membutuhkan kunci API atau koneksi ke database usaha.

## 10. Pengujian langsung pada aplikasi utama

Pengujian ulang berikut masih diperlukan untuk melengkapi bukti dari server yang terhubung PostgreSQL nyata.

1. Jalankan npm run dev dengan PostgreSQL aktif, lalu login sebagai pemilik.
2. Buka /demo/validasi-server-side. Gunakan tombol pengujian endpoint produk untuk mengirim empat request JSON tidak valid. Periksa status 400 dan jumlah katalog sebelum–sesudah.
3. Buka /demo/sanitasi dan ulangi payload spasi serta tag HTML.
4. Uji pencarian katalog dengan payload SQL wajib. Periksa hasil pada data yang memang tersedia.
5. Uji payload XSS di /chat dan pastikan input serta balasan ditampilkan aman.
6. Jika ingin membandingkan demo rentan, aktifkan ENABLE_VULN_DEMO=true hanya pada server lokal non-production. Demo memerlukan login dan sumber koneksi loopback. Uji /demo/escape-html dan /demo/sql-injection, lalu nonaktifkan kembali.

![Kendala koneksi browser ke server dalam lingkungan pengerjaan](screenshots/week12/00-kendala-browser.png)

Koneksi database lokal mengalami timeout, localhost:3000 menolak koneksi, dan server percobaan dari lingkungan pengerjaan tidak dapat dijangkau Chrome. Percobaan PostgreSQL sementara juga tidak berhasil diselesaikan. Karena itu hasil SQL nyata tidak diganti dengan angka rekaan.

## 11. Kesimpulan

Validasi diperketat dan celah konversi array menjadi angka ditutup. Pengujian yang dijalankan membuktikan penolakan input tidak valid, sanitasi teks, parameterisasi query pada batas model, dan escaping output di browser. Raw HTML terbukti berisiko menjalankan script dan kini diisolasi untuk demonstrasi.

Screenshot asli dari browser sudah disertakan dengan penjelasan lingkungan uji. Pengujian database nyata, screenshot dari server utama, dan status push GitHub perlu diperiksa sebelum laporan dinyatakan lengkap untuk pengumpulan.

## 12. Status commit dan pengumpulan

Commit belum dapat dibuat dari lingkungan pengerjaan karena Git menolak pembuatan .git/index.lock dengan Permission denied. Akses GitHub melalui terminal juga gagal pada resolusi DNS. Tidak ada commit atau push baru yang dinyatakan berhasil.

Pesan commit yang disiapkan adalah Week12(security): harden validation and isolate security demos with documented tests.

Laporan dan bukti sudah tersimpan di folder proyek. Lengkapi verifikasi PostgreSQL nyata dan jalankan commit/push dari terminal pengguna sebelum mengumpulkan.
