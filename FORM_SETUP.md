# Website inquiries

All 12 website inquiry forms post to the same-origin Vercel `/api/inquiry` endpoint. It forwards validated requests using a scoped `INQUIRY_GATEWAY_TOKEN` to the existing tuning workspace Worker. The Worker commits and reads back each inquiry in D1 before returning a saved receipt or notifying Keith through the existing Microsoft mailer.

The authenticated workspace inbox is `/inquiries`. Order management links to it. All form fields used by customer, business and shop inquiries are preserved. The email includes the customer's address and the workspace link; the inbox provides a Reply link. The mail relay supports Reply-To for new inquiry alerts.

Database tables: `tuning_inquiries` (saved details), `tuning_inquiry_delivery` (notification status), and `tuning_inquiry_limits` (hashed rate limits). A unique submission ID makes retries idempotent, with conflicts rejected. Each notification is claimed once. Explicit rate-limit rejections may retry; ambiguous transport/provider failures remain visible for Sent Items reconciliation and do not automatically resend. The existing five-minute Worker schedule processes safe pending notifications.

The browser keeps entered details when submission fails. It creates the receipt used by Ads only after a confirmed save. Test and owner exclusions and consent checks remain enforced. No-JavaScript submissions still save and redirect, without a tracking receipt.

`GET /api/inquiry?health=1` is a non-mutating check of the Vercel → Worker → D1 path and mailer binding configuration. It does not send email or prove inbox delivery. Use authenticated workspace/outbox state and a specifically authorized test to verify delivery.

Run `node verify-inquiries.mjs` to verify save failures, concurrent retries, provider failures, and saved-only conversion behavior. Worker source for the intake module is in `worker/inquiries.mjs`; preserve all current production Worker modules and bindings when deploying. Do not commit gateway secrets or test authentication files.
