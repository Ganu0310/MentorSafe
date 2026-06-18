import type { Role } from "../modules/users/user.model";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        role: Role;
        sessionId: string;
      };
    }
  }
}

export {};
