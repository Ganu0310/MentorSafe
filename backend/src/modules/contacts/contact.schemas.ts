import { z } from "zod";

const contactObjectSchema = z.object({
  name: z.string().trim().min(2).max(120),
  relation: z.string().trim().min(2).max(80),
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
  email: z.email().optional().nullable(),
  priority: z.number().int().min(1).max(10).default(1),
  notificationChannels: z.array(z.enum(["SMS", "EMAIL", "WHATSAPP"])).min(1).default(["SMS"])
});

const requireEmailChannel = (
  value: { email?: string | null; notificationChannels?: ("SMS" | "EMAIL" | "WHATSAPP")[] },
  context: z.RefinementCtx
) => {
  if (value.notificationChannels?.includes("EMAIL") && !value.email) {
    context.addIssue({ code: "custom", path: ["email"], message: "Email is required for email notifications" });
  }
};

export const createContactSchema = contactObjectSchema.superRefine(requireEmailChannel);
export const updateContactSchema = contactObjectSchema.partial().superRefine(requireEmailChannel);
