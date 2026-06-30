const store = new Map();

/**
 * 简单的内存限流中间件
 * @param {object} options
 * @param {number} options.windowMs - 时间窗口（毫秒）
 * @param {number} options.max - 窗口内最大请求数
 * @param {string} options.keyPrefix - 限流 key 前缀
 */
function rateLimit({ windowMs = 60 * 1000, max = 60, keyPrefix = 'rl' } = {}) {
  // 定期清理过期条目
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (now - entry.startTime > windowMs) {
        store.delete(key);
      }
    }
  }, windowMs);

  return (req, res, next) => {
    const key = `${keyPrefix}:${req.ip}`;
    const now = Date.now();

    let entry = store.get(key);
    if (!entry || now - entry.startTime > windowMs) {
      entry = { count: 1, startTime: now };
      store.set(key, entry);
      return next();
    }

    entry.count++;

    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.startTime + windowMs - now) / 1000);
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({
        code: 429,
        message: '请求过于频繁，请稍后再试',
        data: {}
      });
    }

    next();
  };
}

module.exports = { rateLimit };
