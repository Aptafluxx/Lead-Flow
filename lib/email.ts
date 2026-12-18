import "server-only";

import { Resend } from "resend";
import { createSupabaseAdminClient } from "@/lib/supabase";

export type EmailKind =
  | "confirmation"
  | "team_notification"
  | "overdue_reminder"
  | "quote_followup";
export type EmailStatus = "sent" | "failed" | "skipped";

type SendEmailInput = {
  inquiryId: string;
  kind: EmailKind;
  toEmail: string;
  subject: string;
  html: string;
  blockExampleDomain?: boolean;
  claimBeforeSend?: boolean;
};

let hasWarnedMissingNotifyOverride = false;

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown email delivery error.";
}

export async function sendAndLogEmail({
  inquiryId,
  kind,
  toEmail,
  subject,
  html,
  claimBeforeSend = false,
}: SendEmailInput) {
  if (
    process.env.NODE_ENV === "production" &&
    !process.env.NOTIFY_OVERRIDE_TO?.trim()
  ) {
    if (!hasWarnedMissingNotifyOverride) {
      console.warn("NOTIFY_OVERRIDE_TO is not set, emails skipped");
      hasWarnedMissingNotifyOverride = true;
    }

    try {
      const { error } = await createSupabaseAdminClient()
        .from("email_log")
        .insert({
          inquiry_id: inquiryId,
          kind,
          to_email: toEmail,
          status: "skipped" as never,
        });

      if (error) {
        console.error(
          `Failed to log skipped ${kind} email for inquiry ${inquiryId}:`,
          error.message,
        );
      }
    } catch (error) {
      console.error(
        `Failed to log skipped ${kind} email for inquiry ${inquiryId}:`,
        errorMessage(error),
      );
    }

    return "skipped";
  }

  let status: Exclude<EmailStatus, "skipped"> = "failed";
  let supabase: ReturnType<typeof createSupabaseAdminClient> | undefined;
  let emailLogId: string | undefined;

  if (claimBeforeSend) {
    try {
      supabase = createSupabaseAdminClient();
      const { data, error } = await supabase
        .from("email_log")
        .insert({
          inquiry_id: inquiryId,
          kind,
          to_email: toEmail,
          status: "failed",
        })
        .select("id")
        .single();

      if (error) {
        console.error(
          `Failed to reserve ${kind} email for inquiry ${inquiryId}:`,
          error.message,
        );
        return "failed";
      }

      emailLogId = data.id;
    } catch (error) {
      console.error(
        `Failed to reserve ${kind} email for inquiry ${inquiryId}:`,
        errorMessage(error),
      );
      return "failed";
    }
  }

  try {
    const recipientDomain = toEmail.trim().toLowerCase().split("@").pop();
    if (
      recipientDomain &&
      (recipientDomain === "example.com" ||
        recipientDomain.endsWith(".example.com"))
    ) {
      throw new Error("Email delivery to example.com addresses is disabled.");
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;
    if (!apiKey || !from) {
      throw new Error("RESEND_API_KEY and EMAIL_FROM must be configured.");
    }

    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: toEmail,
      subject: subject.replace(/[\r\n]/g, ""),
      html,
    });

    if (error) {
      throw new Error(error.message);
    }

    status = "sent";
  } catch (error) {
    console.error(
      `Failed to send ${kind} email for inquiry ${inquiryId}:`,
      errorMessage(error),
    );
  }

  try {
    const { error } = claimBeforeSend && supabase && emailLogId
      ? await supabase
          .from("email_log")
          .update({ status })
          .eq("id", emailLogId)
      : await createSupabaseAdminClient()
          .from("email_log")
          .insert({
            inquiry_id: inquiryId,
            kind,
            to_email: toEmail,
            status,
          });

    if (error) {
      console.error(
        `Failed to log ${kind} email for inquiry ${inquiryId}:`,
        error.message,
      );
    }
  } catch (error) {
    console.error(
      `Failed to log ${kind} email for inquiry ${inquiryId}:`,
      errorMessage(error),
    );
  }

  return status;
}
