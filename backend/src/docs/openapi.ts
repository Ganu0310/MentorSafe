export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "MentorSafe API",
    version: "1.0.0",
    description: "Emergency assistance coordination API. This service is not a replacement for official emergency services."
  },
  servers: [{ url: "/api/v1" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" }
    },
    schemas: {
      Success: {
        type: "object",
        properties: {
          success: { type: "boolean", const: true },
          message: { type: "string" },
          data: {}
        }
      },
      Error: {
        type: "object",
        properties: {
          success: { type: "boolean", const: false },
          message: { type: "string" },
          code: { type: "string" }
        }
      }
    }
  },
  paths: {
    "/auth/register": { post: { tags: ["Auth"], summary: "Register user or responder", responses: { "201": { description: "Registered" } } } },
    "/auth/login": { post: { tags: ["Auth"], summary: "Login", responses: { "200": { description: "Logged in" } } } },
    "/auth/refresh": { post: { tags: ["Auth"], summary: "Rotate refresh token", responses: { "200": { description: "Refreshed" } } } },
    "/auth/logout": { post: { tags: ["Auth"], summary: "Logout", responses: { "200": { description: "Logged out" } } } },
    "/auth/me": { get: { tags: ["Auth"], security: [{ bearerAuth: [] }], summary: "Current user", responses: { "200": { description: "Current user" } } } },
    "/users/me/profile": {
      get: { tags: ["Users"], security: [{ bearerAuth: [] }], summary: "Get safety profile", responses: { "200": { description: "Profile" } } },
      patch: { tags: ["Users"], security: [{ bearerAuth: [] }], summary: "Update safety profile", responses: { "200": { description: "Updated" } } }
    },
    "/contacts": {
      get: { tags: ["Contacts"], security: [{ bearerAuth: [] }], summary: "List trusted contacts", responses: { "200": { description: "Contacts" } } },
      post: { tags: ["Contacts"], security: [{ bearerAuth: [] }], summary: "Add trusted contact", responses: { "201": { description: "Created" } } }
    },
    "/alerts/sos": { post: { tags: ["Alerts"], security: [{ bearerAuth: [] }], summary: "Create SOS alert", responses: { "201": { description: "SOS created" } } } },
    "/alerts/active": { get: { tags: ["Alerts"], security: [{ bearerAuth: [] }], summary: "Get active alert scope", responses: { "200": { description: "Active scope" } } } },
    "/alerts/history": { get: { tags: ["Alerts"], security: [{ bearerAuth: [] }], summary: "Alert history", responses: { "200": { description: "History" } } } },
    "/responders/me": { get: { tags: ["Responders"], security: [{ bearerAuth: [] }], summary: "Responder profile", responses: { "200": { description: "Profile" } } } },
    "/responders/nearby-alerts": { get: { tags: ["Responders"], security: [{ bearerAuth: [] }], summary: "Nearby active alerts", responses: { "200": { description: "Nearby alerts" } } } },
    "/safety-resources": { get: { tags: ["Safety Resources"], summary: "List verified resources", responses: { "200": { description: "Resources" } } } },
    "/safety-resources/nearby": { get: { tags: ["Safety Resources"], summary: "Nearby verified resources", responses: { "200": { description: "Resources" } } } },
    "/admin/dashboard": { get: { tags: ["Admin"], security: [{ bearerAuth: [] }], summary: "Dashboard KPIs", responses: { "200": { description: "Dashboard" } } } },
    "/admin/reports": { get: { tags: ["Admin"], security: [{ bearerAuth: [] }], summary: "Operational reports", responses: { "200": { description: "Reports" } } } }
  }
} as const;
