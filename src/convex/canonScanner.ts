"use node";

import { action, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  BASE_URL,
  MODEL,
  buildSystemPrompt,
  buildUserPrompt,
  extractJson,
  normalizeVerdict,
  targetValidator,
  type CanonScan,
  type SubmissionAttachment,
} from "./canonScannerHelpers";
import { readProviderUsage, estimateCostUsd } from "./aiCost";
import { docKindFor, extractDocumentText, imageMimeFor } from "./docExtract";
import type { CanonLibraryFile } from "./canonFiles";

// ---- Budgets ------------------------------------------------------------
//
// Much larger than the first version so full bible text fits. The text
// model sees the whole corpus when the provider allows it; if the provider
// rejects the request for size/rate limits, the scan retries with a
// smaller slice instead of failing.
const MAX_FILE_CHARS = 500000;
const MAX_TOTAL_FILE_CHARS = 750000;
const MAX_IMAGE_CHARS = 24000;
const MAX_ATTACHMENT_CHARS = 200000;

const trimEnv = (s: string | undefined) =>
  (s ?? "").trim().replace(/^['"]|['"]$/g, "");

// Hard ceiling for the complete canon sent to the AI provider in one scan.
// Env override: CANON_MAX_CHARS (characters). When the full canon is above
// this, the scan stops with needs_review instead of sending a partial canon.
const MAX_CANON_CHARS = Math.max(
  20000,
  Number(trimEnv(process.env.CANON_MAX_CHARS)) || 400000,
);

// ---- Image reading (vision model, OpenAI-compatible) --------------------

const IMAGE_PROMPT =
  "You are reading an image from a Star Force Base 1198 lore library or a lore submission. " +
  "First transcribe ALL visible text exactly as written — titles, headings, labels, map place names, " +
  "numbers, captions and short notes. If the text is tiny or partly cut off, transcribe what is clear. " +
  "Then describe the picture briefly: subject, layout, symbols or insignia, and colours. " +
  "Plain text only. Do not use markdown. Do not invent anything that is not in the image.";

type VisionConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
};

function visionConfig(fallbackKey: string): VisionConfig | null {
  const visionKey = trimEnv(process.env.CANON_VISION_API_KEY);
  const explicitBase = trimEnv(process.env.CANON_VISION_BASE_URL);
  const explicitModel = trimEnv(process.env.CANON_VISION_MODEL);
  const apiKey = visionKey || fallbackKey;
  const baseUrl =
    explicitBase || trimEnv(process.env.CANON_SCANNER_BASE_URL) || BASE_URL;
  const model =
    explicitModel || trimEnv(process.env.CANON_SCANNER_MODEL) || "";
  if (!apiKey || !model) return null;
  // The default scanner provider (Groq) has no vision model. Only use it
  // when the operator has not pointed the scanner at another provider.
  if (
    !explicitBase &&
    !explicitModel &&
    !visionKey &&
    baseUrl.includes("api.groq.com")
  ) {
    return null;
  }
  return { apiKey, baseUrl, model };
}

// Output budget for one image reading. Vision models that "think" first
// need room for the reasoning plus the transcription, so this is larger
// than the text scan's budget.
const VISION_MAX_TOKENS = 6000;
const VISION_MAX_BYTES = 20_000_000;
const VISION_ATTEMPTS = 3;
const VISION_RETRY_DELAYS_MS = [2000, 5000];
const VISION_TIMEOUT_MS = 90_000;

// Extra free vision models tried, in order, when the configured model fails
// (for example when its provider has an outage or an upstream rate limit).
// Only used for OpenRouter, where these model ids are free.
const OPENROUTER_VISION_FALLBACKS = [
  "particle-ai/particle-1:free",
  "google/gemma-4-31b-it:free",
];

function visionModels(config: VisionConfig): string[] {
  const models = [config.model];
  if (config.baseUrl.includes("openrouter.ai")) {
    for (const m of OPENROUTER_VISION_FALLBACKS) {
      if (!models.includes(m)) models.push(m);
    }
  }
  return models;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function callVisionModel(
  config: VisionConfig,
  model: string,
  imageUrl: string,
): Promise<{
  text?: string;
  error?: string;
  retryable?: boolean;
  finishReason?: string;
}> {
  try {
    const apiRes = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: IMAGE_PROMPT },
              { type: "image_url", image_url: { url: imageUrl } },
            ],
          },
        ],
        temperature: 0.1,
        max_tokens: VISION_MAX_TOKENS,
      }),
      signal: AbortSignal.timeout(VISION_TIMEOUT_MS),
    });
    if (!apiRes.ok) {
      const errText = await apiRes.text().catch(() => "");
      // 503 from a provider (for example Nvidia's safety screening being
      // down) tends to persist, so move on to the next model instead of
      // retrying. Rate limits and gateway errors are usually temporary.
      return {
        error: `HTTP ${apiRes.status}${errText ? `: ${errText.slice(0, 160)}` : ""}`,
        retryable:
          apiRes.status !== 503 && (apiRes.status === 429 || apiRes.status >= 500),
      };
    }
    const data = (await apiRes.json()) as {
      choices?: Array<{
        message?: { content?: string };
        finish_reason?: string;
      }>;
    };
    const choice = data.choices?.[0];
    const text = (choice?.message?.content ?? "").trim();
    if (!text) {
      // Do not retry an empty reading on the same model: a slow reasoning
      // model can burn the whole output budget on hidden thinking and take
      // a long time to do it. Move on to the next model instead.
      return {
        error: `empty reading (finish=${choice?.finish_reason ?? "unknown"})`,
        retryable: false,
      };
    }
    return { text, finishReason: choice?.finish_reason };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message.slice(0, 160) : "unknown error",
      retryable: true,
    };
  }
}

