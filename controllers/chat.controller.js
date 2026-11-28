const geminiService = require('../service/gemini.service');
const UsahaModel = require('../models/usaha.model');
const ProdukModel = require('../models/produkModel');
const localReply = require('../service/localReply.service');

/**
 * Render halaman chat (GET /chat)
 * Data usaha dimuat server-side untuk greeting awal.
 */
async function tampilkanChat(req, res) {
  if (!req.session.history) req.renewSession();
  const usaha = await UsahaModel.getUsaha();
  res.render('chat', {
    appName: 'SahabatUMKM',
    activePage: 'chat',
    usahaName: usaha ? usaha.nama : 'SahabatUMKM',
  });
}

/**
 * Handler utama chatbot (POST /api/chat)
 * Alur: validasi (middleware) → ambil konteks DB → kirim ke Gemini → kembalikan respons.
 * Input  : { message: string }
 * Output : { success: true, data: { reply: string } }
 */
async function chat(req, res) {
  const { message } = req.body;

  // Ambil data usaha sebagai konteks AI
  const usaha = await UsahaModel.getUsaha();
  if (!usaha) {
    return res.status(503).json({
      success: false,
      message:
        'Data usaha belum dikonfigurasi. Silakan lengkapi informasi usaha di halaman Pengaturan terlebih dahulu.',
    });
  }

  // Ambil daftar produk sebagai konteks tambahan
  const produkList = await ProdukModel.getAll();

  if (!req.session.history) req.renewSession();
  if (req.session.busy) return res.status(409).json({ success: false, message: 'Tunggu balasan sebelumnya selesai.' });

  const directReply = localReply.answer(message, usaha, produkList, req.session.history);
  if (directReply) {
    req.session.history.push({ role: 'user', text: message }, { role: 'model', text: directReply });
    req.session.history = req.session.history.slice(-12);
    return res.json({ success: true, data: { reply: directReply, source: 'database' } });
  }

  req.session.busy = true;
  // Kirim ke Gemini - tangani error API secara spesifik
  try {
    const reply = await geminiService.sendMessage(message, usaha, produkList, req.session.history);
    req.session.history.push({ role: 'user', text: message }, { role: 'model', text: reply });
    req.session.history = req.session.history.slice(-12);
    return res.json({ success: true, data: { reply } });
  } catch (error) {
    console.error('[CHAT] Error dari Gemini API:', error.message);

    const reply = localReply.fallback(message, usaha, produkList, req.session.history);
    req.session.history.push({ role: 'user', text: message }, { role: 'model', text: reply });
    req.session.history = req.session.history.slice(-12);
    return res.json({ success: true, data: { reply, source: 'fallback', degraded: true } });
  } finally {
    req.session.busy = false;
  }
}

module.exports = { tampilkanChat, chat };
