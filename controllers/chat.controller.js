const ai = require('../service/gemini.service');
const Usaha = require('../models/usaha.model');
const Produk = require('../models/produkModel');
const local = require('../service/localReply.service');
const { classify } = require('../service/aiError');

async function tampilkanChat(req, res) {
  if (!req.session.history) req.renewSession();
  const usaha = await Usaha.getUsaha();
  res.render('chat', { appName: 'SahabatUMKM', activePage: 'chat', usahaName: usaha?.nama || 'SahabatUMKM' });
}

// Evaluation uses the same validation, context and provider, with a fresh conversation
// and no local shortcuts. Only the protected route can select this mode.
async function respond(req, res, evaluation) {
  const simulation = evaluation ? (req.body.simulation ?? '') : '';
  const model = evaluation ? (req.body.model ?? '') : '';
  if (typeof model!=='string' || (model && !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,100}$/.test(model))) {
    return res.status(400).json({success:false,message:'Nama model tidak valid.'});
  }
  if (!['', 'missing', 'quota'].includes(simulation)) {
    return res.status(400).json({ success: false, message: 'Skenario tidak dikenali.' });
  }
  if (!req.session.history) req.renewSession();
  const session = req.session;
  if (session.busy) return res.status(409).json({ success: false, message: 'Tunggu balasan sebelumnya selesai.' });
  session.busy = true;
  try {
    const usaha = await Usaha.getUsaha();
    if (!usaha) return res.status(503).json({ success: false, message: 'Profil usaha belum tersedia. Hubungi pemilik.' });
    const products = await Produk.getAll();
    const history = evaluation ? [] : session.history;
    const context = evaluation ? {
      profile:Object.fromEntries(['nama','deskripsi','gaya_bahasa','jam_buka','lokasi','faq'].map(k=>[k,usaha[k]??''])),
      products:products.map(p=>({nama:p.nama,harga:Number(p.harga),stok:Number(p.stok),deskripsi:p.deskripsi || ''})),
      digest:require('node:crypto').createHash('sha256').update(ai.buildSystemInstruction(usaha,products)).digest('hex')
    } : undefined;
    const { message } = req.body;
    const direct = !evaluation && local.answer(message, usaha, products, history);
    let data;
    try {
      data = direct ? { reply: direct, source: 'database' } :
        await ai.generate(message, usaha, products, history, simulation, model);
    } catch (err) {
      const problem = classify(err);
      console.warn('[CHAT]', simulation ? 'simulasi' : 'provider', problem.code);
      return res.status(problem.http).json({
        success: false, code: problem.code, message: problem.message,
        source: simulation ? 'simulation' : 'provider-error',
        ...(evaluation ? {context,attempts:err.attempts || [],tokens:err.tokens || null,model:err.model || model || null} : {}),
        ...(evaluation ? {} : { help: local.fallback(message, usaha, products, history) })
      });
    }
    if (!evaluation) {
      session.history = [...history, { role: 'user', text: message }, { role: 'model', text: data.reply }].slice(-12);
    }
    return res.json({ success: true, data:evaluation ? {...data,context} : data });
  } finally {
    session.busy = false;
  }
}
const chat = (req, res) => respond(req, res, false);
const evaluate = (req, res) => respond(req, res, true);
module.exports = { tampilkanChat, chat, evaluate };
