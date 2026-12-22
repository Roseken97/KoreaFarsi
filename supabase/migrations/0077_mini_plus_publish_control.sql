-- Separate internal availability from public launch. Existing plan rows stay unpublished.
alter table public.ai_credit_plans
  add column if not exists published boolean not null default false;
alter table public.payment_orders alter column product_id drop not null;

create or replace function public.activate_mini_subscription(p_user_id uuid, p_plan_code text, p_payment_order_id uuid)
returns uuid language plpgsql security definer set search_path to '' as $$
declare p public.ai_credit_plans; existing uuid; new_id uuid;
begin
 select id into existing from public.ai_credit_subscriptions where payment_order_id=p_payment_order_id;
 if existing is not null then return existing; end if;
 select * into p from public.ai_credit_plans where public_code=p_plan_code and active=true and published=true;
 if p.id is null then raise exception 'unknown_or_unpublished_mini_plan'; end if;
 insert into public.ai_credit_subscriptions(user_id,plan_id,plan_name,granted_tokens,ends_at,status,source,payment_order_id,public_chat_remaining,conversation_remaining,writing_53_remaining,writing_54_remaining)
 values(p_user_id,p.id,p.name,1,now()+make_interval(days=>p.duration_days),'active','purchase',p_payment_order_id,p.public_chat_quota,p.conversation_quota,p.writing_53_quota,p.writing_54_quota)
 returning id into new_id;
 return new_id;
end; $$;
revoke all on function public.activate_mini_subscription(uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.activate_mini_subscription(uuid,text,uuid) to service_role;
