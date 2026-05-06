// cache.js — in-memory cache middleware
const cache = new Map();

const cacheMiddleware = (ttlSeconds = 60) => (req, res, next) => {
  if (req.method !== 'GET') return next();

  const key = req.originalUrl;
  const cached = cache.get(key);

  if (cached && Date.now() - cached.timestamp < ttlSeconds * 1000) {
    res.setHeader('X-Cache', 'HIT');
    return res.json(cached.data);
  }

  res.setHeader('X-Cache', 'MISS');
  const originalJson = res.json.bind(res);
  res.json = (data) => {
    cache.set(key, { data, timestamp: Date.now() });
    // Auto-clean old entries
    if (cache.size > 100) {
      const oldest = [...cache.entries()].sort((a, b) => a[1].timestamp - b[1].timestamp)[0];
      cache.delete(oldest[0]);
    }
    return originalJson(data);
  };
  next();
};

module.exports = { cacheMiddleware };
