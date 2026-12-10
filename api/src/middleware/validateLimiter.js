import { rateLimit } from "express-rate-limit";

const blockedIps = new Map();

const minuteInMilliseconds = 60 * 1000;
const blockDuration = 5 * minuteInMilliseconds;

export function rateLimiter(req, res, next) {
  const ip = req.ip;
  const blockedUntil = blockedIps.get(ip);

  if (blockedUntil) {
    if (blockedUntil > Date.now()) {
      const retryAfterSeconds = Math.ceil((blockedUntil - Date.now()) / 1000);
      res.set("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        message: "Demasiadas solicitudes. Tu IP está bloqueada temporalmente.",
      });
    }

    blockedIps.delete(ip);
  }

  return limiter(req, res, next);
}

const limiter = rateLimit({
  windowMs: minuteInMilliseconds,
  limit: 1000,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res) => {
    blockedIps.set(req.ip, Date.now() + blockDuration);
    res.set("Retry-After", String(blockDuration / 1000));
    return res.status(429).json({
      message: "Superaste el límite de solicitudes. Tu IP fue bloqueada por 5 minutos.",
    });
  },
});

export default rateLimiter;