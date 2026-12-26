import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireOperatorCapability } from "./admin";

// =========================================================================
// Story archive management (operator desk)
//
// `operator.storyApprovalQueue` lists only submitted / in_review rows, so
// published stories had no remove path at all. These two give the Stories
// desk a full list plus a permanent delete for demo and placeholder posts.
// =========================================================================

const STORY_CAPS = ["operator", "senior_operator", "story_editor"];

export const storyAdminList = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => {
    await requireOperatorCapability(ctx, STORY_CAPS);
    const rows = await ctx.db
      .query("stories")
      .order("desc")
      .take(limit ?? 200);
    return rows.map((s) => ({
      _id: s._id,
      title: s.title,
      slug: s.slug,
      status: s.status,
      publishedAt: s.publishedAt ?? null,
      createdAt: s.createdAt,
    }));
  },
});

export const deleteStory = mutation({
  args: { id: v.id("stories") },
  handler: async (ctx, args) => {
    const { me } = await requireOperatorCapability(ctx, STORY_CAPS);
    const story = await ctx.db.get(args.id);
    if (!story) throw new Error("Not found.");
    for (const storageId of [story.attachmentStorageId, story.coverStorageId]) {
      if (!storageId) continue;
      try {
        await ctx.storage.delete(storageId);
      } catch {
        // Storage cleanup is best-effort — the row delete is what matters.
      }
    }
    await ctx.db.delete(args.id);
    await ctx.db.insert("auditLog", {
      actorId: me,
      action: "story.delete",
      target: `story:${args.id}`,
      meta: JSON.stringify({ title: story.title, status: story.status }),
      createdAt: Date.now(),
    });
    return { ok: true };
  },
});
