import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app";

describe("application shell", () => {
  it("returns a health response without database access", async () => {
    const response = await request(app).get("/health").expect(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe("ok");
  });

  it("returns the standard error shape for unknown routes", async () => {
    const response = await request(app).get("/missing").expect(404);
    expect(response.body).toMatchObject({
      success: false,
      code: "NOT_FOUND"
    });
  });
});
