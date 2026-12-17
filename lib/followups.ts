import "server-only";

import { sendAndLogEmail, type EmailKind } from "@/lib/email";
import type { InquiryRecord } from "@/lib/database.types";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { TEAM_MEMBERS } from "@/lib/team";

const dayInMs = 24 * 60 * 60 * 1000;

type FollowupInquiry = Pick<
  InquiryRecord,
  "id" | "created_at" | "name" | "email" | "phone" | "service" | "message" | "stage" | "assigned_to" | "stage_changed_at"
>;

export type FollowupSummary = {
  remindersSent: number;
  followupsSent: number;
  failed: number;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function elapsedTime(since: string, now: number) {
  const timestamp = Date.parse(since);
  if (!Number.isFinite(timestamp)) {
    throw new Error("Inquiry has an invalid stage_changed_at timestamp.");
  }

  const elapsedMinutes = Math.max(1, Math.floor((now - timestamp) / 60_000));
  if (elapsedMinutes >= 24 * 60) {
    const days = Math.floor(elapsedMinutes / (24 * 60));
    return `${days} day${days === 1 ? "" : "s"}`;
  }
  if (elapsedMinutes >= 60) {
    const hours = Math.floor(elapsedMinutes / 60);
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  return `${elapsedMinutes} minute${elapsedMinutes === 1 ? "" : "s"}`;
}

function emailFrame(content: string) {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;background:#F5F7F4;color:#4F5F57;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F5F7F4;padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#FFFFFF;border:1px solid #D5DED8;border-radius:16px;">
          <tr><td style="padding:32px;font-family:Arial,Helvetica,sans-serif;color:#4F5F57;">
            <p style="margin:0 0 24px;color:#1D5A45;font-size:16px;font-weight:700;line-height:1.5;">Cedar &amp; Co.</p>
            ${content}
            <p style="margin:32px 0 0;padding-top:20px;border-top:1px solid #D5DED8;color:#4F5F57;font-size:12px;line-height:1.6;">A portfolio project by Aptaflux. Not a real business.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

function dashboardUrl(inquiryId: string) {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  return new URL(
    `/admin/inquiries/${encodeURIComponent(inquiryId)}`,
    baseUrl,
  ).toString();
}

function dashboardButton(inquiryId: string) {
  return `<p style="margin:28px 0 0;"><a href="${escapeHtml(dashboardUrl(inquiryId))}" style="display:inline-block;height:44px;min-height:44px;padding:0 20px;border-radius:8px;background:#1D5A45;color:#FFFFFF;font-size:14px;font-weight:700;line-height:44px;text-decoration:none;">Open in LeadFlow</a></p>`;
}

function overdueReminderHtml(
  inquiry: FollowupInquiry,
  waitingTime: string,
) {
  return emailFrame(`
    <h1 style="margin:0 0 16px;color:#14221C;font-size:24px;line-height:1.3;">No reply yet: ${escapeHtml(inquiry.name)} has been waiting ${escapeHtml(waitingTime)}</h1>
    <p style="margin:0 0 8px;color:#14221C;font-size:14px;"><strong>Service</strong></p>
    <p style="margin:0 0 20px;color:#4F5F57;font-size:14px;line-height:1.6;">${escapeHtml(inquiry.service)}</p>
    <p style="margin:0 0 8px;color:#14221C;font-size:14px;"><strong>Message preview</strong></p>
    <p style="margin:0;color:#4F5F57;font-size:14px;line-height:1.7;">${escapeHtml(inquiry.message.slice(0, 180))}${inquiry.message.length > 180 ? "…" : ""}</p>
    ${dashboardButton(inquiry.id)}
  `);
}

function quoteFollowupHtml(
  inquiry: FollowupInquiry,
  assignedPerson: string,
) {
  return emailFrame(`
    <h1 style="margin:0 0 16px;color:#14221C;font-size:24px;line-height:1.3;">Just checking in on your quote</h1>
    <p style="margin:0;color:#4F5F57;font-size:15px;line-height:1.7;">Hi ${escapeHtml(inquiry.name.split(/\s+/)[0])},</p>
    <p style="margin:16px 0 0;color:#4F5F57;font-size:15px;line-height:1.7;">I wanted to follow up on your ${escapeHtml(inquiry.service.toLowerCase())} quote. Please reply if you have any questions — I’d be happy to help.</p>
    <p style="margin:20px 0 0;color:#4F5F57;font-size:14px;line-height:1.7;">Warmly,<br>${escapeHtml(assignedPerson)}<br>Cedar &amp; Co. Cleaning</p>
  `);
}

function assignedPerson(inquiry: FollowupInquiry) {
  if (!inquiry.assigned_to) {
    throw new Error(`Inquiry ${inquiry.id} has no assigned team member.`);
  }

  const person = TEAM_MEMBERS[inquiry.assigned_to];
  if (!person) {
    throw new Error(`Inquiry ${inquiry.id} has an unknown assigned team member.`);
  }

  return person;
}

async function sendFollowup(
  inquiry: FollowupInquiry,
  kind: EmailKind,
  toEmail: string,
  subject: string,
  html: string,
) {
  return sendAndLogEmail({
    inquiryId: inquiry.id,
    kind,
    toEmail,
    subject,
    html,
    blockExampleDomain: true,
    claimBeforeSend: true,
  });
}

export async function runFollowups(): Promise<FollowupSummary> {
  const supabase = createSupabaseAdminClient();
  const now = Date.now();
  const overdueBefore = new Date(now - dayInMs).toISOString();
  const quoteBefore = new Date(now - 3 * dayInMs).toISOString();

  const [overdueResult, quoteResult, logResult] = await Promise.all([
    supabase
      .from("inquiries")
      .select("*")
      .eq("stage", "new")
      .lt("stage_changed_at", overdueBefore),
    supabase
      .from("inquiries")
      .select("*")
      .eq("stage", "quote_sent")
      .lt("stage_changed_at", quoteBefore),
    supabase
      .from("email_log")
      .select("inquiry_id, kind")
      .in("kind", ["overdue_reminder", "quote_followup"]),
  ]);

  if (overdueResult.error) {
    throw new Error(
      `Unable to load overdue inquiries: ${overdueResult.error.message}`,
    );
  }
  if (quoteResult.error) {
    throw new Error(
      `Unable to load quoted inquiries: ${quoteResult.error.message}`,
    );
  }
  if (logResult.error) {
    throw new Error(
      `Unable to load existing follow-up logs: ${logResult.error.message}`,
    );
  }

  const sentOrAttempted = new Set(
    logResult.data.map((entry) => `${entry.kind}:${entry.inquiry_id}`),
  );
  const summary: FollowupSummary = {
    remindersSent: 0,
    followupsSent: 0,
    failed: 0,
  };
  const overrideTo = process.env.NOTIFY_OVERRIDE_TO?.trim();

  for (const inquiry of overdueResult.data) {
    if (sentOrAttempted.has(`overdue_reminder:${inquiry.id}`)) {
      continue;
    }

    try {
      const person = assignedPerson(inquiry);
      const recipient = overrideTo || person.email;
      const subject = `${overrideTo ? `[To: ${person.name}] ` : ""}No reply yet: ${inquiry.name} has been waiting ${elapsedTime(inquiry.stage_changed_at ?? inquiry.created_at, now)}`;
      const status = await sendFollowup(
        inquiry,
        "overdue_reminder",
        recipient,
        subject,
        overdueReminderHtml(
          inquiry,
          elapsedTime(inquiry.stage_changed_at ?? inquiry.created_at, now),
        ),
      );

      sentOrAttempted.add(`overdue_reminder:${inquiry.id}`);
      if (status === "sent") {
        summary.remindersSent += 1;
      } else {
        summary.failed += 1;
      }
    } catch (error) {
      console.error(
        `Failed to process overdue reminder for inquiry ${inquiry.id}:`,
        error instanceof Error ? error.message : "Unknown follow-up error.",
      );
      summary.failed += 1;
    }
  }

  for (const inquiry of quoteResult.data) {
    if (sentOrAttempted.has(`quote_followup:${inquiry.id}`)) {
      continue;
    }

    try {
      const person = assignedPerson(inquiry);
      const recipient = overrideTo || inquiry.email;
      const subject = `${
        overrideTo ? `[To: ${inquiry.name}] ` : ""
      }Just checking in on your quote`;
      const status = await sendFollowup(
        inquiry,
        "quote_followup",
        recipient,
        subject,
        quoteFollowupHtml(inquiry, person.name),
      );

      sentOrAttempted.add(`quote_followup:${inquiry.id}`);
      if (status === "sent") {
        summary.followupsSent += 1;
      } else {
        summary.failed += 1;
      }
    } catch (error) {
      console.error(
        `Failed to process quote follow-up for inquiry ${inquiry.id}:`,
        error instanceof Error ? error.message : "Unknown follow-up error.",
      );
      summary.failed += 1;
    }
  }

  return summary;
}
