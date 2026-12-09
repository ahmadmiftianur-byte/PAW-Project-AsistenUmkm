const { trimText, collapseSpaces, escapeHtmlEntities, normalizeEmail } = require('../utils/sanitize');

const MAX_HARGA = 9999999999.99;
const MAX_STOK = 2147483647;

function renderHub(req, res) {
  res.render('demo/index', {
    appName: 'SahabatUMKM',
    vulnDemoEnabled: process.env.ENABLE_VULN_DEMO === 'true',
  });
}

function showValidasiForm(req, res) {
  res.render('demo/validasi', {
    appName: 'SahabatUMKM',
    errors: [],
    result: null,
    old: { nama: '', kategori: '', harga: '', stok: '' },
  });
}

function handleValidasiDemo(req, res) {
  const raw = req.body || {};
  const errors = [];

  if (typeof raw.nama !== 'string') errors.push('Nama produk harus berupa teks.');
  if (typeof raw.kategori !== 'string') errors.push('Kategori harus berupa teks.');

  const nama = trimText(raw.nama);
  const kategori = trimText(raw.kategori);
  const hargaNum = Number(raw.harga);
  const stokNum = Number(raw.stok);

  if (typeof raw.nama === 'string' && !nama) errors.push('Nama produk wajib diisi.');
  if (nama.length > 150) errors.push('Nama produk maksimal 150 karakter.');
  if (typeof raw.kategori === 'string' && !kategori) errors.push('Kategori wajib diisi.');
  if (!['Makanan', 'Minuman', 'Camilan', 'Lainnya'].includes(kategori)) {
    errors.push('Kategori harus dipilih dari Makanan, Minuman, Camilan, atau Lainnya.');
  }
  if (raw.harga === '' || raw.harga == null || !Number.isFinite(hargaNum) || hargaNum <= 0 || hargaNum > MAX_HARGA) {
    errors.push('Harga harus berupa angka valid antara 1 hingga 9.999.999.999,99.');
  }
  if (raw.stok === '' || raw.stok == null || !Number.isInteger(stokNum) || stokNum < 0 || stokNum > MAX_STOK) {
    errors.push('Stok harus berupa bilangan bulat antara 0 hingga 2.147.483.647.');
  }

  res.status(errors.length ? 400 : 200).render('demo/validasi', {
    appName: 'SahabatUMKM',
    errors,
    result: errors.length === 0 ? { nama, kategori, harga: hargaNum, stok: stokNum } : null,
    old: {
      nama: typeof raw.nama === 'string' ? raw.nama : '',
      kategori: typeof raw.kategori === 'string' ? raw.kategori : '',
      harga: typeof raw.harga === 'string' ? raw.harga : '',
      stok: typeof raw.stok === 'string' ? raw.stok : '',
    },
  });
}

function showSanitasiForm(req, res) {
  res.render('demo/sanitasi', {
    appName: 'SahabatUMKM',
    before: null,
    after: null,
  });
}

function handleSanitasiDemo(req, res) {
  const rawTeks = typeof req.body?.teks === 'string' ? req.body.teks : '';
  const rawEmail = typeof req.body?.email_input === 'string' ? req.body.email_input : '';

  const before = {
    teks: rawTeks,
    teksLength: rawTeks.length,
    email_input: rawEmail,
  };

  const teksTrimmed = collapseSpaces(rawTeks);
  const after = {
    teksTrimmed,
    teksTrimmedLength: teksTrimmed.length,
    teksEscaped: escapeHtmlEntities(teksTrimmed),
    email_input: rawEmail ? normalizeEmail(rawEmail) : '',
  };

  res.render('demo/sanitasi', {
    appName: 'SahabatUMKM',
    before,
    after,
  });
}

function showDisabledDemo(req, res) {
  res.render('demo/disabled', {
    appName: 'SahabatUMKM',
    path: req.path,
  });
}

module.exports = {
  renderHub,
  showValidasiForm,
  handleValidasiDemo,
  showSanitasiForm,
  handleSanitasiDemo,
  showDisabledDemo,
};
