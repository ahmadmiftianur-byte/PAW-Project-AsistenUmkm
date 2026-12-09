const router = require('express').Router();
const db = require('../config/database');
const Usaha = require('../models/usaha.model');
const Produk = require('../models/produkModel');
const ai = require('../service/gemini.service');
const { requireOwner } = require('../middlewares/session');
const rateLimit = require('../middlewares/rateLimit');

router.get('/alat', requireOwner, async (req, res) => {
  const usaha = await Usaha.getUsaha();
  if (!usaha) return res.redirect('/pengaturan');
  res.render('alat', { appName: 'SahabatUMKM', produk: await Produk.getAll(), usaha });
});
router.put('/api/jadwal', requireOwner, async (req, res) => {
  const { buka, tutup, durasi, hari, faq } = req.body;
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!time.test(buka) || !time.test(tutup) || buka >= tutup || !Number.isInteger(durasi) || durasi < 15 || durasi > 240 || !Array.isArray(hari) || !hari.length || !hari.every(day => Number.isInteger(day) && day >= 0 && day <= 6) || typeof faq !== 'string' || faq.length > 10000) {
    return res.status(400).json({ success: false, message: 'Periksa jam buka, jam tutup, durasi 15–240 menit, hari, dan FAQ.' });
  }
  const { rows } = await db.query(
    'UPDATE usaha SET buka=$1, tutup=$2, durasi=$3, hari=$4, faq=$5, updated_at=NOW() WHERE id=(SELECT id FROM usaha ORDER BY id LIMIT 1) RETURNING id',
    [buka, tutup, durasi, [...new Set(hari)].sort().join(','), faq.trim()]
  );
  res.status(rows.length ? 200 : 404).json({ success: Boolean(rows.length), message: rows.length ? 'Jadwal dan FAQ disimpan.' : 'Isi profil usaha terlebih dahulu.' });
});
router.post('/api/konten', requireOwner, rateLimit, async (req, res) => {
  const { produk_id, jenis, kata_kunci, platform } = req.body;
  if (!['deskripsi', 'ide'].includes(jenis) || typeof kata_kunci !== 'string' || kata_kunci.length > 200 || !['Instagram', 'TikTok', 'Facebook'].includes(platform)) return res.status(400).json({ success: false, message: 'Input konten tidak valid.' });
  const keywords = kata_kunci.split(',').map(word => word.trim()).filter(Boolean);
  if (keywords.length < 2 || keywords.length > 3) return res.status(400).json({ success: false, message: 'Isi 2–3 kata kunci, pisahkan dengan koma.' });
  const produk = await Produk.getById(Number(produk_id));
  if (!produk) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
  const usaha = await Usaha.getUsaha();
  if (!usaha) return res.status(503).json({ success: false, message: 'Isi profil usaha dahulu.' });
  const prompt = jenis === 'deskripsi'
    ? `Buat deskripsi 50–100 kata untuk ${produk.nama}. Kata kunci: ${kata_kunci}. Kembalikan JSON saja dengan properti deskripsi.`
    : `Buat minimal 3 ide konten ${platform} untuk ${produk.nama}. Kata kunci: ${kata_kunci}. Kembalikan JSON saja dengan properti ide berupa array objek {judul, caption}.`;
  try {
    const raw = await ai.sendMessage(prompt, usaha, [produk]);
    const output = JSON.parse(raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
    if (jenis === 'deskripsi') {
      const count = typeof output.deskripsi === 'string' ? output.deskripsi.trim().split(/\s+/).length : 0;
      if (count < 50 || count > 100) throw new Error('Jumlah kata tidak sesuai');
    } else if (!Array.isArray(output.ide) || output.ide.length < 3 || !output.ide.every(item => typeof item.judul === 'string' && item.judul && typeof item.caption === 'string' && item.caption)) throw new Error('Ide tidak lengkap');
    res.json({ success: true, data: output });
  } catch (error) {
    const problem = require('../service/aiError').classify(error);
    if (problem.code !== 'PROVIDER') return res.status(problem.http).json({ success: false, message: problem.message });
    res.status(503).json({ success: false, message: 'Konten belum berhasil dibuat sesuai format. Silakan coba kembali.' });
  }
});
module.exports = router;
