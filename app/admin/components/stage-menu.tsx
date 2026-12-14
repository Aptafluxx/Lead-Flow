import { updateInquiryStage } from "@/app/admin/actions";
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
    <form action={updateInquiryStage} className="flex items-center gap-2">
      <input name="id" type="hidden" value={inquiryId} />
      <label className="sr-only" htmlFor={`stage-${inquiryId}`}>
        Move inquiry to another stage
      </label>
      <select
        className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-teal focus:ring-2 focus:ring-teal/15"
        defaultValue=""
        id={`stage-${inquiryId}`}
        name="stage"
        required
      >
        <option disabled value="">
          Move to…
        </option>
        {INQUIRY_STAGES.filter((stage) => stage !== currentStage).map(
          (stage) => (
            <option key={stage} value={stage}>
              {INQUIRY_STAGE_LABELS[stage]}
            </option>
          ),
        )}
      </select>
      <button
        className="rounded-lg bg-teal px-3 py-2 text-xs font-semibold text-cream transition hover:bg-teal-hover"
        type="submit"
      >
        Move
      </button>
    </form>
  );
}
