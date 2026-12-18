import type { InquiryStage } from "@/lib/inquiry-stages";
import type { services } from "@/lib/inquiry-schema";
import type { TeamMemberName } from "@/lib/team";

type CleaningService = (typeof services)[number];

export type InquiryRecord = {
  id: string;
  created_at: string;
  name: string;
  email: string;
  phone: string | null;
  service: CleaningService;
  message: string;
  stage: InquiryStage;
  assigned_to: TeamMemberName | null;
  stage_changed_at: string | null;
  ip_hash: string | null;
};

export type Database = {
  public: {
    Tables: {
      inquiries: {
        Row: InquiryRecord;
        Insert: {
          id?: string | number;
          created_at?: string;
          name: string;
          email: string;
          phone?: string | null;
          service: CleaningService;
          message: string;
          stage: InquiryStage;
          assigned_to: TeamMemberName;
          stage_changed_at: string;
          ip_hash: string | null;
        };
        Update: {
          id?: string | number;
          created_at?: string;
          name?: string;
          email?: string;
          phone?: string | null;
          service?: CleaningService;
          message?: string;
          stage?: InquiryStage;
          assigned_to?: TeamMemberName | null;
          stage_changed_at?: string | null;
          ip_hash?: string | null;
        };
        Relationships: [];
      };
      email_log: {
        Row: {
          id: string;
          created_at: string;
          inquiry_id: string;
          kind:
            | "confirmation"
            | "team_notification"
            | "overdue_reminder"
            | "quote_followup";
          to_email: string;
          status: "sent" | "failed";
        };
        Insert: {
          id?: string;
          created_at?: string;
          inquiry_id: string;
          kind:
            | "confirmation"
            | "team_notification"
            | "overdue_reminder"
            | "quote_followup";
          to_email: string;
          status: "sent" | "failed";
        };
        Update: {
          id?: string;
          created_at?: string;
          inquiry_id?: string;
          kind?:
            | "confirmation"
            | "team_notification"
            | "overdue_reminder"
            | "quote_followup";
          to_email?: string;
          status?: "sent" | "failed";
        };
        Relationships: [];
      };
      login_attempts: {
        Row: {
          id: string;
          created_at: string;
          ip_hash: string;
        };
        Insert: {
          id?: string;
          created_at?: string;
          ip_hash: string;
        };
        Update: {
          id?: string;
          created_at?: string;
          ip_hash?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
