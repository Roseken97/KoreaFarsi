# Online-only checkout and settlement verification

This patch is based on the deployed work branch, not the separate compact-store UI branch. Do not merge the branches blindly.

- Public checkout exposes the online gateway only. Existing manual requests, admin review, licence issuance and historical records remain available to administrators.
- One digital product per order. A physical book, multi-item cart, sample/preview item or mismatched format price cannot be paid via this existing digital fulfilment API.
- The front end requests JSON at GET /payments/health, falling back to GET /health for older deployments. A plain-text OK, missing CORS, outage, or invalid configuration is not proof of readiness; the checkout stays disabled and offers retry/support.
- Deploy payment-service on its existing host before the front end, then verify both production origins return JSON with the configured gateway(s) and matching CORS. Do not change merchant credentials or select another gateway blindly.
- Confirm that the actual gateway portal reports the test transaction and its settlement separately: payment_orders.status=paid means verified purchase, not bank transfer. The app does not currently have a bank settlement ledger. Existing paid, pending, failed and legacy/manual history must not be changed merely to reconcile.
- Test with a purpose-built staging/test account and PSP test mode (or the owner explicitly approves a controlled real payment). No real payment was made during this patch. The previous paid Zibal test was recorded and its subscription fulfilment was present; no claim of bank settlement is made.
- Before a production release, test checkout, payment verification, receipt, entitlement/activation, and replay/idempotency; check app/site paths and compare final amount after coupons. Never handle a deducted-but-unfulfilled payment by asking the learner to pay again.
