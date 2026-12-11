import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { createSupabaseTokenVerifier } from "./lib/supabaseAuth.js";
import { createAuthMiddleware } from "./middleware/authMiddleware.js";
import { HttpError, notFoundHandler, createErrorHandler } from "./middleware/errorHandler.js";
import { createHealthRouter } from "./routes/health.js";

/**
 * Factory for the SkillSync AI Express application.
 * Accepts optional `verifyAccessToken` override for deterministic testing.
 */
export function createApp({ config, verifyAccessToken, registerTestRoutes } = {}) {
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

  // Rate limiting on API routes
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

  // Body parsing with strict JSON size limit
  app.use(express.json({ limit: config.jsonBodyLimit }));

  // Supabase JWT authentication middleware
  const verifier =
    verifyAccessToken ||
    createSupabaseTokenVerifier({
      supabaseUrl: config.supabaseUrl,
      supabaseAnonKey: config.supabaseAnonKey,
    });
  const requireAuth = createAuthMiddleware(verifier);

  // Routes
  app.use("/api", createHealthRouter({ requireAuth }));

  if (typeof registerTestRoutes === "function") {
    registerTestRoutes(app, { requireAuth });
  }

  // 404 & centralized error handling
  app.use(notFoundHandler);
  app.use(createErrorHandler({ nodeEnv: config.nodeEnv }));

  return app;
}
