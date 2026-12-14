import type { services } from "@/lib/inquiry-schema";

type CleaningService = (typeof services)[number];

export const TEAM_MEMBERS = {
  Amina: {
    name: "Amina",
    email: "amina@example.com",
  },
  Daniel: {
    name: "Daniel",
    email: "daniel@example.com",
  },
} as const;

export type TeamMemberName = keyof typeof TEAM_MEMBERS;

export const ASSIGNED_TO_BY_SERVICE: Record<CleaningService, TeamMemberName> = {
  "Home cleaning": "Amina",
  "Office cleaning": "Daniel",
  "Move-out cleaning": "Amina",
};
