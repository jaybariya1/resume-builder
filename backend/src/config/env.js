import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ORIGIN: z
    .string()
    .trim()
    .min(1, "CORS_ORIGIN must specify at least one allowed origin")
    .default("http://localhost:5173,http://localhost:4173"),
  SUPABASE_URL: z.string().trim().url("SUPABASE_URL must be a valid URL"),
  SUPABASE_ANON_KEY: z.string().trim().min(1, "SUPABASE_ANON_KEY is required"),
  GEMINI_API_KEY: z.string().trim().min(1, "GEMINI_API_KEY is required"),
  GEMINI_MODEL: z.string().trim().min(1).default("gemini-2.5-flash"),
  JSON_BODY_LIMIT: z.string().trim().min(1).default("1mb"),
  RESUME_JSON_BODY_LIMIT: z.string().trim().min(1).default("4mb"),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  AI_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  AI_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(30),
});

export function parseCorsOrigins(raw) {
  return String(raw || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/**
 * Validate and normalize environment variables.
 * Throws an Error listing all invalid/missing keys if validation fails.
 */
export function loadEnv(source = process.env) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid backend environment configuration: ${details}`);
  }

  const parsed = result.data;
  const corsOrigins = parseCorsOrigins(parsed.CORS_ORIGIN);
  if (corsOrigins.length === 0) {
    throw new Error("Invalid backend environment configuration: CORS_ORIGIN must contain at least one origin");
  }

  return {
    nodeEnv: parsed.NODE_ENV,
    port: parsed.PORT,
    corsOrigins,
    supabaseUrl: parsed.SUPABASE_URL,
    supabaseAnonKey: parsed.SUPABASE_ANON_KEY,
    geminiApiKey: parsed.GEMINI_API_KEY,
    geminiModel: parsed.GEMINI_MODEL,
    jsonBodyLimit: parsed.JSON_BODY_LIMIT,
    resumeJsonBodyLimit: parsed.RESUME_JSON_BODY_LIMIT,
    rateLimitWindowMs: parsed.RATE_LIMIT_WINDOW_MS,
    rateLimitMax: parsed.RATE_LIMIT_MAX,
    aiRateLimitWindowMs: parsed.AI_RATE_LIMIT_WINDOW_MS,
    aiRateLimitMax: parsed.AI_RATE_LIMIT_MAX,
  };
}
