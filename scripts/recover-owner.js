const { randomBytes } = require('node:crypto');
const { hashPassword } = require('../service/auth.service');

// Local administrator recovery. This module is never loaded by any HTTP route.
async function recoverOwner(db) {
  const password = randomBytes(15).toString('base64url');
  const { rows } = await db.query(
    'INSERT INTO pemilik(id, username, password_hash) VALUES (1, $1, $2) ' +
    'ON CONFLICT (id) DO UPDATE SET password_hash = EXCLUDED.password_hash RETURNING username',
    ['pemilik', hashPassword(password)]
  );
  if (!rows[0]?.username) throw new Error('Pemulihan tidak mengembalikan akun.');
  return { username: rows[0].username, password };
}

if (require.main === module) {
  require('dotenv').config({quiet:true});
  const db = require('../config/database');
  recoverOwner(db).then(({username,password})=>{
    console.log('\nPEMULIHAN AKUN BERHASIL');
    console.log('Username: ' + username);
    console.log('Password BARU: ' + password);
    console.log('\nSimpan kedua nilai di atas. Password lama sudah diganti.');
    console.log('Data produk, reservasi, dan usaha tetap dipertahankan.');
    console.log('Mulai ulang server dengan npm run dev, lalu login menggunakan nilai di atas.');
  }).catch(error=>{
    console.error('Pemulihan gagal (' + (error.code || 'ERROR') + ').');
    console.error(error.code === '42P01' ?
      'Jalankan npm run db:migrate terlebih dahulu, kemudian ulangi pemulihan.' :
      'Pastikan PostgreSQL aktif, konfigurasi database benar, dan perintah dijalankan dari folder proyek.');
    process.exitCode = 1;
  }).finally(()=>db.end());
}
module.exports = { recoverOwner };
