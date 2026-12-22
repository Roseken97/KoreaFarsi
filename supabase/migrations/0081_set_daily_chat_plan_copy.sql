-- Keep the stored plan feature value aligned with the shared daily public-chat cap.
update public.ai_credit_plans set public_chat_quota=20,updated_at=now()
  where public_code in ('mini-starter','mini-plus','mini-pro');
