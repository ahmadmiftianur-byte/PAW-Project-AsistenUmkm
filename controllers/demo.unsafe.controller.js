const db = require('../config/database');
const { trimText } = require('../utils/sanitize');
const SQL_PAYLOAD = "' OR '1'='1";
function input(req) { return typeof req.query.input === 'string' ? req.query.input.slice(0,1000) : ''; }
function escapeHtmlDemo(req, res) {
  const text = input(req);
  res.render('demo/escape-html', { appName:'SahabatUMKM', input:text, submitted:Boolean(text) });
}
function xssDemo(req, res) {
  const text = input(req);
  res.render('demo/xss', { appName:'SahabatUMKM', input:text, submitted:Boolean(text) });
}
function rawFrame(req, res) {
  // Also sandbox this response when opened directly. No application cookies are readable.
  res.set('Content-Security-Policy', "sandbox allow-scripts allow-modals; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'");
  res.removeHeader('X-Frame-Options');
  res.render('demo/raw-frame', { input:input(req) });
}
async function sqlInjectionDemo(req, res) {
  const q = trimText(req.query.q).slice(0,100);
  if (q && q !== SQL_PAYLOAD && !/^[\p{L}\p{N} _-]+$/u.test(q)) {
    return res.status(400).send('Demo menerima pencarian biasa atau payload contoh yang tercantum.');
  }
  let safeResults = [], unsafeResults = [], unsafeQueryString = '';
  if (q) {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query("SET LOCAL statement_timeout = '2000ms'");
      await client.query('CREATE TEMP TABLE week12_produk(nama text, harga numeric) ON COMMIT DROP');
      await client.query('INSERT INTO week12_produk(nama,harga) VALUES ($1,$2),($3,$4),($5,$6)',
        ['Kopi Uji',18000,'Pisang Uji',12000,'Keripik Uji',10000]);
      safeResults = (await client.query('SELECT nama,harga FROM week12_produk WHERE nama = $1', [q])).rows;
      unsafeQueryString = "SELECT nama,harga FROM week12_produk WHERE nama = '" + q + "'";
      unsafeResults = (await client.query(unsafeQueryString)).rows;
    } finally {
      try { await client.query('ROLLBACK'); } finally { client.release(); }
    }
  }
  res.render('demo/sql-injection', { appName:'SahabatUMKM', query:q, searched:Boolean(q),
    safeResults,unsafeResults,unsafeError:null,unsafeQueryString });
}
module.exports = { escapeHtmlDemo,xssDemo,sqlInjectionDemo,rawFrame };