async function describeImage(
  ctx: ActionCtx,
  storageId: Id<"_storage">,
  fileName: string,
  mimeType: string,
  config: VisionConfig,
): Promise<{ text?: string; note?: string; truncated?: boolean }> {
  // Reuse a saved reading when the same image was already read before.
  const cached = await ctx.runQuery(internal.canonScannerHelpers.imageReading, {
    storageId,
  });
  if (cached?.text) {
    console.log(`[canon] image "${fileName}" read from cache`);
    return { text: cached.text };
  }

  let imageUrl: string;
  try {
    const url = await ctx.storage.getUrl(storageId);
    if (!url) return { note: `image "${fileName}" could not be resolved` };
    const res = await fetch(url);
    if (!res.ok) {
      return { note: `image "${fileName}" failed to load (HTTP ${res.status})` };
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length > VISION_MAX_BYTES) {
      return {
        note: `image "${fileName}" is too large to read (${Math.round(
          bytes.length / 1_000_000,
        )} MB, limit ${VISION_MAX_BYTES / 1_000_000} MB)`,
      };
    }
    // Free vision endpoints only accept inline data URLs, not plain HTTPS
    // links, so every image is sent as base64.
    const mime = mimeType || "image/jpeg";
    imageUrl = `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;
  } catch (e) {
    return {
      note: `image "${fileName}" could not be loaded: ${
        e instanceof Error ? e.message.slice(0, 160) : "unknown error"
      }`,
    };
  }

  let lastNote = "unknown error";
  for (const model of visionModels(config)) {
    for (let attempt = 0; attempt < VISION_ATTEMPTS; attempt++) {
      const out = await callVisionModel(config, model, imageUrl);
      if (out.text) {
        if (model !== config.model) {
          console.log(
            `[canon] image "${fileName}" read with fallback model ${model}`,
          );
        }
        const cut =
          out.finishReason === "length" || out.text.length > MAX_IMAGE_CHARS;
        const text = out.text.slice(0, MAX_IMAGE_CHARS);
        // Cache only a complete reading. A cut-off reading is re-read next
        // time and always flags the canon as not fully readable.
        if (!cut) {
          await ctx.runMutation(
            internal.canonScannerHelpers.saveImageReading,
            { storageId, fileName, text, model },
          );
        }
        return { text, truncated: cut };
      }
      lastNote = `${model}: ${out.error ?? "unknown error"}`;
      console.log(
        `[canon] image "${fileName}" attempt ${attempt + 1}/${VISION_ATTEMPTS} with ${model} failed: ${
          out.error ?? "unknown error"
        }`,
      );
      if (!out.retryable) break;
      if (attempt < VISION_ATTEMPTS - 1) {
        await sleep(VISION_RETRY_DELAYS_MS[attempt] ?? 12000);
      }
    }
  }
  return {
    note: `image "${fileName}" could not be read (${lastNote})`,
  };
}

// ---- Canon library files (approved Lore Library attachments) -------------

async function readCanonFileText(
  ctx: ActionCtx,
  file: CanonLibraryFile,
  vision: VisionConfig | null,
): Promise<{ text?: string; note?: string; image?: boolean; truncated?: boolean }> {
  // Image files (maps, plates, scans) → vision reading.
  const imageMime = imageMimeFor(file.mimeType, file.fileName);
  if (imageMime) {
    if (!vision) {
      return {
        note: `image "${file.fileName}" not read — image reading is not configured yet (description only)`,
      };
    }
    const out = await describeImage(ctx, file.storageId, file.fileName, imageMime, vision);
    return { ...out, image: Boolean(out.text) };
  }

  const kind = docKindFor(file.mimeType, file.fileName);
  if (!kind) {
    return {
      note: `file "${file.fileName}" (${file.mimeType || "unknown type"}) is not a text document or image — description only`,
    };
  }
  try {
    const url = await ctx.storage.getUrl(file.storageId);
    if (!url) return { note: `file "${file.fileName}" could not be resolved` };
    const res = await fetch(url);
    if (!res.ok) {
      return { note: `file "${file.fileName}" failed to load (HTTP ${res.status})` };
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    const text = await extractDocumentText(kind, bytes);
    if (!text) return { note: `file "${file.fileName}" had no extractable text` };
    return { text };
  } catch (e) {
    return {
      note: `file "${file.fileName}" text extraction failed: ${
        e instanceof Error ? e.message.slice(0, 200) : "unknown error"
      }`,
    };
  }
}

async function buildLibraryFileCorpus(
  ctx: ActionCtx,
  vision: VisionConfig | null,
): Promise<{ text: string; issues: string[] }> {
  const files = await ctx.runQuery(internal.canonFiles.libraryFiles, {});
  if (!files.length) return { text: "", issues: [] };
  // Read all files at the same time so slow image readings (and their
  // retries) overlap instead of adding up past the action time limit.
  const results = await Promise.all(
    files.map((f) => readCanonFileText(ctx, f, vision)),
  );
  const blocks: string[] = [];
  const issues: string[] = [];
  let budget = MAX_TOTAL_FILE_CHARS;
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const out = results[i];
    if (!out.text) {
      const note = out.note ?? "could not be read";
      console.log(`[canon] skipped ${f.fileName}: ${note}`);
      issues.push(`canon file "${f.fileName}" (item "${f.title}"): ${note}`);
      blocks.push(`### ${f.title} — ${note}`);
      continue;
    }
    if (budget <= 0) {
      issues.push(
        `canon file "${f.fileName}" (item "${f.title}") was not included — the canon size limit was reached`,
      );
      continue;
    }
    const allowed = Math.min(MAX_FILE_CHARS, budget);
    const trimmed = out.text.slice(0, allowed);
    budget -= trimmed.length;
    if (out.text.length > trimmed.length || out.truncated) {
      issues.push(
        `canon file "${f.fileName}" (item "${f.title}") is longer than the canon limit — it could not be read in full`,
      );
    }
    console.log(
      `[canon] read ${f.fileName} (${out.text.length} chars, used ${trimmed.length})${
        out.image ? " [image]" : ""
      }`,
    );
    blocks.push(
      out.image
        ? `### ${f.title} — ${f.fileName} (IMAGE READING)\n${trimmed}`
        : `### ${f.title} — ${f.fileName}\n${trimmed}`,
    );
  }
  if (!blocks.length) return { text: "", issues };
  return {
    issues,
    text: `CANON FILE TEXT (uploaded Lore Library documents and image readings)\n=====================================================================\n${blocks.join("\n\n")}`,
  };
}

