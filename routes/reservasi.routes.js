const router = require('express').Router();
const reservasiController = require('../controllers/reservasi.controller');
const { requireOwner } = require('../middlewares/session');
const booking = require('../service/booking.service');
const rateLimit = require('../middlewares/rateLimit');
router.get('/api/slots', rateLimit, async (req, res) => {
  const slots = await booking.available(req.query.tanggal);
  const alternatif = slots.length ? [] : await booking.alternatives(req.query.tanggal, '08:00', slots);
  res.json({ success: true, data: slots, alternatif });
});

// Halaman daftar reservasi untuk pemilik (GET /reservasi)
router.get('/reservasi', requireOwner, reservasiController.tampilkanReservasi);

// API: ambil semua/filter reservasi (GET /api/reservasi?tanggal=YYYY-MM-DD)
router.get('/api/reservasi', requireOwner, reservasiController.getReservasi);

// API: buat reservasi baru — cek double booking di controller (POST /api/reservasi)
router.post('/api/reservasi', rateLimit, reservasiController.createReservasi);

// API: update status reservasi (PATCH /api/reservasi/:id/status)
router.patch('/api/reservasi/:id/status', requireOwner, reservasiController.updateStatus);

module.exports = router;
