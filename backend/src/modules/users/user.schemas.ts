import { z } from "zod";

const optionalPhone = z.string().regex(/^\+[1-9]\d{7,14}$/).optional().nullable();

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  dateOfBirth: z.iso.date().optional().nullable(),
  gender: z.string().trim().max(50).optional().nullable(),
  bloodGroup: z.string().trim().max(8).optional().nullable(),
  medicalNotes: z.string().trim().max(2000).optional().nullable(),
  alternatePhone: optionalPhone,
  defaultCity: z.string().trim().max(100).optional().nullable(),
  defaultArea: z.string().trim().max(150).optional().nullable(),
  avatarUrl: z.url().optional().nullable(),
  consent: z.object({
    shareLocationDuringEmergency: z.boolean().optional(),
    notifyTrustedContacts: z.boolean().optional(),
    allowResponderContact: z.boolean().optional()
  }).optional()
}).strict();