// ---- Submitted manuscript attachments -------------------------------------

async function readAttachmentText(
  ctx: ActionCtx,
  attachment: SubmissionAttachment,
  vision: VisionConfig | null,
): Promise<{ text?: string; note?: string }> {
  const storageId = attachment.storageId as Id<"_storage">;
  const imageMime = imageMimeFor(attachment.mimeType, attachment.fileName);
  if (imageMime) {
    if (!vision) {
      return {
        note: `Attached image "${attachment.fileName}" was not auto-read — image reading is not configured yet. Review it manually.`,
      };
    }
    const out = await describeImage(
      ctx,
      storageId,
      attachment.fileName,
      imageMime,
      vision,
    );
    if (out.text) {
      return {
        text: `IMAGE READING OF ATTACHED FILE "${attachment.fileName}"\n${out.text}`.slice(
          0,
          MAX_ATTACHMENT_CHARS,
        ),
      };
    }
    return { note: `Attached image "${attachment.fileName}": ${out.note ?? "could not be read"}` };
  }

  const kind = docKindFor(attachment.mimeType, attachment.fileName);
  if (!kind) {
    return {
      note: `Attached file "${attachment.fileName}" (${attachment.mimeType}) was not auto-read — review it manually.`,
    };
  }
  try {
    const url = await ctx.storage.getUrl(storageId);
    if (!url) return { note: `Attached file "${attachment.fileName}" could not be resolved.` };
    const res = await fetch(url);
    if (!res.ok) {
      return { note: `Attached file "${attachment.fileName}" failed to load (HTTP ${res.status}).` };
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    const text = await extractDocumentText(kind, bytes);
    if (!text) {
      return { note: `Attached file "${attachment.fileName}" had no extractable text.` };
    }
    return { text: text.slice(0, MAX_ATTACHMENT_CHARS) };
  } catch (e) {
    return {
      note: `Attached file "${attachment.fileName}" failed to read: ${
        e instanceof Error ? e.message.slice(0, 160) : "unknown error"
      }`,
    };
  }
}

// ---- Model call ------------------------------------------------------------

function isLimitError(message: string): boolean {
  return /tokens per minute|token limit|context length|context window|too large|request too big|rate.?limit|413|TPM/i.test(
    message,
  );
}

async function callCanonModel(
  apiKey: string,
  userPrompt: string,
): Promise<{ scan: CanonScan; usage: { inputTokens: number; outputTokens: number } }> {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: buildSystemPrompt() },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.1,
      // Reasoning models (e.g. nemotron-super-vl, particle-1) spend output
      // tokens on hidden thinking before writing the JSON verdict, so the
      // budget is much larger than the JSON itself needs.
      max_tokens: 4000,
    }),
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => "");
    throw new Error(
      `HTTP ${res.status}${bodyText ? `: ${bodyText.slice(0, 300)}` : ""}`,
    );
  }

  const data = (await res.json()) as {
    choices?: Array<{
      message?: { content?: string; reasoning?: string };
      finish_reason?: string;
    }>;
  };
  const usage = readProviderUsage(data);
  const content = data.choices?.[0]?.message?.content ?? "";
  const parsed = extractJson(content);
  if (!parsed) {
    const finish = data.choices?.[0]?.finish_reason ?? "unknown";
    throw new Error(
      `Unparseable model response (finish=${finish}, content length=${content.length})`,
    );
  }
  return { scan: normalizeVerdict(parsed), usage };
}

