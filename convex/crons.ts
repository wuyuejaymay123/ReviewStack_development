import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.daily(
  "sweep expired resumes and notifications",
  { hourUTC: 6, minuteUTC: 0 },
  internal.retention.sweepExpired,
);

crons.interval(
  "sweep stale batches",
  { minutes: 30 },
  internal.screening.sweepStaleBatches,
);

crons.daily(
  "sweep expired subscriptions",
  { hourUTC: 7, minuteUTC: 0 },
  internal.billing.sweepExpiredSubscriptions,
);

export default crons;
