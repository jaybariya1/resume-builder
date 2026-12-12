import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { createSupabaseTokenVerifier } from "./lib/supabaseAuth.js";
import { createSupabaseUserClientFactory } from "./lib/supabaseUserClient.js";
import { createAuthMiddleware } from "./middleware/authMiddleware.js";
import { HttpError, notFoundHandler, createErrorHandler } from "./middleware/errorHandler.js";
import { createHealthRouter } from "./routes/health.js";
import { createGeminiClient } from "./lib/geminiClient.js";
import { createAiRateLimiter } from "./middleware/aiRateLimit.js";
import { createAiRouter } from "./routes/ai.js";
import { createResumesRouter } from "./routes/resumes.js";
import { createSkillGapRouter } from "./routes/skillGap.js";

/**
 * Factory for the SkillSync AI Express application.
 * Accepts optional overrides for deterministic testing.
 */
export function createApp({
  config,
  verifyAccessToken,
  createUserClient,
  geminiClient,
  linkedinFetcher,
  registerTestRoutes,
} = {}) {
  if (!config) {
    throw new Error("createApp requires a validated config object");
  }

  const app = express();
  app.disable("x-powered-by");

  // Security headers
  app.use(helmet());

  // Strict CORS allowlist
  const allowedOrigins = new Set(config.corsOrigins || []);
  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser / same-origin requests without an Origin header (e.g. health probes, curl)
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        return callback(new HttpError(403, `Origin not allowed by CORS: ${origin}`, "CORS_FORBIDDEN"));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );

  // General rate limiting on API routes
  const apiLimiter = rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: "RATE_LIMIT_EXCEEDED",
        message: "Too many requests, please try again later.",
      },
    },
  });
  app.use("/api", apiLimiter);

  // Supabase JWT authentication middleware & per-request user-scoped Supabase client factory
  const verifier =
    verifyAccessToken ||
    createSupabaseTokenVerifier({
      supabaseUrl: config.supabaseUrl,
      supabaseAnonKey: config.supabaseAnonKey,
    });
  const requireAuth = createAuthMiddleware(verifier);

  const userClientFactory =
    createUserClient ||
    createSupabaseUserClientFactory({
      supabaseUrl: config.supabaseUrl,
      supabaseAnonKey: config.supabaseAnonKey,
    });

  // Resume CRUD routes MUST mount BEFORE the global 1 MB JSON parser so base64 profile photos
  // (up to 4 MB JSON) are accepted; requireAuth runs BEFORE body parsing to block unauthenticated uploads.
  app.use(
    "/api/resumes",
    requireAuth,
    express.json({ limit: config.resumeJsonBodyLimit }),
    createResumesRouter({ createUserClient: userClientFactory })
  );

  // Global JSON body parser with strict 1 MB limit for all other routes
  app.use(express.json({ limit: config.jsonBodyLimit }));

  // Health & auth check routes
  app.use("/api", createHealthRouter({ requireAuth }));

  // AI & Skill Gap routes (Gemini credentials stay server-side only)
  const gemini =
    geminiClient ||
    createGeminiClient({ apiKey: config.geminiApiKey, model: config.geminiModel });
  const aiRateLimiter = createAiRateLimiter(config);
  app.use("/api/ai", createAiRouter({ requireAuth, aiRateLimiter, gemini, linkedinFetcher }));
  app.use(
    "/api/skill-gap",
    createSkillGapRouter({
      requireAuth,
      aiRateLimiter,
      gemini,
      createUserClient: userClientFactory,
    })
  );

  if (typeof registerTestRoutes === "function") {
    registerTestRoutes(app, { requireAuth });
  }

  // 404 & centralized error handling
  app.use(notFoundHandler);
  app.use(createErrorHandler({ nodeEnv: config.nodeEnv }));

  return app;
}
