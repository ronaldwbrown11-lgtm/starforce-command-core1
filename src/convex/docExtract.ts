import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";

// =========================================================================
// Document text extraction for the Canon Scanner (Node runtime only).
//
// Reads uploaded lore files so the full document text — not just the item
// description — becomes part of the canon corpus.
//   PDF   → unpdf (serverless pdf.js build)
//   DOCX  → mammoth
//   text  → plain UTF-8 decode
// Legacy binary .doc files cannot be parsed and report a note instead.
// =========================================================================

export type DocKind = "pdf" | "docx" | "text" | null;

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

function cleanText(s: string): string {
  return s
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractDocumentText(
  kind: "pdf" | "docx" | "text",
  bytes: Uint8Array,
): Promise<string> {
  if (kind === "pdf") {
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const { text } = await extractText(pdf, { mergePages: true });
    return cleanText(Array.isArray(text) ? text.join("\n") : text);
  }
  if (kind === "docx") {
    const res = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    return cleanText(res.value ?? "");
  }
  return cleanText(new TextDecoder().decode(bytes));
}
