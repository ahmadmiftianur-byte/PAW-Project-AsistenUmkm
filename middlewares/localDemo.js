function enabled() {
  return process.env.ENABLE_VULN_DEMO === 'true' && process.env.NODE_ENV !== 'production';
}
function requireLocalDemo(req, res, next) {
  if (!enabled() || !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) {
    return res.status(403).send('Demo rentan hanya tersedia pada server pengujian lokal.');
  }
  next();
}
module.exports = { enabled, requireLocalDemo };
