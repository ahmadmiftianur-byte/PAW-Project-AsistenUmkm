// Only these messages may reach the browser. Provider errors can include credentials.
const errors = {
  KEY_MISSING: [503, 'Layanan AI belum dikonfigurasi. Hubungi pengelola untuk mengaktifkannya.'],
  AUTH: [503, 'Akses layanan AI ditolak. Pengelola perlu memeriksa konfigurasi dan izin.'],
  MODEL: [503, 'Model AI tidak tersedia. Pengelola perlu memeriksa pilihan model.'],
  QUOTA: [429, 'Batas penggunaan AI tercapai. Coba lagi nanti atau hubungi pengelola.'],
  TIMEOUT: [504, 'Waktu tunggu AI habis. Silakan coba lagi.'],
  BUSY: [503, 'Layanan AI sedang sibuk. Silakan coba beberapa saat lagi.'],
  NETWORK: [503, 'Koneksi ke layanan AI terganggu. Coba lagi nanti.'],
  EMPTY: [502, 'AI tidak mengirim jawaban lengkap. Coba perjelas pertanyaan Anda.'],
  TRUNCATED: [502, 'Jawaban AI mencapai batas keluaran. Coba minta jawaban yang lebih singkat.'],
  PROVIDER: [502, 'Permintaan AI gagal. Silakan coba lagi atau hubungi pemilik.']
};

function classify(error) {
  const status = Number(error.status || error.statusCode);
  const detail = String(error.message);
  let code = 'PROVIDER';
  if (Object.hasOwn(errors, error.code)) code = error.code;
  else if (status === 429 || /resource_exhausted|quota|\b429\b/i.test(detail)) code = 'QUOTA';
  else if ([401,403].includes(status) || /api.key.*(invalid|expired|not valid|blocked)/i.test(detail)) code = 'AUTH';
  else if (status === 404 || /\b404\b/.test(detail)) code = 'MODEL';
  else if (status === 504 || /abort|timed? ?out/i.test(detail)) code = 'TIMEOUT';
  else if ([500,502,503].includes(status) || /high demand|overloaded|\b503\b/i.test(detail)) code = 'BUSY';
  else if (/fetch failed|network|ENOTFOUND|ECONN/i.test(detail)) code = 'NETWORK';
  const [http, message] = errors[code];
  return { code, http, message };
}
module.exports = { classify };
