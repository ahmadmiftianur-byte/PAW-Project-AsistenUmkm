# Pengujian SahabatUMKM Week 11

Ahmad Miftianur Aqmal Aulia — 20250140117

Proyek melanjutkan SahabatUMKM dengan Vitest, Supertest, fixtures, mock database dan Gemini, serta konfigurasi coverage V8.

## Status hasil pengerjaan

Kode pengujian dan konfigurasi telah ditambahkan. Eksekusi Vitest, integration test melalui Supertest, coverage, dan tiga screenshot wajib masih menunggu lingkungan yang dapat memasang dependency dan membuka koneksi lokal. Dokumen ini belum merupakan bukti kelulusan seluruh tugas.

Pada pemeriksaan tanggal 28 November 2026, registry npm gagal diakses dengan `ENOTFOUND`. Percobaan instalasi offline juga gagal karena paket belum tersedia di cache. Koneksi PostgreSQL testing pada localhost ditolak dengan `EACCES`.

Pemeriksaan tambahan berhasil menjalankan 21 pemeriksaan tanpa socket melalui Express dengan database dan Gemini tiruan. Pemeriksaan meliputi validasi, login, perlindungan data pelanggan, produk, reservasi, konflik slot, eskalasi, riwayat chat, logout, dan rendering halaman. Kompilasi 13 template EJS dan pemeriksaan sintaks 33 file JavaScript juga berhasil. Sebanyak 12 file pengujian dan konfigurasi lolos pemeriksaan sintaks. Lockfile lolos pemeriksaan npm ci dry-run secara offline. Hasil tersebut merupakan pemeriksaan tambahan. Hasil Vitest dan persentase coverage belum tersedia.

## Unit testing

Target unit mencakup validasi pesan, format Rupiah, middleware akses, hashing password, controller produk, service Gemini, dan aturan slot reservasi. Skenario meliputi input normal, nilai batas, data kosong, data tidak ditemukan, respons AI kosong, gangguan API, serta benturan slot.

```powershell
npm install
npm run test:unit
```

Screenshot 1 wajib menampilkan nama file atau kasus unit test, jumlah test, dan status hasil eksekusi. Screenshot asli belum tersedia karena Vitest belum berhasil dipasang. Setelah berhasil dijalankan, simpan gambar pada folder `tugas/screenshots` dan masukkan gambar tersebut ke bagian ini.

## Integration testing

Supertest mengirim request ke aplikasi Express. Route, middleware, controller, service, dan model berjalan sesuai endpoint yang diuji. Query PostgreSQL serta pemanggilan Gemini dimock pada batas koneksi eksternal. Test memeriksa status HTTP, payload, session login, data query, kegagalan validasi, dan penanganan error.

```powershell
npm run test:integration
```

Screenshot 2 wajib menampilkan hasil integration test API. Screenshot asli belum tersedia karena dependency pengujian belum berhasil dipasang dan socket lokal dibatasi.

## Code coverage

```powershell
npm run test:coverage
```

Konfigurasi menyertakan backend pada `app.js`, routes, controllers, middlewares, models, service, dan utils. File yang belum diuji tetap masuk perhitungan. Laporan terminal, HTML, dan JSON summary dihasilkan pada folder `coverage`.

| Metrik | Hasil aktual |
|---|---|
| Statements | Belum diukur |
| Branches | Belum diukur |
| Functions | Belum diukur |
| Lines | Belum diukur |

Screenshot 3 wajib menampilkan keempat metrik tersebut setelah coverage berhasil dijalankan. Screenshot asli belum tersedia.

## Pengujian PostgreSQL tambahan

Gunakan database khusus dengan nama yang mengandung `test`. Test membuat schema acak, menerapkan migrasi dua kali, mengirim dua INSERT serentak, memastikan satu berhasil, lalu memastikan slot dapat dipesan kembali setelah pembatalan. Schema pengujian dibersihkan setelah test.

```powershell
$env:TEST_DATABASE_URL='postgresql://USER:PASSWORD@localhost:5432/sahabatumkm_test'
npm run test:database
```

Pengujian ini belum dijalankan sampai selesai karena akses koneksi lokal ditolak. Default `npm test` memakai mock dan tidak membutuhkan database testing.

## Kesesuaian dengan PRD

| Fitur | Implementasi | Verifikasi yang masih diperlukan |
|---|---|---|
| F-01 dan F-02 | Chat dengan profil usaha, produk, FAQ, riwayat session dan informasi cadangan | Respons nyata rata-rata di bawah 10 detik dan 35 dari 50 pertanyaan terjawab |
| F-03 | Gaya bahasa ramah, santai atau formal | Uji balasan Gemini nyata |
| F-04 | Generator deskripsi, 2–3 kata kunci, validasi 50–100 kata, hasil bisa diedit dan disalin | Waktu hasil nyata kurang dari 30 detik |
| F-05 | Generator minimal 3 ide konten dengan caption | Uji kualitas hasil nyata |
| F-06 | Formulir reservasi di chat, pilihan slot, ringkasan dan konfirmasi penyimpanan | Uji browser dan PostgreSQL nyata |
| F-07 | Slot WIB, jam operasional, durasi, unique index untuk reservasi aktif, konflik HTTP 409 | Uji dua koneksi PostgreSQL serentak |
| F-08 | Formulir hubungi pemilik, kotak masuk, notifikasi polling dan status selesai | Uji dua browser pelanggan dan pemilik |
| F-09 | Panduan pengaturan melalui halaman alat usaha | Pengguna baru menyelesaikan pengaturan di bawah 15 menit |

Versi ini memakai satu akun pemilik, satu usaha, satu kapasitas per slot, dan durasi slot yang sama untuk seluruh layanan. Session login dan enam pasang percakapan terakhir disimpan di memori proses selama dua jam. Restart server mengakhiri session. Eskalasi dikirim setelah pelanggan melengkapi formulir kontak. Notifikasi diperiksa pada Ruang Pemilik setiap 30 detik saat halaman terbuka.

## Pembaruan pengujian 28 November pukul 21.10 WIB

Instalasi dependency telah berhasil pada komputer pengguna. Setelah perbaikan mock SDK Gemini, unit test berhasil dengan 6 file dan 50 test passed. Integration test diperbaiki pada riwayat pemanggilan query, mock balasan lanjutan, dan request DELETE berformat JSON. Pengulangan integration test dan coverage pada lingkungan agen masih tertahan oleh penolakan socket localhost EACCES. Hasil akhir keduanya perlu dijalankan kembali pada terminal pengguna sebelum screenshot bukti kelulusan diambil.
