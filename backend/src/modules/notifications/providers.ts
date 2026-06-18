import { env } from "../../config/env";
import { ApiError } from "../../utils/api-error";

export type DeliveryResult = { provider: string; messageId: string };

export interface EmailProvider {
  send(to: string, subject: string, text: string): Promise<DeliveryResult>;
}

export interface SmsProvider {
  send(to: string, text: string): Promise<DeliveryResult>;
}

export interface WhatsAppProvider {
  send(to: string, text: string): Promise<DeliveryResult>;
}

class DisabledEmailProvider implements EmailProvider {
  async send(): Promise<DeliveryResult> {
    throw new ApiError(503, "Email provider is not configured", "PROVIDER_NOT_CONFIGURED");
  }
}

class ResendEmailProvider implements EmailProvider {
  async send(to: string, subject: string, text: string): Promise<DeliveryResult> {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, text })
    });
    if (!response.ok) throw new ApiError(502, "Email provider rejected delivery", "EMAIL_DELIVERY_FAILED");
    const body = await response.json() as { id: string };
    return { provider: "resend", messageId: body.id };
  }
}

class DisabledSmsProvider implements SmsProvider {
  async send(): Promise<DeliveryResult> {
    throw new ApiError(503, "SMS provider is not configured", "PROVIDER_NOT_CONFIGURED");
  }
}

class TwilioSmsProvider implements SmsProvider {
  async send(to: string, text: string): Promise<DeliveryResult> {
    const body = new URLSearchParams({ To: to, From: env.TWILIO_FROM!, Body: text });
    const credentials = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString("base64");
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body
      }
    );
    if (!response.ok) throw new ApiError(502, "SMS provider rejected delivery", "SMS_DELIVERY_FAILED");
    const result = await response.json() as { sid: string };
    return { provider: "twilio", messageId: result.sid };
  }
}

class DisabledWhatsAppProvider implements WhatsAppProvider {
  async send(): Promise<DeliveryResult> {
    throw new ApiError(503, "WhatsApp provider is not configured", "PROVIDER_NOT_CONFIGURED");
  }
}

class TwilioWhatsAppProvider implements WhatsAppProvider {
  async send(to: string, text: string): Promise<DeliveryResult> {
    if (!env.TWILIO_WHATSAPP_FROM) {
      throw new ApiError(503, "Twilio WhatsApp sender is not configured", "PROVIDER_NOT_CONFIGURED");
    }
    const normalizedRecipient = to.startsWith("whatsapp:") ? to : `whatsapp:${to}`;
    const normalizedSender = env.TWILIO_WHATSAPP_FROM.startsWith("whatsapp:")
      ? env.TWILIO_WHATSAPP_FROM
      : `whatsapp:${env.TWILIO_WHATSAPP_FROM}`;
    const body = new URLSearchParams({ To: normalizedRecipient, From: normalizedSender, Body: text });
    const credentials = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString("base64");
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body
      }
    );
    if (!response.ok) throw new ApiError(502, "WhatsApp provider rejected delivery", "WHATSAPP_DELIVERY_FAILED");
    const result = await response.json() as { sid: string };
    return { provider: "twilio-whatsapp", messageId: result.sid };
  }
}

export const emailProvider: EmailProvider =
  env.EMAIL_PROVIDER === "resend" ? new ResendEmailProvider() : new DisabledEmailProvider();
export const smsProvider: SmsProvider =
  env.SMS_PROVIDER === "twilio" ? new TwilioSmsProvider() : new DisabledSmsProvider();
export const whatsAppProvider: WhatsAppProvider =
  env.SMS_PROVIDER === "twilio" ? new TwilioWhatsAppProvider() : new DisabledWhatsAppProvider();
