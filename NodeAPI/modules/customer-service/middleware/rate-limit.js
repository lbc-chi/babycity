const redis = require('../../../services/redisService');

const rateLimitMap = {
  global: { windowMs: 60 * 1000, max: 120 },
  userSendMessage: { windowMs: 5 * 1000, max: 3 },
  userSubmitTicket: { windowMs: 60 * 1000, max: 5 },
  userSubmitRating: { windowMs: 300 * 1000, max: 3 },
  adminApi: { windowMs: 60 * 1000, max: 300 }
};

function rateLimit(key = 'global') {
  return async (req, res, next) => {
    const config = rateLimitMap[key] || rateLimitMap.global;

    const identifier = req.user?.id || req.ip || 'anonymous';
    const redisKey = `rate_limit:${key}:${identifier}`;

    try {
      const count = await redis.incr(redisKey);

      if (count === 1) {
        await redis.expire(redisKey, Math.ceil(config.windowMs / 1000));
      }

      if (count > config.max) {
        return res.status(429).json({
          code: 429,
          message: `操作过于频繁，请${Math.ceil(config.windowMs / 1000)}秒后重试`
        });
      }

      next();
    } catch (error) {
      console.error('Rate limit error:', error);
      next();
    }
  };
}

module.exports = { rateLimit };
