import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/app/admin/components/admin-header";
import { StageMenu } from "@/app/admin/components/stage-menu";
import { requireAdminSession } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { timeAgo } from "@/lib/time";

export default async function InquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession();
  const { id } = await params;
  const supabase = createSupabaseAdminClient();
  const { data: inquiry, error } = await supabase
    .from("inquiries")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load inquiry details: ${error.message}`);
  }
  if (!inquiry) {
    notFound();
  }

  const { data: emailActivity, error: activityError } = await supabase
    .from("email_log")
    .select("id, created_at, kind, to_email, status")
    .eq("inquiry_id", id)
    .order("created_at", { ascending: true });

  if (activityError) {
    throw new Error(`Unable to load inquiry activity: ${activityError.message}`);
  }

  return (
    <div className="min-h-screen bg-cream text-ink">
      <AdminHeader />
      <main className="mx-auto max-w-3xl px-5 pb-16 sm:px-8">
        <Link
          className="text-sm font-semibold text-teal hover:underline"
          href="/admin"
        >
          ← Back to pipeline
        </Link>

        <article className="mt-6 rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal">
                Inquiry details
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
                {inquiry.name}
              </h1>
              <p className="mt-2 text-sm text-muted">
                {inquiry.service} · Assigned to {inquiry.assigned_to ?? "Unassigned"}
              </p>
            </div>
            <time
              className="text-sm text-muted"
              dateTime={inquiry.created_at}
              title={new Date(inquiry.created_at).toLocaleString()}
            >
              Received {timeAgo(inquiry.created_at)}
            </time>
          </div>

          <div className="mt-8 border-t border-line pt-6">
            <h2 className="text-sm font-semibold text-ink">Contact details</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-muted">Email</dt>
                <dd className="mt-1 break-all text-sm font-medium text-teal">
                  <a href={`mailto:${inquiry.email}`}>{inquiry.email}</a>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Phone</dt>
                <dd className="mt-1 text-sm font-medium text-teal">
                  {inquiry.phone ? (
                    <a href={`tel:${inquiry.phone}`}>{inquiry.phone}</a>
                  ) : (
                    "Not provided"
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-8 border-t border-line pt-6">
            <h2 className="text-sm font-semibold text-ink">Message</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted">
              {inquiry.message}
            </p>
          </div>

          <div className="mt-8 border-t border-line pt-6">
            <h2 className="mb-3 text-sm font-semibold text-ink">Move to another stage</h2>
            <StageMenu inquiryId={inquiry.id} currentStage={inquiry.stage} />
          </div>

          <div className="mt-8 border-t border-line pt-6">
            <h2 className="text-sm font-semibold text-ink">Activity</h2>
            <ol className="mt-4 space-y-4">
              <li className="flex items-start justify-between gap-4 text-sm">
                <span className="font-medium text-ink">Inquiry received</span>
                <time
                  className="shrink-0 text-muted"
                  dateTime={inquiry.created_at}
                  title={new Date(inquiry.created_at).toLocaleString()}
                >
                  {timeAgo(inquiry.created_at)}
                </time>
              </li>
              {emailActivity.map((activity) => (
                <li
                  className="flex items-start justify-between gap-4 text-sm"
                  key={activity.id}
                >
                  <span className="min-w-0">
                    <span className="font-medium text-ink">
                      {activity.kind === "confirmation"
                        ? "Confirmation email"
                        : activity.kind === "team_notification"
                          ? "Team notification"
                          : activity.kind === "overdue_reminder"
                            ? "Overdue reminder"
                            : "Quote follow-up"}{" "}
                      {activity.status}
                    </span>
                    <span className="mt-1 block break-all text-xs text-muted">
                      To {activity.to_email}
                    </span>
                  </span>
                  <time
                    className="shrink-0 text-muted"
                    dateTime={activity.created_at}
                    title={new Date(activity.created_at).toLocaleString()}
                  >
                    {timeAgo(activity.created_at)}
                  </time>
                </li>
              ))}
            </ol>
          </div>
        </article>
      </main>
    </div>
  );
}
