// requestLogger.js
const requestLogger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const log = `[${new Date().toISOString()}] ${req.method} ${req.path} ${res.statusCode} ${duration}ms req-id:${req.id}`;
    if (res.statusCode >= 500) console.error(log);
    else if (res.statusCode >= 400) console.warn(log);
    else console.log(log);
  });
  next();
};

module.exports = { requestLogger };
