import { HttpError } from "./errorHandler.js";

/**
 * Validate req.body against a Zod schema and replace it with the parsed (trimmed/defaulted) value.
 */
export function validateBody(schema) {
  return function validate(req, _res, next) {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));
      const err = new HttpError(400, "Invalid request body", "VALIDATION_ERROR");
      err.details = details;
      return next(err);
    }
    req.body = result.data;
    return next();
  };
}
