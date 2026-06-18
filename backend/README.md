# MentorSafe Backend

TypeScript/Express backend for MentorSafe's user, responder, emergency-alert, safety-resource, and admin workflows.

This application coordinates trusted contacts and verified responders. It does not integrate with police, 112, or other official emergency services, and it must not be represented as a guaranteed rescue service.

## Requirements

- Node.js 20+
- MongoDB 7+ with geospatial index support
- Redis 7+ for BullMQ notification delivery
- An S3-compatible private bucket for verification documents
- Resend and/or Twilio credentials for real notifications

## Local Setup

```powershell
Copy-Item .env.example .env
npm install
npm run build
npm run dev
```

The API listens on `http://localhost:5000`. Swagger UI is at `http://localhost:5000/api-docs`, and the raw contract is at `/openapi.json`.

MongoDB and Redis are not bundled. Development can boot the API without Redis, but notification jobs are recorded as `SKIPPED`; production startup validation requires Redis. The API itself requires MongoDB.

Generate a 32-byte encryption key:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set distinct 32+ character JWT secrets. Do not reuse the example values in production.

## Commands

```powershell
npm run dev
npm run worker
npm run build
npm test
npm run lint
```

Run the API and notification worker as separate processes. In production, both must use the same MongoDB and Redis services.

## Initial Admin

Set `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, and `INITIAL_ADMIN_PASSWORD`, then run:

```powershell
npm run admin:create
```

The password must be at least 14 characters with uppercase, lowercase, and numeric characters. The command refuses to overwrite an existing account.

## Verified Resource Import

No production seed data is included. Use only manually verified, sourced CSV data:

```powershell
$env:SEED_VERIFIED_BY="<active-admin-object-id>"
npm run seed:resources -- "C:\path\to\verified-resources.csv"
```

The importer requires complete provenance, only accepts `VERIFIED` rows, validates coordinates and URLs, checks source reachability in production, and skips duplicates by `sourceUrl + name + city`. It never imports TEST_ONLY data.

## Security Notes

- Refresh tokens are rotated and stored only as SHA-256 hashes.
- Refresh cookies are HttpOnly, SameSite=Strict, and Secure in production.
- Medical notes use AES-256-GCM and require `ENCRYPTION_KEY`.
- Location updates are accepted only for the owner of an active alert.
- Detailed location records expire using a MongoDB TTL index.
- Only verified, available responders can discover or accept nearby alerts.
- Verification documents are private S3 objects with server-side encryption.
- SMS and WhatsApp delivery use configured Twilio sender identities; unavailable channels fail explicitly and are retried by BullMQ.
- Sensitive actions create audit records; full audit access is SUPER_ADMIN-only.
- CORS uses the exact comma-separated `CLIENT_URLS` allowlist.

Before a public launch, complete legal/privacy review, responder SOP validation, provider delivery testing, backup setup, monitoring, and load/security testing.
