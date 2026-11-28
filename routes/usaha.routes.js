const router = require('express').Router();
const usahaController = require('../controllers/usaha.controller');
const { requireOwner } = require('../middlewares/session');

// Halaman pengaturan pemilik (GET /pengaturan)
router.get('/pengaturan', requireOwner, usahaController.tampilkanPengaturan);

// API: ambil data usaha sebagai JSON — dipakai sidebar chat (GET /api/usaha)
router.get('/api/usaha', usahaController.getUsaha);

// API: update data usaha (PUT /api/usaha)
router.put('/api/usaha', requireOwner, usahaController.updateUsaha);

module.exports = router;
