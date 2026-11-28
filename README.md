# SahabatUMKM pengembangan PRD dan pengujian Week 11

Aplikasi web untuk informasi usaha, chat pelanggan, reservasi slot, dan alat promosi pemilik UMKM. Bagian di bawah mencatat cara menjalankan versi terbaru. Catatan Week 7–9 tetap tersedia setelah panduan ini sebagai riwayat pengerjaan.

## Menyiapkan versi terbaru

1. Jalankan `npm install` menggunakan Node.js yang memenuhi persyaratan dependency pada lockfile. Lingkungan pengembangan saat ini memakai Node.js 26.
2. Siapkan database PostgreSQL `sahabatumkm`. Salin `.env.example` menjadi `.env` jika konfigurasi belum tersedia, lalu isi koneksi database dan API Gemini. Model utama `gemini-3.8-flash` berpindah ke cadangan `gemini-3.6-flash` apabila mendapat jawaban sementara HTTP 503 atau 429.
3. Jalankan `npm run db:migrate`. Perintah menjalankan skema awal dan migrasi tambahan. Untuk database berisi data penting, simpan backup sebelum menerapkan perubahan skema.
4. Jalankan `npm run owner:create`. Akun awal bernama `pemilik`. Password acak ditampilkan satu kali pada terminal. Simpan password tersebut dan ubah setelah login.
5. Jalankan `npm start`, lalu buka `    `.
6. Isi profil usaha di `/pengaturan`, atur hari dan slot WIB serta FAQ di `/alat`, lalu kelola katalog melalui `/produk`.
7. Pelanggan membuka `/chat`, memilih Reservasi, memeriksa ringkasan, lalu menekan Konfirmasi dan simpan. Informasi keberhasilan tampil sesudah server berhasil menyimpan reservasi.

## Fitur versi terbaru:
    pemilik pass ahmy1234567890

- Login satu pemilik menggunakan password scrypt dan cookie HttpOnly. Perubahan data pemilik memakai request JSON.
- Chat memperoleh profil usaha, FAQ, menu, harga, gaya bahasa dan enam pasang percakapan terakhir sebagai konteks. Bila AI gagal, backend mengirim informasi dasar usaha sebagai jawaban cadangan.
- Pilihan slot memakai WIB, hari buka, jam buka/tutup, dan durasi 15–240 menit. Reservasi berlaku untuk satu kapasitas per usaha dan durasi seragam seluruh layanan. Alternatif pada tanggal berikutnya dicari sampai tujuh hari.
- Unique index berlaku untuk reservasi aktif. Pembatalan membebaskan slot. Benturan penyimpanan menghasilkan HTTP 409. Aktivasi kembali reservasi yang bentrok juga ditolak.
- Pelanggan meneruskan pertanyaan melalui formulir Hubungi Pemilik. Kotak masuk di `/pemilik` menampilkan kontak dan pesan. Notifikasi diperiksa setiap 30 detik ketika halaman pemilik terbuka.
- Generator deskripsi memerlukan produk dan 2–3 kata kunci, memeriksa hasil 50–100 kata, serta menyediakan hasil yang dapat diedit dan disalin. Generator ide memeriksa minimal tiga ide beserta caption.
- Panduan pengaturan berada pada `/alat`. Fitur stok dari praktikum sebelumnya tetap tersedia pada katalog.

Session login dan riwayat chat disimpan di memori proses selama dua jam. Restart server mengakhiri session. Model ini digunakan untuk satu proses aplikasi. Pemesanan dan pesan eskalasi tersimpan di PostgreSQL. Saat mengubah jadwal, periksa reservasi mendatang yang sudah ada. Notifikasi menggunakan halaman web yang terbuka. Pengiriman WhatsApp, email, dan pembayaran berada di luar implementasi ini.

## Pengujian otomatis

```powershell
npm run test:unit
npm run test:integration
npm run test:coverage
```

Vitest menjalankan unit test dan Supertest menjalankan request API. Pada pengujian default, koneksi PostgreSQL dan Gemini diganti dengan mock. Fixtures tersedia di `tests/fixtures/data.js`. Setup menolak pemanggilan koneksi eksternal yang belum diberi mock. File backend yang belum tercakup tetap dihitung oleh konfigurasi coverage. Laporan HTML berada pada `coverage/index.html` setelah perintah coverage berhasil.

