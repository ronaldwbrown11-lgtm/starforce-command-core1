"use node";

import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";
import WordExtractor from "word-extractor";

// =========================================================================
// Document text extraction for the Canon Scanner (Node runtime only).
//
// Reads uploaded lore files so the full document text — not just the item
// description — becomes part of the canon corpus.
//   PDF      → unpdf (serverless pdf.js build)
//   DOCX     → mammoth
//   DOC      → word-extractor (legacy Word binary; old RTF .doc also read)
//   text     → plain UTF-8 decode
// The file's own bytes are sniffed first because old ".doc" uploads are
// often really DOCX, RTF, or even PDF files with the wrong name.
// =========================================================================

export type DocKind = "pdf" | "docx" | "doc" | "text" | null;

export function docKindFor(mimeType: string, fileName: string): DocKind {
  const mime = (mimeType ?? "").toLowerCase().trim();
  const name = (fileName ?? "").toLowerCase().trim();
  if (mime === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (
    mime ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    name.endsWith(".docx")
  ) {
    return "docx";
  }
  if (mime === "application/msword" || name.endsWith(".doc")) return "doc";
  if (
    mime.startsWith("text/") ||
    name.endsWith(".txt") ||
    name.endsWith(".md") ||
    name.endsWith(".markdown")
  ) {
    return "text";
  }
  return null;
}

/** Image types the vision reader can handle. */
export function imageMimeFor(mimeType: string, fileName: string): string | null {
  const mime = (mimeType ?? "").toLowerCase().trim();
  const name = (fileName ?? "").toLowerCase().trim();
  const known = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
  if (known.includes(mime)) return mime === "image/jpg" ? "image/jpeg" : mime;
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".gif")) return "image/gif";
  return null;
}

function cleanText(s: string): string {
  return s
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function startsWith(bytes: Uint8Array, sig: number[] | string): boolean {
  const arr =
    typeof sig === "string"
      ? Array.from(sig, (c) => c.charCodeAt(0))
      : sig;
  if (bytes.length < arr.length) return false;
  for (let i = 0; i < arr.length; i++) {
    if (bytes[i] !== arr[i]) return false;
  }
  return true;
}

/** Minimal RTF to text for old ".doc" files that are really RTF. */
function stripRtf(raw: string): string {
  let s = raw;
  s = s.replace(/\\'([0-9a-fA-F]{2})/g, (_, h: string) =>
    String.fromCharCode(parseInt(h, 16)),
  );
  s = s.replace(/\\u(-?\d+)\??/g, (_, n: string) => {
    const code = ((parseInt(n, 10) % 65536) + 65536) % 65536;
    return String.fromCharCode(code);
  });
  s = s.replace(/\\par[d]?/g, "\n").replace(/\\line/g, "\n").replace(/\\tab/g, "\t");
  // Drop destination groups like {\fonttbl ...} and {\*\...}
  s = s.replace(/\{\\\*?[^{}]*\}/g, "");
  s = s.replace(/\\[a-zA-Z]+-?\d* ?/g, "").replace(/[{}]/g, "");
  return s;
}

async function extractLegacyDoc(bytes: Uint8Array): Promise<string> {
  const extractor = new WordExtractor();
  const doc = await extractor.extract(Buffer.from(bytes));
  const parts: string[] = [];
  const body = doc.getBody();
  if (body) parts.push(body);
  try {
    const headers = doc.getHeaders();
    if (headers) parts.push(headers);
  } catch {
    // ignore
  }
  try {
    const footers = doc.getFooters();
    if (footers) parts.push(footers);
  } catch {
    // ignore
  }
  try {
    const footnotes = doc.getFootnotes();
    if (footnotes) parts.push(footnotes);
  } catch {
    // ignore
  }
  try {
    const endnotes = doc.getEndnotes();
    if (endnotes) parts.push(endnotes);
  } catch {
    // ignore
  }
  try {
    const textboxes = doc.getTextboxes();
    if (textboxes) parts.push(textboxes);
  } catch {
    // ignore
  }
  return cleanText(parts.join("\n\n"));
}

export async function extractDocumentText(
  kind: "pdf" | "docx" | "doc" | "text",
  bytes: Uint8Array,
): Promise<string> {
  // Sniff the real format from the bytes first.
  if (startsWith(bytes, "%PDF")) {
    return extractPdf(bytes);
  }
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    return extractDocx(bytes);
  }
  if (startsWith(bytes, "{\\rtf")) {
    return cleanText(stripRtf(new TextDecoder("latin1").decode(bytes)));
  }
  if (kind === "pdf") return extractPdf(bytes);
  if (kind === "docx") return extractDocx(bytes);
  if (kind === "doc") return extractLegacyDoc(bytes);
  return cleanText(new TextDecoder().decode(bytes));
}

async function extractPdf(bytes: Uint8Array): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf, { mergePages: true });
  return cleanText(Array.isArray(text) ? text.join("\n") : text);
}

async function extractDocx(bytes: Uint8Array): Promise<string> {
  const res = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
  return cleanText(res.value ?? "");
}
