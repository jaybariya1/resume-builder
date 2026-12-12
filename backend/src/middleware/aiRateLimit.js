import { rateLimit, ipKeyGenerator } from "express-rate-limit";

/**
 * Dedicated, stricter rate limiter for AI & Skill Gap endpoints.
 * Runs after authentication so quotas are tracked per user (falls back to IP).
 */
export function createAiRateLimiter(config) {
  return rateLimit({
    windowMs: config.aiRateLimitWindowMs,
    limit: config.aiRateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => (req.user?.id ? `user:${req.user.id}` : ipKeyGenerator(req.ip || "")),
    message: {
      error: {
        code: "AI_RATE_LIMIT_EXCEEDED",
        message: "AI request limit reached. Please wait a few minutes and try again.",
      },
    },
  });
}
