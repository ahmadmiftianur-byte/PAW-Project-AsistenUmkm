/**
 * PERINGATAN: File ini khusus demonstrasi praktikum Week 12 di lingkungan lokal.
 * Hanya di-require ketika ENABLE_VULN_DEMO=true pada .env.
 */

const db = require('../config/database');
const ProdukModel = require('../models/produkModel');

function relaxDemoCsp(res) {
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: *"
  );
}

function escapeHtmlDemo(req, res) {
  const input = typeof req.query.input === 'string' ? req.query.input : '';
  relaxDemoCsp(res);
  res.render('demo/escape-html', {
    appName: 'SahabatUMKM',
    input,
    submitted: input.length > 0,
  });
}

async function sqlInjectionDemo(req, res) {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  let safeResults = [];
  let unsafeResults = [];
  let unsafeError = null;
  let unsafeQueryString = '';

  if (q) {
    safeResults = await ProdukModel.search(q);
    unsafeQueryString = `SELECT id, nama, kategori, harga, stok FROM produk WHERE nama ILIKE '%${q}%'`;
    try {
      const { rows } = await db.query(unsafeQueryString);
      unsafeResults = rows;
    } catch (err) {
      unsafeError = err.message;
    }
  }

  res.render('demo/sql-injection', {
    appName: 'SahabatUMKM',
    query: q,
    searched: q.length > 0,
    safeResults,
    unsafeResults,
    unsafeError,
    unsafeQueryString,
  });
}

function xssDemo(req, res) {
  const input = typeof req.query.input === 'string' ? req.query.input : '';
  relaxDemoCsp(res);
  res.render('demo/xss', {
    appName: 'SahabatUMKM',
    input,
    submitted: input.length > 0,
  });
}

module.exports = {
  escapeHtmlDemo,
  sqlInjectionDemo,
  xssDemo,
};
