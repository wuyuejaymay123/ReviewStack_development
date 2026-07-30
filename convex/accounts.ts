import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getIdentity, remainingAnalyses, requireIdentity } from "./lib/auth";

const TRIAL_ANALYSES = 10;

export const current = query({
  args: {},
  handler: async (ctx) => {
    const identity = await getIdentity(ctx);
    if (!identity) return null;
    const { user, account } = identity;
    return {
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        imageUrl: user.imageUrl,
      },
      account: {
        id: account._id,
        name: account.name,
        timezone: account.timezone,
        subscriptionStatus: account.subscriptionStatus,
        analysesRemaining: remainingAnalyses(account),
        trialAnalysesRemaining: account.trialAnalysesRemaining,
        monthlyAnalysesRemaining: account.monthlyAnalysesRemaining,
        topupAnalysesRemaining: account.topupAnalysesRemaining,
        currentPeriodEnd: account.currentPeriodEnd,
        gracePeriodEndsAt: account.gracePeriodEndsAt,
      },
    };
  },
});

export const ensure = mutation({
  args: {
    timezone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const auth = await ctx.auth.getUserIdentity();
    if (!auth) {
      throw new Error("Unauthorized");
    }

    const existingUsers = await ctx.db
      .query("users")
      .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", auth.subject))
      .collect();

    if (existingUsers.length > 0) {
      const existing = existingUsers.sort((a, b) => a.createdAt - b.createdAt)[0];
      const account = await ctx.db.get(existing.accountId);
      if (!account) throw new Error("Account missing");
      return { userId: existing._id, accountId: account._id };
    }

    const now = Date.now();
    const email = auth.email ?? `${auth.subject}@users.clerk`;
    const name =
      auth.name ?? auth.nickname ?? email.split("@")[0] ?? "HR User";
    const timezone = args.timezone ?? "America/New_York";

    const accountId = await ctx.db.insert("accounts", {
      name: `${name}'s workspace`,
      timezone,
      trialAnalysesRemaining: TRIAL_ANALYSES,
      monthlyAnalysesRemaining: 0,
      topupAnalysesRemaining: 0,
      subscriptionStatus: "trial",
      createdAt: now,
    });

    await ctx.db.insert("quotaLedger", {
      accountId,
      kind: "grant_trial",
      amount: TRIAL_ANALYSES,
      source: "trial",
      note: "Initial trial grant",
      createdAt: now,
    });

    const userId = await ctx.db.insert("users", {
      clerkUserId: auth.subject,
      email,
      name,
      imageUrl: auth.pictureUrl,
      accountId,
      createdAt: now,
    });

    // Race: another ensure may have inserted in parallel — keep oldest only
    const allUsers = await ctx.db
      .query("users")
      .withIndex("by_clerk_user", (q) => q.eq("clerkUserId", auth.subject))
      .collect();
    if (allUsers.length > 1) {
      const keeper = allUsers.sort((a, b) => a.createdAt - b.createdAt)[0];
      for (const u of allUsers) {
        if (u._id === keeper._id) continue;
        await ctx.db.delete(u._id);
        const orphanAccount = await ctx.db.get(u.accountId);
        if (orphanAccount) {
          const ledger = await ctx.db
            .query("quotaLedger")
            .withIndex("by_account", (q) => q.eq("accountId", orphanAccount._id))
            .collect();
          for (const row of ledger) await ctx.db.delete(row._id);
          await ctx.db.delete(orphanAccount._id);
        }
      }
      return { userId: keeper._id, accountId: keeper.accountId };
    }

    return { userId, accountId };
  },
});

export const updateTimezone = mutation({
  args: { timezone: v.string() },
  handler: async (ctx, args) => {
    const { account } = await requireIdentity(ctx);
    await ctx.db.patch(account._id, { timezone: args.timezone });
  },
});

/**
 * Cascade-delete Account data. Does not cancel Paddle — UI must warn.
 * Clerk identity remains until the user deletes it in Clerk Account portal.
 */
export const deleteAccount = mutation({
  args: {
    confirmEmail: v.string(),
  },
  handler: async (ctx, args) => {
    const { user, account } = await requireIdentity(ctx);
    if (args.confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
      throw new Error("Email confirmation does not match");
    }

    if (
      account.subscriptionStatus === "active" ||
      account.subscriptionStatus === "past_due"
    ) {
      throw new Error(
        "Cancel your Paddle subscription first, then delete the account",
      );
    }

    const jobs = await ctx.db
      .query("jobPostings")
      .withIndex("by_account", (q) => q.eq("accountId", account._id))
      .collect();

    for (const job of jobs) {
      const jds = await ctx.db
        .query("jobDescriptionVersions")
        .withIndex("by_job", (q) => q.eq("jobPostingId", job._id))
        .collect();
      for (const jd of jds) await ctx.db.delete(jd._id);

      const rubrics = await ctx.db
        .query("scoringRubricVersions")
        .withIndex("by_job", (q) => q.eq("jobPostingId", job._id))
        .collect();
      for (const r of rubrics) await ctx.db.delete(r._id);

      const resumes = await ctx.db
        .query("resumeFiles")
        .withIndex("by_job", (q) => q.eq("jobPostingId", job._id))
        .collect();
      for (const resume of resumes) {
        const results = await ctx.db
          .query("analysisResults")
          .withIndex("by_resume", (q) => q.eq("resumeFileId", resume._id))
          .collect();
        for (const res of results) await ctx.db.delete(res._id);
        if (resume.storageId) {
          try {
            await ctx.storage.delete(resume.storageId);
          } catch {
            /* ignore */
          }
        }
        if (resume.extractedTextStorageId) {
          try {
            await ctx.storage.delete(resume.extractedTextStorageId);
          } catch {
            /* ignore */
          }
        }
        await ctx.db.delete(resume._id);
      }

      await ctx.db.delete(job._id);
    }

    const batches = await ctx.db
      .query("batches")
      .withIndex("by_account", (q) => q.eq("accountId", account._id))
      .collect();
    for (const b of batches) await ctx.db.delete(b._id);

    const notes = await ctx.db
      .query("notifications")
      .withIndex("by_account", (q) => q.eq("accountId", account._id))
      .collect();
    for (const n of notes) await ctx.db.delete(n._id);

    const ledger = await ctx.db
      .query("quotaLedger")
      .withIndex("by_account", (q) => q.eq("accountId", account._id))
      .collect();
    for (const row of ledger) await ctx.db.delete(row._id);

    await ctx.db.delete(user._id);
    await ctx.db.delete(account._id);

    return { deleted: true as const };
  },
});
