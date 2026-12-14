import { z } from "zod";

export const services = [
  "Home cleaning",
  "Office cleaning",
  "Move-out cleaning",
] as const;

export const inquirySchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(100),
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .email("Please enter a valid email address."),
  phone: z.string().trim().max(40, "Phone number must be 40 characters or fewer.").optional(),
  service: z.enum(services, { error: "Please choose a service." }),
  message: z.string().trim().min(1, "Please tell us how we can help.").max(2000),
  honeypot: z.string().max(200).optional(),
});

export type InquiryValues = Omit<z.input<typeof inquirySchema>, "service"> & {
  service: string;
};
