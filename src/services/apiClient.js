import { supabase } from "../lib/supabaseClient";

const DEFAULT_API_BASE_URL = "http://localhost:4000";

export class ApiError extends Error {
  constructor(message, { status = 0, code = "API_ERROR", details } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    if (details !== undefined) this.details = details;
  }
}

export function getApiBaseUrl() {
  const configured = import.meta.env.VITE_API_BASE_URL;
  const base = typeof configured === "string" && configured.trim() ? configured.trim() : DEFAULT_API_BASE_URL;
  return base.replace(/\/+$/, "");
}

async function getAccessToken() {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new ApiError("Your session has expired. Please sign in again.", {
      status: 401,
      code: "AUTH_SESSION_ERROR",
    });
  }
  const token = data?.session?.access_token;
  if (!token) {
    throw new ApiError("Please sign in to continue.", {
      status: 401,
      code: "AUTH_REQUIRED",
    });
  }
  return token;
}

function extractErrorInfo(payload, status) {
  if (payload && typeof payload === "object") {
    if (payload.error && typeof payload.error === "object") {
      return {
        message: payload.error.message || `Request failed (${status})`,
        code: payload.error.code || "API_ERROR",
        details: payload.error.details,
      };
    }
    if (typeof payload.error === "string" && payload.error.trim()) {
      return { message: payload.error.trim(), code: "API_ERROR" };
    }
    if (typeof payload.message === "string" && payload.message.trim()) {
      return { message: payload.message.trim(), code: "API_ERROR" };
    }
  }
  if (status === 401) {
    return {
      message: "Your session has expired. Please sign in again.",
      code: "AUTH_EXPIRED",
    };
  }
  return {
    message: `Request failed with status ${status}. Please try again.`,
    code: "API_ERROR",
  };
}

/**
 * Authenticated request helper for the Express API backend.
 * Retrieves the active Supabase session JWT per request, supports JSON and
 * FormData bodies, unwraps `{ success: true, data }` envelopes, and throws
 * `ApiError` on authentication, network, HTTP, or malformed-JSON failures.
 */
export async function apiRequest(path, { method = "POST", body, headers = {}, signal } = {}) {
  const token = await getAccessToken();
  const url = `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const requestHeaders = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
    ...headers,
  };

  let requestBody;
  if (body !== undefined) {
    if (isFormData) {
      // Never set Content-Type manually for FormData so the browser sets the multipart boundary.
      delete requestHeaders["Content-Type"];
      delete requestHeaders["content-type"];
      requestBody = body;
    } else {
      requestHeaders["Content-Type"] = "application/json";
      requestBody = JSON.stringify(body);
    }
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: requestBody,
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new ApiError("Request was cancelled.", { status: 0, code: "REQUEST_ABORTED" });
    }
    throw new ApiError("Unable to reach the server. Please check your connection and try again.", {
      status: 0,
      code: "NETWORK_ERROR",
    });
  }

  let rawText = "";
  try {
    rawText = await response.text();
  } catch {
    throw new ApiError("Failed to read server response.", {
      status: response.status,
      code: "INVALID_RESPONSE",
    });
  }

  let payload = null;
  if (rawText) {
    try {
      payload = JSON.parse(rawText);
    } catch {
      if (!response.ok) {
        const info = extractErrorInfo(null, response.status);
        throw new ApiError(info.message, { status: response.status, code: info.code });
      }
      throw new ApiError("Received an invalid response from the server.", {
        status: response.status,
        code: "INVALID_RESPONSE",
      });
    }
  }

  if (!response.ok) {
    const info = extractErrorInfo(payload, response.status);
    throw new ApiError(info.message, {
      status: response.status,
      code: info.code,
      details: info.details,
    });
  }

  if (payload && typeof payload === "object" && "success" in payload) {
    if (!payload.success) {
      const info = extractErrorInfo(payload, response.status);
      throw new ApiError(info.message, {
        status: response.status,
        code: info.code,
        details: info.details,
      });
    }
    return payload.data;
  }

  if (payload === null) {
    throw new ApiError("Received an empty response from the server.", {
      status: response.status,
      code: "INVALID_RESPONSE",
    });
  }

  return payload;
}

export function apiGet(path, options = {}) {
  return apiRequest(path, { ...options, method: "GET" });
}

export function apiPost(path, body, options = {}) {
  return apiRequest(path, { ...options, method: "POST", body });
}

export function apiPatch(path, body, options = {}) {
  return apiRequest(path, { ...options, method: "PATCH", body });
}

export function apiDelete(path, options = {}) {
  return apiRequest(path, { ...options, method: "DELETE" });
}
