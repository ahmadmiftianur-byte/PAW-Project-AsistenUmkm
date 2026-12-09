function notFound(req, res, next) {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan.' });
  }
  return res.status(404).render('404', { appName: 'SahabatUMKM' });
}

function errorHandler(err, req, res, next) {
  console.error('[ERROR]', err.status || 500);
  if (err.code === '23505') return res.status(409).json({ success: false, message: 'Slot sudah dipakai reservasi aktif.' });
  const status = err.status || 500;
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(status).json({ success: false, message: status >= 500 ? 'Terjadi kesalahan pada server.' : 'Permintaan tidak dapat diproses.' });
  }
  return res.status(status).send(status >= 500 ? 'Terjadi kesalahan pada server.' : 'Permintaan tidak dapat diproses.');
}

module.exports = { notFound, errorHandler };