const { trimText, collapseSpaces, escapeHtmlEntities, normalizeEmail } = require('../utils/sanitize');


function renderHub(req, res) {
  res.render('demo/index', {
    appName: 'SahabatUMKM',
    vulnDemoEnabled: require('../middlewares/localDemo').enabled(),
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
  const { errors, data } = require('../utils/validateProduct').validateProduct(raw);
  res.status(errors.length ? 400 : 200).render('demo/validasi', {
    appName: 'SahabatUMKM',
    errors,
    result: errors.length === 0 ? data : null,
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
