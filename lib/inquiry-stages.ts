export const INQUIRY_STAGES = [
  "new",
  "contacted",
  "quote_sent",
  "booked",
  "lost",
] as const;

export type InquiryStage = (typeof INQUIRY_STAGES)[number];

export const INQUIRY_STAGE_LABELS: Record<InquiryStage, string> = {
  new: "New",
  contacted: "Contacted",
  quote_sent: "Quote sent",
  booked: "Booked",
  lost: "Lost",
};
