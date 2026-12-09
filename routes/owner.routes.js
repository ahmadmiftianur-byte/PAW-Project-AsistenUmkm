const router = require('express').Router();
const db = require('../config/database');
const { verifyPassword, hashPassword } = require('../service/auth.service');
const { requireOwner } = require('../middlewares/session');
const rateLimit = require('../middlewares/rateLimit');

router.get('/login', (req, res) => req.session.owner ? res.redirect('/pemilik') : res.render('login', { appName: 'SahabatUMKM' }));
router.get('/produk', requireOwner, (req, res) => res.render('produk', { appName: 'SahabatUMKM' }));
router.post('/api/login', rateLimit, async (req, res) => {
  const { username, password } = req.body;
  if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password || username.trim().length > 80 || password.length > 200) {
    return res.status(400).json({ success: false, message: 'Isi username dan password.' });
  }
  const cleanUsername = username.trim();
  const { rows } = await db.query('SELECT * FROM pemilik WHERE id = 1');
  const owner = rows[0];
  if (!owner || owner.username !== cleanUsername || !verifyPassword(password, owner.password_hash)) {
    return res.status(401).json({ success: false, message: 'Username atau password salah.' });
  }
  req.renewSession().owner = true;
  res.json({ success: true });
});
router.post('/api/logout', requireOwner, (req, res) => { req.destroySession(); res.json({ success: true }); });
router.put('/api/password', requireOwner, async (req, res) => {
  const { lama, baru } = req.body;
  if (typeof lama !== 'string' || typeof baru !== 'string' || baru.length < 12 || baru.length > 200) {
    return res.status(400).json({ success: false, message: 'Password baru minimal 12 dan maksimal 200 karakter.' });
  }
  const { rows } = await db.query('SELECT * FROM pemilik WHERE id = 1');
  if (!rows[0] || !verifyPassword(lama, rows[0].password_hash)) return res.status(400).json({ success: false, message: 'Password lama salah.' });
  await db.query('UPDATE pemilik SET password_hash = $1 WHERE id = 1', [hashPassword(baru)]);
  req.renewSession().owner = true;
  res.json({ success: true, message: 'Password berhasil diubah.' });
});
router.get('/pemilik', requireOwner, async (req, res) => {
  const { rows } = await db.query('SELECT * FROM eskalasi ORDER BY selesai, created_at DESC LIMIT 100');
  res.render('pemilik', { appName: 'SahabatUMKM', eskalasi: rows });
});
router.get('/api/notifikasi', requireOwner, async (req, res) => {
  const { rows } = await db.query('SELECT COUNT(*)::integer AS baru FROM eskalasi WHERE selesai = FALSE');
  res.json({ success: true, data: rows[0] });
});
router.post('/api/eskalasi', rateLimit, async (req, res) => {
  const { nama, kontak, pesan } = req.body;
  if (![nama, kontak, pesan].every(value => typeof value === 'string' && value.trim() && value.length <= 1000) || nama.length > 150 || kontak.length > 150) {
    return res.status(400).json({ success: false, message: 'Isi nama, kontak, dan pesan dengan benar.' });
  }
  await db.query('INSERT INTO eskalasi(nama, kontak, pesan) VALUES ($1, $2, $3)', [nama.trim(), kontak.trim(), pesan.trim()]);
  res.status(201).json({ success: true, message: 'Pesan diteruskan ke kotak masuk pemilik. Pemilik akan menghubungi kontak Anda.' });
});
router.patch('/api/eskalasi/:id', requireOwner, async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ success: false, message: 'ID tidak valid.' });
  const { rows } = await db.query('UPDATE eskalasi SET selesai = TRUE WHERE id = $1 RETURNING id', [req.params.id]);
  res.status(rows.length ? 200 : 404).json({ success: Boolean(rows.length) });
});
module.exports = router;
