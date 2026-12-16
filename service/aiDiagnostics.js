// Credentials are passed only in a request header, never in URLs or returned errors.
async function models() {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw Object.assign(new Error('Konfigurasi kosong'), {code:'KEY_MISSING'});
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', {
    headers:{'x-goog-api-key':key},signal:AbortSignal.timeout(8000)
  });
  if (!response.ok) throw Object.assign(new Error('Diagnosis provider gagal'), {status:response.status});
  const body = await response.json();
  const supported = (body.models || [])
    .filter(m=>m.supportedGenerationMethods?.includes('generateContent'))
    .map(m=>String(m.name).replace(/^models\//,''))
    .filter(name=>/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,100}$/.test(name));
  return {provider:'Google Gemini',models:supported,
    configured:process.env.GEMINI_MODEL || 'gemini-3.8-flash',
    fallback:process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.6-flash',
    truncated:Boolean(body.nextPageToken)};
}
module.exports={models};
