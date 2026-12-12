import { describe, it, expect, vi } from "vitest";
import { createGeminiClient, extractJson } from "../src/lib/geminiClient.js";

function makeClient(generateContent, opts = {}) {
  return createGeminiClient({
    model: "gemini-test",
    timeoutMs: opts.timeoutMs ?? 1000,
    genAI: { models: { generateContent } },
  });
}

const PROMPT = { systemInstruction: "sys", prompt: "hello" };

describe("extractJson", () => {
  it("parses plain JSON, fenced JSON, and JSON surrounded by prose", () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 });
    expect(extractJson('```json\n{"a":2}\n```')).toEqual({ a: 2 });
    expect(extractJson('Here you go: {"a":3} hope it helps')).toEqual({ a: 3 });
    expect(extractJson('Sure ["x","y"]')).toEqual(["x", "y"]);
  });

  it("throws 502 AI_MALFORMED_RESPONSE on malformed JSON and AI_EMPTY_RESPONSE on empty text", () => {
    expect(() => extractJson("{not json")).toThrowError(expect.objectContaining({ statusCode: 502, code: "AI_MALFORMED_RESPONSE" }));
    expect(() => extractJson("   ")).toThrowError(expect.objectContaining({ statusCode: 502, code: "AI_EMPTY_RESPONSE" }));
  });
});

describe("geminiClient", () => {
  it("sends model, system instruction, prompt, and JSON mime type to Gemini", async () => {
    const generateContent = vi.fn().mockResolvedValue({ text: '{"ok":true}' });
    const client = makeClient(generateContent);

    const result = await client.generateJson(PROMPT);
    expect(result).toEqual({ ok: true });

    const call = generateContent.mock.calls[0][0];
    expect(call.model).toBe("gemini-test");
    expect(call.contents).toBe("hello");
    expect(call.config.systemInstruction).toBe("sys");
    expect(call.config.responseMimeType).toBe("application/json");
    expect(call.config.abortSignal).toBeInstanceOf(AbortSignal);
  });

  it("returns trimmed text for plain generation without forcing JSON mime type", async () => {
    const generateContent = vi.fn().mockResolvedValue({ text: "  some text  " });
    const client = makeClient(generateContent);
    await expect(client.generateText(PROMPT)).resolves.toBe("some text");
    expect(generateContent.mock.calls[0][0].config.responseMimeType).toBeUndefined();
  });

  it("maps empty responses to 502 AI_EMPTY_RESPONSE", async () => {
    const client = makeClient(vi.fn().mockResolvedValue({ text: "" }));
    await expect(client.generateText(PROMPT)).rejects.toMatchObject({ statusCode: 502, code: "AI_EMPTY_RESPONSE" });
    const client2 = makeClient(vi.fn().mockResolvedValue({}));
    await expect(client2.generateJson(PROMPT)).rejects.toMatchObject({ statusCode: 502, code: "AI_EMPTY_RESPONSE" });
  });

  it("maps malformed JSON output to 502 AI_MALFORMED_RESPONSE", async () => {
    const client = makeClient(vi.fn().mockResolvedValue({ text: "definitely not json" }));
    await expect(client.generateJson(PROMPT)).rejects.toMatchObject({ statusCode: 502, code: "AI_MALFORMED_RESPONSE" });
  });

  it("maps timeouts (abort) to 504 AI_TIMEOUT", async () => {
    const generateContent = vi.fn(
      ({ config }) =>
        new Promise((_resolve, reject) => {
          config.abortSignal.addEventListener("abort", () =>
            reject(Object.assign(new Error("The operation was aborted"), { name: "AbortError" }))
          );
        })
    );
    const client = makeClient(generateContent, { timeoutMs: 20 });
    await expect(client.generateText(PROMPT)).rejects.toMatchObject({ statusCode: 504, code: "AI_TIMEOUT" });

    // Even if the SDK rejects with a generic error after our AbortController fired, map to 504 AI_TIMEOUT.
    const genericAfterAbort = vi.fn(
      ({ config }) =>
        new Promise((_resolve, reject) => {
          config.abortSignal.addEventListener("abort", () => reject(new Error("transport closed")));
        })
    );
    const client2 = makeClient(genericAfterAbort, { timeoutMs: 20 });
    await expect(client2.generateText(PROMPT)).rejects.toMatchObject({ statusCode: 504, code: "AI_TIMEOUT" });
  });

  it("maps Gemini API errors without leaking upstream details", async () => {
    const quota = makeClient(vi.fn().mockRejectedValue(Object.assign(new Error("Quota exceeded for key AIza-SECRET"), { status: 429 })));
    await expect(quota.generateText(PROMPT)).rejects.toMatchObject({ statusCode: 503, code: "AI_UPSTREAM_RATE_LIMITED" });

    const rejected = makeClient(vi.fn().mockRejectedValue(Object.assign(new Error("API key not valid"), { status: 403 })));
    const err = await rejected.generateText(PROMPT).catch((e) => e);
    expect(err).toMatchObject({ statusCode: 502, code: "AI_UPSTREAM_REJECTED" });
    expect(err.message).not.toMatch(/api key/i);

    const generic = makeClient(vi.fn().mockRejectedValue(new Error("socket hang up")));
    await expect(generic.generateText(PROMPT)).rejects.toMatchObject({ statusCode: 502, code: "AI_UPSTREAM_ERROR" });
  });
});
