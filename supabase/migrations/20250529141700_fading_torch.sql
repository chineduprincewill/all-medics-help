-- Drop existing trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create RPC function
create or replace function public.create_user_profile(
  user_id uuid,
  role text,
  full_name text,
  terms_accepted boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  first_name text;
  last_name text;
begin
  -- Input validation
  if role not in ('customer', 'healthcare', 'regulator') then
    raise exception 'Invalid role: %', role;
  end if;

  if full_name is null or length(trim(full_name)) = 0 then
    raise exception 'Full name is required';
  end if;

  if not terms_accepted then
    raise exception 'Terms must be accepted';
  end if;

  -- Name processing
  if role = 'customer' then
    first_name := split_part(full_name, ' ', 1);
    last_name := nullif(trim(replace(full_name, first_name, '')), '');
  else
    first_name := full_name;
    last_name := '';
  end if;

  -- Duplicate check
  if exists (select 1 from public.profiles where id = user_id) then
    return;
  end if;

  -- Profile creation
  insert into public.profiles (
    id,
    role,
    full_name,
    first_name,
    last_name,
    email_verified,
    account_status,
    verification_status,
    terms_accepted,
    terms_accepted_at
  ) values (
    user_id,
    role,
    full_name,
    first_name,
    last_name,
    false,
    'active',
    'pending',
    terms_accepted,
    case when terms_accepted then now() else null end
  );
end;
$$;

-- Grant execution permission
grant execute on function public.create_user_profile(uuid, text, text, boolean) to authenticated;

-- Update RLS policies
drop policy if exists "Allow self insert" on public.profiles;
drop policy if exists "Insert by RPC" on public.profiles;

create policy "Insert by RPC"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);