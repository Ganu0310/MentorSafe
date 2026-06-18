import rateLimit from "express-rate-limit";

const handler = (_request: unknown, response: { status: (code: number) => { json: (body: unknown) => unknown } }) =>
  response.status(429).json({ success: false, message: "Too many requests", code: "RATE_LIMITED" });

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler
});

export const sosRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler
});
