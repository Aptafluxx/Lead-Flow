import { loadEnvConfig } from "@next/env";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { INQUIRY_STAGES, type InquiryStage } from "@/lib/inquiry-stages";
import { services } from "@/lib/inquiry-schema";
import type { Database } from "@/lib/database.types";
import { ASSIGNED_TO_BY_SERVICE } from "@/lib/team";

loadEnvConfig(process.cwd());

const demoInquiries: Array<{
  name: string;
  email: string;
  phone: string | null;
  service: (typeof services)[number];
  stage: InquiryStage;
  message: string;
  ageInDays: number;
}> = [
  {
    name: "Avery Example",
    email: "avery@example.com",
    phone: "555-0101",
    service: "Home cleaning",
    stage: "new",
    message: "I would love a regular clean for my two-bedroom home.",
    ageInDays: 5.4,
  },
  {
    name: "Casey Sample",
    email: "casey@example.com",
    phone: null,
    service: "Office cleaning",
    stage: "new",
    message: "Could you share options for a small weekly office clean?",
    ageInDays: 3.8,
  },
  {
    name: "Riley Demo",
    email: "riley@example.com",
    phone: "555-0103",
    service: "Move-out cleaning",
    stage: "new",
    message: "We are moving next month and need a move-out clean.",
    ageInDays: 1.5,
  },
  {
    name: "Jordan Fiction",
    email: "jordan@example.com",
    phone: null,
    service: "Home cleaning",
    stage: "new",
    message: "Please let me know your availability for a first visit.",
    ageInDays: 0.2,
  },
  {
    name: "Morgan Demo",
    email: "morgan@example.com",
    phone: "555-0105",
    service: "Office cleaning",
    stage: "contacted",
    message: "Following up on the office cleaning options we discussed.",
    ageInDays: 0.6,
  },
  {
    name: "Taylor Sample",
    email: "taylor@example.com",
    phone: null,
    service: "Home cleaning",
    stage: "contacted",
    message: "I can be available for a quick call in the afternoons.",
    ageInDays: 2.5,
  },
  {
    name: "Parker Example",
    email: "parker@example.com",
    phone: "555-0107",
    service: "Move-out cleaning",
    stage: "contacted",
    message: "The apartment is empty and ready for an estimate.",
    ageInDays: 4.1,
  },
  {
    name: "Quinn Fiction",
    email: "quinn@example.com",
    phone: null,
    service: "Home cleaning",
    stage: "quote_sent",
    message: "Thanks for the estimate. I am reviewing the dates.",
    ageInDays: 4.2,
  },
  {
    name: "River Sample",
    email: "river@example.com",
    phone: "555-0109",
    service: "Office cleaning",
    stage: "quote_sent",
    message: "Could you include the meeting rooms in the quote?",
    ageInDays: 4.5,
  },
  {
    name: "Skyler Example",
    email: "skyler@example.com",
    phone: null,
    service: "Move-out cleaning",
    stage: "quote_sent",
    message: "The quote looks good. I have one question about supplies.",
    ageInDays: 5.8,
  },
  {
    name: "Jamie Demo",
    email: "jamie@example.com",
    phone: "555-0111",
    service: "Home cleaning",
    stage: "booked",
    message: "The proposed time works well. Please confirm the visit.",
    ageInDays: 0.8,
  },
  {
    name: "Emery Fiction",
    email: "emery@example.com",
    phone: null,
    service: "Office cleaning",
    stage: "booked",
    message: "We are looking forward to the first office clean.",
    ageInDays: 2.2,
  },
  {
    name: "Devon Sample",
    email: "devon@example.com",
    phone: "555-0113",
    service: "Move-out cleaning",
    stage: "lost",
    message: "We have decided to postpone the move for now.",
    ageInDays: 1.6,
  },
  {
    name: "Alex Fiction",
    email: "alex@example.com",
    phone: null,
    service: "Home cleaning",
    stage: "lost",
    message: "Thank you for the information; we went another direction.",
    ageInDays: 5.3,
  },
];

async function seed() {
  const supabase = createSupabaseAdminClient();
  const { error: emailLogDeleteError } = await supabase
    .from("email_log")
    .delete()
    .not("inquiry_id", "is", null);

  if (emailLogDeleteError) {
    throw new Error(
      `Unable to clear existing email activity: ${emailLogDeleteError.message}`,
    );
  }

  const { error: deleteError } = await supabase
    .from("inquiries")
    .delete()
    .not("id", "is", null);

  if (deleteError) {
    throw new Error(`Unable to clear existing inquiries: ${deleteError.message}`);
  }

  type InquiryInsert = Database["public"]["Tables"]["inquiries"]["Insert"];
  const rows: InquiryInsert[] = demoInquiries.map((inquiry) => {
    const createdAt = new Date(
      Date.now() - inquiry.ageInDays * 24 * 60 * 60 * 1000,
    ).toISOString();
    return {
      created_at: createdAt,
      name: inquiry.name,
      email: inquiry.email,
      phone: inquiry.phone,
      service: inquiry.service,
      message: inquiry.message,
      stage: inquiry.stage,
      assigned_to: ASSIGNED_TO_BY_SERVICE[inquiry.service],
      stage_changed_at: createdAt,
      ip_hash: null,
    };
  });

  const { error: insertError } = await supabase.from("inquiries").insert(rows);
  if (insertError) {
    throw new Error(`Unable to insert demo inquiries: ${insertError.message}`);
  }

  console.info(`Seeded ${rows.length} demo inquiries across ${INQUIRY_STAGES.length} stages.`);
}

seed().catch((error: unknown) => {
  console.error("Failed to seed LeadFlow inquiries:", error);
  process.exitCode = 1;
});
