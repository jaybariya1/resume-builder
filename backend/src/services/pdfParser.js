import { HttpError } from "../middleware/errorHandler.js";

export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_PDF_PAGES = 30;
export const MAX_EXTRACTED_CHARS = 60_000;
const PARSE_TIMEOUT_MS = 20_000;

let pdfjsPromise = null;

async function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist/legacy/build/pdf.mjs");
  }
  return pdfjsPromise;
}

/** PDF spec allows the "%PDF-" header anywhere in the first 1024 bytes. */
export function hasPdfMagicBytes(bytes) {
  const limit = Math.min(bytes.length, 1024);
  for (let i = 0; i <= limit - 5; i++) {
    if (
      bytes[i] === 0x25 && // %
      bytes[i + 1] === 0x50 && // P
      bytes[i + 2] === 0x44 && // D
      bytes[i + 3] === 0x46 && // F
      bytes[i + 4] === 0x2d // -
    ) {
      return true;
    }
  }
  return false;
}

function pdfError(status, message, code) {
  return new HttpError(status, message, code);
}

/**
 * Validate a PDF buffer and extract plain text.
 * @param {Buffer|Uint8Array} buffer
 * @returns {Promise<{ text: string, pages: number, truncated: boolean }>}
 */
export async function extractTextFromPdfBuffer(buffer) {
  if (!buffer || typeof buffer.length !== "number") {
    throw pdfError(400, "No PDF file was provided.", "PDF_MISSING");
  }
  if (buffer.length === 0) {
    throw pdfError(400, "The uploaded PDF file is empty.", "PDF_EMPTY");
  }
  if (buffer.length > MAX_PDF_BYTES) {
    throw pdfError(413, "PDF file exceeds the 10 MB size limit.", "PDF_TOO_LARGE");
  }

  // pdf.js requires a plain Uint8Array (not a Node Buffer); copy so the original can be released.
  const bytes = new Uint8Array(buffer.length);
  bytes.set(buffer);

  if (!hasPdfMagicBytes(bytes)) {
    throw pdfError(415, "The uploaded file is not a valid PDF.", "PDF_INVALID");
  }

  let loadingTask = null;
  let pdf = null;
  let timer = null;

  const work = (async () => {
    const { getDocument, VerbosityLevel } = await loadPdfJs();
    loadingTask = getDocument({
      data: bytes,
      verbosity: VerbosityLevel.ERRORS,
      isEvalSupported: false,
      useSystemFonts: false,
      disableFontFace: true,
      stopAtErrors: false,
    });
    pdf = await loadingTask.promise;

    const pagesToRead = Math.min(pdf.numPages, MAX_PDF_PAGES);
    const pageTexts = [];
    let total = 0;
    let truncated = pdf.numPages > MAX_PDF_PAGES;

    for (let n = 1; n <= pagesToRead; n++) {
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();
      const text = content.items
        .map((item) => (typeof item.str === "string" ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      page.cleanup();

      if (text) {
        pageTexts.push(text);
        total += text.length;
      }
      if (total >= MAX_EXTRACTED_CHARS) {
        truncated = true;
        break;
      }
    }

    const full = pageTexts.join("\n").trim();
    if (!full) {
      throw pdfError(
        422,
        "No readable text could be extracted from this PDF. It may be empty or a scanned image.",
        "PDF_NO_TEXT"
      );
    }

    return {
      text: full.slice(0, MAX_EXTRACTED_CHARS),
      pages: pdf.numPages,
      truncated: truncated || full.length > MAX_EXTRACTED_CHARS,
    };
  })();

  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(pdfError(422, "PDF processing timed out. The file may be too complex.", "PDF_TIMEOUT")),
      PARSE_TIMEOUT_MS
    );
  });

  try {
    return await Promise.race([work, timeout]);
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (err?.name === "PasswordException") {
      throw pdfError(422, "This PDF is password-protected. Please upload an unlocked PDF.", "PDF_PASSWORD_PROTECTED");
    }
    if (
      err?.name === "InvalidPDFException" ||
      err?.name === "MissingPDFException" ||
      err?.name === "FormatError" ||
      err?.name === "UnknownErrorException"
    ) {
      throw pdfError(422, "The PDF file appears to be corrupted or invalid.", "PDF_CORRUPTED");
    }
    throw pdfError(422, "Failed to extract text from the PDF.", "PDF_EXTRACTION_FAILED");
  } finally {
    clearTimeout(timer);
    // Release pdf.js resources; swallow cleanup errors so they never mask the real result.
    try {
      if (pdf && typeof pdf.destroy === "function") await pdf.destroy();
      else if (loadingTask && typeof loadingTask.destroy === "function") await loadingTask.destroy();
    } catch {
      // ignore cleanup failures
    }
  }
}
