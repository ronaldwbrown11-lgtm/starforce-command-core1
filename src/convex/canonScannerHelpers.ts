import { internalMutation, internalQuery, mutation } from "./_generated/server";
import { api } from "./_generated/api";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { getAuthUserId } from "@convex-dev/auth/server";

// =========================================================================
// Canon Scanner — shared helpers for the Node-runtime action in
// canonScanner.ts. Queries and mutations live here (non-Node), the action
// lives next door ("use node") and calls these via ctx.runQuery /
// ctx.runMutation.
// =========================================================================

// Trim + `||` so a pasted trailing newline/whitespace (or blank value)
// never reaches the API — an untrimmed "openai/gpt-oss-120b\n" makes Groq
// answer HTTP 404 model_not_found. Shared by canonScanner, aiAssistant,
// and signalForge.
const envTrim = (s: string | undefined) =>
  (s ?? "").trim().replace(/^['"]|['"]$/g, "");

export const BASE_URL =
  envTrim(process.env.CANON_SCANNER_BASE_URL) ||
  "https://api.groq.com/openai/v1";
// Groq decommissioned llama-3.3-70b-versatile on 2026-08-16 (free/dev
// tiers). Per Groq's deprecation notice, the recommended replacement is
// openai/gpt-oss-120b (qwen/qwen3.6-27b is the lighter alternative).
export const MODEL =
  envTrim(process.env.CANON_SCANNER_MODEL) || "openai/gpt-oss-120b";

// The endpoint (BASE_URL) and the API key must come from the same provider.
// CANON_SCANNER_API_KEY belongs to CANON_SCANNER_BASE_URL (for example
// OpenRouter). Picking GROQ_API_KEY first sent a Groq key to OpenRouter,
// which answered HTTP 401 "Missing Authentication header", so the AI Signal
// Forge and the Lore Assistant could not run. Choose the key that matches
// the endpoint host, and trim stray whitespace/newlines.
export function providerApiKey(): string {
  const scanner = envTrim(process.env.CANON_SCANNER_API_KEY);
  const groq = envTrim(process.env.GROQ_API_KEY);
  const samba = envTrim(process.env.SAMBANOVA_API_KEY);
  let host = "";
  try {
    host = new URL(BASE_URL).hostname.toLowerCase();
  } catch {
    host = "";
  }
  if (host.includes("groq.com")) return groq || scanner || samba;
  if (host.includes("sambanova")) return samba || scanner || groq;
  // OpenRouter and other OpenAI-compatible endpoints use the scanner key.
  return scanner || groq || samba;
}

const VERDICTS = ["canon", "conflict", "needs_review"] as const;
type Verdict = (typeof VERDICTS)[number];

const SEVERITIES = ["minor", "major", "critical"] as const;

export type CanonConflict = {
  claim: string;
  canonRef?: string;
  severity?: string;
};

export type CanonScan = {
  verdict: string;
  confidence?: number;
  summary?: string;
  conflicts?: CanonConflict[];
  model?: string;
  error?: string;
};

export const targetValidator = v.union(
  v.object({ kind: v.literal("story"), id: v.id("stories") }),
  v.object({ kind: v.literal("lore"), id: v.id("loreLibrary") }),
);

export const canonScanValidator = v.object({
  verdict: v.string(),
  confidence: v.optional(v.number()),
  summary: v.optional(v.string()),
  conflicts: v.optional(
    v.array(
      v.object({
        claim: v.string(),
        canonRef: v.optional(v.string()),
        severity: v.optional(v.string()),
      }),
    ),
  ),
  model: v.optional(v.string()),
  error: v.optional(v.string()),
});

// Static framing for the model. The authoritative canon is the dynamic
// corpus passed in each request; this brief only sets the universe context.
const CANON_BRIEF = `Star Force Base 1198 is a deep-space military sci-fi universe. Its canon is maintained by the site's operators in the lore archive: named characters, factions/fleets, sectors and locations, events, ranks, ships, and technology. Member submissions (stories and lore entries) must remain consistent with that established canon.`;

export function buildSystemPrompt(): string {
  return [
    "You are the Canon Compliance Scanner for Star Force Base 1198.",
    CANON_BRIEF,
    "You review a member submission against the ESTABLISHED CANON provided in the user message and return a JSON verdict.",
    "The canon is grouped by type: LORE BIBLES, LORE DATABASES, LORE MAPS, LORE IMAGE PLATES, LORE ENTRIES, and PUBLISHED STORIES. The Lore Library sections are the authoritative canon; treat them as binding facts about the universe.",
    "",
    "RULES",
    '- "verdict" must be exactly one of: "canon", "conflict", "needs_review".',
    '- "canon": the submission is consistent with canon (it may add new, non-contradictory detail).',
    '- "conflict": the submission directly contradicts a specific canon fact (character, faction, location, event, ship, technology, rank).',
    '- "needs_review": ambiguous, under-specified, or plausibly but not provably conflicting.',
    '- "confidence" is a number from 0.0 to 1.0.',
    '- "summary" is 1-2 plain-English sentences explaining the verdict.',
    '- "conflicts" is a JSON array of {claim, canonRef, severity} ONLY when verdict is "conflict" or "needs_review"; otherwise omit it. "claim" is the specific statement in the submission; "canonRef" is the canon fact it clashes with (or "unclear" when none is found); "severity" is one of "minor", "major", "critical".',
    "Output ONLY the JSON object. No markdown fences, no commentary, no trailing text.",
  ].join("\n");
}

export function buildUserPrompt(args: {
  corpus: string;
  title: string;
  meta: string[];
  text: string;
}): string {
  return [
    "ESTABLISHED CANON",
    "==================",
    args.corpus,
    "",
    "SUBMISSION",
    "==========",
    `Title: ${args.title}`,
    args.meta.length ? `Metadata: ${args.meta.join(" · ")}` : "",
    "",
    args.text || "(no body text provided)",
    "",
    "Return your verdict as a single JSON object.",
  ]
    .filter(Boolean)
    .join("\n");
}

// SambaNova's OpenAI-compatible endpoint does not guarantee a json_object
// response_format, so we ask for strict JSON in the prompt and parse
// defensively: strip code fences, then parse the first {...} span.
export function extractJson(raw: string): Record<string, unknown> | null {
  if (!raw) return null;
  let s = raw.trim();
  s = s.replace(/^```(?:json)?/i, "").replace(/```$/g, "").trim();
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(s.slice(start, end + 1));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function asConfidence(n: unknown): number | undefined {
  if (typeof n !== "number" || Number.isNaN(n)) return undefined;
  return Math.max(0, Math.min(1, n));
}

function asString(s: unknown): string | undefined {
  return typeof s === "string" && s.trim() ? s.trim() : undefined;
}

function asConflicts(raw: unknown): CanonConflict[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: CanonConflict[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const claim = asString(record.claim);
    if (!claim) continue;
    const severityRaw = asString(record.severity);
    out.push({
      claim: claim.slice(0, 500),
      canonRef: asString(record.canonRef)?.slice(0, 300),
      severity:
        severityRaw && (SEVERITIES as readonly string[]).includes(severityRaw)
          ? severityRaw
          : "minor",
    });
    if (out.length >= 8) break;
  }
  return out.length ? out : undefined;
}

export function normalizeVerdict(raw: Record<string, unknown>): CanonScan {
  const verdictRaw = asString(raw.verdict);
  const verdict = (VERDICTS as readonly string[]).includes(verdictRaw ?? "")
    ? (verdictRaw as Verdict)
    : "needs_review";
  return {
    verdict,
    confidence: asConfidence(raw.confidence),
    summary: asString(raw.summary)?.slice(0, 600),
    conflicts: asConflicts(raw.conflicts),
    model: MODEL,
  };
}

// ---- Internal reads (actions cannot touch ctx.db directly) ----------------

export type SubmissionAttachment = {
  storageId: string;
  fileName: string;
  mimeType: string;
};

/** Resolve a submission's scannable text + metadata, plus any attached
 *  manuscript file the action should try to read. */
export const getSubmissionText = internalQuery({
  args: { target: targetValidator },
  handler: async (ctx, { target }): Promise<{
    title: string;
    text: string;
    meta: string[];
    attachment?: SubmissionAttachment;
    authorId?: Id<"users">;
  } | null> => {
    if (target.kind === "story") {
      const doc = await ctx.db.get(target.id as Id<"stories">);
      if (!doc) return null;
      return {
        title: doc.title,
        text: [doc.excerpt, doc.content]
          .filter((x): x is string => Boolean(x))
          .join("\n\n")
          .slice(0, 20000),
        meta: [
          doc.series,
          ...(doc.factions ?? []),
          ...(doc.sectors ?? []),
          doc.classification,
        ].filter((x): x is string => Boolean(x)),
        attachment:
          doc.attachmentStorageId && doc.attachmentMeta
            ? {
                storageId: doc.attachmentStorageId,
                fileName: doc.attachmentMeta.fileName,
                mimeType: doc.attachmentMeta.mimeType,
              }
            : undefined,
        authorId: doc.authorId,
      };
    }
    const doc = await ctx.db.get(target.id as Id<"loreLibrary">);
    if (!doc) return null;
    return {
      title: doc.title,
      text: doc.description.slice(0, 4000),
      meta: [
        doc.loreType,
        doc.faction,
        doc.sector,
        doc.era,
        doc.classification,
        doc.databaseName,
      ].filter((x): x is string => Boolean(x)),
      attachment:
        doc.fileStorageId && doc.fileMeta
          ? {
              storageId: doc.fileStorageId,
              fileName: doc.fileMeta.fileName,
              mimeType: doc.fileMeta.mimeType,
            }
          : undefined,
    authorId: doc.authorId,
    };
  },
});

/**
 * Build the canon corpus for the model prompt.
 *
 * The cumulative canon database is the Lore Library: every approved item
 * (operator uploads land as approved, member submissions join on approval)
 * is included, grouped by type so the model can tell a bible from a database
 * or an image plate. Lore entries and published stories follow as supporting
 * canon. Built fresh on every scan, so approving new lore adds it at once.
 */
export const CANON_CORPUS_CHAR_CAP = 300000;

export const getCanonCorpus = internalQuery({
  args: {},
  handler: async (ctx): Promise<string> => {
    const [library, lore, published] = await Promise.all([
      ctx.db
        .query("loreLibrary")
        .withIndex("by_status", (q) => q.eq("status", "approved"))
        .order("desc")
        .collect(),
      ctx.db.query("loreEntries").order("desc").take(60),
      ctx.db
        .query("stories")
        .withIndex("by_status", (q) => q.eq("status", "published"))
        .order("desc")
        .take(40),
    ]);

    const clean = (s: string | undefined, max: number) =>
      (s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

    const sections: Array<{ label: string; lines: string[] }> = [
      { label: "LORE BIBLES", lines: [] },
      { label: "LORE DATABASES", lines: [] },
      { label: "LORE MAPS", lines: [] },
      { label: "LORE IMAGE PLATES", lines: [] },
      { label: "LORE ENTRIES", lines: [] },
      { label: "PUBLISHED STORIES", lines: [] },
    ];
    const sectionByType: Record<string, number> = {
      bible: 0,
      database: 1,
      map: 2,
      image: 3,
    };

    for (const item of library) {
      const idx = sectionByType[item.loreType] ?? 1;
      const meta = [
        item.faction,
        item.sector,
        item.era,
        item.classification,
        item.databaseName,
      ]
        .filter((x): x is string => Boolean(x))
        .join(" · ");
      const desc = clean(item.description, 4000);
      sections[idx].lines.push(
        `- ${item.title}${meta ? ` [${meta}]` : ""}${desc ? ` — ${desc}` : ""}`,
      );
    }

    for (const e of lore) {
      const meta = [
        e.faction,
        e.sector,
        e.era,
        e.classification,
        e.entryType,
      ]
        .filter((x): x is string => Boolean(x))
        .join(" · ");
      sections[4].lines.push(
        `- ${e.title}${meta ? ` [${meta}]` : ""} — ${clean(e.excerpt, 2000)}`,
      );
    }

    for (const s of published) {
      const meta = [
        ...(s.factions ?? []),
        ...(s.sectors ?? []),
        s.classification,
      ]
        .filter((x): x is string => Boolean(x))
        .join(" · ");
      sections[5].lines.push(
        `- ${s.title}${meta ? ` [${meta}]` : ""} — ${clean(s.excerpt, 2000)}`,
      );
    }

    const parts: string[] = [];
    for (const sec of sections) {
      if (!sec.lines.length) continue;
      parts.push(`${sec.label}\n${sec.lines.join("\n")}`);
    }

    let corpus = parts.join("\n\n");
    if (corpus.length > CANON_CORPUS_CHAR_CAP) {
      corpus = `${corpus.slice(0, CANON_CORPUS_CHAR_CAP)}\n[canon corpus truncated at ${CANON_CORPUS_CHAR_CAP} characters]`;
    }
    return (
      corpus || "(no canon corpus recorded yet — treat unknowns as needs_review)"
    );
  },
});

/** Internal write path — the action cannot patch the DB directly. */
export const recordCanonScan = internalMutation({
  args: {
    target: targetValidator,
    canonScan: canonScanValidator,
  },
  handler: async (ctx, { target, canonScan }) => {
    const canonScanAt = Date.now();
    if (target.kind === "story") {
      await ctx.db.patch(target.id as Id<"stories">, {
        canonScan,
        canonScanAt,
      });
    } else {
      await ctx.db.patch(target.id as Id<"loreLibrary">, {
        canonScan,
        canonScanAt,
      });
    }
    return { ok: true };
  },
});

/** Cached vision reading for a stored image (reused by later scans). */
export const imageReading = internalQuery({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    const row = await ctx.db
      .query("canonImageReadings")
      .withIndex("by_storage", (q) => q.eq("storageId", storageId))
      .first();
    return row ? { text: row.text, model: row.model } : null;
  },
});

/** Save a vision reading so the next canon scan does not re-read the image. */
export const saveImageReading = internalMutation({
  args: {
    storageId: v.id("_storage"),
    fileName: v.string(),
    text: v.string(),
    model: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("canonImageReadings")
      .withIndex("by_storage", (q) => q.eq("storageId", args.storageId))
      .first();
    const createdAt = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        fileName: args.fileName,
        text: args.text,
        model: args.model,
        createdAt,
      });
    } else {
      await ctx.db.insert("canonImageReadings", {
        storageId: args.storageId,
        fileName: args.fileName,
        text: args.text,
        model: args.model,
        createdAt,
      });
    }
    return { ok: true };
  },
});

