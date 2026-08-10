/** Loose UI helpers until `npx convex dev` regenerates typed API. */
export type JobListItem = {
  _id: string;
  title: string;
  status: "active" | "archived";
  hasConfirmedRubric: boolean;
  resumeCount: number;
  unreviewedCount: number;
};

export type AttentionItem = {
  jobId: string;
  title: string;
  kind: "unreviewed" | "failed" | "rubric";
  detail: string;
};

export type RecentJob = {
  id: string;
  title: string;
  status: string;
  unreviewed: number;
  resumeCount: number;
  updatedAt: number;
};

export type CandidateRow = {
  _id: string;
  fileName: string;
  status: string;
  totalScore?: number;
  mustHaveSignal?: {
    ok: number;
    needsLook: number;
    highRisk: number;
    totalMustHave: number;
  } | null;
  humanReview:
    | "unreviewed"
    | "needs_further_review"
    | "advance"
    | "do_not_proceed";
};
