const { GoogleGenerativeAI } = require('@google/generative-ai');

function getModelForName(systemInstruction, model, key = process.env.GEMINI_API_KEY) {
  if (!key?.trim()) {
    throw Object.assign(new Error('Konfigurasi Gemini kosong.'), { code: 'KEY_MISSING' });
  }
  return new GoogleGenerativeAI(key.trim()).getGenerativeModel(
    { model, systemInstruction }, { timeout: 15000 }
  );
}

function getModel(systemInstruction) {
  return getModelForName(systemInstruction, process.env.GEMINI_MODEL || 'gemini-3.8-flash');
}
module.exports = { getModel, getModelForName };
