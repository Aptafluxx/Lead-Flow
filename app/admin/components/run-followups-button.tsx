"use client";

import { useActionState } from "react";
import {
  runFollowupsNow,
  type RunFollowupsState,
} from "@/app/admin/actions";

const initialState: RunFollowupsState = {};

export function RunFollowupsButton({ lastRun }: { lastRun: string }) {
  const [state, formAction, isPending] = useActionState(
    runFollowupsNow,
    initialState,
  );
  const result = state.summary
    ? `Sent ${state.summary.remindersSent} reminders and ${state.summary.followupsSent} follow-ups.${
        state.summary.failed > 0 ? ` ${state.summary.failed} failed.` : ""
      }`
    : state.error;

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <form action={formAction}>
        <button
          className="min-h-11 rounded-full bg-brand px-5 text-base font-semibold text-brand-ink hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isPending}
          type="submit"
        >
          {isPending ? "Running follow-ups…" : "Run follow-ups now"}
        </button>
      </form>
      <p
        aria-live="polite"
        className={`min-h-5 text-sm ${
          state.error ? "text-danger" : "text-muted"
        }`}
      >
        {result}
      </p>
      <p className="text-sm text-muted">Last follow-up run: {lastRun}</p>
    </div>
  );
}
