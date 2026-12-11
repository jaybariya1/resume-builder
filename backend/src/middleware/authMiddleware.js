import { HttpError } from "./errorHandler.js";

/**
 * Express middleware that verifies Supabase JWT access tokens from
 * `Authorization: Bearer <token>` and attaches the verified user to `req.user`.
 */
export function createAuthMiddleware(verifyAccessToken) {
  if (typeof verifyAccessToken !== "function") {
    throw new Error("createAuthMiddleware requires a verifyAccessToken function");
  }

  return async function requireAuth(req, _res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || typeof authHeader !== "string") {
      return next(new HttpError(401, "Missing Authorization header", "AUTH_MISSING_HEADER"));
    }

    const parts = authHeader.trim().split(/\s+/);
    if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer" || !parts[1]) {
      return next(new HttpError(401, "Malformed Authorization header. Expected: Bearer <token>", "AUTH_MALFORMED_HEADER"));
    }

    const token = parts[1];

    try {
      const { user, error } = await verifyAccessToken(token);
      if (error || !user) {
        return next(new HttpError(401, "Invalid or expired access token", "AUTH_INVALID_TOKEN"));
      }

      req.user = user;
      req.accessToken = token;
      return next();
    } catch {
      return next(new HttpError(401, "Authentication verification failed", "AUTH_VERIFICATION_FAILED"));
    }
  };
}
