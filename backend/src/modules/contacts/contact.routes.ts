import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/async-handler";
import { objectIdSchema } from "../../utils/object-id";
import { z } from "zod";
import { createContactSchema, updateContactSchema } from "./contact.schemas";
import * as controller from "./contact.controller";

export const contactRouter = Router();
const idParams = z.object({ id: objectIdSchema });

contactRouter.use(requireAuth, requireRole("USER"));
contactRouter.get("/", asyncHandler(controller.list));
contactRouter.post("/", validate(createContactSchema), asyncHandler(controller.create));
contactRouter.patch("/:id", validate(idParams, "params"), validate(updateContactSchema), asyncHandler(controller.update));
contactRouter.delete("/:id", validate(idParams, "params"), asyncHandler(controller.remove));
