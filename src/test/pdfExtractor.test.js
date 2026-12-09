import { describe, it, expect } from "vitest";
import { deflateSync } from "node:zlib";
import {
  extractTextFromPDF,
  getPdfWorkerSrc,
  MAX_PDF_SIZE_BYTES,
} from "../utils/pdfExtractor";

/**
 * Build a real, standards-compliant PDF 1.4 binary with one or more pages.
 * Supports plain streams and FlateDecode-compressed streams.
 */
function buildRealPdf(pageTexts, { compress = false, encrypted = false } = {}) {
  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  let byteLength = 0;

  const pushStr = (str) => {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  const pushBytes = (bytes) => {
    chunks.push(bytes);
    byteLength += bytes.length;
  };

  pushStr("%PDF-1.4\n");

  const pageCount = pageTexts.length;
  // Object IDs:
  // 1: Catalog, 2: Pages, 3: Helvetica Font
  // For each page i: Page = 4 + i*2, Content = 5 + i*2
  // Optional Encrypt dict = 4 + pageCount*2
  const pageIds = [];
  for (let i = 0; i < pageCount; i++) {
    pageIds.push(4 + i * 2);
  }

  const addObj = (id, bodyWriter) => {
    offsets[id] = byteLength;
    pushStr(`${id} 0 obj\n`);
    bodyWriter();
    pushStr("\nendobj\n");
  };

  addObj(1, () => pushStr("<< /Type /Catalog /Pages 2 0 R >>"));
  addObj(2, () =>
    pushStr(
      `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageCount} >>`
    )
  );
  addObj(3, () =>
    pushStr("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
  );

  for (let i = 0; i < pageCount; i++) {
    const pageObjId = 4 + i * 2;
    const contentObjId = 5 + i * 2;
    const escaped = pageTexts[i]
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");
    const rawStream = pageTexts[i]
      ? `BT /F1 12 Tf 72 720 Td (${escaped}) Tj ET`
      : "";

    addObj(pageObjId, () =>
      pushStr(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjId} 0 R >>`
      )
    );

    addObj(contentObjId, () => {
      if (compress) {
        const compressed = deflateSync(encoder.encode(rawStream));
        pushStr(`<< /Length ${compressed.length} /Filter /FlateDecode >>\nstream\n`);
        pushBytes(new Uint8Array(compressed));
        pushStr("\nendstream");
      } else {
        const rawBytes = encoder.encode(rawStream);
        pushStr(`<< /Length ${rawBytes.length} >>\nstream\n`);
        pushBytes(rawBytes);
        pushStr("\nendstream");
      }
    });
  }

  let encryptObjId = null;
  if (encrypted) {
    encryptObjId = 4 + pageCount * 2;
    addObj(encryptObjId, () =>
      pushStr(
        "<< /Filter /Standard /V 1 /R 2 /O <0000000000000000000000000000000000000000000000000000000000000000> /U <0000000000000000000000000000000000000000000000000000000000000000> /P -4 >>"
      )
    );
  }

  const totalObjs = encryptObjId ? encryptObjId + 1 : 4 + pageCount * 2;
  const xrefOffset = byteLength;
  pushStr(`xref\n0 ${totalObjs}\n`);
  pushStr("0000000000 65535 f \n");
  for (let id = 1; id < totalObjs; id++) {
    pushStr(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  }

  const encryptEntry = encryptObjId ? ` /Encrypt ${encryptObjId} 0 R /ID [<0123456789abcdef> <0123456789abcdef>]` : "";
  pushStr(
    `trailer\n<< /Size ${totalObjs} /Root 1 0 R${encryptEntry} >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const merged = new Uint8Array(byteLength);
  let pos = 0;
  for (const c of chunks) {
    merged.set(c, pos);
    pos += c.length;
  }
  return merged;
}

function makeFile(bytes, name = "resume.pdf", type = "application/pdf") {
  return new File([bytes], name, { type });
}

describe("pdfExtractor (pdfjs-dist)", () => {
  it("configures a local pdf.js worker URL without external CDN dependencies", () => {
    const workerSrc = getPdfWorkerSrc();
    expect(typeof workerSrc).toBe("string");
    expect(workerSrc.length).toBeGreaterThan(0);
    expect(workerSrc).not.toMatch(/^https?:\/\//i);
    expect(workerSrc).not.toContain("cdnjs");
    expect(workerSrc).toContain("pdf.worker");
  });

  it("rejects non-PDF file types", async () => {
    const txtFile = makeFile(new TextEncoder().encode("hello"), "notes.txt", "text/plain");
    await expect(extractTextFromPDF(txtFile)).rejects.toThrow(/only pdf files are supported/i);

    const pngFile = makeFile(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), "avatar.png", "image/png");
    await expect(extractTextFromPDF(pngFile)).rejects.toThrow(/only pdf files are supported/i);
  });

  it("rejects files exceeding 10 MB", async () => {
    const oversizedMock = {
      name: "huge.pdf",
      type: "application/pdf",
      size: MAX_PDF_SIZE_BYTES + 1,
      arrayBuffer: async () => new ArrayBuffer(0),
    };
    await expect(extractTextFromPDF(oversizedMock)).rejects.toThrow(/10 mb/i);
  });

  it("rejects empty 0-byte PDF files", async () => {
    const emptyFile = makeFile(new Uint8Array(0), "empty.pdf", "application/pdf");
    await expect(extractTextFromPDF(emptyFile)).rejects.toThrow(/empty/i);
  });

  it("extracts text from a real single-page PDF", async () => {
    const pdfBytes = buildRealPdf(["Jane Doe Senior React Engineer"]);
    const file = makeFile(pdfBytes, "jane-resume.pdf");

    const text = await extractTextFromPDF(file);
    expect(text).toContain("Jane Doe Senior React Engineer");
  });

  it("extracts text from a real multi-page PDF in page order", async () => {
    const pdfBytes = buildRealPdf([
      "Page One Summary and Skills",
      "Page Two Work Experience at Acme",
    ]);
    const file = makeFile(pdfBytes, "multipage.pdf");

    const text = await extractTextFromPDF(file);
    expect(text).toContain("Page One Summary and Skills");
    expect(text).toContain("Page Two Work Experience at Acme");
    expect(text.indexOf("Page One")).toBeLessThan(text.indexOf("Page Two"));
  });

  it("extracts text from a real FlateDecode-compressed PDF", async () => {
    const pdfBytes = buildRealPdf(
      ["Compressed Resume Content TypeScript PostgreSQL Express"],
      { compress: true }
    );
    const file = makeFile(pdfBytes, "compressed.pdf");

    const text = await extractTextFromPDF(file);
    expect(text).toContain("Compressed Resume Content TypeScript PostgreSQL Express");
  });

  it("handles blank PDFs with no selectable text gracefully", async () => {
    const blankPdf = buildRealPdf([""]);
    const file = makeFile(blankPdf, "blank.pdf");

    await expect(extractTextFromPDF(file)).rejects.toThrow(/no readable text/i);
  });

  it("handles corrupted PDF files gracefully", async () => {
    const notPdf = makeFile(new TextEncoder().encode("not a pdf at all"), "fake.pdf");
    await expect(extractTextFromPDF(notPdf)).rejects.toThrow(/corrupted or invalid/i);

    const brokenPdf = makeFile(
      new TextEncoder().encode("%PDF-1.4\n1 0 obj\n<< /Broken >>\n%%EOF"),
      "broken.pdf"
    );
    await expect(extractTextFromPDF(brokenPdf)).rejects.toThrow(/corrupted or invalid/i);
  });

  it("handles password-protected PDFs gracefully", async () => {
    const encryptedPdf = buildRealPdf(["Secret resume"], { encrypted: true });
    const file = makeFile(encryptedPdf, "locked.pdf");

    await expect(extractTextFromPDF(file)).rejects.toThrow(/password-protected/i);
  });
});
