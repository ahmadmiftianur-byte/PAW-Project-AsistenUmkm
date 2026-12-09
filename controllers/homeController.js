const produkModel = require('../models/produkModel');
const UsahaModel = require('../models/usaha.model');
const formatRupiah = require('../utils/formatRupiah');
const { trimText } = require('../utils/sanitize');

async function tampilkanHome(req, res) {
  const rawQuery = typeof req.query?.q === 'string' ? req.query.q : '';
  const searchQuery = trimText(rawQuery).slice(0, 100);
  const [produk, usaha] = await Promise.all([
    searchQuery ? produkModel.search(searchQuery) : produkModel.getAll(),
    UsahaModel.getUsaha(),
  ]);

  res.render('index', {
    appName: 'SahabatUMKM',
    activePage: 'home',
    produk,
    usaha,
    searchQuery,
    formatRupiah,
    message: req.query.message || '',
    messageType: req.query.type || 'success',
  });
}

module.exports = { tampilkanHome };

