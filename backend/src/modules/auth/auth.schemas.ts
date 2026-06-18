import { z } from "zod";
import { responderTypes } from "../responders/responder-profile.model";

const phoneSchema = z.string().regex(/^\+[1-9]\d{7,14}$/, "Phone must use E.164 format");
const passwordSchema = z.string()
  .min(10)
  .max(128)
  .regex(/[a-z]/, "Password must contain a lowercase letter")
  .regex(/[A-Z]/, "Password must contain an uppercase letter")
  .regex(/\d/, "Password must contain a number");

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.email().optional(),
  phone: phoneSchema.optional(),
  password: passwordSchema,
  role: z.enum(["USER", "RESPONDER"]).default("USER"),
  responderType: z.enum(responderTypes).optional(),
  organizationName: z.string().trim().max(160).optional(),
  serviceCity: z.string().trim().max(100).optional(),
  codeOfConductAccepted: z.boolean().optional()
}).refine((value) => value.email || value.phone, {
  message: "Email or phone is required",
  path: ["email"]
}).refine((value) => value.role !== "RESPONDER" || Boolean(value.responderType), {
  message: "Responder type is required",
  path: ["responderType"]
}).refine((value) => value.role !== "RESPONDER" || value.codeOfConductAccepted === true, {
  message: "Responder code of conduct must be accepted",
  path: ["codeOfConductAccepted"]
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(3),
  password: z.string().min(1)
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1).optional()
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});
