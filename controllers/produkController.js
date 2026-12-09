const produkModel = require('../models/produkModel');
const { trimText } = require('../utils/sanitize');

const MAX_HARGA = 9999999999.99;
const MAX_STOK = 2147483647;

function validasiId(id) {
  return /^\d+$/.test(String(id)) && Number(id) > 0;
}

function validasiProduk(body) {
  const errors = [];
  if (typeof body.nama !== 'string') errors.push('Nama produk harus berupa teks.');
  if (typeof body.kategori !== 'string') errors.push('Kategori harus berupa teks.');
  if (body.deskripsi !== undefined && body.deskripsi !== null && typeof body.deskripsi !== 'string') {
    errors.push('Deskripsi harus berupa teks.');
  }

  const nama = trimText(body.nama);
  const kategori = trimText(body.kategori);
  const deskripsi = typeof body.deskripsi === 'string' ? trimText(body.deskripsi) : '';
  const harga = Number(body.harga);
  const stok = Number(body.stok);

  if (typeof body.nama === 'string' && !nama) errors.push('Nama produk wajib diisi.');
  if (nama.length > 150) errors.push('Nama produk maksimal 150 karakter.');
  if (typeof body.kategori === 'string' && !kategori) errors.push('Kategori wajib diisi.');
  if (kategori.length > 100) errors.push('Kategori maksimal 100 karakter.');
  if (deskripsi.length > 2000) errors.push('Deskripsi maksimal 2000 karakter.');
  if (body.harga === '' || body.harga == null || typeof body.harga === 'boolean' || !Number.isFinite(harga) || harga <= 0 || harga > MAX_HARGA) {
    errors.push('Harga harus berupa angka antara 1 hingga 9.999.999.999,99.');
  }
  if (body.stok === '' || body.stok == null || typeof body.stok === 'boolean' || !Number.isInteger(stok) || stok < 0 || stok > MAX_STOK) {
    errors.push('Stok harus berupa bilangan bulat antara 0 hingga 2.147.483.647.');
  }

  return { errors, data: { nama, kategori, harga, stok, deskripsi } };
}

async function getProduk(req, res) {
  const rawQuery = req.query?.q;
  if (rawQuery !== undefined && typeof rawQuery !== 'string') {
    return res.status(400).json({ success: false, message: 'Parameter pencarian tidak valid.' });
  }
  const q = trimText(rawQuery || '');
  if (q.length > 100) {
    return res.status(400).json({ success: false, message: 'Kata pencarian maksimal 100 karakter.' });
  }
  const produk = q ? await produkModel.search(q) : await produkModel.getAll();
  return res.json({ success: true, message: 'Data produk berhasil diambil.', data: produk });
}

async function getProdukById(req, res) {
  if (!validasiId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'ID produk harus berupa bilangan bulat positif.' });
  }
  const produk = await produkModel.getById(Number(req.params.id));
  if (!produk) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
  return res.json({ success: true, data: produk });
}

async function createProduk(req, res) {
  const { errors, data } = validasiProduk(req.body);
  if (errors.length) return res.status(400).json({ success: false, message: 'Validasi gagal.', errors });
  const produk = await produkModel.create(data);
  return res.status(201).json({ success: true, message: 'Produk berhasil ditambahkan.', data: produk });
}

async function updateProduk(req, res) {
  if (!validasiId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'ID produk harus berupa bilangan bulat positif.' });
  }
  const { errors, data } = validasiProduk(req.body);
  if (errors.length) return res.status(400).json({ success: false, message: 'Validasi gagal.', errors });
  const produk = await produkModel.update(Number(req.params.id), data);
  if (!produk) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
  return res.json({ success: true, message: 'Produk berhasil diperbarui.', data: produk });
}

async function deleteProduk(req, res) {
  if (!validasiId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'ID produk harus berupa bilangan bulat positif.' });
  }
  const produk = await produkModel.delete(Number(req.params.id));
  if (!produk) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
  return res.json({ success: true, message: 'Produk berhasil dihapus.', data: produk });
}

module.exports = { getProduk, getProdukById, createProduk, updateProduk, deleteProduk };
