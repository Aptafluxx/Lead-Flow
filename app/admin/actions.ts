"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdminSession } from "@/lib/auth";
import { INQUIRY_STAGES } from "@/lib/inquiry-stages";
import { createSupabaseAdminClient } from "@/lib/supabase";
import {
  SESSION_COOKIE_NAME,
} from "@/lib/session";

const stageChangeSchema = z.object({
  id: z.string().min(1).max(100),
  stage: z.enum(INQUIRY_STAGES),
});

export async function updateInquiryStage(formData: FormData) {
  await requireAdminSession();

  const parsed = stageChangeSchema.safeParse({
    id: formData.get("id"),
    stage: formData.get("stage"),
  });
  if (!parsed.success) {
    throw new Error("The requested inquiry stage is invalid.");
  }

  const supabase = createSupabaseAdminClient();
  const { data: current, error: readError } = await supabase
    .from("inquiries")
    .select("stage")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (readError) {
    throw new Error(`Unable to load inquiry before updating: ${readError.message}`);
  }
  if (!current) {
    throw new Error("The inquiry to update could not be found.");
  }

  if (current.stage !== parsed.data.stage) {
    const { error: updateError } = await supabase
      .from("inquiries")
      .update({
        stage: parsed.data.stage,
        stage_changed_at: new Date().toISOString(),
      })
      .eq("id", parsed.data.id);

    if (updateError) {
      throw new Error(`Unable to update inquiry stage: ${updateError.message}`);
    }
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/inquiries/${parsed.data.id}`);
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    maxAge: 0,
    path: "/admin",
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
  });

  redirect("/admin/login");
}
