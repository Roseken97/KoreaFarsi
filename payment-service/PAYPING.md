# PayPing setup

The payment service supports PayPing API v3. Keep the API token on the payment-service host only.

Environment:
- `PAYMENT_GATEWAY=payping`
- `PAYPING_TOKEN`: token from the PayPing developer panel
- `PAYPING_RETURN_URL=https://pay.koreafarsi.ir/payments/payping/callback`
- Existing `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_URL`, and `CORS_ORIGIN`

The callback must be publicly reachable over HTTPS and accept PayPing's POST form. A successful callback is checked against the stored order ID, payment code, and amount, then verified with PayPing before the existing order fulfillment runs. The browser does not set the amount.

The SQL migration `supabase/migrations/0083_payping_gateway.sql` must be applied before selecting PayPing. Keep manual payment requests unchanged. Zarinpal can still be selected with `PAYMENT_GATEWAY=zarinpal`.
