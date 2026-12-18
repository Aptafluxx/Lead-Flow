import { createHmac } from "node:crypto";
import { sendAndLogEmail } from "@/lib/email";
import { inquirySchema } from "@/lib/inquiry-schema";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { ASSIGNED_TO_BY_SERVICE, TEAM_MEMBERS } from "@/lib/team";

const oneHourMs = 60 * 60 * 1000;

function getClientIp(request: Request) {
  const realIp = request.headers.get("x-real-ip")?.trim();
  const forwardedIp = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();

  return realIp || forwardedIp || "unknown";
}

function hashClientIp(request: Request) {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) {
    throw new Error("SESSION_SECRET must be configured for spam protection.");
  }

  return createHmac("sha256", sessionSecret)
    .update(getClientIp(request))
    .digest("hex");
}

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

function messageHtml(message: string) {
  return escapeHtml(message).replace(/\r?\n/g, "<br>");
}

function emailFrame(content: string) {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;background:#F5F7F4;color:#4F5F57;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F5F7F4;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#FFFFFF;border:1px solid #D5DED8;border-radius:16px;">
            <tr>
              <td style="padding:32px;font-family:Arial,Helvetica,sans-serif;color:#4F5F57;">
                <p style="margin:0 0 24px;color:#1D5A45;font-size:16px;font-weight:700;line-height:1.5;">Cedar &amp; Co.</p>
                ${content}
                <p style="margin:32px 0 0;padding-top:20px;border-top:1px solid #D5DED8;color:#4F5F57;font-size:12px;line-height:1.6;">A portfolio project by Aptaflux. Not a real business.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function confirmationHtml(
  firstName: string,
  service: string,
  message: string,
  assignedTo: string,
) {
  return emailFrame(`
    <h1 style="margin:0 0 16px;color:#14221C;font-size:26px;line-height:1.25;">We got your inquiry, ${escapeHtml(firstName)}</h1>
    <p style="margin:0 0 20px;color:#4F5F57;font-size:15px;line-height:1.7;">Thanks for reaching out. Here’s what you shared with us:</p>
    <p style="margin:0 0 8px;color:#14221C;font-size:14px;"><strong>Service</strong></p>
    <p style="margin:0 0 20px;color:#4F5F57;font-size:14px;line-height:1.6;">${escapeHtml(service)}</p>
    <p style="margin:0 0 8px;color:#14221C;font-size:14px;"><strong>Your message</strong></p>
    <p style="margin:0;color:#4F5F57;font-size:14px;line-height:1.7;">${messageHtml(message)}</p>
    <p style="margin:24px 0 0;color:#4F5F57;font-size:14px;line-height:1.7;">${escapeHtml(assignedTo)} will reply within one business day.</p>
  `);
}

function notificationHtml(
  inquiry: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    service: string;
    message: string;
  },
) {
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  let inquiryUrl: string;

  try {
    inquiryUrl = new URL(
      `/admin/inquiries/${encodeURIComponent(inquiry.id)}`,
      appUrl,
    ).toString();
  } catch {
    console.error(
      "NEXT_PUBLIC_APP_URL is invalid; using the local dashboard URL.",
    );
    inquiryUrl = new URL(
      `/admin/inquiries/${encodeURIComponent(inquiry.id)}`,
      "http://localhost:3000",
    ).toString();
  }

  return emailFrame(`
    <h1 style="margin:0 0 24px;color:#14221C;font-size:26px;line-height:1.25;">New cleaning inquiry</h1>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
      <tr><td style="padding:10px 0;border-bottom:1px solid #D5DED8;color:#4F5F57;font-size:13px;">Name</td><td style="padding:10px 0;border-bottom:1px solid #D5DED8;color:#4F5F57;font-size:13px;text-align:right;">${escapeHtml(inquiry.name)}</td></tr>
      <tr><td style="padding:10px 0;border-bottom:1px solid #D5DED8;color:#4F5F57;font-size:13px;">Service</td><td style="padding:10px 0;border-bottom:1px solid #D5DED8;color:#4F5F57;font-size:13px;text-align:right;">${escapeHtml(inquiry.service)}</td></tr>
      <tr><td style="padding:10px 0;border-bottom:1px solid #D5DED8;color:#4F5F57;font-size:13px;">Email</td><td style="padding:10px 0;border-bottom:1px solid #D5DED8;color:#4F5F57;font-size:13px;text-align:right;">${escapeHtml(inquiry.email)}</td></tr>
      <tr><td style="padding:10px 0;border-bottom:1px solid #D5DED8;color:#4F5F57;font-size:13px;">Phone</td><td style="padding:10px 0;border-bottom:1px solid #D5DED8;color:#4F5F57;font-size:13px;text-align:right;">${escapeHtml(inquiry.phone || "Not provided")}</td></tr>
    </table>
    <p style="margin:24px 0 8px;color:#14221C;font-size:14px;font-weight:700;">Message</p>
    <p style="margin:0;color:#4F5F57;font-size:14px;line-height:1.7;">${messageHtml(inquiry.message)}</p>
    <p style="margin:28px 0 0;">
      <a href="${escapeHtml(inquiryUrl)}" style="display:inline-block;height:44px;min-height:44px;padding:0 20px;border-radius:8px;background:#1D5A45;color:#FFFFFF;font-size:14px;font-weight:700;line-height:44px;text-decoration:none;">Open in LeadFlow</a>
    </p>
  `);
}

