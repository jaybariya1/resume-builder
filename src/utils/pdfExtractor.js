import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

let pdfjsPromise = null;

async function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist/legacy/build/pdf.mjs").then((mod) => {
      if (pdfWorkerUrl && !mod.GlobalWorkerOptions.workerSrc) {
        mod.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
      }
      return mod;
    });
  }
  return pdfjsPromise;
}

export function getPdfWorkerSrc() {
  return pdfWorkerUrl;
}

export function validatePdfFile(file) {
  if (!file || typeof file !== "object") {
    throw new Error("Please select a valid PDF file.");
  }

  const name = typeof file.name === "string" ? file.name.toLowerCase() : "";
  const type = typeof file.type === "string" ? file.type.toLowerCase() : "";

  const isPdfMime = type === "application/pdf";
  const isPdfExt = name.endsWith(".pdf");

  if (!isPdfMime && !(type === "" && isPdfExt)) {
    throw new Error("Only PDF files are supported.");
  }

  if (typeof file.size === "number" && file.size === 0) {
    throw new Error("The uploaded PDF file is empty.");
  }

  if (typeof file.size === "number" && file.size > MAX_PDF_SIZE_BYTES) {
    throw new Error("PDF file exceeds the 10 MB size limit.");
  }
}

async function readFileAsUint8Array(file) {
  if (typeof file.arrayBuffer === "function") {
    const buffer = await file.arrayBuffer();
    return new Uint8Array(buffer);
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(new Uint8Array(e.target.result));
    reader.onerror = () => reject(new Error("Failed to read the PDF file."));
    reader.readAsArrayBuffer(file);
  });
}

function hasPdfHeader(bytes) {
  // PDF spec allows "%PDF-" within the first 1024 bytes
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

/**
 * Validate and extract text from a PDF File/Blob using pdfjs-dist with a local Vite worker.
 */
export async function extractTextFromPDF(file) {
  validatePdfFile(file);

  const bytes = await readFileAsUint8Array(file);
  if (bytes.byteLength === 0) {
    throw new Error("The uploaded PDF file is empty.");
  }
  if (bytes.byteLength > MAX_PDF_SIZE_BYTES) {
    throw new Error("PDF file exceeds the 10 MB size limit.");
  }
  if (!hasPdfHeader(bytes)) {
    throw new Error("The PDF file appears to be corrupted or invalid.");
  }

  let loadingTask = null;
  let pdf = null;
  try {
    const { getDocument, VerbosityLevel } = await loadPdfJs();
    loadingTask = getDocument({
      data: bytes,
      verbosity: VerbosityLevel.ERRORS,
    });
    pdf = await loadingTask.promise;

    const pages = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => (typeof item.str === "string" ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (pageText) {
        pages.push(pageText);
      }
    }

    const fullText = pages.join("\n").trim();
    if (!fullText) {
      throw new Error(
        "No readable text could be extracted from this PDF. It may be empty or a scanned image."
      );
    }

    return fullText;
  } catch (err) {
    if (err?.name === "PasswordException") {
      throw new Error("This PDF is password-protected. Please upload an unlocked PDF.");
    }
    if (
      err?.name === "InvalidPDFException" ||
      err?.name === "MissingPDFException" ||
      err?.name === "FormatError"
    ) {
      throw new Error("The PDF file appears to be corrupted or invalid.");
    }
    if (err instanceof Error && err.message) {
      throw err;
    }
    throw new Error("Failed to extract text from PDF.");
  } finally {
    if (pdf && typeof pdf.destroy === "function") {
      await pdf.destroy();
    } else if (loadingTask && typeof loadingTask.destroy === "function") {
      await loadingTask.destroy();
    }
  }
}
