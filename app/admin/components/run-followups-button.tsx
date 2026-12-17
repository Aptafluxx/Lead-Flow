"use client";

import { useActionState } from "react";
import {
  runFollowupsNow,
  type RunFollowupsState,
} from "@/app/admin/actions";

const initialState: RunFollowupsState = {};

export function RunFollowupsButton() {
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
          className="rounded-full bg-teal px-4 py-2.5 text-sm font-semibold text-cream transition hover:bg-teal-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isPending}
          type="submit"
        >
          {isPending ? "Running follow-ups…" : "Run follow-ups now"}
        </button>
      </form>
      <p
        aria-live="polite"
        className={`min-h-5 text-xs ${
          state.error ? "text-error" : "text-muted"
        }`}
      >
        {result}
      </p>
    </div>
  );
}
