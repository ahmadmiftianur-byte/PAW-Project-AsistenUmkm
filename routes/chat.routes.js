const router = require('express').Router();
const chat = require('../controllers/chat.controller');
const validate = require('../middlewares/validateChatInput');
const limit = require('../middlewares/rateLimit');
const { requireOwner } = require('../middlewares/session');
const products = require('../models/produkModel');

router.get('/chat', chat.tampilkanChat);
router.post('/api/chat', limit, validate, chat.chat);
router.post('/api/chat/reset', (req, res) => {
  if (req.session.busy) return res.status(409).json({ success: false, message: 'Tunggu balasan sebelumnya.' });
  req.session.history = [];
  res.json({ success: true });
});
router.get('/evaluasi', requireOwner, async (req, res) => {
  res.render('evaluasi', { appName: 'SahabatUMKM', products: await products.getAll() });
});
router.post('/api/evaluasi', requireOwner, limit, validate, chat.evaluate);
module.exports = router;
