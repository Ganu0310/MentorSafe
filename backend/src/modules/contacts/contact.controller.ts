import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response";
import * as service from "./contact.service";

export async function list(request: Request, response: Response) {
  return sendSuccess(response, 200, "Trusted contacts", await service.listContacts(request.auth!.userId));
}

export async function create(request: Request, response: Response) {
  return sendSuccess(response, 201, "Trusted contact added", await service.createContact(request.auth!.userId, request.body));
}

export async function update(request: Request, response: Response) {
  return sendSuccess(response, 200, "Trusted contact updated", await service.updateContact(request.auth!.userId, request.params.id as string, request.body));
}

export async function remove(request: Request, response: Response) {
  await service.deleteContact(request.auth!.userId, request.params.id as string);
  return sendSuccess(response, 200, "Trusted contact deleted", {});
}
