import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import { loadEnv } from "../src/config/env.js";
import { createApp } from "../src/app.js";

const BASE_CONFIG = loadEnv({
  NODE_ENV: "test",
  PORT: "4000",
  CORS_ORIGIN: "http://localhost:5173,http://localhost:4173",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_ANON_KEY: "test-anon-key",
  GEMINI_API_KEY: "test-gemini-key",
  GEMINI_MODEL: "gemini-2.5-flash",
  JSON_BODY_LIMIT: "1kb",
  RATE_LIMIT_WINDOW_MS: "60000",
  RATE_LIMIT_MAX: "50",
  AI_RATE_LIMIT_WINDOW_MS: "60000",
  AI_RATE_LIMIT_MAX: "10",
});

describe("Environment validation (loadEnv)", () => {
  it("validates and normalizes valid environment configuration", () => {
    expect(BASE_CONFIG.port).toBe(4000);
    expect(BASE_CONFIG.corsOrigins).toEqual(["http://localhost:5173", "http://localhost:4173"]);
    expect(BASE_CONFIG.supabaseUrl).toBe("https://example.supabase.co");
    expect(BASE_CONFIG.supabaseAnonKey).toBe("test-anon-key");
  });

  it("throws a descriptive error when required Supabase env vars are missing or invalid", () => {
    expect(() => loadEnv({ SUPABASE_URL: "not-a-url", SUPABASE_ANON_KEY: "" })).toThrow(
      /Invalid backend environment configuration/
    );
  });
});

describe("Health check & security headers", () => {
  it("GET /api/health returns 200 ok with Helmet headers and without x-powered-by", async () => {
    const app = createApp({
      config: BASE_CONFIG,
      verifyAccessToken: vi.fn(),
    });

    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.service).toBe("skillsync-ai-backend");
    expect(typeof res.body.timestamp).toBe("string");
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });
});

describe("Supabase JWT authentication middleware", () => {
  it("attaches verified req.user and returns 200 on valid Bearer token", async () => {
    const verifyAccessToken = vi.fn().mockResolvedValue({
      user: { id: "user-123", email: "ada@example.com", role: "authenticated" },
      error: null,
    });
    const app = createApp({ config: BASE_CONFIG, verifyAccessToken });

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer valid-jwt-token");

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: "user-123",
      email: "ada@example.com",
      role: "authenticated",
    });
    expect(verifyAccessToken).toHaveBeenCalledWith("valid-jwt-token");
  });

  it("returns 401 when Authorization header is missing", async () => {
    const verifyAccessToken = vi.fn();
    const app = createApp({ config: BASE_CONFIG, verifyAccessToken });

    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("AUTH_MISSING_HEADER");
    expect(verifyAccessToken).not.toHaveBeenCalled();
  });

  it("returns 401 when Authorization header is malformed", async () => {
    const verifyAccessToken = vi.fn();
    const app = createApp({ config: BASE_CONFIG, verifyAccessToken });

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Basic abc123");

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("AUTH_MALFORMED_HEADER");
    expect(verifyAccessToken).not.toHaveBeenCalled();
  });

  it("returns 401 when token is invalid or expired", async () => {
    const verifyAccessToken = vi.fn().mockResolvedValue({
      user: null,
      error: "JWT expired",
    });
    const app = createApp({ config: BASE_CONFIG, verifyAccessToken });

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer expired-token");

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("AUTH_INVALID_TOKEN");
  });

  it("returns 401 when token verifier throws unexpectedly", async () => {
    const verifyAccessToken = vi.fn().mockRejectedValue(new Error("Network error"));
    const app = createApp({ config: BASE_CONFIG, verifyAccessToken });

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer boom-token");

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("AUTH_VERIFICATION_FAILED");
  });
});

describe("CORS allowlisting", () => {
  it("allows requests from configured origins", async () => {
    const app = createApp({ config: BASE_CONFIG, verifyAccessToken: vi.fn() });

    const res = await request(app)
      .get("/api/health")
      .set("Origin", "http://localhost:5173");

    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
  });

  it("rejects requests from disallowed origins with 403 CORS_FORBIDDEN", async () => {
    const app = createApp({ config: BASE_CONFIG, verifyAccessToken: vi.fn() });

    const res = await request(app)
      .get("/api/health")
      .set("Origin", "https://evil.example.com");

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("CORS_FORBIDDEN");
  });
});

describe("Centralized error handling, JSON limits, and rate limiting", () => {
  it("returns 404 JSON for unknown routes", async () => {
    const app = createApp({ config: BASE_CONFIG, verifyAccessToken: vi.fn() });

    const res = await request(app).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("returns 400 INVALID_JSON on malformed JSON payloads", async () => {
    const app = createApp({
      config: BASE_CONFIG,
      verifyAccessToken: vi.fn(),
      registerTestRoutes(a) {
        a.post("/api/echo", (req, res) => res.json(req.body));
      },
    });

    const res = await request(app)
      .post("/api/echo")
      .set("Content-Type", "application/json")
      .send('{"broken": }');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_JSON");
  });

  it("returns 413 PAYLOAD_TOO_LARGE when body exceeds JSON_BODY_LIMIT", async () => {
    const app = createApp({
      config: BASE_CONFIG,
      verifyAccessToken: vi.fn(),
      registerTestRoutes(a) {
        a.post("/api/echo", (req, res) => res.json(req.body));
      },
    });

    const res = await request(app)
      .post("/api/echo")
      .send({ data: "x".repeat(2048) });

    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("hides internal error messages in production mode", async () => {
    const prodConfig = { ...BASE_CONFIG, nodeEnv: "production" };
    const app = createApp({
      config: prodConfig,
      verifyAccessToken: vi.fn(),
      registerTestRoutes(a) {
        a.get("/api/crash", () => {
          throw new Error("Sensitive database connection string");
        });
      },
    });

    const res = await request(app).get("/api/crash");
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe("INTERNAL_SERVER_ERROR");
    expect(res.body.error.message).toBe("Internal server error");
  });

  it("enforces rate limiting and returns 429 when limit is exceeded", async () => {
    const tightConfig = { ...BASE_CONFIG, rateLimitMax: 2 };
    const app = createApp({ config: tightConfig, verifyAccessToken: vi.fn() });

    expect((await request(app).get("/api/health")).status).toBe(200);
    expect((await request(app).get("/api/health")).status).toBe(200);
    const third = await request(app).get("/api/health");
    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe("RATE_LIMIT_EXCEEDED");
  });
});
