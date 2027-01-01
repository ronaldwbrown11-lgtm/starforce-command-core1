import { mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { enforceRateLimit } from "./rateLimit";

// =========================================================================
// Public newsletter list + free briefing dossier sign-up.
//
// Visitors do not need an account. Each new subscriber gets one welcome
// email with the briefing dossier, and is then included in the Monday
// weekly digest (digestData.ts) until they unsubscribe.
// =========================================================================

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const subscribe = mutation({
  args: {
    email: v.string(),
    name: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const name = args.name?.trim().slice(0, 80) || undefined;

    if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
      throw new Error("Enter a valid email address.");
    }

    await enforceRateLimit(
      ctx,
      "newsletter_signup",
      email,
      5,
      60 * 60 * 1000,
      "Too many sign-up attempts. Try again later.",
    );

    const existing = await ctx.db
      .query("newsletterSubscribers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (existing) {
      if (!existing.unsubscribedAt) {
        if (name && name !== existing.name) {
          await ctx.db.patch(existing._id, { name });
        }
        // Resend the welcome dossier on a repeat sign-up (rate limited above).
        await ctx.scheduler.runAfter(0, internal.newsletterEmail.sendWelcomeEmail, {
          email,
          name: name ?? existing.name,
        });
        return { ok: true, already: true };
      }
      await ctx.db.patch(existing._id, {
        unsubscribedAt: undefined,
        name: name ?? existing.name,
      });
      await ctx.scheduler.runAfter(0, internal.newsletterEmail.sendWelcomeEmail, {
        email,
        name: name ?? existing.name,
      });
      return { ok: true, already: false };
    }

    await ctx.db.insert("newsletterSubscribers", {
      email,
      name,
      source: "home-dossier",
      createdAt: Date.now(),
    });
    await ctx.scheduler.runAfter(0, internal.newsletterEmail.sendWelcomeEmail, {
      email,
      name,
    });
    return { ok: true, already: false };
  },
});

export const unsubscribe = mutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    if (!email) {
      throw new Error("Enter the email address you signed up with.");
    }

    const rows = await ctx.db
      .query("newsletterSubscribers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .collect();
    for (const row of rows) {
      if (!row.unsubscribedAt) {
        await ctx.db.patch(row._id, { unsubscribedAt: Date.now() });
      }
    }

    const users = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .collect();
    for (const user of users) {
      if (!user.emailOptOut) {
        await ctx.db.patch(user._id, { emailOptOut: true });
      }
    }

    return { ok: true };
  },
});
