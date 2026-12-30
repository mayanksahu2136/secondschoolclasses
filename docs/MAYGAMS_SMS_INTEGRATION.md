# Maygams SMS Gateway Integration Guide (Second School Classes)

SSC uses the independent **Maygam SMS Gateway** (`https://github.com/mayanksahu2136/maygams-sms-gateway`) exclusively for student and parent OTP authentication. No third-party SMS providers (MSG91, Fast2SMS, Twilio) are used.

## Verified API Contract

Verified directly against `backend/server/src/modules/sms-gateway/public-sms.routes.ts` and `sms-gateway.validation.ts`:

- **Send SMS:** `POST {MAYGAM_API_BASE_URL}/api/v1/sms/send` (`Authorization: Bearer <MAYGAM_API_KEY>`, scope **`sms:write`**)
- **Check Status:** `GET {MAYGAM_API_BASE_URL}/api/v1/sms/status/:jobId` (scope **`sms:read`**)
- **Idempotency:** `Idempotency-Key` header + `idempotencyKey` body field (`ssc-otp-<portal>-<uuid>`)
- **Phone Format:** Strict E.164 (`+919876543210`)
- **Payload:** `{ to, message, purpose: "OTP", ttlSeconds, idempotencyKey }`
- **Success Response (`201` or `200` idempotent):** `{ success: true, job_id, status, segment_count, to_masked, expires_at, created_at }`
- **Delivery Statuses:** `QUEUED`, `CLAIMED`, `SENDING`, `SENT_TO_MODEM`, `DELIVERED`, `FAILED`, `UNKNOWN`, `EXPIRED`, `CANCELLED`
  - `QUEUED` and `SENT_TO_MODEM` are **never** treated as `DELIVERED`.
- **Webhook Receiver:** `POST /api/otp/maygam-webhook`
  - Verified with `X-SMS-Gateway-Signature: t=<unix_sec>,v1=<hmac_sha256_hex>` using `MAYGAM_WEBHOOK_SECRET` (5-minute timestamp replay window).

> **Note on Indian Sender IDs & DLT:** Maygam SMS Gateway dispatches SMS through a paired physical Android SIM node using `SmsManager`. Physical Android SIM cards always send from the carrier-provisioned SIM mobile number — custom alphanumeric sender IDs are not supported, and no commercial DLT template ID is used by Maygam's Android SIM path. Ensure your SIM plan permits the expected OTP volume and follows Indian carrier/TRAI rules.

## Required Environment Variables

Add to local `.env` (gitignored) and **Cloudflare Worker Secrets / Environment Variables** (`cloudflare.config.ts`):

```env
MAYGAM_API_BASE_URL=https://YOUR_MAYGAM_GATEWAY_HOST
MAYGAM_API_KEY=YOUR_MAYGAM_API_KEY
# Optional (if omitted, SSC derives a domain-separated HMAC-SHA256 key from MAYGAM_API_KEY)
OTP_SECRET=
OTP_LENGTH=6
OTP_EXPIRY_SECONDS=300
OTP_RESEND_COOLDOWN_SECONDS=60
OTP_MAX_ATTEMPTS=5
# Optional (only if you register a webhook in Maygams pointing to /api/otp/maygam-webhook)
MAYGAM_WEBHOOK_SECRET=
MAYGAM_REQUEST_TIMEOUT_MS=10000
```

> `MAYGAM_API_BASE_URL` may be entered with or without `/api/v1` — the SSC client normalizes it automatically.

## Safe Single-SMS Real Verification Procedure

After pasting real `MAYGAM_API_BASE_URL` and `MAYGAM_API_KEY` into your local `.env`, run ONE real test OTP send to a phone number you explicitly control:

```powershell
node scripts/test-maygam-otp.mjs --to +91YOUR_10_DIGIT_NUMBER
```

The script:
1. Reads `MAYGAM_API_BASE_URL` and `MAYGAM_API_KEY` from `.env` (never prints either secret or the OTP code).
2. Sends exactly **one** OTP SMS (`purpose: "OTP"`) via `POST /api/v1/sms/send`.
3. Prints only the non-sensitive `job_id`, initial gateway `status` (`QUEUED` etc.), `segment_count`, and masked recipient.
4. Polls `GET /api/v1/sms/status/:jobId` once when you pass `--check-status <job_id>` (requires `sms:read` scope).

## Production Rollout Checklist

1. Ensure the Maygams backend (`maygam-sms-gateway`) is running, `/api/v1/ready` returns `200`, and at least one Android SIM node is paired & online.
2. Issue a dedicated SSC API key in Maygam Admin Console with scopes `sms:write` and `sms:read`.
3. Add `MAYGAM_API_BASE_URL`, `MAYGAM_API_KEY`, and optional `OTP_SECRET` / `MAYGAM_WEBHOOK_SECRET` as Cloudflare Worker secrets.
4. Redeploy SSC on Cloudflare Workers (do not overwrite unrelated bindings or secrets).
5. (Optional) Register a webhook in Maygam pointing to `https://secondschoolclasses.maygam.workers.dev/api/otp/maygam-webhook` with events `sms.sent_to_modem`, `sms.delivered`, `sms.failed`, `sms.unknown`, `sms.expired` and the same `MAYGAM_WEBHOOK_SECRET`.
6. Run one real Student or Parent OTP login test on your own registered number and confirm the SMS arrives on the handset.
