const produkModel = require('../models/produkModel');
const { trimText } = require('../utils/sanitize');
const { validateProduct: validasiProduk } = require('../utils/validateProduct');
const { sendTelegram } = require('../service/telegram.service');
function validasiId(id) { return /^\d+$/.test(String(id)) && Number(id) > 0 && Number(id) <= 2147483647; }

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
  const sebelumnya = await produkModel.getById(Number(req.params.id));
  if (!sebelumnya) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
  const produk = await produkModel.update(Number(req.params.id), data);
  if (!produk) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });

  if (Number(produk.stok) < Number(sebelumnya.stok)) {
    const pesan = [
      'STOK PRODUK BERKURANG',
      `Produk: ${produk.nama}`,
      `Stok sebelumnya: ${sebelumnya.stok}`,
      `Stok sekarang: ${produk.stok}`,
    ].join('\n');
    try {
      await sendTelegram(pesan);
    } catch (error) {
      // Pembaruan stok sudah tersimpan; kegagalan Telegram tidak membatalkannya.
      console.error('[TELEGRAM] Notifikasi perubahan stok gagal:', error.message);
    }
  }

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
