require('dotenv').config();
const { randomBytes } = require('node:crypto');
const db = require('../config/database');
const { hashPassword } = require('../service/auth.service');

async function createOwner() {
  const password = randomBytes(18).toString('base64url');
  const result = await db.query(
    'INSERT INTO pemilik(id, username, password_hash) VALUES (1, $1, $2) ON CONFLICT (id) DO NOTHING RETURNING username',
    ['pemilik', hashPassword(password)]
  );
  if (!result.rows.length) return console.log('Akun pemilik sudah tersedia.');
  console.log(`Username: pemilik\nPassword awal: ${password}\nSimpan password ini. Ubah melalui halaman pemilik setelah login.`);
}
createOwner().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => db.end());
