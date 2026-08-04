"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAction, useMutation } from "convex/react";
import { AppShell } from "@/components/AppShell";
import { api } from "@convex/_generated/api";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function NewJobPage() {
  const { t } = useI18n();
  const router = useRouter();
  const create = useMutation(api.jobs.create);
  const generateRubric = useAction(api.rubricActions.generateForJob);
  const [title, setTitle] = useState("");
  const [jdText, setJdText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [phase, setPhase] = useState<"form" | "generating">("form");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    let jobPostingId: string | null = null;
    try {
      const created = await create({ title, jdText });
      jobPostingId = created.jobPostingId;
      setPhase("generating");
      try {
        const result = await Promise.race([
          generateRubric({ jobPostingId: created.jobPostingId }),
          new Promise<never>((_, reject) =>
            window.setTimeout(
              () => reject(new Error("Rubric generation timed out")),
              90_000,
            ),
          ),
        ]);
        if (result && "ok" in result && result.ok === false) {
          // Job exists with fallback criteria — open detail so user sees error
          router.push(`/app/jobs/${created.jobPostingId}`);
          return;
        }
      } catch {
        // Generation failed/timed out — still open job (draft has generationError)
        router.push(`/app/jobs/${created.jobPostingId}`);
        return;
      }
      router.push(`/app/jobs/${created.jobPostingId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("jobsNew.failed"));
      setSaving(false);
      setPhase("form");
      if (jobPostingId) {
        router.push(`/app/jobs/${jobPostingId}`);
      }
    }
  }

  useEffect(() => {
    // no-op
  }, []);

  return (
    <AppShell title={t("jobsNew.title")} subtitle={t("jobsNew.subtitle")}>
      {phase === "generating" ? (
        <div className="rounded-lg border border-border bg-surface px-6 py-12 text-center text-sm text-ink-secondary">
          {t("jobsNew.generating")}
        </div>
      ) : (
        <form
          onSubmit={onSubmit}
          className="max-w-2xl space-y-5 rounded-lg border border-border bg-surface p-6"
        >
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-ink">
              {t("jobsNew.jobTitle")}
            </span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-teal"
              placeholder={t("jobsNew.jobTitlePh")}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-ink">
              {t("jobsNew.jd")}
            </span>
            <textarea
              required
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              rows={14}
              className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-teal"
              placeholder={t("jobsNew.jdPh")}
            />
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-teal px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-hover disabled:opacity-60"
          >
            {saving ? t("jobsNew.creating") : t("jobsNew.continue")}
          </button>
        </form>
      )}
    </AppShell>
  );
}
