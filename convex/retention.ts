import { internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";

const BATCH = 50;

/** Delete expired resume files (+ analyses) and expired notifications. */
export const sweepExpired = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    const expiredResumes = await ctx.db
      .query("resumeFiles")
      .withIndex("by_expires", (q) => q.lte("expiresAt", now))
      .take(BATCH);

    for (const resume of expiredResumes) {
      const results = await ctx.db
        .query("analysisResults")
        .withIndex("by_resume", (q) => q.eq("resumeFileId", resume._id))
        .collect();
      for (const r of results) {
        await ctx.db.delete(r._id);
      }
      if (resume.contentHash && resume.contentHash !== "pending") {
        const claims = await ctx.db
          .query("contentHashClaims")
          .withIndex("by_job_and_hash", (q) =>
            q
              .eq("jobPostingId", resume.jobPostingId)
              .eq("contentHash", resume.contentHash),
          )
          .collect();
        for (const c of claims) {
          if (c.resumeFileId === resume._id) await ctx.db.delete(c._id);
        }
      }
      if (resume.storageId) {
        const uploadClaim = await ctx.db
          .query("uploadClaims")
          .withIndex("by_storage", (q) =>
            q.eq("storageId", resume.storageId!),
          )
          .unique();
        if (uploadClaim) await ctx.db.delete(uploadClaim._id);
        try {
          await ctx.storage.delete(resume.storageId);
        } catch {
          // ignore missing blob
        }
      }
      if (resume.extractedTextStorageId) {
        try {
          await ctx.storage.delete(resume.extractedTextStorageId);
        } catch {
          // ignore
        }
      }
      await ctx.db.delete(resume._id);
    }

    // Notifications: scan recent by created and filter expires
    // (no expires index — take a page of old notifications via account scan is heavy;
    // use createdAt heuristically: anything older than 40 days)
    const cutoff = now - 40 * 24 * 60 * 60 * 1000;
    const notes = await ctx.db.query("notifications").take(200);
    let deletedNotes = 0;
    for (const n of notes) {
      if (n.expiresAt <= now || n.createdAt < cutoff) {
        await ctx.db.delete(n._id);
        deletedNotes += 1;
        if (deletedNotes >= BATCH) break;
      }
    }

    if (expiredResumes.length === BATCH) {
      await ctx.scheduler.runAfter(0, internal.retention.sweepExpired, {});
    }

    return {
      resumesDeleted: expiredResumes.length,
      notificationsDeleted: deletedNotes,
    };
  },
});