const OPERATOR_CAPS = [
  "operator",
  "senior_operator",
  "story_editor",
  "lore_archivist",
] as const;

/** Operator trigger to re-run the canon scan on an existing submission. */
export const rescanCanon = mutation({
  args: { target: targetValidator },
  handler: async (ctx, { target }) => {
    const me = await getAuthUserId(ctx);
    if (!me) throw new Error("Sign in required.");
    const user = await ctx.db.get(me);
    if (
      user?.role !== "admin" &&
      !OPERATOR_CAPS.includes(
        String(user?.opRole ?? "") as (typeof OPERATOR_CAPS)[number],
      )
    ) {
      throw new Error("Forbidden.");
    }

    if (target.kind === "story") {
      const doc = await ctx.db.get(target.id as Id<"stories">);
      if (!doc) throw new Error("Story not found.");
    } else {
      const doc = await ctx.db.get(target.id as Id<"loreLibrary">);
      if (!doc) throw new Error("Lore item not found.");
    }

    await ctx.scheduler.runAfter(0, api.canonScanner.scanSubmission, {
      target,
    });
    return { ok: true };
  },
});

/**
 * Operator batch trigger: queue a canon scan for every pending submission
 * that still needs one (never scanned, previously errored — e.g. the key was
 * missing — or flagged needs_review). Scans are staggered 4s apart so the
 * burst stays under SambaNova's 20 requests/minute developer-tier limit.
 */
