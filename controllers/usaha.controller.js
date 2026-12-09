const UsahaModel = require('../models/usaha.model');
const { trimText } = require('../utils/sanitize');

/** Render halaman pengaturan (GET /pengaturan) */
async function tampilkanPengaturan(req, res) {
  const usaha = await UsahaModel.getUsaha();
  res.render('pengaturan', {
    appName: 'SahabatUMKM',
    activePage: 'pengaturan',
    usaha,
    message: req.query.message || '',
    messageType: req.query.type || 'success',
  });
}

/** Ambil data usaha sebagai JSON (GET /api/usaha) — dipakai sidebar chat */
async function getUsaha(req, res) {
  const usaha = await UsahaModel.getUsaha();
  if (!usaha) {
    return res.status(404).json({
      success: false,
      message: 'Data usaha belum dikonfigurasi.',
    });
  }
  return res.json({ success: true, data: usaha });
}

/** Update data usaha (PUT /api/usaha) */
async function updateUsaha(req, res) {
  const { nama, deskripsi, jam_buka, lokasi, gaya_bahasa } = req.body;

  if (typeof nama !== 'string' || !trimText(nama) || trimText(nama).length > 150) {
    return res.status(400).json({
      success: false,
      message: 'Nama usaha wajib diisi dan maksimal 150 karakter.',
    });
  }
  if ((deskripsi != null && typeof deskripsi !== 'string') || (jam_buka != null && typeof jam_buka !== 'string') || (lokasi != null && typeof lokasi !== 'string')) {
    return res.status(400).json({
      success: false,
      message: 'Format deskripsi, jam buka, atau lokasi tidak valid.',
    });
  }

  const namaClean = trimText(nama);
  const deskripsiClean = deskripsi ? trimText(deskripsi) : '';
  const jamBukaClean = jam_buka ? trimText(jam_buka) : '';
  const lokasiClean = lokasi ? trimText(lokasi) : '';

  if (jamBukaClean.length > 150 || deskripsiClean.length > 2000 || lokasiClean.length > 1000) {
    return res.status(400).json({
      success: false,
      message: 'Panjang jam buka (maks 150), lokasi (maks 1000), atau deskripsi (maks 2000) melebihi batas.',
    });
  }

  const gayaValid = ['ramah', 'santai', 'formal'];
  const gayaNorm = typeof gaya_bahasa === 'string' ? trimText(gaya_bahasa).toLowerCase() || 'ramah' : 'ramah';
  if (!gayaValid.includes(gayaNorm)) {
    return res.status(400).json({
      success: false,
      message: 'Gaya bahasa tidak valid. Pilih: ramah, santai, atau formal.',
    });
  }

  const usaha = await UsahaModel.updateUsaha({
    nama: namaClean,
    deskripsi: deskripsiClean || null,
    jam_buka: jamBukaClean || null,
    lokasi: lokasiClean || null,
    gaya_bahasa: gayaNorm,
  });

  if (!usaha) {
    return res.status(404).json({
      success: false,
      message: 'Data usaha tidak ditemukan. Pastikan skema database sudah dijalankan.',
    });
  }

  return res.json({
    success: true,
    message: 'Pengaturan usaha berhasil disimpan.',
    data: usaha,
  });
}

module.exports = { tampilkanPengaturan, getUsaha, updateUsaha };
