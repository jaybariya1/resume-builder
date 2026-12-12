import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockGetSession = vi.fn();

vi.mock("../lib/supabaseClient", () => ({
  supabase: {
    auth: {
      getSession: (...args) => mockGetSession(...args),
    },
  },
}));

import { apiDelete, apiGet, apiPatch, apiPost, apiRequest, ApiError } from "../services/apiClient";

const originalFetch = globalThis.fetch;

beforeEach(() => {
  mockGetSession.mockReset();
  localStorage.clear();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("apiClient", () => {
  it("sends Bearer token, JSON Content-Type, and unwraps { success: true, data }", async () => {
    mockGetSession.mockResolvedValueOnce({
      data: { session: { access_token: "jwt-abc-123" } },
      error: null,
    });
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, data: { greeting: "hello" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    globalThis.fetch = fetchMock;

    const result = await apiPost("/api/ai/summary", { role: "Engineer" });

    expect(result).toEqual({ greeting: "hello" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/ai\/summary$/);
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer jwt-abc-123");
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init.body)).toEqual({ role: "Engineer" });
    // Never stores access token separately in localStorage
    expect(localStorage.length).toBe(0);
  });

  it("supports multipart FormData uploads without setting Content-Type manually", async () => {
    mockGetSession.mockResolvedValueOnce({
      data: { session: { access_token: "jwt-upload" } },
      error: null,
    });
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, data: { firstName: "Ada" } }), { status: 200 })
    );
    globalThis.fetch = fetchMock;

    const fd = new FormData();
    fd.append("file", new Blob(["%PDF-1.4"], { type: "application/pdf" }), "resume.pdf");
    fd.append("format", "editor");

    const result = await apiPost("/api/ai/parse-resume", fd);
    expect(result).toEqual({ firstName: "Ada" });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBe("Bearer jwt-upload");
    expect(init.headers["Content-Type"]).toBeUndefined();
    expect(init.headers["content-type"]).toBeUndefined();
    expect(init.body).toBe(fd);
  });

  it("throws 401 ApiError without calling fetch when session is missing", async () => {
    mockGetSession.mockResolvedValueOnce({ data: { session: null }, error: null });
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;

    await expect(apiPost("/api/ai/summary", { role: "Dev" })).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
      code: "AUTH_REQUIRED",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("throws 401 ApiError when Supabase getSession returns an error", async () => {
    mockGetSession.mockResolvedValueOnce({ data: { session: null }, error: new Error("refresh failed") });
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;

    await expect(apiPost("/api/ai/summary", { role: "Dev" })).rejects.toMatchObject({
      status: 401,
      code: "AUTH_SESSION_ERROR",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("maps expired/invalid JWT 401 and backend HTTP errors using error.message and error.code", async () => {
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: "expired-jwt" } },
      error: null,
    });

    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { code: "AUTH_INVALID_TOKEN", message: "Invalid or expired access token" } }),
          { status: 401 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { code: "LINKEDIN_UNAVAILABLE", message: "Please export LinkedIn as PDF." } }),
          { status: 422 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { code: "AI_RATE_LIMIT_EXCEEDED", message: "Too many AI requests." } }),
          { status: 429 }
        )
      );

    await expect(apiPost("/api/ai/summary", { role: "Dev" })).rejects.toMatchObject({
      status: 401,
      code: "AUTH_INVALID_TOKEN",
      message: "Invalid or expired access token",
    });

    await expect(apiPost("/api/ai/parse-linkedin", { linkedinUrl: "https://linkedin.com/in/x" })).rejects.toMatchObject({
      status: 422,
      code: "LINKEDIN_UNAVAILABLE",
      message: "Please export LinkedIn as PDF.",
    });

    await expect(apiPost("/api/ai/summary", { role: "Dev" })).rejects.toMatchObject({
      status: 429,
      code: "AI_RATE_LIMIT_EXCEEDED",
      message: "Too many AI requests.",
    });
  });

  it("handles network failures with NETWORK_ERROR", async () => {
    mockGetSession.mockResolvedValueOnce({
      data: { session: { access_token: "jwt-1" } },
      error: null,
    });
    globalThis.fetch = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await expect(apiRequest("/api/ai/summary", { body: { role: "Dev" } })).rejects.toSatisfy(
      (err) => err instanceof ApiError && err.code === "NETWORK_ERROR" && /unable to reach/i.test(err.message)
    );
  });

  it("handles invalid JSON response bodies cleanly", async () => {
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: "jwt-1" } },
      error: null,
    });

    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response("<html>502 Bad Gateway</html>", { status: 502 }))
      .mockResolvedValueOnce(new Response("not valid json", { status: 200 }));

    await expect(apiPost("/api/ai/summary", { role: "Dev" })).rejects.toMatchObject({
      status: 502,
      code: "API_ERROR",
    });

    await expect(apiPost("/api/ai/summary", { role: "Dev" })).rejects.toMatchObject({
      status: 200,
      code: "INVALID_RESPONSE",
    });
  });

  it("supports apiGet, apiPatch, and apiDelete with Bearer auth and { success, data } unwrapping", async () => {
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: "jwt-crud" } },
      error: null,
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: [{ id: "r1" }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: { id: "r1", title: "Updated" } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: { id: "r1", deleted: true } }), { status: 200 }));
    globalThis.fetch = fetchMock;

    expect(await apiGet("/api/resumes")).toEqual([{ id: "r1" }]);
    expect(await apiPatch("/api/resumes/r1", { title: "Updated" })).toEqual({ id: "r1", title: "Updated" });
    expect(await apiDelete("/api/resumes/r1")).toEqual({ id: "r1", deleted: true });

    expect(fetchMock.mock.calls[0][1].method).toBe("GET");
    expect(fetchMock.mock.calls[0][1].body).toBeUndefined();
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer jwt-crud");

    expect(fetchMock.mock.calls[1][1].method).toBe("PATCH");
    expect(fetchMock.mock.calls[1][1].headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ title: "Updated" });

    expect(fetchMock.mock.calls[2][1].method).toBe("DELETE");
    expect(fetchMock.mock.calls[2][1].body).toBeUndefined();
  });
});