export const rescanPendingCanon = mutation({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const me = await getAuthUserId(ctx);
    if (!me) throw new Error("Sign in required.");
    const user = await ctx.db.get(me);
    if (
      user?.role !== "admin" &&
      !OPERATOR_CAPS.includes(
        String(user?.opRole ?? "") as (typeof OPERATOR_CAPS)[number],
      )
    ) {
      throw new Error("Forbidden.");
    }

    const max = Math.max(1, Math.min(args.limit ?? 20, 40));
    const needsScan = (
      scan: { verdict?: string; error?: string } | undefined,
    ) => !scan || !!scan.error || scan.verdict === "needs_review";

    const [submitted, inReview, lorePending] = await Promise.all([
      ctx.db
        .query("stories")
        .withIndex("by_status", (q) => q.eq("status", "submitted"))
        .collect(),
      ctx.db
        .query("stories")
        .withIndex("by_status", (q) => q.eq("status", "in_review"))
        .collect(),
      ctx.db
        .query("loreLibrary")
        .withIndex("by_status", (q) => q.eq("status", "submitted"))
        .collect(),
    ]);

    type ScanTarget =
      | { kind: "story"; id: Id<"stories"> }
      | { kind: "lore"; id: Id<"loreLibrary"> };
    const eligible: ScanTarget[] = [];
    for (const s of [...submitted, ...inReview]) {
      if (needsScan(s.canonScan)) eligible.push({ kind: "story", id: s._id });
    }
    for (const l of lorePending) {
      if (needsScan(l.canonScan)) eligible.push({ kind: "lore", id: l._id });
    }
    const queue = eligible.slice(0, max);

    // 4s spacing → 15 req/min, under the 20 req/min developer-tier ceiling.
    const SPACING_MS = 4000;
    for (let i = 0; i < queue.length; i++) {
      await ctx.scheduler.runAfter(i * SPACING_MS, api.canonScanner.scanSubmission, {
        target: queue[i],
      });
    }

    await ctx.db.insert("auditLog", {
      actorId: me,
      action: "canon.batch_rescan",
      target: "canon",
      meta: JSON.stringify({
        queued: queue.length,
        totalEligible: eligible.length,
        staggeredMs: SPACING_MS,
      }),
      createdAt: Date.now(),
    });

    return { ok: true, queued: queue.length, totalEligible: eligible.length };
  },
});
