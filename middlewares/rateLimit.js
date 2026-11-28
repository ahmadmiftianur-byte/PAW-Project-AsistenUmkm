const buckets = new Map();
module.exports = function rateLimit(req, res, next) {
  const now = Date.now();
  for (const [key, bucket] of buckets) if (bucket.until < now) buckets.delete(key);
  const key = `${req.ip}:${req.path}`;
  const bucket = buckets.get(key) || { count: 0, until: now + 60000 };
  bucket.count += 1;
  buckets.set(key, bucket);
  if (bucket.count > 20) return res.status(429).json({ success: false, message: 'Terlalu banyak permintaan. Coba kembali satu menit lagi.' });
  next();
};
