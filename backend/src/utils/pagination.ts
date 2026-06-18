import { z } from "zod";

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20)
});

export function pagination(page: number, limit: number) {
  return { skip: (page - 1) * limit, limit };
}
