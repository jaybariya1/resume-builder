import { deflateSync } from "node:zlib";

/**
 * Build a real, standards-compliant PDF 1.4 binary for tests.
 * Supports multiple pages, FlateDecode streams, and an (unusable) Encrypt dictionary
 * to exercise password-protected handling.
 */
export function buildRealPdf(pageTexts, { compress = false, encrypted = false } = {}) {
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
  const pageIds = [];
  for (let i = 0; i < pageCount; i++) pageIds.push(4 + i * 2);

  const addObj = (id, bodyWriter) => {
    offsets[id] = byteLength;
    pushStr(`${id} 0 obj\n`);
    bodyWriter();
    pushStr("\nendobj\n");
  };

  addObj(1, () => pushStr("<< /Type /Catalog /Pages 2 0 R >>"));
  addObj(2, () =>
    pushStr(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageCount} >>`)
  );
  addObj(3, () => pushStr("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"));

  for (let i = 0; i < pageCount; i++) {
    const pageObjId = 4 + i * 2;
    const contentObjId = 5 + i * 2;
    const escaped = pageTexts[i].replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const rawStream = pageTexts[i] ? `BT /F1 12 Tf 72 720 Td (${escaped}) Tj ET` : "";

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

  const encryptEntry = encryptObjId
    ? ` /Encrypt ${encryptObjId} 0 R /ID [<0123456789abcdef> <0123456789abcdef>]`
    : "";
  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R${encryptEntry} >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const merged = new Uint8Array(byteLength);
  let pos = 0;
  for (const c of chunks) {
    merged.set(c, pos);
    pos += c.length;
  }
  return merged;
}
