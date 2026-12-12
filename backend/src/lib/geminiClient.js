import { GoogleGenAI } from "@google/genai";
import { HttpError } from "../middleware/errorHandler.js";

export const DEFAULT_GEMINI_TIMEOUT_MS = 30_000;

/**
 * Strip markdown fences and extract the first JSON object/array from model text.
 */
export function extractJson(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) {
    throw new HttpError(502, "AI returned an empty response", "AI_EMPTY_RESPONSE");
  }

  let text = rawText.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();

  try {
    return JSON.parse(text);
  } catch {
    // Fall through to best-effort extraction
  }

  const firstObj = text.indexOf("{");
  const lastObj = text.lastIndexOf("}");
  const firstArr = text.indexOf("[");
  const lastArr = text.lastIndexOf("]");

  const candidates = [];
  if (firstObj !== -1 && lastObj > firstObj) candidates.push(text.slice(firstObj, lastObj + 1));
  if (firstArr !== -1 && lastArr > firstArr) candidates.push(text.slice(firstArr, lastArr + 1));

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      // try next
    }
  }

  throw new HttpError(502, "AI returned malformed JSON", "AI_MALFORMED_RESPONSE");
}

function mapGeminiError(err) {
  if (err instanceof HttpError) return err;

  if (err?.name === "AbortError" || err?.code === "ETIMEDOUT" || /timed? ?out/i.test(err?.message || "")) {
    return new HttpError(504, "AI request timed out. Please try again.", "AI_TIMEOUT");
  }

  const status = Number(err?.status ?? err?.code);
  if (status === 429) {
    return new HttpError(503, "AI service is busy. Please try again shortly.", "AI_UPSTREAM_RATE_LIMITED");
  }
  if (status === 400 || status === 401 || status === 403) {
    return new HttpError(502, "AI service rejected the request.", "AI_UPSTREAM_REJECTED");
  }

  return new HttpError(502, "AI service is temporarily unavailable.", "AI_UPSTREAM_ERROR");
}

/**
 * Creates a backend-only Gemini client. The API key never leaves the server.
 */
export function createGeminiClient({ apiKey, model, timeoutMs = DEFAULT_GEMINI_TIMEOUT_MS, genAI } = {}) {
  const ai = genAI || new GoogleGenAI({ apiKey });

  async function run({ systemInstruction, prompt, json = false }) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          temperature: json ? 0.2 : 0.6,
          ...(json ? { responseMimeType: "application/json" } : {}),
          abortSignal: controller.signal,
        },
      });

      const text = typeof response?.text === "string" ? response.text : "";
      if (!text.trim()) {
        throw new HttpError(502, "AI returned an empty response", "AI_EMPTY_RESPONSE");
      }
      return text.trim();
    } catch (err) {
      if (controller.signal.aborted) {
        throw new HttpError(504, "AI request timed out. Please try again.", "AI_TIMEOUT");
      }
      throw mapGeminiError(err);
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    /** Generate plain text / HTML text. */
    async generateText(args) {
      return run({ ...args, json: false });
    },

    /** Generate and parse a JSON value from the model. */
    async generateJson(args) {
      const text = await run({ ...args, json: true });
      return extractJson(text);
    },
  };
}
