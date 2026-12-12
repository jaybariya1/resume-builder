import { describe, it, expect, vi } from "vitest";
import {
  extractTextFromPdfBuffer,
  hasPdfMagicBytes,
  MAX_PDF_BYTES,
  MAX_CONCURRENT_PDF_PARSES,
} from "../src/services/pdfParser.js";
import { buildRealPdf } from "./helpers/pdfBuilder.js";

describe("pdfParser — real PDF buffers", () => {
  it("extracts text from a real single-page PDF", async () => {
    const pdf = buildRealPdf(["Jane Doe Senior Software Engineer React Node.js"]);
    const result = await extractTextFromPdfBuffer(Buffer.from(pdf));
    expect(result.text).toContain("Jane Doe Senior Software Engineer");
    expect(result.pages).toBe(1);
    expect(result.truncated).toBe(false);
  });

  it("extracts text from a multi-page and compressed (FlateDecode) PDF", async () => {
    const pdf = buildRealPdf(["Page one skills JavaScript", "Page two education B.Sc", "Page three projects"], {
      compress: true,
    });
    const result = await extractTextFromPdfBuffer(pdf);
    expect(result.pages).toBe(3);
    expect(result.text).toContain("Page one skills JavaScript");
    expect(result.text).toContain("Page two education B.Sc");
    expect(result.text).toContain("Page three projects");
  });

  it("detects PDF magic bytes within the first 1024 bytes only", () => {
    expect(hasPdfMagicBytes(new TextEncoder().encode("%PDF-1.7\n..."))).toBe(true);
    const padded = new Uint8Array(1100);
    padded.set(new TextEncoder().encode("%PDF-1.4"), 1050);
    expect(hasPdfMagicBytes(padded)).toBe(false);
    expect(hasPdfMagicBytes(new TextEncoder().encode("hello world"))).toBe(false);
  });

  it("rejects missing and empty buffers with 400", async () => {
    await expect(extractTextFromPdfBuffer(undefined)).rejects.toMatchObject({ statusCode: 400, code: "PDF_MISSING" });
    await expect(extractTextFromPdfBuffer(Buffer.alloc(0))).rejects.toMatchObject({ statusCode: 400, code: "PDF_EMPTY" });
  });

  it("rejects buffers larger than 10 MB with 413", async () => {
    const oversized = Buffer.alloc(MAX_PDF_BYTES + 1, 0x20);
    await expect(extractTextFromPdfBuffer(oversized)).rejects.toMatchObject({
      statusCode: 413,
      code: "PDF_TOO_LARGE",
    });
  });

  it("rejects non-PDF content (bad magic bytes) with 415", async () => {
    await expect(extractTextFromPdfBuffer(Buffer.from("just a plain text file, not a pdf"))).rejects.toMatchObject({
      statusCode: 415,
      code: "PDF_INVALID",
    });
  });

  it("rejects corrupted PDFs that have a header but no valid structure", async () => {
    const broken = Buffer.from("%PDF-1.4\nthis is garbage without objects or xref\n%%EOF");
    await expect(extractTextFromPdfBuffer(broken)).rejects.toMatchObject({
      statusCode: 422,
      code: "PDF_CORRUPTED",
    });
  });

  it("rejects password-protected PDFs with a clear error", async () => {
    const encrypted = buildRealPdf(["Secret resume"], { encrypted: true });
    await expect(extractTextFromPdfBuffer(encrypted)).rejects.toMatchObject({
      statusCode: 422,
      code: "PDF_PASSWORD_PROTECTED",
    });
  });

  it("returns a clear error for PDFs without extractable text (blank / scanned)", async () => {
    const blank = buildRealPdf([""]);
    await expect(extractTextFromPdfBuffer(blank)).rejects.toMatchObject({
      statusCode: 422,
      code: "PDF_NO_TEXT",
    });
  });

  it("does not mutate or retain the caller's buffer", async () => {
    const original = Buffer.from(buildRealPdf(["Immutable input text"]));
    const snapshot = Buffer.from(original);
    await extractTextFromPdfBuffer(original);
    expect(original.equals(snapshot)).toBe(true);
  });

  it("aborts cleanly on timeout, calls destroy() and page.cleanup(), and releases concurrency slots", async () => {
    const pdfBytes = Buffer.from(buildRealPdf(["Timeout test page one"]));
    const destroy = vi.fn().mockResolvedValue(undefined);
    const pageCleanup = vi.fn();

    const slowLoader = async () => ({
      VerbosityLevel: { ERRORS: 0 },
      getDocument: () => ({
        promise: Promise.resolve({
          numPages: 2,
          destroy,
          getPage: async () => ({
            getTextContent: () => new Promise((resolve) => setTimeout(() => resolve({ items: [{ str: "late" }] }), 200)),
            cleanup: pageCleanup,
          }),
        }),
        destroy,
      }),
    });

    await expect(
      extractTextFromPdfBuffer(pdfBytes, { timeoutMs: 25, pdfjsLoader: slowLoader })
    ).rejects.toMatchObject({
      statusCode: 422,
      code: "PDF_TIMEOUT",
    });

    expect(destroy).toHaveBeenCalledTimes(1);

    // Wait for the abandoned slow page promise to settle and confirm page.cleanup() still ran.
    await new Promise((r) => setTimeout(r, 230));
    expect(pageCleanup).toHaveBeenCalledTimes(1);

    // Subsequent real parse must succeed cleanly (concurrency slot released).
    const ok = await extractTextFromPdfBuffer(pdfBytes);
    expect(ok.text).toContain("Timeout test page one");
  });

  it("rejects excess concurrent PDF parses with 503 PDF_BUSY to bound memory", async () => {
    const pdfBytes = Buffer.from(buildRealPdf(["Concurrency test"]));
    const releases = [];

    const blockingLoader = async () => ({
      VerbosityLevel: { ERRORS: 0 },
      getDocument: () => ({
        promise: new Promise((resolve) => {
          releases.push(() =>
            resolve({
              numPages: 1,
              destroy: vi.fn().mockResolvedValue(undefined),
              getPage: async () => ({
                getTextContent: async () => ({ items: [{ str: "done" }] }),
                cleanup: vi.fn(),
              }),
            })
          );
        }),
        destroy: vi.fn().mockResolvedValue(undefined),
      }),
    });

    const inflight = Array.from({ length: MAX_CONCURRENT_PDF_PARSES }, () =>
      extractTextFromPdfBuffer(pdfBytes, { pdfjsLoader: blockingLoader })
    );

    // Next concurrent call must be rejected with 503 PDF_BUSY.
    await expect(extractTextFromPdfBuffer(pdfBytes, { pdfjsLoader: blockingLoader })).rejects.toMatchObject({
      statusCode: 503,
      code: "PDF_BUSY",
    });

    // Release all in-flight parses and verify they complete cleanly.
    releases.forEach((fn) => fn());
    const results = await Promise.all(inflight);
    expect(results).toHaveLength(MAX_CONCURRENT_PDF_PARSES);
    expect(results.every((r) => r.text === "done")).toBe(true);
  });
});
