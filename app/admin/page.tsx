import Link from "next/link";
import { AdminHeader } from "@/app/admin/components/admin-header";
import { RunFollowupsButton } from "@/app/admin/components/run-followups-button";
import { StageMenu } from "@/app/admin/components/stage-menu";
import { requireAdminSession } from "@/lib/auth";
import type { InquiryRecord } from "@/lib/database.types";
import {
  INQUIRY_STAGES,
  INQUIRY_STAGE_LABELS,
} from "@/lib/inquiry-stages";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { timeAgo } from "@/lib/time";

const overdueThresholdMs = 24 * 60 * 60 * 1000;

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
    <div className="min-h-screen bg-cream text-ink">
      <AdminHeader />
      <main className="mx-auto max-w-7xl px-5 pb-12 sm:px-8 lg:px-10">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal">
              Cedar &amp; Co. Cleaning
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
              Inquiry pipeline
            </h1>
            <p className="mt-2 text-sm text-muted">
              Keep every conversation moving, one thoughtful step at a time.
            </p>
          </div>
          <RunFollowupsButton />
        </div>

        <section
          aria-label="Pipeline summary"
          className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          <SummaryCard label="Total inquiries" value={currentInquiries.length} />
          <SummaryCard
            label="New"
            value={currentInquiries.filter((inquiry) => inquiry.stage === "new").length}
          />
          <SummaryCard label="Overdue" value={overdueCount} isOverdue />
          <SummaryCard
            label="Booked"
            value={currentInquiries.filter((inquiry) => inquiry.stage === "booked").length}
          />
        </section>
        <p className="mb-6 text-xs text-muted">
          Last follow-up run:{" "}
          {latestFollowup?.created_at
            ? timeAgo(latestFollowup.created_at, now)
            : "Not run yet"}
        </p>

        <div className="-mx-5 overflow-x-auto px-5 pb-5 sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10">
          <div className="grid w-max grid-flow-col auto-cols-[minmax(252px,1fr)] gap-4 xl:w-full xl:grid-flow-row xl:grid-cols-5 xl:auto-cols-auto">
            {INQUIRY_STAGES.map((stage) => {
              const stageInquiries = currentInquiries
                .filter((inquiry) => inquiry.stage === stage)
                .sort((first, second) =>
                  compareInquiries(first, second, stage, now),
                );

              return (
                <section
                  aria-labelledby={`stage-${stage}`}
                  className="min-w-0"
                  key={stage}
                >
                  <div className="mb-3 flex items-center justify-between px-1">
                    <h2
                      className="text-sm font-semibold text-ink"
                      id={`stage-${stage}`}
                    >
                      {INQUIRY_STAGE_LABELS[stage]}
                    </h2>
                    <span className="rounded-full bg-teal/10 px-2 py-0.5 text-xs font-semibold text-teal">
                      {stageInquiries.length}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {stageInquiries.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
                        Nothing here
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

function SummaryCard({
  label,
  value,
  isOverdue = false,
}: {
  label: string;
  value: number;
  isOverdue?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-4 py-3.5">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p
        className={`mt-1 text-2xl font-semibold tracking-tight ${
          isOverdue && value > 0 ? "text-error" : "text-teal"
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
    <article className="overflow-hidden rounded-2xl border border-line bg-surface transition hover:border-teal/40">
      <Link
        className="block p-4 pb-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal"
        href={`/admin/inquiries/${encodeURIComponent(inquiry.id)}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-ink">
              {inquiry.name}
            </h3>
            <p className="mt-1 truncate text-xs text-muted">{inquiry.service}</p>
          </div>
          {overdue && (
            <span className="shrink-0 rounded-full bg-error-soft px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-error">
              Overdue
            </span>
          )}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2 text-xs">
          <span className="truncate font-medium text-teal">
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
          className="mt-3 line-clamp-1 text-xs leading-5 text-muted"
          title={inquiry.message}
        >
          {inquiry.message}
        </p>
      </Link>
      <div className="border-t border-line px-3 py-2.5">
        <StageMenu inquiryId={inquiry.id} currentStage={inquiry.stage} />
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
