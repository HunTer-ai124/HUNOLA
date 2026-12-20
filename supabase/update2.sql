-- HUNOLA update 2. Run once in the Supabase SQL Editor. Safe to run again.
-- Keeps each person's email on their profile so the admin page can list new sign ups.

alter table public.profiles add column if not exists email text;

-- fill in everyone who already signed up
update public.profiles p set email = u.email from auth.users u where u.id = p.id and p.email is null;

-- new sign ups save their email too
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, full_name, phone, email)
  values (new.id,
          case when new.raw_user_meta_data->>'role' = 'artisan' then 'artisan' else 'member' end,
          coalesce(new.raw_user_meta_data->>'full_name',''),
          coalesce(new.raw_user_meta_data->>'phone',''),
          new.email);
  return new;
end $$;

-- nobody can change their saved email or role from the website
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.email := old.email;
  end if;
  return new;
end $$;