// =========================================================================
// Canon Scanner — AI canon-compliance review for member submissions.
//
// Node-runtime action that reads a submission + the canon corpus via
// internal queries, adds the text of uploaded PDF / DOCX / DOC / TXT lore
// files and vision readings of lore images, sends both to an
// OpenAI-compatible chat-completions endpoint, then persists the structured
// verdict via an internal mutation. All queries/mutations/validators live
// in canonScannerHelpers.ts because Node-runtime files may only export
// actions.
//
// Provider env vars:
//   CANON_SCANNER_API_KEY  — preferred key (falls back to GROQ_API_KEY,
//                            then SAMBANOVA_API_KEY)
//   CANON_SCANNER_BASE_URL — defaults to "https://api.groq.com/openai/v1"
//   CANON_SCANNER_MODEL    — defaults to "openai/gpt-oss-120b"
//   CANON_VISION_API_KEY   — for image reading (falls back to the scanner key)
//   CANON_VISION_BASE_URL  — falls back to CANON_SCANNER_BASE_URL
//   CANON_VISION_MODEL     — falls back to CANON_SCANNER_MODEL
// =========================================================================

export const scanSubmission = action({
  args: { target: targetValidator },
  handler: async (ctx, { target }): Promise<{ ok: boolean; error?: string }> => {
    const submission = await ctx.runQuery(
      internal.canonScannerHelpers.getSubmissionText,
      { target },
    );
    if (!submission) {
      return { ok: false, error: `${target.kind}_not_found` };
    }

    // ---- missing key → record a needs_review with a clear error ----------
    const apiKey =
      trimEnv(process.env.CANON_SCANNER_API_KEY) ||
      trimEnv(process.env.GROQ_API_KEY) ||
      trimEnv(process.env.SAMBANOVA_API_KEY);
    if (!apiKey) {
      await ctx.runMutation(internal.canonScannerHelpers.recordCanonScan, {
        target,
        canonScan: {
          verdict: "needs_review",
          summary: "Canon scan skipped — AI provider is not configured.",
          error:
            "GROQ_API_KEY not set. Add it in the Keys/API keys tab.",
        },
      });
      return { ok: false, error: "missing_api_key" };
    }

    const vision = visionConfig(apiKey);

    // ---- build canon corpus + prompt -------------------------------------
    // Read the COMPLETE canon: every approved Lore Library item, every
    // attached file's full text and every image reading. If any part of the
    // canon cannot be read in full, stop and ask for manual review instead of
    // letting the model judge from a partial canon.
    const corpus = await ctx.runQuery(internal.canonScannerHelpers.getCanonCorpus, {});
    const libraryStatus = await ctx.runQuery(internal.canonFiles.libraryItems, {});
    const { text: fileCorpus, issues: fileIssues } = await buildLibraryFileCorpus(ctx, vision);
    const issues = [...fileIssues];
    for (const item of libraryStatus) {
      if (item.loreType === "database" && !item.hasFile) {
        issues.push(
          `database canon "${item.title}" has no readable source document attached — upload its canon text as PDF/DOCX/TXT on the item`,
        );
      }
    }
    if (!corpus || corpus.startsWith("(no canon corpus")) {
      issues.push("the Lore Library has no approved canon items");
    }
    const fullCorpus = [fileCorpus, corpus].filter(Boolean).join("\n\n");
    if (fullCorpus.length > MAX_CANON_CHARS) {
      issues.push(
        `the complete canon is ${fullCorpus.length} characters, above the ${MAX_CANON_CHARS}-character limit — it was not sent in full`,
      );
    }
    if (issues.length) {
      const blocked: CanonScan = {
        verdict: "needs_review",
        summary:
          "Canon scan paused — the canon database is not fully readable. Manual review required.",
        model: MODEL,
        error: `Canon not fully readable: ${issues.join("; ")}`,
      };
      await ctx.runMutation(internal.canonScannerHelpers.recordCanonScan, {
        target,
        canonScan: blocked,
      });
      return { ok: true };
    }

    // Read any attached manuscript so the scanner reviews the actual text,
    // not just the excerpt/description.
    const attachment = submission.attachment
      ? await readAttachmentText(ctx, submission.attachment, vision)
      : null;
    const scannableText = [
      submission.text,
      attachment?.text
        ? `ATTACHED MANUSCRIPT\n===================\n${attachment.text}`
        : null,
      attachment?.note ? `NOTE: ${attachment.note}` : null,
    ]
      .filter((x): x is string => Boolean(x))
      .join("\n\n");

    let scan: CanonScan | undefined;
    let usage = { inputTokens: 0, outputTokens: 0 };
    let lastError = "";
    const userPrompt = buildUserPrompt({
      corpus: fullCorpus,
      title: submission.title,
      meta: submission.meta,
      text: scannableText,
    });
    try {
      const out = await callCanonModel(apiKey, userPrompt);
      scan = out.scan;
      usage = out.usage;
    } catch (e) {
      lastError = e instanceof Error ? e.message.slice(0, 400) : "unknown_error";
      // Never retry with a shortened canon — a verdict from partial canon is
      // not allowed. A provider size or rate limit becomes a manual review.
      if (isLimitError(lastError)) {
        lastError = `${lastError} — the canon was not shortened; manual review required.`;
      }
    }

    if (!scan) {
      // Never throw out of the action — record a needs_review with the
      // reason so the operator still sees a (blocked) scan rather than a
      // silent failure.
      scan = {
        verdict: "needs_review",
        summary: "Canon scan failed — manual review required.",
        model: MODEL,
        error: lastError || "unknown_error",
      };
    }

    await ctx.runMutation(internal.canonScannerHelpers.recordCanonScan, {
      target,
      canonScan: scan,
    });

    // Cost ledger — attributed to the submission's author when known.
    const costUsd = estimateCostUsd(MODEL, usage.inputTokens, usage.outputTokens);
    await ctx.runMutation(internal.aiCost.logAiCall, {
      userId: submission.authorId,
      surface: "canon_scanner",
      model: MODEL,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      costUsd,
      createdAt: Date.now(),
    });

    return { ok: true };
  },
});
