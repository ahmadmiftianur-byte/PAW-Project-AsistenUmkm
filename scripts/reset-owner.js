const { hashPassword } = require('../service/auth.service');

async function resetOwner(db, ask, secret, log = console.log) {
  const { rows } = await db.query('SELECT id, username FROM pemilik WHERE id = 1');
  if (!rows.length) throw new Error('Akun belum tersedia. Jalankan npm run owner:create terlebih dahulu.');
  log('Username akun pemilik: ' + rows[0].username);
  log('Hentikan server aplikasi dengan Ctrl+C sebelum melanjutkan. Setelah reset, jalankan server kembali agar sesi lama berakhir.');
  if ((await ask('Ketik RESET untuk mengganti password akun ini: ')).trim() !== 'RESET') {
    log('Pemulihan dibatalkan. Password tidak diubah.');
    return false;
  }
  const password = await secret('Password baru (12–200 karakter): ');
  if (password.length < 12 || password.length > 200 || !password.trim()) {
    throw new Error('Password harus berisi 12–200 karakter.');
  }
  if (password !== await secret('Ulangi password baru: ')) {
    throw new Error('Konfirmasi password tidak sama. Password lama tetap berlaku.');
  }
  await db.query('UPDATE pemilik SET password_hash = $1 WHERE id = $2', [hashPassword(password), rows[0].id]);
  log('Password berhasil diganti. Username tetap ' + rows[0].username + '.');
  log('Jalankan npm run dev, lalu login menggunakan password baru.');
  return true;
}

function readSecret(prompt) {
  const { stdin, stdout } = process;
  if (!stdin.isTTY || !stdout.isTTY) return Promise.reject(new Error('Jalankan perintah ini langsung pada terminal interaktif.'));
  const readline = require('node:readline');
  readline.emitKeypressEvents(stdin);
  stdout.write(prompt);
  return new Promise((resolve,reject) => {
    let value = '';
    const wasRaw = stdin.isRaw;
    function done(error) {
      stdin.removeListener('keypress',onKey);
      stdin.removeListener('end',onEnd);
      stdin.setRawMode(Boolean(wasRaw));
      stdin.pause();
      stdout.write('\n');
      error ? reject(error) : resolve(value);
    }
    const onEnd = () => done(new Error('Input terminal ditutup.'));
    function onKey(text,key = {}) {
      if (key.ctrl && key.name === 'c') return done(new Error('Pemulihan dibatalkan.'));
      if (key.name === 'return' || key.name === 'enter') return done();
      if (key.name === 'backspace') {
        if (value) { value = Array.from(value).slice(0,-1).join(''); stdout.write('\b \b'); }
      } else if (text && !key.ctrl && !key.meta && !/[\x00-\x1f\x7f]/.test(text) && value.length + text.length <= 200) {
        value += text;
        stdout.write('*'.repeat(Array.from(text).length));
      }
    }
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('keypress',onKey);
    stdin.once('end',onEnd);
  });
}

if (require.main === module) {
  require('dotenv').config({quiet:true});
  const db = require('../config/database');
  const readline = require('node:readline/promises');
  const ask = async prompt => {
    const rl = readline.createInterface({input:process.stdin,output:process.stdout});
    try { return await rl.question(prompt); } finally { rl.close(); }
  };
  resetOwner(db,ask,readSecret).catch(error=>{
    console.error(error.message);
    process.exitCode = 1;
  }).finally(()=>db.end());
}
module.exports = { resetOwner };
