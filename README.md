# SahabatUMKM — PPAW Project Berkelanjutan

Platform katalog UMKM, reservasi slot layanan, kotak masuk eskalasi pelanggan, serta asisten AI berbasis Google Gemini (Express.js + EJS + PostgreSQL).

## Pengujian Week 12
Validasi Input Server-Side:
<img width="1910" height="952" alt="image" src="https://github.com/user-attachments/assets/e182e852-a2ab-40af-9ae5-45a52e578cc2" />

Sanitasi Input:
<img width="1142" height="560" alt="image" src="https://github.com/user-attachments/assets/485e8336-a83f-496d-82a8-d4e6225b1525" />



## Pengujian Week 11 (Vitest & Supertest)

```powershell
npm test
npm run test:unit
npm run test:integration
npm run test:coverage
```

> Untuk detail laporan pengujian Week 11, lihat [tugas/week11-tugas.md](tugas/week11-tugas.md). Untuk laporan pengujian keamanan Week 12, lihat [tugas/week12-tugas.md](tugas/week12-tugas.md).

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

Jika seluruh model gagal, chat mengembalikan bantuan terbatas dari data usaha. Permintaan deskripsi atau ide konten dapat menerima draf berbasis template yang diberi label. Draf ini perlu diedit sebelum digunakan. Respons menyertakan `source` dan `degraded` untuk membedakan pemulihan tersebut. Hasil pengujian Gemini nyata dan batas ketersediaan layanan dicatat dalam laporan Week 13.

## Keamanan aplikasi Week 12

Pencarian katalog menggunakan parameter query terpisah. Produk dan lab memakai validator yang sama di utils/validateProduct.js. Pesan chat ditampilkan dengan textContent dan escaping output. Header CSP diterapkan pada aplikasi HTTP.

Laporan beserta batas pengujian tersedia di [tugas/week12-tugas.md](tugas/week12-tugas.md). Bukti otomatis dapat direkam ulang menggunakan:

```powershell
npm test
npm run test:coverage
npm run week12:evidence
```

Perintah terakhir menyimpan respons HTML dari Supertest dengan model database dan Gemini mock. Berkas tersebut dapat dibuka offline untuk memeriksa tampilan. Screenshot offline tidak membuktikan hasil pada PostgreSQL nyata.

Lab ada di /demo dan memerlukan login pemilik. Demo raw HTML dan SQL rentan hanya aktif ketika ENABLE_VULN_DEMO=true, NODE_ENV bukan production, dan request berasal dari loopback. Raw HTML berada dalam iframe sandbox. Perbandingan SQL memakai tabel sementara dalam transaksi yang di-rollback. Nonaktifkan mode demo setelah praktikum.

Untuk pengujian langsung, jalankan npm run dev dengan PostgreSQL aktif. Pada /demo/validasi-server-side terdapat tombol yang mengirim empat payload tidak valid ke endpoint produk dan memeriksa jumlah katalog sebelum–sesudah.

## Evaluasi AI Week 13

Masuk sebagai pemilik, lalu buka /evaluasi. Halaman ini memakai konteks usaha dari PostgreSQL dan memanggil Gemini untuk input yang lolos middleware. Percakapan baru digunakan pada setiap evaluasi.

Gunakan Periksa model yang tersedia untuk memeriksa daftar model Google melalui backend. Pemilihan model di halaman ini berlaku pada permintaan evaluasi dan tidak mengganti API key atau konfigurasi chat umum.

Tersedia sembilan skenario dasar, simulasi kunci kosong dan kuota 429, lima pengukuran latency, serta tiga pengujian konsistensi. Jawaban, sumber, model, snapshot katalog, dan metadata token disimpan dalam tab. Unduh JSON dan Markdown sebelum menutup tab.

Median dan rata-rata keberhasilan memerlukan lima respons Gemini yang sebanding. Kegagalan tetap tercatat. Data token yang tidak tersedia tidak dianggap nol. Hasil simulasi dan unit test tidak menjadi bukti balasan Gemini nyata.

Laporan berada di [tugas/week13-tugas.md](tugas/week13-tugas.md). Periksa bagian status agar hasil yang belum diverifikasi tidak dianggap selesai.

## Pemulihan akun pemilik lokal

Jika username dan password terlupa, hentikan server dengan Ctrl+C. Dari folder proyek jalankan:

```powershell
npm run owner:recover
```

Perintah ini menampilkan username akun yang tersimpan dan password baru yang dibuat acak. Jika akun belum ada, akun pemilik dibuat. Password lama diganti, sedangkan username yang sudah ada dan data usaha dipertahankan. Keduanya ditampilkan setelah database berhasil diperbarui. Simpan kredensial secara pribadi, lalu jalankan npm run dev dan login kembali. Kredensial tidak ditulis ke README atau berkas proyek.

Untuk memilih sendiri password baru, tersedia npm run owner:reset dengan input yang disamarkan. Kedua perintah hanya dijalankan melalui terminal lokal dan tidak tersedia sebagai endpoint web.

### Hasil evaluasi langsung, 15 Desember 2026

[Laporan Week 13](tugas/week13-tugas.md) memuat screenshot asli, penilaian input, dua simulasi error, latency lima panggilan, perbandingan tiga jawaban dan token provider. Ekspor mentah 69 hasil tersedia di tugas/evidence/week13-hasil-nyata.json. Lima respons gemini-3.1-flash-lite berhasil dengan median 2.376 ms dan rata-rata 2.761 ms, tetapi ada pula BUSY, timeout dan model yang ditolak. Pilihan model pada evaluasi tidak mengubah konfigurasi chat umum. Periksa hasil aktual sebelum memilih model utama dan cadangan.
