const { randomBytes } = require('node:crypto');
const sessions = new Map();
const lifetime = 2 * 60 * 60 * 1000;

function newSession(res) {
  const token = randomBytes(32).toString('hex');
  const session = { expires: Date.now() + lifetime, history: [] };
  sessions.set(token, session);
  res.cookie('sahabat_session', token, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', maxAge: lifetime });
  return { token, session };
}

function sessionMiddleware(req, res, next) {
  for (const [key, value] of sessions) {
    if (value.expires < Date.now()) sessions.delete(key);
  }
  const token = /(?:^|;\s*)sahabat_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
  req.session = sessions.get(token) || {};
  req.renewSession = () => {
    sessions.delete(token);
    const fresh = newSession(res);
    req.session = fresh.session;
    return fresh.session;
  };
  req.destroySession = () => { sessions.delete(token); res.clearCookie('sahabat_session'); };
  res.locals.currentPath = req.path;
  res.set('Cache-Control', 'private, no-store');
  res.locals.isOwner = Boolean(req.session.owner);
  next();
}

function requireOwner(req, res, next) {
  if (req.session.owner) return next();
  if (req.path.startsWith('/api/') || req.baseUrl.startsWith('/api/')) {
    return res.status(401).json({ success: false, message: 'Silakan login sebagai pemilik.' });
  }
  return res.redirect('/login');
}

function requireJson(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (!req.is('application/json')) return res.status(415).json({ success: false, message: 'Gunakan JSON untuk mengirim data.' });
  next();
}

module.exports = { sessionMiddleware, requireOwner, requireJson };
