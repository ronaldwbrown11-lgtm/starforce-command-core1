import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

// Roles: admin (built-in via convex auth), member (Pro/Elite), guest
// Ultra Force has the operator console as a separate UI; admin-only.
export const ROLES = {
  ADMIN: "admin",
  USER: "user",
  MEMBER: "member",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
);
export type Role = Infer<typeof roleValidator>;

// Membership tiers — canonical list lives in src/lib/tiers.ts.
// Keep schema and frontend in sync.
export const TIERS = ["free", "cadet", "officer", "command", "elite", "gia_agent"] as const;
export const tierValidator = v.union(
  v.literal("free"),
  v.literal("cadet"),
  v.literal("officer"),
  v.literal("command"),
  v.literal("elite"),
  v.literal("gia_agent"),
);
export type TierId = Infer<typeof tierValidator>;

// Operator roles (CMS-side)
export const OP_ROLES = {
  OPERATOR: "operator",
  SENIOR_OPERATOR: "senior_operator",
  STORY_EDITOR: "story_editor",
  LORE_ARCHIVIST: "lore_archivist",
  COMMUNITY_MOD: "community_moderator",
} as const;
export const opRoleValidator = v.union(
  v.literal(OP_ROLES.OPERATOR),
  v.literal(OP_ROLES.SENIOR_OPERATOR),
  v.literal(OP_ROLES.STORY_EDITOR),
  v.literal(OP_ROLES.LORE_ARCHIVIST),
  v.literal(OP_ROLES.COMMUNITY_MOD),
);

// Content workflow status
export const STORY_STATUS = [
  "draft",
  "submitted",
  "in_review",
  "changes_requested",
  "approved",
  "published",
  "archived",
] as const;
export const storyStatusValidator = v.union(...STORY_STATUS.map(v.literal));

