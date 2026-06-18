import { describe, expect, it } from "vitest";
import { createTokenPair, verifyAccessToken, verifyRefreshToken } from "../modules/auth/token.service";

describe("JWT token service", () => {
  it("creates typed access and refresh claims", () => {
    const pair = createTokenPair("507f1f77bcf86cd799439011", "USER");
    const access = verifyAccessToken(pair.accessToken);
    const refresh = verifyRefreshToken(pair.refreshToken);
    expect(access.sub).toBe("507f1f77bcf86cd799439011");
    expect(access.role).toBe("USER");
    expect(access.type).toBe("access");
    expect(refresh.jti).toBe(pair.jti);
    expect(refresh.type).toBe("refresh");
  });
});
