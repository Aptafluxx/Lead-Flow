import "server-only";

import { Resend } from "resend";
import { createSupabaseAdminClient } from "@/lib/supabase";

export type EmailKind = "confirmation" | "team_notification";
export type EmailStatus = "sent" | "failed";

type SendEmailInput = {
  inquiryId: string;
  kind: EmailKind;
  toEmail: string;
  subject: string;
  html: string;
};

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown email delivery error.";
}

export async function sendAndLogEmail({
  inquiryId,
  kind,
  toEmail,
  subject,
  html,
}: SendEmailInput) {
  let status: EmailStatus = "failed";

  try {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;
    if (!apiKey || !from) {
      throw new Error("RESEND_API_KEY and EMAIL_FROM must be configured.");
    }

    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: toEmail,
      subject,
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
    const { error } = await createSupabaseAdminClient()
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
}
