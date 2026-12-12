export class HttpError extends Error {
  constructor(statusCode, message, code = "HTTP_ERROR") {
    super(message);
    this.name = "HttpError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function notFoundHandler(req, _res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`, "NOT_FOUND"));
}

export function createErrorHandler({ nodeEnv = "development" } = {}) {
  return function errorHandler(err, _req, res, _next) {
    // Handle malformed JSON from express.json()
    if (err?.type === "entity.parse.failed" || (err instanceof SyntaxError && err.status === 400)) {
      return res.status(400).json({
        error: {
          code: "INVALID_JSON",
          message: "Request body contains malformed JSON",
        },
      });
    }

    // Handle payload exceeding JSON size limit
    if (err?.type === "entity.too.large" || err?.status === 413) {
      return res.status(413).json({
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "Request payload exceeds the allowed size limit",
        },
      });
    }

    const statusCode =
      Number.isInteger(err?.statusCode) && err.statusCode >= 400 && err.statusCode < 600
        ? err.statusCode
        : Number.isInteger(err?.status) && err.status >= 400 && err.status < 600
          ? err.status
          : 500;

    const isServerError = statusCode >= 500;
    const message =
      isServerError && nodeEnv === "production"
        ? "Internal server error"
        : err?.message || "Internal server error";

    const code = err?.code || (isServerError ? "INTERNAL_SERVER_ERROR" : "REQUEST_ERROR");

    return res.status(statusCode).json({
      error: {
        code,
        message,
        ...(Array.isArray(err?.details) ? { details: err.details } : {}),
      },
    });
  };
}
