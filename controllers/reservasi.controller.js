const { sendTelegram } = require('../service/telegram.service');
const ReservasiModel = require('../models/reservasi.model');
const booking = require('../service/booking.service');

/** Render halaman daftar reservasi (GET /reservasi) */
async function tampilkanReservasi(req, res) {
  const reservasiList = await ReservasiModel.getAll();
  res.render('reservasi', {
    appName: 'SahabatUMKM',
    activePage: 'reservasi',
    reservasiList,
    message: req.query.message || '',
    messageType: req.query.type || 'success',
  });
}

/** Ambil semua / filter reservasi sebagai JSON (GET /api/reservasi) */
async function getReservasi(req, res) {
  const { tanggal } = req.query;
  if (tanggal && !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return res.status(400).json({ success: false, message: 'Format tanggal tidak valid.' });
  const data = tanggal
    ? await ReservasiModel.getByTanggal(tanggal)
    : await ReservasiModel.getAll();
  return res.json({ success: true, data });
}

/** Buat reservasi baru (POST /api/reservasi) — cek slot double booking (F-07) */
async function createReservasi(req, res) {
  const result = await booking.book(req.body);

  if (result.status === 201) {
    const r = result.data;
    const pesan = [
      'RESERVASI BARU',
      `Nomor: RSV-${r.id}`,
      `Pelanggan: ${r.nama_pelanggan}`,
      `Layanan: ${r.layanan}`,
      `Tanggal: ${r.tanggal}`,
      `Jam: ${String(r.jam).slice(0, 5)}`,
      'Status: Berhasil disimpan'
    ].join('\n');

    try {
      await sendTelegram(pesan);
    } catch (error) {
      // Telegram gagal tidak membatalkan reservasi yang sudah tersimpan.
      console.error('[TELEGRAM] Notifikasi reservasi gagal:', error.message);
    }
  }

  return res.status(result.status).json({
    success: result.status === 201,
    ...result
  });
}

/** Update status reservasi (PATCH /api/reservasi/:id/status) */
async function updateStatus(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'ID reservasi tidak valid.' });
  }

  const { status } = req.body;
  const statusValid = ['menunggu', 'terkonfirmasi', 'dibatalkan'];
  if (!statusValid.includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Status tidak valid. Pilih: menunggu, terkonfirmasi, atau dibatalkan.',
    });
  }

  const reservasi = await ReservasiModel.updateStatus(id, status);
  if (!reservasi) {
    return res.status(404).json({ success: false, message: 'Reservasi tidak ditemukan.' });
  }

  return res.json({
    success: true,
    message: 'Status reservasi berhasil diperbarui.',
    data: reservasi,
  });
}

module.exports = { tampilkanReservasi, getReservasi, createReservasi, updateStatus };
