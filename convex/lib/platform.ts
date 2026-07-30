import type { GenericMutationCtx, GenericQueryCtx } from "convex/server";
import type { DataModel } from "../_generated/dataModel";

type Ctx = GenericQueryCtx<DataModel> | GenericMutationCtx<DataModel>;

const PLATFORM_KEY = "default";

export async function writesEnabled(ctx: Ctx): Promise<boolean> {
  const row = await ctx.db
    .query("platformSettings")
    .withIndex("by_key", (q) => q.eq("key", PLATFORM_KEY))
    .unique();
  // Default: writes on when unset
  return row?.writesEnabled ?? true;
}

export async function assertWritesEnabled(ctx: Ctx): Promise<void> {
  if (!(await writesEnabled(ctx))) {
    throw new Error(
      "ReviewStack is in maintenance mode. Uploads and new analyses are paused. Contact wuyuejaymay@gmail.com",
    );
  }
}
