import { describe, expect, it } from "vitest";
import { assertAlertTransition } from "../modules/alerts/alert-state";
import { ApiError } from "../utils/api-error";

describe("alert state transitions", () => {
  it("allows the normal responder workflow", () => {
    expect(() => assertAlertTransition("ACTIVE", "RESPONDER_ASSIGNED")).not.toThrow();
    expect(() => assertAlertTransition("RESPONDER_ASSIGNED", "ON_THE_WAY")).not.toThrow();
    expect(() => assertAlertTransition("ON_THE_WAY", "REACHED")).not.toThrow();
    expect(() => assertAlertTransition("REACHED", "CLOSED")).not.toThrow();
  });

  it("rejects transitions from a terminal state", () => {
    expect(() => assertAlertTransition("CLOSED", "ACTIVE")).toThrow(ApiError);
    expect(() => assertAlertTransition("CANCELLED", "RESPONDER_ASSIGNED")).toThrow(ApiError);
  });
});