const schema = defineSchema(
  {
    ...authTables,

    // Extend the default users table with rank/XP/fleet/tier/operator role.
    users: defineTable({
      name: v.optional(v.string()),
      image: v.optional(v.string()),
      email: v.optional(v.string()),
      emailVerificationTime: v.optional(v.number()),
      isAnonymous: v.optional(v.boolean()),
      role: v.optional(roleValidator),

      // Secondary contact address ("message email") — separate from the
      // sign-in email; used for site correspondence.
      contactEmail: v.optional(v.string()),
      // Opt out of the weekly fleet digest email (#20).
      emailOptOut: v.optional(v.boolean()),

      // Ultra Force extensions
      displayName: v.optional(v.string()),
      // Legacy/cosmetic display rank string. The authoritative ladder lives in
      // `rankKey` (Capped Star Force progression system) and is system-managed.
      rank: v.optional(v.string()),
      // ---- Capped Star Force progression system (src/lib/ranks.ts) --------
      // System-managed ladder key: ensign / lieutenant / lieutenant_commander /
      // commander / captain / rear_admiral. Absent = legacy account that
      // predates the ladder (grandfathered by XP on first evaluation).
      rankKey: v.optional(v.string()),
      // Timestamp of the member's most recent XP grant — drives the Rear
      // Admiral inactivity decay (zero XP for 45 consecutive days = seat
      // revocation).
      lastXpAt: v.optional(v.number()),
      // Excess total XP above 35,000 held while waiting on the Rear Admiral
      // Queue at Captain (Fleet) rank ("Prestige XP").
      prestigeXp: v.optional(v.number()),
      xp: v.optional(v.number()),
      fleet: v.optional(v.string()), // faction name
      tier: v.optional(tierValidator),
      // Owner-level bypass: user is exempt from tier usage caps (AI, storage,
      // upload size). Never granted by any public flow — operators patch it
      // directly in the dashboard Data tab.
      unlimitedUsage: v.optional(v.boolean()),
      opRole: v.optional(opRoleValidator), // operator/admin role
      avatarUrl: v.optional(v.string()),
      avatarStorageId: v.optional(v.id("_storage")),
      bio: v.optional(v.string()),
      lastSeen: v.optional(v.number()),
      mfaEnabled: v.optional(v.boolean()),
      trustDevice: v.optional(v.boolean()),
      achievements: v.optional(v.array(v.string())),
      // Verified contributions (approved lore, published stories, certified
      // discoveries, filed mission reports, comments) — drives the Fleet
      // Commander badge.
      contributionCount: v.optional(v.number()),
      // Ultra Force virtual currency (#8): earned at contribution sites,
      // spent in the Cosmetic Lab on profile frames and other cosmetics.
      credits: v.optional(v.number()),
      // Custom display flair — paid-tier perk (#32). Rendered next to the
      // display name on profiles, story bylines, and comments.
      flair: v.optional(v.string()),
      frame: v.optional(v.string()), // equipped profile frame id
      frames: v.optional(v.array(v.string())), // owned frame ids
      // Cosmetic Lab titles — `title` is equipped, `titles` are owned.
      // Mission-line titles are operator-granted via awardTitle.
      title: v.optional(v.string()),
      titles: v.optional(v.array(v.string())),
      // Boost expiry timestamps (epoch ms) — XP Surge / Credit Surge.
      xpSurgeUntil: v.optional(v.number()),
      creditSurgeUntil: v.optional(v.number()),

      // Ultra Force ship assignment — cosmetic + identity only, never a
      // gameplay mechanic. Editable any time; switching ships preserves
      // per-class mission progress (ids are keyed by ship class).
      shipCategory: v.optional(v.string()),
      shipClass: v.optional(v.string()),
      shipRole: v.optional(v.string()),
      shipGroup: v.optional(v.string()),
      shipName: v.optional(v.string()),
      shipCompletedMissions: v.optional(v.array(v.string())),
      // First-run pilot orientation (rank / fleet / starter mission picker)
      onboarded: v.optional(v.boolean()),
      // Ultra Force atlas seed tombstones — one-time flags so the shared
      // Star Atlas starter map / star lore / sector reference stars are only
      // seeded once (mirrors the transferred Ultra Force schema).
      mapSeeded: v.optional(v.boolean()),
      starsSeeded: v.optional(v.boolean()),
      sectorStarsSeeded: v.optional(v.boolean()),
      // Per-tier usage counters
      monthlyAiUsed: v.optional(v.number()),
      storageUsedGb: v.optional(v.number()),
      monthlyResetAt: v.optional(v.number()),

      // Stripe billing links (self-serve membership)
      stripeCustomerId: v.optional(v.string()),
      stripeSubscriptionId: v.optional(v.string()),

      // Cadet Induction quest (#38): claim timestamp for the one-time
      // completion reward + dismissal timestamp for the banner.
      questClaimedAt: v.optional(v.number()),
      questDismissedAt: v.optional(v.number()),

      // Discord presence bridge (integration placeholder — needs a bot/webhook
      // configured): username of the linked Discord account + verification
      // timestamps. Kept separate from identity verification.
      discordUsername: v.optional(v.string()),
      discordLinkedAt: v.optional(v.number()),
      discordVerifiedAt: v.optional(v.number()),

      // ---- Engagement layer (First Watch / streaks / referrals) ----------
      // Daily-visit streak: consecutive-day check-in count, the last day it
      // was extended ("YYYY-MM-DD", UTC), and the all-time best.
      streakCount: v.optional(v.number()),
      streakLastDay: v.optional(v.string()),
      streakBest: v.optional(v.number()),
      // First Watch activation funnel: one-time bonus claim timestamp.
      firstWatchClaimedAt: v.optional(v.number()),
      // Referral program: this member's recruitment code (generated lazily),
      // the code they signed up under (set once), and how many recruits used
      // their code.
      referralCode: v.optional(v.string()),
      referredBy: v.optional(v.string()),
      referralCount: v.optional(v.number()),
    })
      .index("email", ["email"])
      .index("by_referral_code", ["referralCode"])
      .searchIndex("search_display_name", { searchField: "displayName" })
      .searchIndex("search_name", { searchField: "name" }),

    // ---- Content tables ----

    stories: defineTable({
      title: v.string(),
      slug: v.string(),
      excerpt: v.string(),
      content: v.string(),
      authorId: v.id("users"),
      status: storyStatusValidator,
      series: v.optional(v.string()),
      factions: v.optional(v.array(v.string())),
      sectors: v.optional(v.array(v.string())),
      classification: v.optional(v.string()),
      tags: v.optional(v.array(v.string())),
      views: v.optional(v.number()),
      commentCount: v.optional(v.number()),
      readMinutes: v.optional(v.number()),
      publishedAt: v.optional(v.number()),
      submittedAt: v.optional(v.number()),
      // Author XP granted when the story first goes live (double-award guard)
      xpAwardedAt: v.optional(v.number()),
      // Operator-curated featured surfaces
      featured: v.optional(v.boolean()),
      featuredOrder: v.optional(v.number()),
      // Elite early-access drop (#elite): story is live but only readable by
      // Elite-tier members until operators flip it public (no separate flag —
      // operators clear `earlyAccess` when the drop goes wide).
      earlyAccess: v.optional(v.boolean()),
      coverStorageId: v.optional(v.id("_storage")),
      coverMeta: v.optional(
        v.object({
          mimeType: v.string(),
          byteSize: v.number(),
          width: v.optional(v.number()),
          height: v.optional(v.number()),
          altText: v.optional(v.string()),
        }),
      ),
      // Author-submitted manuscript file (PDF / DOC / DOCX / TXT / MD)
      attachmentStorageId: v.optional(v.id("_storage")),
      attachmentMeta: v.optional(
        v.object({
          fileName: v.string(),
          mimeType: v.string(),
          byteSize: v.number(),
        }),
      ),
      // AI canon-compliance scan (written by canonScanner.ts after submit)
      canonScan: v.optional(
        v.object({
          verdict: v.string(), // canon / conflict / needs_review
          confidence: v.optional(v.number()),
          summary: v.optional(v.string()),
          conflicts: v.optional(
            v.array(
              v.object({
                claim: v.string(),
                canonRef: v.optional(v.string()),
                severity: v.optional(v.string()), // minor / major / critical
              }),
            ),
          ),
          model: v.optional(v.string()),
          error: v.optional(v.string()),
        }),
      ),
      canonScanAt: v.optional(v.number()),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_status", ["status"])
      .index("by_slug", ["slug"])
      .index("by_published", ["publishedAt"])      .index("by_featured", ["featured", "featuredOrder"])
      .searchIndex("search_title", { searchField: "title" })
      .searchIndex("search_content", { searchField: "content" }),
    loreEntries: defineTable({
      title: v.string(),
      slug: v.string(),
      excerpt: v.string(),
      content: v.string(),
      authorId: v.id("users"),
      faction: v.optional(v.string()),
      sector: v.optional(v.string()),
      era: v.optional(v.string()),
      classification: v.optional(v.string()),
      entryType: v.optional(v.string()), // character / location / event / artifact
      tierRequired: v.optional(tierValidator), // gating
      views: v.optional(v.number()),
      // Operator-curated featured surfaces
      featured: v.optional(v.boolean()),
      featuredOrder: v.optional(v.number()),
      coverStorageId: v.optional(v.id("_storage")),
      coverMeta: v.optional(
        v.object({
          mimeType: v.string(),
          byteSize: v.number(),
          width: v.optional(v.number()),
          height: v.optional(v.number()),
          altText: v.optional(v.string()),
        }),
      ),
      createdAt: v.number(),
    })
      .index("by_author", ["authorId"])
      .index("by_faction", ["faction"])
      .index("by_sector", ["sector"])
      .index("by_classification", ["classification"])
      .index("by_featured", ["featured", "featuredOrder"])
      .searchIndex("search_title", { searchField: "title" })
      .searchIndex("search_content", { searchField: "content" }),

    // Lore Library — media assets beyond text entries: lore bibles (PDF/DOC),
    // lore image galleries, and subdomain-embedded lore databases. Items flow
    // through an approval workflow (submitted → approved/rejected) when
    // authored by members, or are written directly by operators.
    loreLibrary: defineTable({
      title: v.string(),
      slug: v.string(),
      description: v.string(),
      loreType: v.string(), // "bible" | "image" | "database"
      status: v.string(), // draft / submitted / approved / rejected / archived
      authorId: v.id("users"),
      faction: v.optional(v.string()),
      sector: v.optional(v.string()),
      era: v.optional(v.string()),
      classification: v.optional(v.string()),
      // Attached file (bibles as PDF/DOC/TXT, images as JPEG/PNG/WebP/AVIF/GIF)
      fileStorageId: v.optional(v.id("_storage")),
      fileMeta: v.optional(
        v.object({
          fileName: v.string(),
          mimeType: v.string(),
          byteSize: v.number(),
          width: v.optional(v.number()),
          height: v.optional(v.number()),
        }),
      ),
      // Cover thumbnail for cards
      coverStorageId: v.optional(v.id("_storage")),
      coverMeta: v.optional(
        v.object({
          mimeType: v.string(),
          byteSize: v.number(),
          width: v.optional(v.number()),
          height: v.optional(v.number()),
          altText: v.optional(v.string()),
        }),
      ),
      // Subdomain-embedded lore database (frontend URL mounted in an iframe)
      databaseUrl: v.optional(v.string()),
      databaseName: v.optional(v.string()),
      featured: v.optional(v.boolean()),
      featuredOrder: v.optional(v.number()),
      views: v.optional(v.number()),
      submittedAt: v.optional(v.number()),
      reviewedAt: v.optional(v.number()),
      reviewerId: v.optional(v.id("users")),
      // Author XP granted on approval (double-award guard)
      xpAwardedAt: v.optional(v.number()),
      // AI canon-compliance scan (written by canonScanner.ts after submit)
      canonScan: v.optional(
        v.object({
          verdict: v.string(), // canon / conflict / needs_review
          confidence: v.optional(v.number()),
          summary: v.optional(v.string()),
          conflicts: v.optional(
            v.array(
              v.object({
                claim: v.string(),
                canonRef: v.optional(v.string()),
                severity: v.optional(v.string()), // minor / major / critical
              }),
            ),
          ),
          model: v.optional(v.string()),
          error: v.optional(v.string()),
        }),
      ),
      canonScanAt: v.optional(v.number()),
      createdAt: v.number(),
    })
      .index("by_type_status", ["loreType", "status"])
      .index("by_status", ["status"])
      .index("by_author", ["authorId"])
      .index("by_featured", ["featured", "featuredOrder"])
      // Reverse lookup for sealed attachments (bibles / databases) so the
      // public /lab-image/ route can refuse a leaked storage id cheaply.
      .index("by_fileStorageId", ["fileStorageId"])
      .searchIndex("search_title", { searchField: "title" }),

    transmissions: defineTable({
      title: v.string(),
      slug: v.string(),
      description: v.string(),
      videoUrl: v.optional(v.string()),
      // Podcast / audio-only transmission (#29): direct audio URL (mp3/ogg/
      // m4a) or a hosted podcast feed entry. Renders on the Videos page's
      // Audio tab when set.
      audioUrl: v.optional(v.string()),
      // Accessibility: WebVTT caption file URL for the video (shown as a
      // <track kind="captions">), and a plain-text transcript shown on the
      // Videos page for videos and audio episodes.
      captionsUrl: v.optional(v.string()),
      transcript: v.optional(v.string()),
      thumbnailUrl: v.optional(v.string()),
      transmissionType: v.optional(v.string()), // briefing / mission / lore-deepdive / podcast
      durationSeconds: v.optional(v.number()),
      relatedStories: v.optional(v.array(v.id("stories"))),
      relatedLore: v.optional(v.array(v.id("loreEntries"))),
      featured: v.optional(v.boolean()),
      featuredOrder: v.optional(v.number()),
      coverStorageId: v.optional(v.id("_storage")),
      coverMeta: v.optional(
        v.object({
          mimeType: v.string(),
          byteSize: v.number(),
          width: v.optional(v.number()),
          height: v.optional(v.number()),
          altText: v.optional(v.string()),
        }),
      ),
      // Operator-uploaded video file (MP4 / WebM / OGV) played on the channel
      // when no external `videoUrl` is set. Stored in Convex file storage.
      fileStorageId: v.optional(v.id("_storage")),
      fileMeta: v.optional(
        v.object({
          fileName: v.string(),
          mimeType: v.string(),
          byteSize: v.number(),
          width: v.optional(v.number()),
          height: v.optional(v.number()),
        }),
      ),
      createdAt: v.number(),
    })
      .index("by_featured", ["featured", "featuredOrder"])
      .searchIndex("search_title", { searchField: "title" }),

    resources: defineTable({
      title: v.string(),
      slug: v.string(),
      description: v.string(),
      resourceType: v.optional(v.string()), // guide / tool / download / onboarding / policy
      tierRequired: v.optional(tierValidator),
      url: v.optional(v.string()),
      // Operator-uploaded document (PDF / DOC / DOCX / TXT / MD / images) used
      // when no external `url` is set. Stored in Convex file storage.
      fileStorageId: v.optional(v.id("_storage")),
      fileMeta: v.optional(
        v.object({
          fileName: v.string(),
          mimeType: v.string(),
          byteSize: v.number(),
          width: v.optional(v.number()),
          height: v.optional(v.number()),
        }),
      ),
      createdAt: v.number(),
    })
      .index("by_type", ["resourceType"])
      .searchIndex("search_title", { searchField: "title" }),

    missions: defineTable({
      title: v.string(),
      slug: v.string(),
      description: v.string(),
      missionStatus: v.optional(v.string()), // active / completed / locked
      xpReward: v.optional(v.number()),
      tierRequired: v.optional(tierValidator),
      // In-depth briefing surfaced on the mission detail page.
      briefing: v.optional(v.string()),
      objectives: v.optional(v.array(v.string())),
      location: v.optional(v.string()),
      durationLabel: v.optional(v.string()),
      reportGuidance: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_status", ["missionStatus"])
      .index("by_slug", ["slug"]),

    fleetReports: defineTable({
      title: v.string(),
      content: v.string(),
      authorId: v.id("users"),
      // Mission a report-in belongs to (optional for legacy/general reports).
      missionId: v.optional(v.id("missions")),
      galaxyProposalId: v.optional(v.id("galaxyProposals")),
      xpAwarded: v.optional(v.number()),
      // Operator review workflow: pending / approved / rejected / flagged.
      reviewStatus: v.optional(v.string()),
      reviewerId: v.optional(v.id("users")),
      reviewedAt: v.optional(v.number()),
      reviewNote: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_created", ["createdAt"])
      .index("by_mission", ["missionId"])
      .index("by_author_mission", ["authorId", "missionId"])
      .index("by_review_status", ["reviewStatus", "createdAt"]),

    // ---- Community ----

    comments: defineTable({
      postId: v.string(), // polymorphic id; resolved by parent type
      parentType: v.string(), // "story" | "lore" | "transmission" | "activity"
      authorId: v.id("users"),
      content: v.string(),
      parentCommentId: v.optional(v.id("comments")),
      status: v.string(), // published / hold / deleted
      createdAt: v.number(),
    })
      .index("by_post", ["postId", "createdAt"])
      .index("by_status", ["status"]),

    reactions: defineTable({
      targetId: v.string(), // comment id or activity id
      targetType: v.string(),
      userId: v.id("users"),
      kind: v.string(), // "transmit" / "salute" / "warn"
      createdAt: v.number(),
    })
      .index("by_target", ["targetId"])
      .index("by_user_target", ["userId", "targetId"]),

    activityFeed: defineTable({
      actorId: v.id("users"),
      verb: v.string(), // published / commented / joined / reacted
      targetType: v.string(),
      targetId: v.string(),
      url: v.optional(v.string()),
      summary: v.optional(v.string()),
      createdAt: v.number(),
    }).index("by_created", ["createdAt"]),

    // Creator Hub — member proposals to CREATE a new canon entry or EXPAND
    // an existing one (background / history / cultural notes / etc.).
    // Reviewed on the operator Content Desk; approvals publish to
    // `loreEntries` (create) or append a section to the parent entry
    // (expand) and reward the proposing member.
    creatorProposals: defineTable({
      authorId: v.id("users"),
      kind: v.string(), // "create" | "expand"
      entryType: v.string(), // character / starship / sector / species / technology / faction / event / timeline (create) — background / history / culture / visual / related_event / mission / character_link (expand)
      title: v.string(),
      body: v.string(),
      excerpt: v.optional(v.string()),
      faction: v.optional(v.string()),
      sector: v.optional(v.string()),
      parentLoreId: v.optional(v.id("loreEntries")),
      parentTitle: v.optional(v.string()),
      status: v.string(), // pending / approved / rejected
      note: v.optional(v.string()), // reviewer note
      createdAt: v.number(),
      reviewedAt: v.optional(v.number()),
      reviewerId: v.optional(v.id("users")),
      publishedLoreId: v.optional(v.id("loreEntries")),
    })
      .index("by_status_created", ["status", "createdAt"])
      .index("by_author", ["authorId"]),

    // ---- Creator labs -----------------------------------------------------
    // Species (Biology Lab /biology-lab) and Technology (Research Lab
    // /research-lab) databases behind the Creator Hub's "Add Species" /
    // "Add Technology" cards. Member submissions enter as "pending" and
    // publish on operator approval; operator submissions and file seeds are
    // approved immediately. Field sets mirror src/lib/labFields.ts.
    speciesDatabase: defineTable({
      speciesName: v.string(),
      scientificName: v.optional(v.string()),
      classification: v.optional(v.string()),
      originWorld: v.optional(v.string()),
      originSector: v.optional(v.string()),
      discoveryDate: v.optional(v.string()),
      discoveredBy: v.optional(v.string()),
      physiologySummary: v.optional(v.string()),
      averageHeight: v.optional(v.string()),
      averageMass: v.optional(v.string()),
      lifespan: v.optional(v.string()),
      biologicalComposition: v.optional(v.string()),
      reproductionMethod: v.optional(v.string()),
      geneticTraits: v.optional(v.string()),
      uniqueFeatures: v.optional(v.string()),
      weaknesses: v.optional(v.string()),
      threatLevel: v.optional(v.number()),
      cultureSummary: v.optional(v.string()),
      socialStructure: v.optional(v.string()),
      communicationMethod: v.optional(v.string()),
      religionBeliefs: v.optional(v.string()),
      governmentType: v.optional(v.string()),
      technologicalLevel: v.optional(v.string()),
      knownConflicts: v.optional(v.string()),
      alliances: v.optional(v.string()),
      hostilityIndex: v.optional(v.number()),
      primaryHabitat: v.optional(v.string()),
      environmentalRequirements: v.optional(v.string()),
      climatePreference: v.optional(v.string()),
      atmosphericRequirements: v.optional(v.string()),
      migrationPatterns: v.optional(v.string()),
      territorialRange: v.optional(v.string()),
      canonNotes: v.optional(v.string()),
      speciesPortrait: v.optional(v.string()),
      habitatImage: v.optional(v.string()),
      status: v.string(), // pending | approved
      authorId: v.optional(v.id("users")),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_status", ["status"])
      .index("by_name", ["speciesName"]),

    technologyDatabase: defineTable({
      techName: v.string(),
      classification: v.optional(v.string()),
      manufacturerFaction: v.optional(v.string()),
      firstAppearance: v.optional(v.string()),
      developmentDate: v.optional(v.string()),
      developedBy: v.optional(v.string()),
      technicalSummary: v.optional(v.string()),
      powerSource: v.optional(v.string()),
      materialComposition: v.optional(v.string()),
      operatingRange: v.optional(v.string()),
      efficiencyRating: v.optional(v.string()),
      stabilityRating: v.optional(v.string()),
      knownLimitations: v.optional(v.string()),
      requiredConditions: v.optional(v.string()),
      safetyLevel: v.optional(v.number()),
      primaryFunction: v.optional(v.string()),
      secondaryFunctions: v.optional(v.string()),
      tacticalApplications: v.optional(v.string()),
      civilianApplications: v.optional(v.string()),
      knownFailures: v.optional(v.string()),
      knownUpgrades: v.optional(v.string()),
      compatibility: v.optional(v.string()),
      canonNotes: v.optional(v.string()),
      blueprintImage: v.optional(v.string()),
      devicePhoto: v.optional(v.string()),
      status: v.string(), // pending | approved
      authorId: v.optional(v.id("users")),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_status", ["status"])
      .index("by_name", ["techName"]),

    // Creator Hub command cards — the operator-editable quick links in the
    // Resources section of /creator (The Forge of Canon). Operators add,
    // edit, and delete cards from the Content Desk → Hub cards tab; the
    // public list feeds CreatorHub's reference/database card grid.
    hubCards: defineTable({
      label: v.string(),
      description: v.string(),
      href: v.string(),
      icon: v.optional(v.string()), // lucide key mapped in CreatorHub (default: book-open)
      tag: v.optional(v.string()), // group eyebrow: "Database" | "Reference" | ""
      order: v.number(),
      active: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_order", ["order"]),

    groups: defineTable({
      name: v.string(),
      slug: v.string(),
      description: v.string(),
      category: v.optional(v.string()),
      privacy: v.string(), // public / private / classified
      memberCount: v.optional(v.number()),
      latestActivityAt: v.optional(v.number()),
      createdAt: v.number(),
    })
      .index("by_privacy", ["privacy"])
      .searchIndex("search_name", { searchField: "name" }),

    groupMembers: defineTable({
      groupId: v.id("groups"),
      userId: v.id("users"),
      joinedAt: v.number(),
      // owner / moderator / member (absent on legacy rows = member)
      role: v.optional(
        v.union(v.literal("owner"), v.literal("moderator"), v.literal("member")),
      ),
      // Set when the membership was created by the ship-assignment barracks
      // auto-join (pilot's ship group matched a public community group).
      // Auto-joined memberships can be clean-swapped when the pilot changes
      // formation; manual joins never are.
      autoJoined: v.optional(v.boolean()),
    })
      .index("by_group", ["groupId"])
      .index("by_user", ["userId"]),

    // ---- Group workspace: chat, posts, missions/events ----

    groupMessages: defineTable({
      groupId: v.id("groups"),
      authorId: v.id("users"),
      body: v.string(),
      createdAt: v.number(),
    }).index("by_group_created", ["groupId", "createdAt"]),

    groupPosts: defineTable({
      groupId: v.id("groups"),
      authorId: v.id("users"),
      title: v.string(),
      body: v.string(),
      kind: v.union(v.literal("post"), v.literal("announcement")),
      pinned: v.optional(v.boolean()),
      createdAt: v.number(),
    }).index("by_group_created", ["groupId", "createdAt"]),

    groupEvents: defineTable({
      groupId: v.id("groups"),
      createdBy: v.id("users"),
      title: v.string(),
      description: v.string(),
      kind: v.union(v.literal("mission"), v.literal("event")),
      status: v.union(
        v.literal("open"),
        v.literal("in_progress"),
        v.literal("completed"),
        v.literal("cancelled"),
      ),
      scheduledAt: v.optional(v.number()),
      createdAt: v.number(),
    }).index("by_group_created", ["groupId", "createdAt"]),

    groupEventSignups: defineTable({
      eventId: v.id("groupEvents"),
      userId: v.id("users"),
      createdAt: v.number(),
    })
      .index("by_event", ["eventId"])
      .index("by_event_user", ["eventId", "userId"]),

    forumThreads: defineTable({
      title: v.string(),
      slug: v.string(),
      forumId: v.string(), // logical forum id (e.g., "general", "lore")
      authorId: v.id("users"),
      content: v.string(),
      replyCount: v.optional(v.number()),
      lastActivityAt: v.optional(v.number()),
      createdAt: v.number(),
    })
      .index("by_forum", ["forumId"])
      .index("by_last_activity", ["lastActivityAt"])
      .searchIndex("search_title", { searchField: "title" }),

    forumReplies: defineTable({
      threadId: v.id("forumThreads"),
      authorId: v.id("users"),
      content: v.string(),
      createdAt: v.number(),
    }).index("by_thread", ["threadId"]),

    // ---- Direct messages ----

    messageThreads: defineTable({
      updatedAt: v.number(),
    }).index("by_updated", ["updatedAt"]),

    threadMembers: defineTable({
      threadId: v.id("messageThreads"),
      userId: v.id("users"),
      lastReadAt: v.optional(v.number()),
    })
      .index("by_user", ["userId"])
      .index("by_thread_user", ["threadId", "userId"]),

    messages: defineTable({
      threadId: v.id("messageThreads"),
      senderId: v.id("users"),
      body: v.string(),
      createdAt: v.number(),
    }).index("by_thread", ["threadId", "createdAt"]),

    notifications: defineTable({
      userId: v.id("users"),
      kind: v.string(), // comment / mention / story_approved / story_rejected
      title: v.string(),
      body: v.optional(v.string()),
      url: v.optional(v.string()),
      readAt: v.optional(v.number()),
      createdAt: v.number(),
    }).index("by_user_unread", ["userId", "readAt"]),

    // ---- Moderation / Operator / Audit ----

    moderationItems: defineTable({
      targetType: v.string(), // comment / activity / story / lore
      targetId: v.string(),
      reporterId: v.optional(v.id("users")),
      reason: v.optional(v.string()),
      status: v.string(), // pending / approved / rejected / escalated
      createdAt: v.number(),
    }).index("by_status_created", ["status", "createdAt"]),

    storyProgress: defineTable({
      userId: v.id("users"),
      storyId: v.id("stories"),
      percent: v.number(),
      updatedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_user_story", ["userId", "storyId"]),

    // ---- Member engagement layer -----------------------------------------

    // Personal Codex: lore entries and stories a member bookmarks. One row
    // per (user, entry); removing a bookmark deletes the row.
    codexSaves: defineTable({
      userId: v.id("users"),
      entryType: v.string(), // "lore" | "story"
      entryId: v.string(), // Convex id of the saved entry
      title: v.string(), // snapshot so the list renders without joins
      slug: v.string(),
      savedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_user_entry", ["userId", "entryId"]),

    // Atlas exploration log: one row per (user, sector) visit from the Star
    // Atlas chart. Powers the First Watch "visit three worlds" objective and
    // the Wayfarer badge. Deduped per user+sector per day.
    atlasVisits: defineTable({
      userId: v.id("users"),
      sectorName: v.string(),
      visitedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_user_sector", ["userId", "sectorName"]),

    // Collaborative lore arcs: operator-curated multi-author storylines.
    // Members submit chapter contributions for operator review; approved
    // chapters render on the arc's public page in order.
    loreArcs: defineTable({
      title: v.string(),
      slug: v.string(),
      summary: v.string(),
      status: v.string(), // open / active / closed
      order: v.optional(v.number()),
      createdBy: v.id("users"),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_slug", ["slug"])
      .index("by_status", ["status"]),

    arcContributions: defineTable({
      arcId: v.id("loreArcs"),
      authorId: v.id("users"),
      title: v.string(),
      body: v.string(),
      status: v.string(), // pending / approved / rejected
      reviewNote: v.optional(v.string()),
      reviewedAt: v.optional(v.number()),
      createdAt: v.number(),
    })
      .index("by_arc", ["arcId"])
      .index("by_author", ["authorId"])
      .index("by_arc_status", ["arcId", "status"]),

    // Push notification subscriptions (integration placeholder — delivering
    // an actual push requires VAPID keys + a send action in the Node
    // runtime; registration is fully functional so the transport can be
    // wired later without schema changes).
    pushSubscriptions: defineTable({
      userId: v.id("users"),
      endpoint: v.string(),
      p256dh: v.optional(v.string()),
      auth: v.optional(v.string()),
      ua: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_endpoint", ["endpoint"]),

    sessions: defineTable({
      userId: v.id("users"),
      sessionToken: v.string(),
      ua: v.string(),
      ip: v.string(),
      trust: v.boolean(),
      loginAt: v.number(),
      lastSeenAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_token", ["sessionToken"]),

    loginAttempts: defineTable({
      ip: v.string(),
      ua: v.string(),
      result: v.string(), // success / fail
      reason: v.optional(v.string()),
      time: v.number(),
    })
      .index("by_ip_time", ["ip", "time"])
      .index("by_time", ["time"]),

    identityVerifications: defineTable({
      userId: v.id("users"),
      status: v.string(), // pending / approved / rejected / needs_more_info
      documents: v.optional(v.array(v.string())),
      reviewerId: v.optional(v.id("users")),
      notes: v.optional(v.string()),
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_status", ["status"]),

    auditLog: defineTable({
      actorId: v.id("users"),
      action: v.string(), // moderation.approve / session.revoke / story.publish
      target: v.string(),
      ip: v.optional(v.string()),
      ua: v.optional(v.string()),
      meta: v.optional(v.string()), // JSON string
      createdAt: v.number(),
    })
      .index("by_actor", ["actorId"])
      .index("by_action", ["action"])
      .index("by_created", ["createdAt"]),

    moderationCategories: defineTable({
      name: v.string(),
      slug: v.string(),
      entryType: v.string(), // lore / story
      count: v.optional(v.number()),
    }).index("by_slug", ["slug"]),

    sectorMap: defineTable({
      name: v.string(),
      slug: v.string(),
      description: v.optional(v.string()),
      loreCount: v.optional(v.number()),
      x: v.number(), // SVG map position
      y: v.number(),
      // Row kind: "sector" (default for legacy rows) renders as a galaxy
      // region; "system" rows are canon star systems living INSIDE a sector
      // (linked via sectorSlug) and only render in the sector view.
      kind: v.optional(v.string()), // "sector" | "system"
      sectorSlug: v.optional(v.string()), // owning sector for kind="system"
      // Influence radius on the galaxy scene (viewBox units). Regions render
      // as clickable discs of this size; clicking dives into the sector.
      // Optional for legacy rows; widget falls back to a default.
      r: v.optional(v.number()),
      // For kind="system" rows: real-catalog stars carry their distance from
      // Sol in light-years, shown in the sector chart's labels.
      distLy: v.optional(v.number()),
    })
      .index("by_slug", ["slug"])
      .index("by_sector", ["sectorSlug"]),

    // Operator-curated Starnet warp gates: named transit corridors linking two
    // canon sectors on the galaxy map. Lanes/gates render only between the
    // sector pairs registered here; deleting a sector removes its gates.
    warpGates: defineTable({
      label: v.string(),
      fromSlug: v.string(),
      toSlug: v.string(),
      note: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_fromSlug", ["fromSlug"])
      .index("by_toSlug", ["toSlug"]),

    // Operator-curated named boundaries on the galaxy map (e.g. the Orion
    // Triangle): an ordered list of canon sector slugs forms the polygon;
    // deleting a sector removes its boundaries with it.
    mapBoundaries: defineTable({
      name: v.string(),
      sectorSlugs: v.array(v.string()),
      note: v.optional(v.string()),
      createdAt: v.number(),
    }),

    // Member-proposed star systems charted onto the galaxy map. Members
    // click an empty region to propose a system; operators approve/reject.
    discoveries: defineTable({
      title: v.string(), // proposed system name
      description: v.string(),
      x: v.number(), // SVG map position (clicked region)
      y: v.number(),
      // Proposal kind: "system" (default) charts a star system inside a
      // sector; "sector" proposes a whole new sector region for the galaxy
      // map. Legacy rows (pre-kind) read as "system".
      kind: v.optional(v.string()), // "system" | "sector"
      // Display name of the sector this system belongs to (auto-tagged from
      // the active sector scene, or set by the proposer/operator).
      sector: v.optional(v.string()),
      sectorSlug: v.optional(v.string()), // slug of the owning sector
      faction: v.optional(v.string()),
      missionId: v.optional(v.id("missions")), // optional mapping operation
      authorId: v.id("users"),
      status: v.string(), // pending / approved / rejected
      reviewedAt: v.optional(v.number()),
      reviewerId: v.optional(v.id("users")),
      reviewNote: v.optional(v.string()),
      xpAwardedAt: v.optional(v.number()),
      createdAt: v.number(),
    })
      .index("by_status", ["status"])
      .index("by_author", ["authorId"])
      .index("by_created", ["createdAt"]),

    // Member endorsements of charted systems (#30) — one row per
    // (discovery, member) pair; unique so toggling never double-counts.
    discoveryVotes: defineTable({
      discoveryId: v.id("discoveries"),
      userId: v.id("users"),
      createdAt: v.number(),
    })
      .index("by_discovery", ["discoveryId"])
      .index("by_user", ["userId"])
      .index("by_user_discovery", ["userId", "discoveryId"]),

    // Faction claims on the Star Atlas (#30) — one claim per sector name;
    // a later claim by another faction replaces the previous holder. Claims
    // can be personal (claimedBy) or made on behalf of a group the claimant
    // belongs to (groupId + groupName) — group ownership.
    sectorClaims: defineTable({
      sector: v.string(),
      faction: v.string(),
      claimedBy: v.id("users"),
      groupId: v.optional(v.id("groups")),
      groupName: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_sector", ["sector"])
      .index("by_group", ["groupId"]),

    // Lore Assistant usage log (#28) — one row per generation, used for
    // the daily per-tier allowance (free 3, paid 25+).
    aiAssistantLogs: defineTable({
      userId: v.id("users"),
      createdAt: v.number(),
    }).index("by_user_day", ["userId", "createdAt"]),

    // Per-call AI cost ledger (AI Spend console). One row per successful
    // provider call — Lore Assistant and Canon Scanner — with real token
    // usage from the provider response and an estimated USD cost.
    aiCostLogs: defineTable({
      userId: v.optional(v.id("users")), // null = system-initiated
      surface: v.string(), // "lore_assistant" | "canon_scanner"
      model: v.string(),
      inputTokens: v.number(),
      outputTokens: v.number(),
      costUsd: v.number(), // dollars, rounded to 6 decimals
      createdAt: v.number(),
    })
      .index("by_created", ["createdAt"])
      .index("by_user", ["userId"])
      .index("by_surface", ["surface"]),

    // Cached vision readings of canon images (maps, plates, scans). One row
    // per stored image file, so a slow free-tier vision read happens once
    // and later canon scans reuse the text.
    canonImageReadings: defineTable({
      storageId: v.id("_storage"),
      fileName: v.string(),
      text: v.string(),
      model: v.string(),
      createdAt: v.number(),
    }).index("by_storage", ["storageId"]),

    // Site appearance — operator-controlled background imagery.
    // Single row keyed by `key === "main"` (singleton).
    siteAppearance: defineTable({
      key: v.string(), // "main"
      // Route path (e.g. "/stories") → uploaded background image.
      pageBackgrounds: v.optional(
        v.record(
          v.string(),
          v.object({
            storageId: v.id("_storage"),
            mimeType: v.string(),
            byteSize: v.number(),
            altText: v.optional(v.string()),
          }),
        ),
      ),
      // Global background image used behind .uf-card / HoloCard surfaces.
      cardBackground: v.optional(
        v.object({
          storageId: v.id("_storage"),
          mimeType: v.string(),
          byteSize: v.number(),
          altText: v.optional(v.string()),
        }),
      ),
      updatedAt: v.number(),
    }).index("by_key", ["key"]),

    // Blog posts — operator-authored articles, announcements, lore drops.
    blogPosts: defineTable({
      title: v.string(),
      slug: v.string(),
      excerpt: v.string(),
      body: v.string(), // markdown or HTML
      coverUrl: v.optional(v.string()),
      category: v.optional(v.string()), // announcement / lore / guide / update
      tags: v.optional(v.array(v.string())),
      status: v.string(), // draft / published / archived
      authorId: v.optional(v.id("users")),
      authorName: v.optional(v.string()),
      featured: v.optional(v.boolean()),
      viewCount: v.optional(v.number()),
      publishedAt: v.optional(v.number()),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_slug", ["slug"])
      .index("by_status", ["status"])
      .index("by_published", ["publishedAt"])
      .index("by_category", ["category"]),

    // FAQ items — operator-managed, categorized, reorderable.
    faqItems: defineTable({
      question: v.string(),
      answer: v.string(),
      category: v.string(), // general / membership / content / technical / account
      order: v.optional(v.number()),
      status: v.string(), // draft / published
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_category", ["category"])
      .index("by_status", ["status"])
      .index("by_order", ["order"]),

    // Vessels — Star Force fleet registry (ships, stations, vehicles).
    // Site-wide events calendar (#7): weekly Lore Lab sessions, faction
    // meetings, seasonal story arcs, live Q&As, and countdowns for major
    // lore releases. Operator-managed; public /events page renders the
    // next-event countdown.
    calendarEvents: defineTable({
      title: v.string(),
      description: v.string(),
      kind: v.string(), // lore_lab / faction_meeting / arc / live_qa / release / community
      scheduledAt: v.number(),
      endsAt: v.optional(v.number()),
      location: v.optional(v.string()), // e.g. "Community Hub → Lore Lab"
      link: v.optional(v.string()),
      status: v.string(), // scheduled / live / ended / cancelled
      createdBy: v.id("users"),
      createdAt: v.number(),
    }).index("by_scheduled", ["scheduledAt"]),

    // Changelog (#27): operator-posted release notes and platform updates,
    // rendered as a public timeline at /changelog.
    changelogEntries: defineTable({
      title: v.string(),
      body: v.string(),
      version: v.optional(v.string()),
      authorId: v.id("users"),
      publishedAt: v.number(),
      createdAt: v.number(),
    }).index("by_published", ["publishedAt"]),

    // Captain's Log (#10): the creator's daily behind-the-scenes updates,
    // surfaced on the Community page.
    captainLogs: defineTable({
      title: v.string(),
      body: v.string(),
      authorId: v.id("users"),
      publishedAt: v.number(),
      createdAt: v.number(),
    }).index("by_published", ["publishedAt"]),

    // Mini-ARG signal vault (#4): intercepted ciphers members decrypt for
    // XP and Star Credits. Answers are stored server-side (normalized);
    // solves are recorded per-user so rewards pay out exactly once.
    signals: defineTable({
      title: v.string(),
      ciphertext: v.string(),
      hint: v.string(),
      plaintext: v.string(), // normalized answer (lowercase, trimmed)
      rewardXp: v.optional(v.number()),
      rewardCredits: v.optional(v.number()),
      solvedBy: v.array(v.id("users")),
      active: v.boolean(),
      // Clearance-gated signals (clearance layer): only members at or above
      // this tier can view the ciphertext or submit a decryption.
      tierRequired: v.optional(tierValidator),
      campaignId: v.optional(v.id("argCampaigns")), // seasonal ARG campaign
      createdBy: v.optional(v.id("users")), // operator who planted the signal
      createdAt: v.number(),
    })
      .index("by_active", ["active"])
      .index("by_campaign", ["campaignId"]),

    vessels: defineTable({
      designation: v.string(), // e.g. "SFSBT 8001"
      name: v.string(), // display name e.g. "OMEGA MAJESTY"
      badge: v.string(), // e.g. "FLAGSHIP", "CARRIER", "INTERCEPTOR", "CLASSIFIED"
      shipClass: v.optional(v.string()), // e.g. "Omega-Class Super Battleship"
      registry: v.optional(v.string()), // e.g. "SFSBT 8005"
      role: v.string(), // operational role description
      crew: v.optional(v.string()),
      armament: v.optional(v.string()),
      notes: v.optional(v.string()),
      hullLength: v.optional(v.string()),
      hullWidth: v.optional(v.string()),
      decks: v.optional(v.string()),
      weight: v.optional(v.string()),
      acceleration: v.optional(v.string()),
      status: v.optional(v.string()), // active / reserve / decommissioned
      // Rich fields from original fleet database
      builder: v.optional(v.string()),
      fleet: v.optional(v.string()), // assigned fleet
      commissionDate: v.optional(v.string()),
      armor: v.optional(v.string()),
      propulsion: v.optional(v.string()),
      capabilities: v.optional(v.string()),
      maneuverability: v.optional(v.string()),
      computer: v.optional(v.string()),
      primaryArmament: v.optional(v.string()),
      secondaryArmament: v.optional(v.string()),
      defensiveSystems: v.optional(v.string()),
      variants: v.optional(v.string()),
      classified: v.optional(v.boolean()),
      topDownImg: v.optional(v.string()), // URL to schematic image
      sideProfileImg: v.optional(v.string()), // URL to schematic image
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_designation", ["designation"])
      .index("by_badge", ["badge"])
      .index("by_status", ["status"]),

    supportTickets: defineTable({
      email: v.string(),
      topic: v.string(),
      message: v.string(),
      userId: v.optional(v.id("users")),
      status: v.string(), // open / responded / closed
      replies: v.optional(
        v.array(
          v.object({
            by: v.string(), // operator name who replied
            body: v.string(),
            at: v.number(),
          }),
        ),
      ),
      updatedAt: v.optional(v.number()),
      createdAt: v.number(),
    })
      .index("by_created", ["createdAt"])
      .index("by_user", ["userId"]),

    // Member file storage (R2 integration) — tracks uploaded files per user.
    memberFiles: defineTable({
      userId: v.id("users"),
      fileName: v.string(),
      fileSize: v.number(), // bytes
      fileType: v.string(),
      r2Key: v.string(), // unique key in the R2 bucket
      uploadedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_r2key", ["r2Key"]),

    // Fixed-window rate limiting — one row per (kind, key). Convex
    // serializes writes per document, so counting is race-safe.
    rateLimits: defineTable({
      kind: v.string(), // e.g. "support_ticket" | "lore_submit" | "otp_send"
      key: v.string(), // user id, email, or device id
      windowStart: v.number(),
      count: v.number(),
    })
      .index("by_kind_key", ["kind", "key"]),

    // Operator-managed social / community links shown in the site footer.
    socialLinks: defineTable({
      label: v.string(), // display name, e.g. "Twitter"
      url: v.string(), // full URL, e.g. "https://x.com/starforce"
      icon: v.string(), // lucide icon name, e.g. "twitter"
      order: v.number(), // sort order (lower = first)
      enabled: v.boolean(), // toggle without deleting
    }),

    // ---- Fleet sub-records (replaces external fleetregistry MySQL) ----

    // Armament sheets — per-vessel weapons loadout profiles.
    armamentSheets: defineTable({
      vesselId: v.id("vessels"),
      title: v.string(),
      primaryArmament: v.optional(v.string()),
      secondaryArmament: v.optional(v.string()),
      defensiveSystems: v.optional(v.string()),
      ammunitionNotes: v.optional(v.string()),
      classification: v.string(), // standard / heavy / classified
      createdAt: v.number(),
    }).index("by_vessel", ["vesselId"]),

    // Service histories — deployment, refit, and milestone records.
    serviceHistories: defineTable({
      vesselId: v.id("vessels"),
      eventType: v.string(), // deployment / refit / milestone / incident
      title: v.string(),
      details: v.optional(v.string()),
      eventDate: v.optional(v.string()),
      location: v.optional(v.string()),
      sourceReference: v.optional(v.string()),
      createdAt: v.number(),
    }).index("by_vessel", ["vesselId"]),

    // Black-box files — classified incident reports.
    blackBoxFiles: defineTable({
      vesselId: v.id("vessels"),
      fileCode: v.string(), // e.g. "BB-001"
      title: v.string(),
      incidentDate: v.optional(v.string()),
      classification: v.string(), // classified / top-secret / restricted
      summary: v.optional(v.string()),
      payload: v.optional(v.string()),
      createdAt: v.number(),
    }).index("by_vessel", ["vesselId"]),

    // Quick-reaction polls on forum threads (#39) — one poll per thread.
    // Votes award the thread author XP (+2 each) so polls feed the
    // leaderboard; each member may vote once per poll.
    forumPolls: defineTable({
      threadId: v.id("forumThreads"),
      createdBy: v.id("users"),
      question: v.string(),
      options: v.array(v.string()),
      createdAt: v.number(),
    }).index("by_thread", ["threadId"]),

    forumPollVotes: defineTable({
      pollId: v.id("forumPolls"),
      userId: v.id("users"),
      optionIndex: v.number(),
      createdAt: v.number(),
    })
      .index("by_poll", ["pollId"])
      .index("by_poll_user", ["pollId", "userId"]),

    // Member-created lore contests (#40): themed canon contests with an
    // open submission window; operators judge finalists and announce
    // winners, who receive XP + Star Credits. Contests replace serialized
    // story drops as the recurring "content event".
    contests: defineTable({
      title: v.string(),
      slug: v.string(),
      description: v.string(), // what members are asked to create
      prompt: v.optional(v.string()),
      rules: v.optional(v.string()),
      // Board card plate — operator-uploaded image shown on the /contests
      // grid card and the contest detail page. Same shape as story/lore covers.
      coverStorageId: v.optional(v.id("_storage")),
      coverMeta: v.optional(
        v.object({
          mimeType: v.string(),
          byteSize: v.number(),
          width: v.optional(v.number()),
          height: v.optional(v.number()),
          altText: v.optional(v.string()),
        }),
      ),
      status: v.string(), // upcoming / open / voting / closed / announced
      startsAt: v.number(),
      endsAt: v.number(), // submission deadline
      judgingEndsAt: v.optional(v.number()),
      createdBy: v.id("users"),
      rewardXp: v.optional(v.number()),
      rewardCredits: v.optional(v.number()),
      // Wings as a contest prize: winners are automatically issued a Wings
      // claim token when the operator marks them as winner.
      wingsPrize: v.optional(v.boolean()),
      winnerCount: v.optional(v.number()),
      createdAt: v.number(),
    })
      .index("by_slug", ["slug"])
      .index("by_ends", ["endsAt"])
      .index("by_status", ["status"]),

    contestSubmissions: defineTable({
      contestId: v.id("contests"),
      authorId: v.id("users"),
      title: v.string(),
      body: v.string(),
      galaxyProposalId: v.optional(v.id("galaxyProposals")),
      status: v.string(), // submitted / finalist / winner
      awardedAt: v.optional(v.number()),
      // Set when the winner's Wings claim token was auto-issued (wingsPrize).
      wingsIssuedAt: v.optional(v.number()),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_contest", ["contestId"])
      .index("by_author", ["authorId"]),

    // ---- Deep service records (member personnel data) -------------------
    // Deliberately SEPARATE from the lore personnel database: this table
    // holds player-facing fleet service data (ship assignment, tour history,
    // narrative dossier) keyed to Convex user accounts. It is never merged
    // with or shared through the lore library / personnel lore tables.
    serviceDossiers: defineTable({
      userId: v.id("users"),
      // Current ship assignment (fleet vessel the pilot is posted to).
      shipDesignation: v.optional(v.string()),
      shipName: v.optional(v.string()),
      shipRole: v.optional(v.string()),
      // Division / branch within the fleet (e.g. "Tactical", "Science").
      division: v.optional(v.string()),
      // Deployment tour history — one entry per posting.
      tours: v.optional(
        v.array(
          v.object({
            id: v.string(),
            vesselDesignation: v.optional(v.string()),
            vesselName: v.optional(v.string()),
            title: v.optional(v.string()),
            sector: v.optional(v.string()),
            startedAt: v.number(),
            endedAt: v.optional(v.number()),
            summary: v.optional(v.string()),
          }),
        ),
      ),
      // Short narrative section shown on the public dossier.
      narrative: v.optional(v.string()),
      // Whether the dossier is visible on the public profile (default true).
      publicVisible: v.optional(v.boolean()),
      updatedAt: v.number(),
    }).index("by_user", ["userId"]),

    // ---- Seasonal ARG campaigns (#arg) ------------------------------
    // The Signal Vault as a compounding, season-driven campaign: each season
    // has named phases that unlock on a schedule, and active signals belong
    // to a campaign so lore compounds instead of drifting.
    argCampaigns: defineTable({
      season: v.number(),
      title: v.string(),
      tagline: v.string(),
      status: v.string(), // upcoming / active / concluded
      startsAt: v.number(),
      endsAt: v.number(),
      phases: v.array(
        v.object({
          key: v.string(),
          title: v.string(),
          unlockAt: v.number(),
          blurb: v.string(),
        }),
      ),
      createdBy: v.id("users"),
      createdAt: v.number(),
    })
      .index("by_status", ["status"])
      .index("by_season", ["season"]),

    // Canon faction registry — the groups a member can belong to or align
    // with (human factions, Orion Triangle bodies, fleet structures, and
    // species groups). Managed by operators; seeded from the canon catalog.
    factions: defineTable({
      name: v.string(),
      slug: v.string(),
      category: v.string(), // internal / orion / fleet / species
      description: v.string(),
      accent: v.string(),
      icon: v.optional(v.string()),
      order: v.number(),
      active: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_category", ["category"])
      .index("by_slug", ["slug"])
      .index("by_active", ["active"]),

    // Stripe product catalog mirror — maps each membership tier to the
    // canonical Stripe Product + recurring monthly Price created by the
    // catalog sync (Operator Console → Billing). Checkout references the
    // stored Price ID when a row exists, falling back to inline price_data
    // for tiers that were never synced.
    stripeCatalog: defineTable({
      tier: v.string(), // cadet / officer / command / elite / gia_agent
      productId: v.string(), // prod_...
      priceId: v.string(), // price_...
      unitAmount: v.number(), // cents per month
      currency: v.string(), // e.g. "usd"
      interval: v.string(), // "month"
      syncedAt: v.number(),
    }).index("by_tier", ["tier"]),

    // ---- Wings reward system --------------------------------------------
    // Single-use claim tokens minted main-site-side when a member genuinely
    // earns their wings (per the registry integration contract). The Fleet
    // Registry (fleetregistry.starforcebase1198.com) only VERIFIES these
    // tokens and stores the permanent member→fighter assignment; this table
    // is the main site's own record of who earned what and whether the
    // token has been spent. Registry tables are never written directly.
    wingClaims: defineTable({
      memberId: v.string(), // main-site member id (VARCHAR(64) equivalent)
      memberName: v.string(),
      reason: v.optional(v.string()),
      token: v.string(), // 64-char URL-safe single-use claim token
      issuedAt: v.number(),
      issuedBy: v.id("users"), // operator who granted the wings
      consumed: v.optional(v.boolean()),
      consumedAt: v.optional(v.number()),
    })
      .index("by_token", ["token"])
      .index("by_member", ["memberId"])
      .index("by_issued", ["issuedAt"]),

    // Operator-tunable earning rules for the Wings honor (singleton row,
    // key === "main"): the XP rank/threshold for the self-claim path and the
    // number of certified field reports that qualify a pilot automatically.
    wingsSettings: defineTable({
      key: v.string(), // "main"
      xpThreshold: v.optional(v.number()),
      xpRank: v.optional(v.string()),
      reportThreshold: v.optional(v.number()),
      // Homepage “Latest Wings Earner” box on/off (operator console).
      homepageRibbonEnabled: v.optional(v.boolean()),
      // Wall of Honor header insignia (operator-uploaded; overrides the
      // drawn medallion and any bundled src/assets/honor-insignia.* file).
      insigniaStorageId: v.optional(v.id("_storage")),
      updatedAt: v.number(),
      updatedBy: v.id("users"),
    }).index("by_key", ["key"]),

    // A pilot's personal StarCraft fighter — the Wings honor itself. Distinct
    // from the free onboarding crew posting: earning wings allocates the
    // member their OWN fighter type plus an auto-sequential hull number and
    // a callsign they choose. Displayed on the Wall of Honor and the member
    // dossier. One fighter per member (per eligibility lifetime).
    starfighters: defineTable({
      memberId: v.id("users"),
      vesselKey: v.string(), // Fleet Registry vessel id (string) — the type
      designation: v.string(), // type snapshot, e.g. "F 5000X SAGITTARIUS"
      shipClass: v.optional(v.string()), // class snapshot
      callsign: v.string(), // the pilot's chosen ship name, e.g. "DARKSTAR"
      hullNumber: v.string(), // auto-sequential, e.g. "SF-077" — permanent
      // Dossier image: operator per-type upload overrides the registry's
      // topDown/side-profile image, which is snapshotted at claim time.
      imageUrl: v.optional(v.string()),
      imageStorageId: v.optional(v.id("_storage")),
      awardedAt: v.number(),
      awardedBy: v.id("users"),
      // Sample/preview rows (operator-seeded, one-click removable): display
      // fields stored inline because demo rows have no backing user document,
      // and hull numbers use the D-prefix so they never advance the real
      // auto-sequential counter.
      // Operator revocation — the plaque leaves the public wall but the
      // record (and its hull number) is preserved for the historical ledger.
      revokedAt: v.optional(v.number()),
      demo: v.optional(v.boolean()),
      demoName: v.optional(v.string()),
      demoRank: v.optional(v.string()),
    })
      .index("by_member", ["memberId"])
      .index("by_hull", ["hullNumber"])
      .index("by_awarded", ["awardedAt"])
      .index("by_callsign", ["callsign"]),

    // Operator-uploaded dossier image per fighter TYPE (registry vessel).
    // One row per vessel key; the image shows on every pilot's dossier whose
    // fighter is that type unless a per-fighter image is set.
    fighterTypes: defineTable({
      vesselKey: v.string(),
      imageStorageId: v.optional(v.id("_storage")),
      updatedAt: v.number(),
      updatedBy: v.id("users"),
    }).index("by_vessel", ["vesselKey"]),

    // ---- Requisition Depot (site store) --------------------------------
    // Digital downloads (lore bibles, atlases) and physical merchandise
    // (tees, artifacts). Digital files live ONLY in Convex storage and are
    // reachable solely through entitlement-gated URL minting — the download
    // rule of the base: a member may download a file only if they created
    // it (author) or purchased it (entitlement).
    storeProducts: defineTable({
      slug: v.string(),
      title: v.string(),
      description: v.string(),
      kind: v.string(), // "digital" | "physical" | "credits"
      // For kind === "credits": Star Credits granted on fulfillment.
      creditAmount: v.optional(v.number()),
      category: v.string(), // e.g. "Lore Bibles", "Apparel", "Artifacts"
      priceCents: v.number(),
      currency: v.optional(v.string()),
      // Digital product payload (never exposed via public URL).
      fileStorageId: v.optional(v.id("_storage")),
      fileMeta: v.optional(
        v.object({
          fileName: v.string(),
          mimeType: v.string(),
          byteSize: v.number(),
        }),
      ),
      // Physical product options (e.g. sizes / variants) as simple labels.
      variants: v.optional(v.array(v.string())),
      // Card image — same shape/guards as covers elsewhere.
      coverStorageId: v.optional(v.id("_storage")),
      coverMeta: v.optional(
        v.object({
          mimeType: v.string(),
          byteSize: v.number(),
          width: v.optional(v.number()),
          height: v.optional(v.number()),
          altText: v.optional(v.string()),
        }),
      ),
      status: v.string(), // "active" | "retired"
      createdBy: v.id("users"),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_slug", ["slug"])
      .index("by_status", ["status"])
      // Depot files are buyer-only — see the /lab-image/ refusal in http.ts.
      .index("by_fileStorageId", ["fileStorageId"]),

    storeOrders: defineTable({
      userId: v.id("users"),
      productId: v.id("storeProducts"),
      // Denormalized for operator order history even if a product retires.
      productTitle: v.string(),
      variant: v.optional(v.string()),
      amountCents: v.number(),
      currency: v.string(),
      kind: v.string(), // "digital" | "physical" | "credits"
      // For kind === "credits": Star Credits granted on fulfillment.
      creditAmount: v.optional(v.number()),
      status: v.string(), // "paid" | "fulfilled" | "shipped" | "cancelled"
      stripeSessionId: v.string(),
      // Shipping snapshot written by the webhook for physical goods.
      shippingName: v.optional(v.string()),
      shippingAddress: v.optional(v.string()),
      trackingNote: v.optional(v.string()),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_product", ["productId"])
      .index("by_session", ["stripeSessionId"])
      .index("by_status", ["status"]),

    // One row per (user, product) purchase — created ONLY by webhook
    // fulfillment. Download URL minting checks this table.
    storeEntitlements: defineTable({
      userId: v.id("users"),
      productId: v.id("storeProducts"),
      orderId: v.id("storeOrders"),
      grantedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_user_product", ["userId", "productId"]),

    // =======================================================================
    // Honors system — operator-managed service ribbons, badges & medals.
    // Images are uploaded from the operator console and pinned in storage.
    // =======================================================================
    honors: defineTable({
      awardId: v.string(), // stable id, e.g. "lore_service_ribbon"
      name: v.string(),
      category: v.string(), // "ribbon" | "badge" | "medal"
      description: v.string(),
      // Optional image; falls back to a procedural ribbon glyph when unset.
      imageStorageId: v.optional(v.id("_storage")),
      imageMeta: v.optional(
        v.object({
          mimeType: v.string(),
          byteSize: v.number(),
          altText: v.optional(v.string()),
        }),
      ),
      precedence: v.optional(v.number()), // display order, lower = higher honor
      active: v.optional(v.boolean()), // false = retired from new awards
      createdBy: v.id("users"),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_award_id", ["awardId"])
      .index("by_category", ["category"]),

    // A member holding an honor. One row per (member, honor); revocation
    // deletes the row and writes an audit entry.
    memberAwards: defineTable({
      userId: v.id("users"),
      awardId: v.string(), // joins to honors.awardId
      awardedAt: v.number(),
      awardedBy: v.id("users"),
      citation: v.optional(v.string()), // optional commendation text
    })
      .index("by_user", ["userId"])
      .index("by_user_award", ["userId", "awardId"])
      .index("by_award", ["awardId"]),

    // =======================================================================
    // Quartermaster's Locker — collectible digital assets. Operators mint
    // items; grants are operator-issued (trading stays operator-brokered so
    // items can't be duplicated by client-side logic).
    // =======================================================================
    vaultItems: defineTable({
      itemId: v.string(), // stable id, e.g. "bp_vedae_drydock"
      name: v.string(),
      kind: v.string(), // "blueprint" | "insignia" | "manual" | "artifact"
      description: v.string(),
      classification: v.optional(v.string()), // e.g. "Open", "Classified"
      // Cover image shown on profile dossiers and the Collection binder.
      coverStorageId: v.optional(v.id("_storage")),
      coverMeta: v.optional(
        v.object({
          mimeType: v.string(),
          byteSize: v.number(),
          altText: v.optional(v.string()),
        }),
      ),
      // Optional payload file (the actual blueprint PDF, hi-res patch, etc.)
      fileStorageId: v.optional(v.id("_storage")),
      fileMeta: v.optional(
        v.object({
          fileName: v.string(),
          mimeType: v.string(),
          byteSize: v.number(),
        }),
      ),
      active: v.optional(v.boolean()),
      createdBy: v.id("users"),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_item_id", ["itemId"])
      // Vault payloads are holders-only — see the /lab-image/ refusal.
      .index("by_fileStorageId", ["fileStorageId"])
      .index("by_kind", ["kind"]),

    // A member holding a vault item. One row per (member, item).
    vaultGrants: defineTable({
      userId: v.id("users"),
      itemId: v.string(), // joins to vaultItems.itemId
      grantedAt: v.number(),
      grantedBy: v.id("users"),
      note: v.optional(v.string()),
    })
      .index("by_user", ["userId"])
      .index("by_user_item", ["userId", "itemId"])
      .index("by_item", ["itemId"]),

    // =======================================================================
    // 3D Star Atlas — hierarchical Milky Way atlas (galaxy → quadrant →
    // sector → system). Canonical coordinates: disk radius 50000, z thickness
    // [-2000, 2000]. All spatial objects are stored data, never hard-coded.
    // Keys are stable string ids (e.g. "Quadrant-Alpha", "Terran-Reach") so
    // the 3D scene can link parents/children without Convex ids.
    // =======================================================================

    atlasQuadrants: defineTable({
      key: v.string(), // stable id, e.g. "Quadrant-Alpha"
      name: v.string(),
      minX: v.number(),
      maxX: v.number(),
      minY: v.number(),
      maxY: v.number(),
      minZ: v.number(),
      maxZ: v.number(),
      color: v.string(),
      order: v.optional(v.number()),
    }).index("by_key", ["key"]),

    atlasSectors: defineTable({
      key: v.string(), // stable id, e.g. "Terran-Reach"
      name: v.string(),
      quadrantKey: v.string(),
      minX: v.number(),
      maxX: v.number(),
      minY: v.number(),
      maxY: v.number(),
      minZ: v.number(),
      maxZ: v.number(),
      color: v.string(),
      status: v.optional(v.string()), // canon | proposed
      description: v.optional(v.string()),
    })
      .index("by_key", ["key"])
      .index("by_quadrant", ["quadrantKey"]),

    // Star systems, charted canon systems, AND galaxy-level real-star
    // anchors (isRealStar: true, sectorKey: "" = galaxy-wide anchor).
    atlasSystems: defineTable({
      key: v.string(), // stable id, e.g. "sirius-gate", "sol"
      name: v.string(),
      sectorKey: v.string(), // owning sector, "" for galaxy anchors
      x: v.number(),
      y: v.number(),
      z: v.number(),
      isRealStar: v.optional(v.boolean()),
      status: v.optional(v.string()), // canon | proposed
      faction: v.optional(v.string()),
      tags: v.optional(v.array(v.string())),
      notes: v.optional(v.string()),
    })
      .index("by_key", ["key"])
      .index("by_sector", ["sectorKey"]),

    // Starnet warp-gate nodes at any hierarchy level.
    atlasGates: defineTable({
      key: v.string(),
      label: v.optional(v.string()),
      level: v.string(), // galaxy | quadrant | sector | system
      quadrantKey: v.optional(v.string()),
      sectorKey: v.optional(v.string()),
      systemKey: v.optional(v.string()),
      x: v.number(),
      y: v.number(),
      z: v.number(),
      status: v.optional(v.string()), // active | dormant | proposed
    }).index("by_key", ["key"]),

    // Transit lanes linking two charted systems (3D atlas local routes).
    atlasLanes: defineTable({
      key: v.string(),
      fromKey: v.string(), // atlasSystems.key
      toKey: v.string(), // atlasSystems.key
      type: v.string(), // warp | jump | trade | hazard
      risk: v.string(), // Low | Medium | High | Forbidden
      factionControl: v.optional(v.string()),
    }).index("by_key", ["key"]),

    // Member-submitted systems via missions, contests, or freehand charting.
    // Approving converts the payload into a canon atlasSystems row.
    atlasSubmissions: defineTable({
      authorId: v.id("users"),
      source: v.string(), // mission | contest | freehand
      status: v.string(), // proposed | approved | rejected
      payload: v.string(), // Legacy JSON submissions from the retired atlas app
      operatorNotes: v.optional(v.string()),
      reviewedAt: v.optional(v.number()),
      reviewerId: v.optional(v.id("users")),
      reviewNote: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_status", ["status"])
      .index("by_author", ["authorId"]),

    // Member-authored chart discoveries for the native Galaxy Lore Builder.
    // Approval publishes both a star-system marker and its star-lore record
    // into the same shared canon used by /map.
    galaxyProposals: defineTable({
      authorId: v.id("users"),
      sectorId: v.id("sectors"),
      name: v.string(),
      description: v.string(),
      color: v.string(),
      posX: v.number(),
      posY: v.number(),
      posZ: v.number(),
      category: v.optional(v.string()),
      faction: v.optional(v.string()),
      source: v.string(), // freehand | mission | contest
      contextSlug: v.optional(v.string()),
      contextTitle: v.optional(v.string()),
      status: v.string(), // pending | approved | rejected
      reviewNote: v.optional(v.string()),
      reviewedAt: v.optional(v.number()),
      reviewerId: v.optional(v.id("users")),
      publishedSystemId: v.optional(v.id("starSystems")),
      xpAwardedAt: v.optional(v.number()),
      createdAt: v.number(),
    })
      .index("by_status", ["status"])
      .index("by_author", ["authorId"])
      .index("by_context", ["source", "contextSlug"]),


    // =======================================================================
    // Capped Star Force Progression System (Deliverable A data model)
    // =======================================================================

    // Ranks — the rank catalog. Seeded from src/lib/ranks.ts by
    // progression.ensureRanks (called from the daily queue evaluation); the
    // UI falls back to the built-in ladder if the table hasn't been seeded.
    ranks: defineTable({
      key: v.string(), // RankKey, e.g. "lieutenant"
      label: v.string(), // display label, e.g. "Lieutenant Commander"
      tier: v.number(), // 7–11, 13 (tier 12 intentionally unused)
      order: v.number(), // ladder position (0-based)
      minXp: v.number(), // minimum TOTAL XP required
      flagOfficer: v.boolean(), // subject to the 10-seat hard cap
      maxActiveSeats: v.optional(v.number()), // 10 for Rear Admiral
      blurb: v.string(),
      // Operator-managed insignia image (uploaded from the Rank Ladder
      // console) — rendered on profiles, the High Command badge, and the
      // ladder table. Resolve with assets.coverUrl.
      imageStorageId: v.optional(v.id("_storage")),
      createdAt: v.number(),
    })
      .index("by_key", ["key"])
      .index("by_order", ["order"]),

    // UserXP ledger — one row per XP grant. Powers the 50 XP/day engagement
    // cap, the dashboard's XP history, and inactivity tracking.
    xpLedger: defineTable({
      userId: v.id("users"),
      amount: v.number(), // XP actually credited (after multipliers & caps)
      source: v.string(), // e.g. "daily_activity" | "quest_induction" | "signal_solve"
      category: v.string(), // daily / weekly / lore / story / milestone / other
      day: v.string(), // UTC day key "YYYY-MM-DD" (daily cap window)
      createdAt: v.number(),
    })
      .index("by_user_day", ["userId", "day"])
      .index("by_user_created", ["userId", "createdAt"])
      .index("by_day", ["day"])
      .index("by_user", ["userId"]),

    // OnboardingTasks — audited completion records for the Ensign induction
    // checklist. Live checklist state is DERIVED from real activity (see
    // progression.deriveChecklist); rows are written when a step is verified
    // complete so the audit trail survives.
    onboardingTasks: defineTable({
      userId: v.id("users"),
      taskKey: v.string(), // profile / ship / group / react / report / badge
      label: v.string(),
      completedAt: v.number(),
      createdAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_user_task", ["userId", "taskKey"]),

    // AdmiralQueue — the Rear Admiral waitlist and active seat registry.
    // Rows are created when a Captain crosses 35,000 total XP (status
    // "waiting"); the daily evaluateAdmiralQueue cron assigns up to 10 active
    // seats and applies the 45-day inactivity decay.
    //   waiting               — Rear Admiral Eligible, awaiting a seat
    //   active                — holds one of the 10 seats
    //   inactive_flag_officer — seat revoked after 45 idle days
    admiralQueue: defineTable({
      userId: v.id("users"),
      status: v.string(), // waiting / active / inactive_flag_officer
      totalXp: v.number(), // snapshot refreshed on evaluation (waitlist rank)
      joinedAt: v.number(),
      seatGrantedAt: v.optional(v.number()),
      seatRevokedAt: v.optional(v.number()),
      lastXpAt: v.optional(v.number()), // last observed XP activity
      updatedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_status", ["status"]),

    // =========================================================================
    // VISUAL CREATION SYSTEM — new tables for the visual canon pipeline only
    // (Visual Forge · Canon Image Library · Storyboards · Artist profiles ·
    //  canon approval workflow). Existing tables are untouched.
    // =========================================================================

    // A single uploaded visual asset (concept art, storyboard frame, portrait,
    // environment, mission poster/patch, gallery piece…).
    visualAssets: defineTable({
      authorId: v.id("users"),
      storageId: v.id("_storage"),
      fileName: v.string(),
      mimeType: v.string(),
      byteSize: v.number(),
      title: v.string(),
      description: v.optional(v.string()),
      // concept | storyboard | portrait | environment | poster | patch | gallery | other
      kind: v.string(),
      medium: v.optional(v.string()), // digital / ink / photo / 3d …
      folder: v.optional(v.string()), // gallery folder organization
      attribution: v.optional(v.string()), // public artist credit
      // Cross-links into the rest of the canon (string tags — no foreign keys
      // into species/technology/missions, whose schemas stay untouched).
      species: v.optional(v.string()),
      technology: v.optional(v.string()),
      faction: v.optional(v.string()),
      mission: v.optional(v.string()),
      era: v.optional(v.string()),
      // Canon approval workflow: pending → approved / rejected / needs_revision
      status: v.string(),
      reviewNote: v.optional(v.string()),
      downloadAllowed: v.boolean(), // configurable download permission
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_status", ["status"])
      .index("by_author", ["authorId"])
      .index("by_kind", ["kind"]),

    // Storyboard Builder documents — an ordered grid of panels.
    storyboards: defineTable({
      authorId: v.id("users"),
      title: v.string(),
      summary: v.optional(v.string()),
      panels: v.array(
        v.object({
          imageId: v.optional(v.id("visualAssets")),
          caption: v.optional(v.string()),
          scene: v.optional(v.string()),
        }),
      ),
      missionLink: v.optional(v.string()),
      speciesLink: v.optional(v.string()),
      characterLink: v.optional(v.string()),
      published: v.boolean(), // exported to the Canon Image Library
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("by_author", ["authorId"])
      .index("by_published", ["published"]),

    // Artist Profiles — /artists/:id
    artistProfiles: defineTable({
      userId: v.id("users"),
      displayName: v.string(),
      bio: v.optional(v.string()),
      mediums: v.optional(v.string()),
      photoAssetId: v.optional(v.id("visualAssets")),
      socialLinks: v.array(v.object({ label: v.string(), url: v.string() })),
      commissionAvailable: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.number(),
    }).index("by_user", ["userId"]),

    // ---------------------------------------------------------------------
    // Star Atlas (transferred from the Ultra Force project) — the native
    // galaxy view on /map. Data imported from ultra-force-db.zip; rows are
    // owned by the operator account but READS ARE SHARED (the whole fleet
    // sees one canon atlas), writes are operator-gated in the functions.
    // ---------------------------------------------------------------------

    starLore: defineTable({
      userId: v.id("users"),
      starId: v.string(),
      name: v.string(),
      defaultName: v.string(),
      posX: v.number(),
      posY: v.number(),
      posZ: v.number(),
      color: v.string(),
      size: v.number(),
      temperature: v.number(),
      magnitude: v.number(),
      loreNotes: v.optional(v.string()),
      isCustom: v.optional(v.boolean()),
      category: v.optional(
        v.union(
          v.literal("hero"),
          v.literal("villain"),
          v.literal("neutral"),
          v.literal("ancient"),
          v.literal("guardian"),
          v.literal("mystery"),
          v.literal("none"),
        ),
      ),
    })
      .index("by_user", ["userId"])
      .index("by_user_star", ["userId", "starId"]),

    // Warp lanes between atlas endpoints. Namespaced `galaxyLanes`: the
    // `warpLanes` name belongs to the live sector-map subsystem and
    // `atlasLanes` to the retired atlas3d backend. The transferred Ultra
    // Force table was empty (0 rows), so nothing needed migrating under any
    // old name.
    galaxyLanes: defineTable({
      userId: v.id("users"),
      name: v.string(),
      color: v.string(),
      // Endpoints are plain strings so warp gates can connect every level of
      // the map: quadrant / sector / star system doc ids, or stars (catalog
      // ids `hyg-*` and saved lore star ids).
      fromId: v.string(),
      toId: v.string(),
      // When set, `color` overrides the automatic level-based lane color.
      customColor: v.optional(v.boolean()),
      // Set when the row is mirrored from the Operator Console Sector Map
      // (see sectorMapMirror.ts) — the mirror only ever owns rows whose
      // sourceKey starts with `console:`.
      sourceKey: v.optional(v.string()),
    }).index("by_user", ["userId"]),

    // Galactic atlas hierarchy: quadrant -> sector -> star system
    quadrants: defineTable({
      userId: v.id("users"),
      name: v.string(),
      description: v.optional(v.string()),
      color: v.string(),
      order: v.number(),
      // See galaxyLanes.sourceKey — present on console-mirrored quadrants.
      sourceKey: v.optional(v.string()),
    }).index("by_user", ["userId"]),

    sectors: defineTable({
      userId: v.id("users"),
      quadrantId: v.id("quadrants"),
      name: v.string(),
      description: v.optional(v.string()),
      color: v.string(),
      order: v.number(),
      // Optional explicit map position (galaxy-local units) — set when the
      // entity is created by clicking a spot on the map.
      posX: v.optional(v.number()),
      posY: v.optional(v.number()),
      posZ: v.optional(v.number()),
      // See galaxyLanes.sourceKey — present on console-mirrored sectors.
      sourceKey: v.optional(v.string()),
    })
      .index("by_user", ["userId"])
      .index("by_quadrant", ["userId", "quadrantId"]),

    starSystems: defineTable({
      userId: v.id("users"),
      sectorId: v.id("sectors"),
      name: v.string(),
      description: v.optional(v.string()),
      color: v.string(),
      order: v.number(),
      // Optional explicit map position — e.g. Sagittarius A* Throne sits at
      // the exact galactic center [0, 0, 0].
      posX: v.optional(v.number()),
      posY: v.optional(v.number()),
      posZ: v.optional(v.number()),
      // Set when the system was seeded for a star in the star lore list.
      starId: v.optional(v.string()),
      // See galaxyLanes.sourceKey — present on console-mirrored systems.
      sourceKey: v.optional(v.string()),
    })
      .index("by_user", ["userId"])
      .index("by_sector", ["userId", "sectorId"]),

    // Warp gate nodes — namespaced `galaxyGates` (`warpGates` powers
    // SectorClaims / operator Sector Map; `atlasGates` belongs to the
    // retired atlas3d backend).
    galaxyGates: defineTable({
      userId: v.id("users"),
      name: v.string(),
      description: v.optional(v.string()),
      color: v.string(),
      level: v.union(
        v.literal("galaxy"), // quadrant hub — exactly one per quadrant
        v.literal("quadrant"),
        v.literal("sector"),
        v.literal("system"),
      ),
      quadrantId: v.optional(v.id("quadrants")),
      sectorId: v.optional(v.id("sectors")),
      systemId: v.optional(v.id("starSystems")),
      posX: v.number(),
      posY: v.number(),
      posZ: v.number(),
      order: v.number(),
    }).index("by_user", ["userId"]),

    // Public newsletter list — visitors who ask for the free briefing dossier
    // and the Monday digest. No account required.
    newsletterSubscribers: defineTable({
      email: v.string(),
      name: v.optional(v.string()),
      source: v.optional(v.string()),
      createdAt: v.number(),
      unsubscribedAt: v.optional(v.number()),
    }).index("by_email", ["email"]),

    // Site reviews — submissions made on /reviews. Operators approve before
    // anything renders publicly; only `status: "approved"` is ever returned
    // to the public query, so a pending draft can't leak onto the page.
    siteReviews: defineTable({
      userId: v.id("users"),
      /** Denormalized at submit time so the public list needs no join. */
      authorName: v.string(),
      callSign: v.optional(v.string()),
      role: v.optional(v.string()),
      headline: v.string(),
      body: v.string(),
      rating: v.number(),
      status: v.string(), // pending / approved / rejected
      createdAt: v.number(),
      decidedAt: v.optional(v.number()),
      decidedBy: v.optional(v.id("users")),
    })
      .index("by_status_created", ["status", "createdAt"])
      .index("by_user", ["userId"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;
