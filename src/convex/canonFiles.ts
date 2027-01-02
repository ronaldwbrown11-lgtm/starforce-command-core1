import { internalQuery } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

// =========================================================================
// Canon files — attachments on approved Lore Library items.
//
// The canon scanner runs in the Node runtime and can fetch storage files,
// but queries are where the database is read. This lists every approved
// Lore Library item that has an uploaded file; the action decides which
// ones it can read as text (PDF / DOCX / plain text) and extracts them.
// =========================================================================

export type CanonLibraryFile = {
  title: string;
  storageId: Id<"_storage">;
  fileName: string;
  mimeType: string;
};

export const libraryItems = internalQuery({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("loreLibrary")
      .withIndex("by_status", (q) => q.eq("status", "approved"))
      .order("desc")
      .collect();
    return rows.map((r) => ({
      title: r.title,
      loreType: r.loreType,
      hasFile: Boolean(r.fileStorageId && r.fileMeta),
      fileName: r.fileMeta?.fileName ?? null,
      databaseUrl: r.databaseUrl ?? null,
    }));
  },
});

export const libraryFiles = internalQuery({
  args: {},
  handler: async (ctx): Promise<CanonLibraryFile[]> => {
    const rows = await ctx.db
      .query("loreLibrary")
      .withIndex("by_status", (q) => q.eq("status", "approved"))
      .order("desc")
      .collect();
    const out: CanonLibraryFile[] = [];
    for (const r of rows) {
      if (!r.fileStorageId || !r.fileMeta) continue;
      out.push({
        title: r.title,
        storageId: r.fileStorageId,
        fileName: r.fileMeta.fileName,
        mimeType: r.fileMeta.mimeType,
      });
    }
    return out;
  },
});