Pengujian PostgreSQL terpisah memerlukan database khusus.

```powershell
$env:TEST_DATABASE_URL='postgresql://USER:PASSWORD@localhost:5432/sahabatumkm_test'
npm run test:database
```

Dokumentasi tugas berada pada [tugas/week11-tugas.md](tugas/week11-tugas.md). Status saat pengerjaan masih memerlukan eksekusi Vitest, coverage, uji PostgreSQL, dan tiga screenshot asli. Instalasi dependency dibatasi akses jaringan dan socket localhost pada lingkungan pengerjaan. Pemeriksaan tambahan melalui Express tanpa socket berhasil sebanyak 21 pemeriksaan. Lockfile sudah lolos `npm ci --dry-run --offline --ignore-scripts`.

---

# SahabatUMKM — PPAW Week 7

Fondasi aplikasi web SahabatUMKM untuk praktikum integrasi frontend, REST API, dan middleware logger. Pada Week 7, fokus implementasi adalah dashboard sederhana, API status, API produk, dan logger. Fitur chatbot merupakan rencana pengembangan minggu berikutnya, bukan syarat endpoint Week 7.

## Teknologi
- Node.js dan Express.js
- EJS sebagai view engine
- Bootstrap 5 CDN
- Pola Model-View-Controller (MVC)

## Menjalankan aplikasi
1. Pastikan Node.js dan npm sudah terpasang.
2. Buka folder project di terminal.
3. Jalankan `npm install`.
4. Jalankan `npm start`.
5. Buka `http://localhost:3000`.

## Endpoint
| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/status` | Status server dalam JSON |
| GET | `/api/produk` | Array data produk dalam JSON |

Data produk contoh disimpan pada `models/produkModel.js`. Halaman EJS menerima data produk dari `homeController`, bukan mengambil data statis sendiri.

## Pengujian
- Buka `http://localhost:3000` untuk melihat dashboard.
- Buka `http://localhost:3000/api/status` untuk menguji status.
- Buka `http://localhost:3000/api/produk` untuk menguji array produk.
- Buka `http://localhost:3000/api/tidak-ada` untuk menguji response 404.
- Perhatikan terminal. Logger menampilkan timestamp, method, path, dan status HTTP setiap request selesai.

## Struktur folder
- `config/`: konfigurasi port dan nama aplikasi.
- `models/`: sumber data produk.
- `middlewares/`: logger dan penanganan error/404.
- `controllers/`: logika halaman dan API.
- `routes/`: pemetaan URL ke controller.
- `views/`: template EJS.
- `utils/`: fungsi format harga Rupiah.
- `public/`: file CSS statis.
- `app.js`: entry point Express.




# SahabatUMKM — PPAW Week 8
# SahabatUMKM

**Sistem Manajemen Produk UMKM Berbasis Web**

SahabatUMKM merupakan aplikasi berbasis web yang membantu pelaku UMKM mengelola data produk secara digital. Aplikasi ini dikembangkan menggunakan Node.js, Express.js, EJS, Bootstrap, dan PostgreSQL.

## Teknologi yang Digunakan

- Node.js
- Express.js
- PostgreSQL
- EJS
- Bootstrap
- JavaScript
- HTML dan CSS

## Fitur Aplikasi

- Menampilkan dashboard produk UMKM.
- Menampilkan daftar produk.
- Menambahkan produk baru.
- Mengubah informasi produk.
- Menghapus produk.
- Mengambil data produk melalui REST API.
- Menampilkan status server melalui endpoint `/api/status`.
- Mencatat aktivitas HTTP menggunakan middleware logger.

## Struktur Project

```text
SahabatUMKM-Week7-Final/
├── config/
│   ├── appConfig.js
│   └── database.js
├── controllers/
│   ├── homeController.js
│   ├── produkController.js
│   └── statusController.js
├── middlewares/
│   ├── errorHandler.js
│   └── logger.js
├── models/
│   └── produkModel.js
├── routes/
│   ├── homeRoutes.js
│   ├── produkRoutes.js
│   └── statusRoutes.js
├── views/
├── public/
├── .env.example
├── .gitignore
├── app.js
├── package.json
└── README.md
```

