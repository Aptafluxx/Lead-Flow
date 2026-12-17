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
    <div className="admin-shell min-h-screen bg-bg text-ink">
      <AdminHeader />
      <main className="mx-auto max-w-3xl px-5 pb-16 sm:px-8">
        <Link
          className="inline-flex min-h-11 items-center text-base font-semibold text-brand underline-offset-4 hover:underline"
          href="/admin"
        >
          Back to pipeline
        </Link>

        <article className="mt-5">
          <header className="border-b border-line pb-6">
            <h1 className="text-4xl font-semibold tracking-tight text-ink">
              {inquiry.name}
            </h1>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
              <span>{inquiry.service}</span>
              <span>Assigned to {inquiry.assigned_to ?? "Unassigned"}</span>
              <time
                dateTime={inquiry.created_at}
                title={new Date(inquiry.created_at).toLocaleString()}
              >
                Received {timeAgo(inquiry.created_at)}
              </time>
            </div>
          </header>

          <section className="border-b border-line py-6">
            <h2 className="text-xl font-semibold text-ink">Contact details</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-base font-medium text-muted">Email</dt>
                <dd className="mt-1 break-all text-base font-medium text-brand">
                  <a className="inline-flex min-h-11 items-center" href={`mailto:${inquiry.email}`}>
                    {inquiry.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-base font-medium text-muted">Phone</dt>
                <dd className="mt-1 text-base font-medium text-brand">
                  {inquiry.phone ? (
                    <a className="inline-flex min-h-11 items-center" href={`tel:${inquiry.phone}`}>
                      {inquiry.phone}
                    </a>
                  ) : (
                    "Not provided"
                  )}
                </dd>
              </div>
            </dl>
          </section>

          <section className="border-b border-line py-6">
            <h2 className="text-xl font-semibold text-ink">Message</h2>
            <p className="mt-3 whitespace-pre-wrap text-base leading-7 text-muted">
              {inquiry.message}
            </p>
          </section>

          <section className="border-b border-line py-6">
            <h2 className="mb-4 text-xl font-semibold text-ink">Move to another stage</h2>
            <StageMenu inquiryId={inquiry.id} currentStage={inquiry.stage} />
          </section>

          <section className="py-6">
            <h2 className="text-xl font-semibold text-ink">Activity</h2>
            <ol className="mt-4">
              <ActivityRow
                label="Inquiry received"
                address={`From ${inquiry.email}`}
                createdAt={inquiry.created_at}
              />
              {emailActivity.map((activity) => (
                <ActivityRow
                  key={activity.id}
                  label={`${activity.kind === "confirmation"
                    ? "Confirmation email"
                    : activity.kind === "team_notification"
                      ? "Team notification"
                      : activity.kind === "overdue_reminder"
                        ? "Overdue reminder"
                        : "Quote follow-up"} ${activity.status}`}
                  address={`To ${activity.to_email}`}
                  createdAt={activity.created_at}
                />
              ))}
            </ol>
          </section>
        </article>
      </main>
    </div>
  );
}

function ActivityRow({
  label,
  address,
  createdAt,
}: {
  label: string;
  address: string;
  createdAt: string;
}) {
  return (
    <li className="flex items-center gap-3 border-b border-line py-4 last:border-b-0">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-tint text-brand" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none" className="size-4">
          <path
            d="m4 6 6 5 6-5M4 6.5v7h12v-7"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-medium text-ink">{label}</span>
        <span className="block break-all text-sm text-muted">{address}</span>
      </span>
      <time
        className="shrink-0 text-sm text-muted"
        dateTime={createdAt}
        title={new Date(createdAt).toLocaleString()}
      >
        {timeAgo(createdAt)}
      </time>
    </li>
  );
}
