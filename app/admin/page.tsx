import Link from "next/link";
import type { Metadata } from "next";
import { AdminHeader } from "@/app/admin/components/admin-header";
import { RunFollowupsButton } from "@/app/admin/components/run-followups-button";
import { StageQuickAction } from "@/app/admin/components/stage-menu";
import { requireAdminSession } from "@/lib/auth";
import type { InquiryRecord } from "@/lib/database.types";
import {
  INQUIRY_STAGES,
  INQUIRY_STAGE_LABELS,
} from "@/lib/inquiry-stages";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { timeAgo } from "@/lib/time";

const overdueThresholdMs = 24 * 60 * 60 * 1000;

export const metadata: Metadata = {
  title: "Inquiry pipeline | LeadFlow",
};

export default async function AdminDashboardPage() {
  await requireAdminSession();

  const supabase = createSupabaseAdminClient();
  const [
    { data: inquiries, error },
    { data: latestFollowup, error: followupError },
  ] = await Promise.all([
    supabase
      .from("inquiries")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("email_log")
      .select("created_at")
      .in("kind", ["overdue_reminder", "quote_followup"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (followupError) {
    throw new Error(`Unable to load follow-up activity: ${followupError.message}`);
  }

  if (error) {
    throw new Error(`Unable to load inquiry pipeline: ${error.message}`);
  }

  const currentInquiries = inquiries;

  const now = Date.now();
  const overdueCount = currentInquiries.filter(
    (inquiry) =>
      inquiry.stage === "new" &&
      now - Date.parse(inquiry.created_at) > overdueThresholdMs,
  ).length;

  return (
    <div className="admin-shell min-h-screen bg-bg text-ink">
      <AdminHeader />
      <main className="mx-auto max-w-7xl px-5 pb-12 sm:px-8 lg:px-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight text-ink">
              Inquiry pipeline
            </h1>
            <p className="mt-2 text-base text-muted">
              Every inquiry, and what happens next.
            </p>
          </div>
          <RunFollowupsButton
            lastRun={
              latestFollowup?.created_at
                ? timeAgo(latestFollowup.created_at, now)
                : "Not run yet"
            }
          />
        </div>

        <section
          aria-label="Pipeline summary"
          className="mb-8 grid grid-cols-2 border-y border-line md:grid-cols-4"
        >
          <SummaryStat label="Total inquiries" value={currentInquiries.length} />
          <SummaryStat
            label="New"
            value={currentInquiries.filter((inquiry) => inquiry.stage === "new").length}
          />
          <SummaryStat label="Overdue" value={overdueCount} isOverdue />
          <SummaryStat
            label="Booked"
            value={currentInquiries.filter((inquiry) => inquiry.stage === "booked").length}
          />
        </section>

        <div className="-mx-5 snap-x snap-mandatory overflow-x-auto px-5 pb-5 sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10 xl:snap-none">
          <div className="admin-board-grid grid w-max grid-flow-col auto-cols-[85vw] gap-4 md:auto-cols-[280px] xl:w-full xl:grid-flow-row xl:grid-cols-5 xl:auto-cols-auto">
            {INQUIRY_STAGES.map((stage) => {
              const stageInquiries = currentInquiries
                .filter((inquiry) => inquiry.stage === stage)
                .sort((first, second) =>
                  compareInquiries(first, second, stage, now),
                );

              return (
                <section
                  aria-labelledby={`stage-${stage}`}
                  className="admin-column min-w-0 snap-start rounded-xl p-3"
                  key={stage}
                >
                  <div className="mb-3 flex min-h-11 items-center gap-2 px-1">
                    <span
                      aria-hidden="true"
                      className={`size-2.5 shrink-0 rounded-full ${stageDotClass[stage]}`}
                    />
                    <h2
                      className="text-base font-semibold text-ink"
                      id={`stage-${stage}`}
                    >
                      {INQUIRY_STAGE_LABELS[stage]}
                    </h2>
                    <span className="text-base font-medium text-muted">
                      {stageInquiries.length}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {stageInquiries.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-line bg-surface px-4 py-8 text-center text-base text-muted">
                        Nothing here yet
                      </p>
                    ) : (
                      stageInquiries.map((inquiry) => (
                        <InquiryCard
                          inquiry={inquiry}
                          key={inquiry.id}
                          now={now}
                          overdue={
                            stage === "new" &&
                            now - Date.parse(inquiry.created_at) >
                              overdueThresholdMs
                          }
                        />
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}

const stageDotClass: Record<(typeof INQUIRY_STAGES)[number], string> = {
  new: "bg-brand",
  contacted: "bg-muted",
  quote_sent: "bg-ink",
  booked: "bg-brand",
  lost: "bg-line",
};

function SummaryStat({
  label,
  value,
  isOverdue = false,
}: {
  label: string;
  value: number;
  isOverdue?: boolean;
}) {
  return (
    <div className="admin-stat flex min-h-24 flex-col justify-center border-b border-line px-4 py-3 first:pl-0 odd:border-r md:border-b-0 md:odd:border-r-0">
      <p className="text-base font-medium text-muted">{label}</p>
      <p
        className={`mt-1 font-heading text-[28px] font-semibold leading-none tabular-nums ${
          isOverdue && value > 0 ? "text-danger" : "text-brand"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function InquiryCard({
  inquiry,
  now,
  overdue,
}: {
  inquiry: InquiryRecord;
  now: number;
  overdue: boolean;
}) {
  return (
    <article className="admin-card flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-surface">
      <div className="flex flex-1 flex-col p-4">
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="min-w-0 flex-1 text-base font-semibold text-ink">
              <Link
                className="inline-flex min-h-11 w-full min-w-0 items-center truncate underline-offset-4 hover:text-brand hover:underline"
                href={`/admin/inquiries/${encodeURIComponent(inquiry.id)}`}
                title={inquiry.name}
              >
                {inquiry.name}
              </Link>
            </h3>
            {overdue && (
              <span className="shrink-0 whitespace-nowrap rounded-full border border-danger px-2 py-0.5 text-[13px] font-semibold leading-[18px] text-danger">
                Overdue
              </span>
            )}
          </div>
          <p className="mt-1 truncate text-sm text-muted">{inquiry.service}</p>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 text-sm">
          <span className="truncate font-medium text-muted">
            {inquiry.assigned_to ?? "Unassigned"}
          </span>
          <time
            className="shrink-0 text-muted"
            dateTime={inquiry.created_at}
            title={new Date(inquiry.created_at).toLocaleString()}
          >
            {timeAgo(inquiry.created_at, now)}
          </time>
        </div>
        <p
          className="mt-3 min-w-0 truncate text-sm leading-5 text-muted"
          title={inquiry.message}
        >
          {inquiry.message}
        </p>
      </div>
      <div className="border-t border-line p-3">
        <StageQuickAction inquiryId={inquiry.id} currentStage={inquiry.stage} />
      </div>
    </article>
  );
}

function compareInquiries(
  first: InquiryRecord,
  second: InquiryRecord,
  stage: InquiryRecord["stage"],
  now: number,
) {
  if (stage === "new") {
    const firstOverdue =
      now - Date.parse(first.created_at) > overdueThresholdMs;
    const secondOverdue =
      now - Date.parse(second.created_at) > overdueThresholdMs;

    if (firstOverdue !== secondOverdue) {
      return firstOverdue ? -1 : 1;
    }
    if (firstOverdue && secondOverdue) {
      return Date.parse(first.created_at) - Date.parse(second.created_at);
    }
  }

  return Date.parse(second.created_at) - Date.parse(first.created_at);
}
