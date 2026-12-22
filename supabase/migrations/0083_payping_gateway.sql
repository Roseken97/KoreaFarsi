-- Allow PayPing orders while retaining the existing Zarinpal orders.
alter table public.payment_orders
  drop constraint if exists payment_orders_gateway_check;
alter table public.payment_orders
  add constraint payment_orders_gateway_check
  check (gateway in ('zarinpal', 'payping'));