export async function POST(request: Request) {
  console.log("LeadFlow inquiry request received");

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return Response.json(
      { ok: false, error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  if (rawBody.length > 10_000) {
    return Response.json(
      { ok: false, error: "Request too large." },
      { status: 413 },
    );
  }

  let body: unknown;

  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json(
      { ok: false, error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { ok: false, error: "Please check your inquiry details." },
      { status: 400 },
    );
  }

  const { honeypot, ...inquiry } = parsed.data;
  if (typeof honeypot === "string" && honeypot.length > 0) {
    console.warn("LeadFlow honeypot triggered");
    return Response.json({ ok: true });
  }

  const ipHash = (() => {
    try {
      return hashClientIp(request);
    } catch (error) {
      console.error("Unable to apply inquiry spam protection:", error);
      return null;
    }
  })();

  if (!ipHash) {
    return Response.json(
      { ok: false, error: "We couldn't accept your inquiry right now." },
      { status: 500 },
    );
  }

  const oneHourAgo = new Date(Date.now() - oneHourMs).toISOString();
  const oneDayAgo = new Date(Date.now() - 24 * oneHourMs).toISOString();
  let insertedInquiryId: string | undefined;

  try {
    const supabase = createSupabaseAdminClient();
    const [ipRate, emailRate, hourlyGlobalRate, dailyGlobalRate] =
      await Promise.all([
        supabase
          .from("inquiries")
          .select("id", { count: "exact", head: true })
          .eq("ip_hash", ipHash)
          .gte("created_at", oneHourAgo),
        supabase
          .from("inquiries")
          .select("id", { count: "exact", head: true })
          .eq("email", inquiry.email)
          .gte("created_at", oneHourAgo),
        supabase
          .from("inquiries")
          .select("id", { count: "exact", head: true })
          .gte("created_at", oneHourAgo),
        supabase
          .from("inquiries")
          .select("id", { count: "exact", head: true })
          .gte("created_at", oneDayAgo),
      ]);

    const rateError =
      ipRate.error ??
      emailRate.error ??
      hourlyGlobalRate.error ??
      dailyGlobalRate.error;
    if (rateError) {
      console.error("Failed to check inquiry spam limits:", rateError.message);
      return Response.json(
        {
          ok: false,
          error: "We couldn't accept your inquiry right now. Please try again.",
        },
        { status: 500 },
      );
    }

    if (
      (hourlyGlobalRate.count ?? 0) >= 30 ||
      (dailyGlobalRate.count ?? 0) >= 100
    ) {
      return Response.json(
        {
          ok: false,
          error:
            "We are receiving a lot of inquiries right now. Please try again later.",
        },
        { status: 429 },
      );
    }

    if ((ipRate.count ?? 0) >= 5 || (emailRate.count ?? 0) >= 3) {
      return Response.json(
        {
          ok: false,
          error:
            "We’ve received several inquiries recently. Please wait a little while before trying again.",
        },
        { status: 429 },
      );
    }

    const { data: insertedInquiry, error } = await supabase
      .from("inquiries")
      .insert({
        name: inquiry.name,
        email: inquiry.email,
        phone: inquiry.phone || null,
        service: inquiry.service,
        message: inquiry.message,
        stage: "new",
        assigned_to: ASSIGNED_TO_BY_SERVICE[inquiry.service],
        stage_changed_at: new Date().toISOString(),
        ip_hash: ipHash,
      })
      .select("id")
      .single();

    if (error) {
      console.error("Failed to save LeadFlow inquiry:", error.message);
      return Response.json(
        {
          ok: false,
          error: "We couldn't save your inquiry. Please try again later.",
        },
        { status: 500 },
      );
    }

    insertedInquiryId = insertedInquiry.id;
    console.info("LeadFlow inquiry saved:", insertedInquiryId);
  } catch (error) {
    console.error(
      "Failed to save LeadFlow inquiry:",
      error instanceof Error ? error.message : "Unknown server error.",
    );
    return Response.json(
      {
        ok: false,
        error: "We couldn't process your inquiry right now. Please try again.",
      },
      { status: 500 },
    );
  }

  const inquiryId = insertedInquiryId;
  if (!inquiryId) {
    console.error("Inquiry insert completed without returning an id.");
    return Response.json(
      {
        ok: false,
        error: "We couldn't save your inquiry. Please try again later.",
      },
      { status: 500 },
    );
  }

  const assignee = TEAM_MEMBERS[ASSIGNED_TO_BY_SERVICE[inquiry.service]];
  const overrideTo = process.env.NOTIFY_OVERRIDE_TO?.trim();
  const notificationRecipient = overrideTo || assignee.email;
  const notificationSubject = `${
    overrideTo ? `[To: ${assignee.name}] ` : ""
  }New cleaning inquiry from ${inquiry.name}`;
  const firstName = inquiry.name.trim().split(/\s+/)[0];
  const confirmationRecipient = overrideTo || inquiry.email;
  const confirmationSubject = `${
    overrideTo ? `[To: ${inquiry.name}] ` : ""
  }We got your inquiry, ${firstName}`;

  const emailJobs = [
    () =>
      sendAndLogEmail({
        inquiryId,
        kind: "confirmation",
        toEmail: confirmationRecipient,
        subject: confirmationSubject,
        html: confirmationHtml(
          firstName,
          inquiry.service,
          inquiry.message,
          assignee.name,
        ),
      }),
    () =>
      sendAndLogEmail({
        inquiryId,
        kind: "team_notification",
        toEmail: notificationRecipient,
        subject: notificationSubject,
        html: notificationHtml({
          id: inquiryId,
          name: inquiry.name,
          email: inquiry.email,
          phone: inquiry.phone || null,
          service: inquiry.service,
          message: inquiry.message,
        }),
      }),
  ];

  const emailResults = await Promise.allSettled(
    emailJobs.map((sendEmail) => sendEmail()),
  );
  for (const result of emailResults) {
    if (result.status === "rejected") {
      console.error(
        "Failed to process inquiry email:",
        result.reason instanceof Error
          ? result.reason.message
          : "Unknown email processing error.",
      );
    }
  }

  return Response.json({ ok: true, assignedTo: assignee.name });
}
