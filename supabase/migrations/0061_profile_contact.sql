-- Basic profile details asked at signup and in the profile editor: phone number and birth date.
-- Only the owner (RLS on profiles) and admins (service role) can read them.

alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists birth_date date;

-- New users: copy name, phone and birth date from the signup metadata. A malformed phone or date is simply left
-- empty — it must never make the signup itself fail.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_phone text := nullif(btrim(new.raw_user_meta_data ->> 'phone'), '');
  v_birth date;
begin
  if v_phone is not null and v_phone !~ '^(09[0-9]{9}|\+[1-9][0-9]{7,14})$' then
    v_phone := null;
  end if;
  begin
    v_birth := nullif(new.raw_user_meta_data ->> 'birth_date', '')::date;
    if v_birth is not null and (v_birth > current_date - interval '5 years' or v_birth < current_date - interval '100 years') then
      v_birth := null;
    end if;
  exception when others then
    v_birth := null;
  end;

  insert into public.profiles (id, name, phone, birth_date)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name'),
    v_phone,
    v_birth
  );
  return new;
end;
$function$;
