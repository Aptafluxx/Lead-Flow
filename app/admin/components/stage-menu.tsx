"use client";

import { updateInquiryStage } from "@/app/admin/actions";
import { useFormStatus } from "react-dom";
import {
  INQUIRY_STAGES,
  INQUIRY_STAGE_LABELS,
  type InquiryStage,
} from "@/lib/inquiry-stages";

type StageMenuProps = {
  inquiryId: string;
  currentStage: InquiryStage;
};

export function StageMenu({ inquiryId, currentStage }: StageMenuProps) {
  return (
    <form action={updateInquiryStage} className="flex flex-col gap-3 sm:flex-row">
      <input name="id" type="hidden" value={inquiryId} />
      <label className="sr-only" htmlFor={`stage-${inquiryId}`}>
        Move inquiry to another stage
      </label>
      <select
        className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-base font-medium text-ink"
        defaultValue={currentStage}
        id={`stage-${inquiryId}`}
        name="stage"
        required
      >
        {INQUIRY_STAGES.map((stage) => (
          <option key={stage} value={stage}>
            {INQUIRY_STAGE_LABELS[stage]}
          </option>
        ))}
      </select>
      <button
        className="min-h-11 rounded-lg bg-brand px-5 text-base font-semibold text-brand-ink hover:bg-ink"
        type="submit"
      >
        Move
      </button>
    </form>
  );
}

const nextStages: Partial<
  Record<InquiryStage, { stage: InquiryStage; label: string }>
> = {
  new: { stage: "contacted", label: "Mark contacted" },
  contacted: { stage: "quote_sent", label: "Quote sent" },
  quote_sent: { stage: "booked", label: "Mark booked" },
  lost: { stage: "new", label: "Reopen" },
};

export function StageQuickAction({
  inquiryId,
  currentStage,
}: StageMenuProps) {
  const next = nextStages[currentStage];

  if (!next) {
    return (
      <div className="flex min-h-11 items-center justify-center gap-2 text-base font-medium text-muted">
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-5">
          <path
            d="m4.5 10 3.5 3.5 7.5-7.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Booked
      </div>
    );
  }

  return (
    <form action={updateInquiryStage}>
      <input name="id" type="hidden" value={inquiryId} />
      <input name="stage" type="hidden" value={next.stage} />
      <QuickActionButton label={next.label} />
    </form>
  );
}

function QuickActionButton({ label }: { label: string }) {
  const { pending } = useFormStatus();

  return (
    <button
      className="min-h-11 w-full rounded-lg border border-brand bg-surface px-3 text-base font-semibold text-brand hover:bg-tint disabled:cursor-not-allowed disabled:opacity-60"
      disabled={pending}
      type="submit"
    >
      {pending ? "Moving..." : label}
    </button>
  );
}
