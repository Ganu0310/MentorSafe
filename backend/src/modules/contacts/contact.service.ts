import { EmergencyContact } from "./emergency-contact.model";
import { ApiError } from "../../utils/api-error";

export const listContacts = (userId: string) =>
  EmergencyContact.find({ userId }).sort({ priority: 1, createdAt: 1 }).lean();

export const createContact = (userId: string, input: Record<string, unknown>) =>
  EmergencyContact.create({ ...input, userId });

export async function updateContact(userId: string, contactId: string, input: Record<string, unknown>) {
  const contact = await EmergencyContact.findOneAndUpdate(
    { _id: contactId, userId },
    { $set: input },
    { new: true, runValidators: true }
  );
  if (!contact) throw new ApiError(404, "Contact not found", "CONTACT_NOT_FOUND");
  return contact;
}

export async function deleteContact(userId: string, contactId: string) {
  const contact = await EmergencyContact.findOneAndDelete({ _id: contactId, userId });
  if (!contact) throw new ApiError(404, "Contact not found", "CONTACT_NOT_FOUND");
}