## Persyaratan Instalasi

Pastikan perangkat sudah memiliki:

- Node.js dan npm
- PostgreSQL
- Git

## Cara Menjalankan Project

1. Clone repository:

```bash
git clone URL_REPOSITORY_GITHUB
```

2. Masuk ke folder project:

```bash
cd SahabatUMKM-Week7-Final
```

3. Instal dependencies:

```bash
npm install
```

4. Buat file `.env` berdasarkan `.env.example`, kemudian isi konfigurasi PostgreSQL sesuai perangkat masing-masing.

5. Pastikan database `sahabatumkm` dan tabel `produk` sudah tersedia.

6. Jalankan aplikasi:

```bash
npm start
```

7. Buka browser:

```text
http://localhost:3000
```

## REST API

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/produk` | Menampilkan semua produk |
| GET | `/api/produk/:id` | Menampilkan produk berdasarkan ID |
| POST | `/api/produk` | Menambahkan produk |
| PUT | `/api/produk/:id` | Mengubah produk |
| DELETE | `/api/produk/:id` | Menghapus produk |
| GET | `/api/status` | Memeriksa status server |

## Database

Aplikasi menggunakan PostgreSQL untuk menyimpan data produk UMKM.

Tabel utama yang digunakan adalah `produk`, yang menyimpan informasi produk seperti nama, kategori, harga, stok, deskripsi, serta waktu pembuatan dan pembaruan data.

## Arsitektur

Project menggunakan pola **Model-View-Controller (MVC)**:

- **Model:** Mengelola komunikasi dan query database.
- **View:** Menampilkan antarmuka aplikasi menggunakan EJS.
- **Controller:** Mengatur proses dan logika aplikasi.
- **Routes:** Mengatur alamat endpoint aplikasi.
- **Middleware:** Menangani logging dan error.

## Pengembang

Project ini dibuat untuk memenuhi tugas praktikum Pemrograman Aplikasi Web (PPAW).

**Project:** SahabatUMKM  
**Topik:** Integrasi Database dan Implementasi CRUD  
**Database:** PostgreSQL

<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/5db4e8c9-2a54-491e-b449-219419700ce5" />
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/454ac540-d90c-4c90-aff3-699b3fc23bcd" />
<img width="1442" height="587" alt="image" src="https://github.com/user-attachments/assets/e47afed1-8247-4589-a9af-22967a9b6078" />


pengujian:
get:
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/2dee3ea9-8dbe-4ef1-a21b-becb7bbab447" />





post:
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/45c331da-6111-4853-98d1-c7a2ffa8a4c1" />

delete:
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/fd8550a8-4ea7-4c32-bc1b-1f7f4263fc86" />

# SahabatUMKM — PPAW Week 9

PENAMBAHAN AI PADA CHAT BOT:
<img width="1095" height="537" alt="image" src="https://github.com/user-attachments/assets/02c73426-5b81-4b0f-ab42-1a10c4ae890b" />

## Pemulihan chat saat Gemini terganggu

Sapaan, menu, harga produk, lokasi, jam buka, dan petunjuk reservasi dijawab menggunakan data PostgreSQL. Pertanyaan yang membutuhkan penyusunan jawaban diteruskan ke Gemini. Setiap model memiliki batas tunggu 15 detik, dengan maksimal dua model per pesan. Model yang mengalami kegagalan sementara diberi cooldown 30 detik, atau 60 detik untuk respons HTTP 429. Setelah itu model dapat dicoba kembali otomatis.

Jika seluruh model gagal, chat mengembalikan bantuan terbatas dari data usaha. Permintaan deskripsi atau ide konten dapat menerima draf berbasis template yang diberi label. Draf ini perlu diedit sebelum digunakan. Respons menyertakan `source` dan `degraded` untuk membedakan pemulihan tersebut. Ketersediaan Gemini nyata dan hasil pengujian Vitest masih perlu diverifikasi pada lingkungan dengan akses jaringan.
