-- HUNOLA database, version 3
-- Run this whole file once in Supabase, SQL Editor, New query, Run.
-- It REPLACES the old Hunola tables (they hold no real customer data yet).
-- Your sign-up users in Authentication are kept.

-- 0. CLEAN START ---------------------------------------------------------
drop view  if exists public.public_reviews cascade;
drop table if exists public.wallet_entries cascade;
drop table if exists public.payments cascade;
drop table if exists public.bookings cascade;
drop table if exists public.availability cascade;
drop table if exists public.services cascade;
drop table if exists public.artisan_contacts cascade;
drop table if exists public.artisans cascade;
drop table if exists public.catalog cascade;
drop table if exists public.waitlist cascade;
drop table if exists public.settings cascade;
drop table if exists public.profiles cascade;
drop function if exists public.handle_new_user() cascade;

-- 1. TABLES ----------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('member','artisan','admin')),
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

create table public.settings (
  key text primary key,
  value text not null
);
insert into public.settings (key, value) values
  ('commission_pct', '10'),      -- Hunola keeps this percent of the service price
  ('transport_fee', '10000');    -- fixed fare for every home visit

-- The fixed price list. A null price means "price coming soon" and cannot be booked yet.
create table public.catalog (
  id uuid primary key default gen_random_uuid(),
  door text not null check (door in ('Fitness','Stylist')),
  kind text not null check (kind in ('stylist','home','online','online_class','physical_class','mealplan')),
  group_name text not null,
  name text not null,
  price integer check (price is null or price >= 0),
  unit text not null default 'per visit',
  transport boolean not null default false,
  sort integer not null default 100,
  active boolean not null default true,
  unique (door, name)
);

create table public.artisans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  display_name text not null,
  door text not null default 'Stylist' check (door in ('Fitness','Stylist')),
  tagline text not null default '',
  bio text not null default '',
  years integer not null default 0,
  areas text not null default '',
  hours text not null default '',
  specialties text[] not null default '{}',
  certification text not null default '',
  photo_url text,
  gallery text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending','approved','rejected','paused')),
  verified boolean not null default false,
  created_by uuid,
  created_at timestamptz not null default now()
);

create table public.artisan_contacts (
  artisan_id uuid primary key references public.artisans(id) on delete cascade,
  whatsapp text not null default ''
);

create table public.services (
  artisan_id uuid not null references public.artisans(id) on delete cascade,
  catalog_id uuid not null references public.catalog(id) on delete cascade,
  primary key (artisan_id, catalog_id)
);

-- Weekly free hours. weekday 0 = Sunday ... 6 = Saturday. Hours are Lagos time.
create table public.availability (
  artisan_id uuid not null references public.artisans(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_hour smallint not null check (start_hour between 0 and 23),
  end_hour smallint not null check (end_hour between 1 and 24),
  primary key (artisan_id, weekday),
  check (end_hour > start_hour)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  member_id uuid not null references auth.users(id) on delete cascade,
  artisan_id uuid references public.artisans(id) on delete set null,
  artisan_name text not null,
  customer_name text not null,
  customer_phone text not null,
  mode text not null check (mode in ('home','online','class')),
  items jsonb not null,
  service_name text not null,
  slot_start timestamptz not null,
  duration_min integer not null default 60,
  area text not null default '',
  lat double precision,
  lng double precision,
  notes text not null default '',
  price integer not null,
  transport integer not null default 0,
  total integer not null,
  commission_pct numeric not null default 10,
  platform_fee integer not null default 0,
  artisan_amount integer not null default 0,
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment','paid','done_pending','done','cancelled')),
  pay_ref text,
  paid_at timestamptz,
  done_at timestamptz,
  rating smallint check (rating between 1 and 5),
  review text,
  created_at timestamptz not null default now()
);
-- one live booking per trainer per hour. Nobody else can take it.
create unique index bookings_slot_taken on public.bookings (artisan_id, slot_start)
  where status in ('awaiting_payment','paid','done_pending','done');
create index bookings_member on public.bookings (member_id);
create index bookings_group on public.bookings (group_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  group_id uuid,
  amount integer not null,
  status text not null,
  created_at timestamptz not null default now()
);

create table public.wallet_entries (
  id uuid primary key default gen_random_uuid(),
  artisan_id uuid not null references public.artisans(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  amount integer not null,                       -- plus for earnings, minus for payouts
  kind text not null check (kind in ('earning','payout','adjustment')),
  note text not null default '',
  created_at timestamptz not null default now(),
  unique (booking_id, kind)
);

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  phone text not null default '',
  service text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- 2. HELPERS -----------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.my_artisan_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.artisans where user_id = auth.uid();
$$;

-- 3. NEW USERS -----------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, full_name, phone)
  values (new.id,
          case when new.raw_user_meta_data->>'role' = 'artisan' then 'artisan' else 'member' end,
          coalesce(new.raw_user_meta_data->>'full_name',''),
          coalesce(new.raw_user_meta_data->>'phone',''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- people who already signed up before this file was run
insert into public.profiles (id, role, full_name, phone)
select u.id,
       case when u.raw_user_meta_data->>'role' = 'artisan' then 'artisan' else 'member' end,
       coalesce(u.raw_user_meta_data->>'full_name',''), coalesce(u.raw_user_meta_data->>'phone','')
from auth.users u on conflict (id) do nothing;

-- 4. GUARDS (nobody can promote themselves) ---------------------------------------
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end $$;
create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

create or replace function public.guard_artisan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.status := 'pending'; new.verified := false; new.user_id := auth.uid();
    else
      new.status := case when old.status in ('approved','paused') and new.status in ('approved','paused')
                         then new.status else old.status end;
      new.verified := old.verified; new.user_id := old.user_id; new.door := old.door;
    end if;
  end if;
  return new;
end $$;
create trigger guard_artisan before insert or update on public.artisans
  for each row execute function public.guard_artisan();

create or replace function public.guard_service() returns trigger
language plpgsql security definer set search_path = public as $$
declare a_door text; c_door text;
begin
  select door into a_door from public.artisans where id = new.artisan_id;
  select door into c_door from public.catalog where id = new.catalog_id;
  if a_door is distinct from c_door then
    raise exception 'That service belongs to the other door';
  end if;
  return new;
end $$;
create trigger guard_service before insert on public.services
  for each row execute function public.guard_service();

-- 5. SECURITY RULES ----------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.catalog enable row level security;
alter table public.artisans enable row level security;
alter table public.artisan_contacts enable row level security;
alter table public.services enable row level security;
alter table public.availability enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.wallet_entries enable row level security;
alter table public.waitlist enable row level security;

create policy "profiles own or admin read" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy "profiles own update" on public.profiles for update
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

create policy "settings read" on public.settings for select using (true);
create policy "settings admin write" on public.settings for all
  using (public.is_admin()) with check (public.is_admin());

create policy "catalog read" on public.catalog for select using (true);
create policy "catalog admin write" on public.catalog for all
  using (public.is_admin()) with check (public.is_admin());

create policy "artisans read" on public.artisans for select
  using (status = 'approved' or user_id = auth.uid() or public.is_admin());
create policy "artisans insert" on public.artisans for insert
  with check (public.is_admin() or (user_id = auth.uid() and auth.uid() is not null));
create policy "artisans update" on public.artisans for update
  using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
create policy "artisans delete" on public.artisans for delete using (public.is_admin());

-- WhatsApp numbers: only the owner, the admin, and a member who has a booking with that provider
create policy "contacts read" on public.artisan_contacts for select using (
  public.is_admin()
  or artisan_id = public.my_artisan_id()
  or exists (select 1 from public.bookings b where b.artisan_id = artisan_contacts.artisan_id
             and b.member_id = auth.uid() and b.status <> 'cancelled'));
create policy "contacts write" on public.artisan_contacts for all
  using (public.is_admin() or artisan_id = public.my_artisan_id())
  with check (public.is_admin() or artisan_id = public.my_artisan_id());

create policy "services read" on public.services for select using (true);
create policy "services write" on public.services for all
  using (public.is_admin() or artisan_id = public.my_artisan_id())
  with check (public.is_admin() or artisan_id = public.my_artisan_id());

create policy "availability read" on public.availability for select using (true);
create policy "availability write" on public.availability for all
  using (public.is_admin() or artisan_id = public.my_artisan_id())
  with check (public.is_admin() or artisan_id = public.my_artisan_id());

-- bookings can be read by the client, the trainer, and the admin. All changes go through functions below.
create policy "bookings read" on public.bookings for select using (
  member_id = auth.uid() or public.is_admin() or artisan_id = public.my_artisan_id());

create policy "payments admin read" on public.payments for select using (public.is_admin());

create policy "wallet read" on public.wallet_entries for select using (
  public.is_admin() or artisan_id = public.my_artisan_id());

create policy "waitlist insert" on public.waitlist for insert with check (true);
create policy "waitlist admin read" on public.waitlist for select using (public.is_admin());

-- 6. PUBLIC VIEWS AND LOOKUPS ------------------------------------------------------------
create view public.public_reviews as
  select b.artisan_id, b.rating, b.review, split_part(b.customer_name,' ',1) as first_name, b.done_at
  from public.bookings b
  where b.status = 'done' and b.rating is not null;
grant select on public.public_reviews to anon, authenticated;

-- which hours are already taken (no names, nothing private)
create or replace function public.taken_slots(p_artisan uuid, p_from timestamptz, p_to timestamptz)
returns table (slot_start timestamptz)
language sql stable security definer set search_path = public as $$
  select b.slot_start from public.bookings b
  where b.artisan_id = p_artisan and b.slot_start >= p_from and b.slot_start < p_to
    and (b.status in ('paid','done_pending','done')
         or (b.status = 'awaiting_payment' and b.created_at > now() - interval '30 minutes'));
$$;
grant execute on function public.taken_slots(uuid, timestamptz, timestamptz) to anon, authenticated;

-- 7. BOOKING AND MONEY FUNCTIONS ------------------------------------------------------------------
-- Creates one or more bookings (repeat weekly), with prices worked out here, never trusted from the browser.
create or replace function public.create_booking(
  p_artisan uuid, p_catalog uuid[], p_slot timestamptz, p_repeat_weeks integer,
  p_name text, p_phone text, p_area text, p_lat double precision, p_lng double precision, p_notes text)
returns table (group_id uuid, total integer, sessions integer)
language plpgsql security definer set search_path = public as $$
declare
  a public.artisans%rowtype;
  r record;
  v_price integer := 0; v_transport integer := 0; v_fee integer; v_pct numeric;
  v_mode text; v_names text; v_items jsonb;
  v_group uuid := gen_random_uuid();
  i integer; v_slot timestamptz; v_hour integer; v_wd integer; v_cnt integer := 0; v_tot integer := 0;
  v_av public.availability%rowtype; v_has_av boolean;
  v_artisan_amt integer; v_platform integer;
begin
  if auth.uid() is null then raise exception 'Please log in first'; end if;
  if p_repeat_weeks is null or p_repeat_weeks < 1 or p_repeat_weeks > 12 then raise exception 'Repeat must be between 1 and 12 weeks'; end if;
  if coalesce(trim(p_name),'') = '' or coalesce(trim(p_phone),'') = '' then raise exception 'Name and phone are needed'; end if;
  select * into a from public.artisans where id = p_artisan and status = 'approved';
  if not found then raise exception 'This provider is not available'; end if;
  if p_catalog is null or array_length(p_catalog,1) is null then raise exception 'Choose a service'; end if;

  select value::numeric into v_pct from public.settings where key = 'commission_pct';
  v_pct := coalesce(v_pct, 10);

  for r in select c.* from public.catalog c
           join public.services s on s.catalog_id = c.id and s.artisan_id = p_artisan
           where c.id = any(p_catalog) and c.active loop
    if r.price is null then raise exception '% has no price yet', r.name; end if;
    v_price := v_price + r.price;
    if r.transport then v_transport := greatest(v_transport, 1); end if;
    v_cnt := v_cnt + 1;
  end loop;
  if v_cnt <> array_length(p_catalog,1) then raise exception 'One of the services is not offered by this provider'; end if;

  select coalesce(sum(price),0), string_agg(name, ', ' order by sort),
         jsonb_agg(jsonb_build_object('id', id, 'name', name, 'price', price) order by sort),
         case when bool_or(kind in ('online','online_class')) then 'online'
              when bool_or(kind = 'physical_class') then 'class' else 'home' end
    into v_price, v_names, v_items, v_mode
  from public.catalog where id = any(p_catalog);

  if v_transport > 0 then
    select value::integer into v_transport from public.settings where key = 'transport_fee';
    v_transport := coalesce(v_transport, 10000);
  end if;
  if v_transport > 0 and p_lat is null then raise exception 'Drop your location pin for home visits'; end if;

  v_fee := round(v_price * v_pct / 100.0);
  v_platform := v_fee;
  v_artisan_amt := v_price - v_fee + v_transport;

  -- free up holds that were never paid
  update public.bookings set status = 'cancelled'
   where artisan_id = p_artisan and status = 'awaiting_payment' and created_at < now() - interval '30 minutes';

  select exists (select 1 from public.availability where artisan_id = p_artisan) into v_has_av;
  for i in 0 .. p_repeat_weeks - 1 loop
    v_slot := p_slot + (i * 7) * interval '1 day';
    if v_slot < now() + interval '1 hour' then raise exception 'That time has passed'; end if;
    v_hour := extract(hour from (v_slot at time zone 'Africa/Lagos'))::integer;
    v_wd := extract(dow from (v_slot at time zone 'Africa/Lagos'))::integer;
    if extract(minute from (v_slot at time zone 'Africa/Lagos')) <> 0 then raise exception 'Pick a time on the hour'; end if;
    if v_has_av then
      select * into v_av from public.availability where artisan_id = p_artisan and weekday = v_wd;
      if not found or v_hour < v_av.start_hour or v_hour >= v_av.end_hour then
        raise exception 'This provider is not free at that time (%)', to_char(v_slot at time zone 'Africa/Lagos','Dy DD Mon HH24:MI');
      end if;
    elsif v_hour < 8 or v_hour >= 20 then
      raise exception 'Pick a time between 8am and 8pm';
    end if;
    begin
      insert into public.bookings (group_id, member_id, artisan_id, artisan_name, customer_name, customer_phone, mode,
        items, service_name, slot_start, area, lat, lng, notes, price, transport, total,
        commission_pct, platform_fee, artisan_amount)
      values (v_group, auth.uid(), p_artisan, a.display_name, trim(p_name), trim(p_phone), v_mode,
        v_items, v_names, v_slot, coalesce(p_area,''), p_lat, p_lng, coalesce(p_notes,''), v_price, v_transport,
        v_price + v_transport, v_pct, v_platform, v_artisan_amt);
    exception when unique_violation then
      raise exception 'Sorry, % was just taken. Please pick another time.', to_char(v_slot at time zone 'Africa/Lagos','Dy DD Mon HH24:MI');
    end;
    v_tot := v_tot + v_price + v_transport;
  end loop;

  return query select v_group, v_tot, p_repeat_weeks;
end $$;
grant execute on function public.create_booking(uuid, uuid[], timestamptz, integer, text, text, text, double precision, double precision, text) to authenticated;

create or replace function public.cancel_booking(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b public.bookings%rowtype;
begin
  select * into b from public.bookings where id = p_id;
  if not found then raise exception 'Booking not found'; end if;
  if b.member_id <> auth.uid() and not public.is_admin() then raise exception 'Not allowed'; end if;
  if b.status <> 'awaiting_payment' then
    raise exception 'Only unpaid bookings can be cancelled here. For a paid booking, message the Hunola team.';
  end if;
  update public.bookings set status = 'cancelled' where id = p_id;
end $$;
grant execute on function public.cancel_booking(uuid) to authenticated;

-- trainer says the session was done
create or replace function public.artisan_mark_done(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.bookings set status = 'done_pending', done_at = now()
   where id = p_id and status = 'paid' and artisan_id = public.my_artisan_id();
  if not found then raise exception 'This session cannot be marked done'; end if;
end $$;
grant execute on function public.artisan_mark_done(uuid) to authenticated;

create or replace function public.pay_artisan(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b public.bookings%rowtype;
begin
  select * into b from public.bookings where id = p_id for update;
  update public.bookings set status = 'done', done_at = coalesce(done_at, now()) where id = p_id;
  insert into public.wallet_entries (artisan_id, booking_id, amount, kind, note)
  values (b.artisan_id, b.id, b.artisan_amount, 'earning', b.service_name)
  on conflict (booking_id, kind) do nothing;
end $$;
revoke all on function public.pay_artisan(uuid) from public, anon, authenticated;

-- client confirms the session happened, rates it, and the trainer's wallet is credited
create or replace function public.member_confirm(p_id uuid, p_rating integer, p_review text) returns void
language plpgsql security definer set search_path = public as $$
declare b public.bookings%rowtype;
begin
  select * into b from public.bookings where id = p_id;
  if not found or b.member_id <> auth.uid() then raise exception 'Not allowed'; end if;
  if b.status not in ('paid','done_pending') then raise exception 'This session is not ready to confirm'; end if;
  if b.artisan_id is null then raise exception 'Provider no longer exists'; end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then raise exception 'Choose 1 to 5 stars'; end if;
  update public.bookings set rating = p_rating, review = left(coalesce(p_review,''), 600) where id = p_id;
  perform public.pay_artisan(p_id);
end $$;
grant execute on function public.member_confirm(uuid, integer, text) to authenticated;

-- team can confirm when a client asks by email
create or replace function public.admin_confirm(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin only'; end if;
  if not exists (select 1 from public.bookings where id = p_id and status in ('paid','done_pending')) then
    raise exception 'This session is not ready to confirm';
  end if;
  perform public.pay_artisan(p_id);
end $$;
grant execute on function public.admin_confirm(uuid) to authenticated;

-- team records a weekend payout after sending the money
create or replace function public.admin_payout(p_artisan uuid, p_amount integer, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare bal integer;
begin
  if not public.is_admin() then raise exception 'Admin only'; end if;
  select coalesce(sum(amount),0) into bal from public.wallet_entries where artisan_id = p_artisan;
  if p_amount is null or p_amount <= 0 or p_amount > bal then raise exception 'Payout must be more than 0 and not more than the balance (%)', bal; end if;
  insert into public.wallet_entries (artisan_id, amount, kind, note) values (p_artisan, -p_amount, 'payout', coalesce(p_note,''));
end $$;
grant execute on function public.admin_payout(uuid, integer, text) to authenticated;

-- the payment function (service role only) calls this after Paystack confirms
create or replace function public.mark_group_paid(p_group uuid, p_ref text, p_amount integer) returns integer
language plpgsql security definer set search_path = public as $$
declare expected integer; n integer;
begin
  select coalesce(sum(total),0) into expected from public.bookings where group_id = p_group and status in ('awaiting_payment','paid');
  if expected = 0 then
    -- money arrived but the hold had expired. Shows in Admin so you can refund it.
    insert into public.payments (reference, group_id, amount, status) values (p_ref, p_group, p_amount, 'unmatched')
    on conflict (reference) do nothing;
    return 0;
  end if;
  if p_amount < expected then raise exception 'Amount paid (%) is less than the total (%)', p_amount, expected; end if;
  update public.bookings set status = 'paid', pay_ref = p_ref, paid_at = now()
   where group_id = p_group and status = 'awaiting_payment';
  get diagnostics n = row_count;
  insert into public.payments (reference, group_id, amount, status) values (p_ref, p_group, p_amount, 'success')
  on conflict (reference) do nothing;
  return n;
end $$;
revoke all on function public.mark_group_paid(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.mark_group_paid(uuid, text, integer) to service_role;

-- 8. THE PRICE LIST ---------------------------------------------------------------------------------
-- Shola's prices. These are the fixed prices for every barber and stylist.
insert into public.catalog (door, kind, group_name, name, price, unit, transport, sort) values
  ('Stylist','stylist','Haircuts and colour','Haircut',10000,'per visit',true,10),
  ('Stylist','stylist','Haircuts and colour','Female haircut',15000,'per visit',true,20),
  ('Stylist','stylist','Haircuts and colour','Black dye',10000,'per visit',true,30),
  ('Stylist','stylist','Haircuts and colour','Tint (gold and brown)',25000,'per visit',true,40),
  ('Stylist','stylist','Haircuts and colour','White tint',40000,'per visit',true,50),
  ('Stylist','stylist','Haircuts and colour','Coloured (adore)',60000,'per visit',true,60),
  ('Stylist','stylist','Haircuts and colour','Texturizer',15000,'per visit',true,70),
  ('Stylist','stylist','Haircuts and colour','Spotting wave',15000,'per visit',true,80),
  ('Stylist','stylist','Locs','Relocking',40000,'per visit',true,110),
  ('Stylist','stylist','Locs','Fresh locs',80000,'per visit',true,120),
  ('Stylist','stylist','Locs','Dread dye (black)',20000,'per visit',true,130),
  ('Stylist','stylist','Braids','Braids',25000,'per visit',true,210),
  ('Stylist','stylist','Braids','Cornrow',40000,'per visit',true,220);

-- Fitness prices stay empty until you and your colleagues agree them. Set them in Admin, Price list.
insert into public.catalog (door, kind, group_name, name, price, unit, transport, sort) values
  ('Fitness','home','Home service','Personal training at your home',null,'per session',true,10),
  ('Fitness','online','Online training','Online training, 1 hour',null,'per hour',false,20),
  ('Fitness','online_class','Online classes','Spinning class, online',null,'per class',false,30),
  ('Fitness','online_class','Online classes','HIIT class, online',null,'per class',false,31),
  ('Fitness','online_class','Online classes','Pilates class, online',null,'per class',false,32),
  ('Fitness','online_class','Online classes','Yoga class, online',null,'per class',false,33),
  ('Fitness','online_class','Online classes','Circuit class, online',null,'per class',false,34),
  ('Fitness','online_class','Online classes','Abs workout class, online',null,'per class',false,35),
  ('Fitness','physical_class','Physical class','Physical class, group or event',null,'per class',false,40),
  ('Fitness','mealplan','Meal plan','Meal plan, one week',null,'per week',false,50);

-- 9. SHOLA'S PAGE -------------------------------------------------------------------------------------
do $$
declare aid uuid;
begin
  insert into public.artisans (display_name, door, tagline, bio, years, areas, specialties, certification, gallery, status)
  values (
    'Adedeji Theophilus Shola', 'Stylist',
    'Home barber and stylist. 6 years experience.',
    'I have been cutting hair for 6 years, and I am known for sharp fades, neat braids and clean dreadlocks. I did an advanced class at Kay''s Place, one of the biggest barbing salon chains in Nigeria, and trained there for a year. I used to manage Black&White Salon at Spar Market, Apple Junction, and today I lead the team at Lakeshood Unisex Salon in Abule Egba. Now I bring that same standard to your door.',
    6, 'Anywhere in Lagos',
    array['Sharp fades','Line ups','Braids','Dreadlocks','Hair colour and tint','Hair dye'],
    'Advanced class at Kay''s Place',
    array['images/shola/work01.jpg','images/shola/work02.jpg','images/shola/work03.jpg','images/shola/work04.jpg','images/shola/work05.jpg','images/shola/work06.jpg','images/shola/work07.jpg','images/shola/work08.jpg','images/shola/work09.jpg','images/shola/work10.jpg','images/shola/work11.jpg','images/shola/work12.jpg','images/shola/work13.jpg','images/shola/work14.jpg'],
    'approved')
  returning id into aid;
  insert into public.services (artisan_id, catalog_id)
    select aid, c.id from public.catalog c where c.door = 'Stylist';
  insert into public.availability (artisan_id, weekday, start_hour, end_hour)
    select aid, d, 8, 20 from generate_series(0,6) d;
end $$;

-- 10. PHOTO STORAGE -----------------------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('photos','photos', true) on conflict (id) do nothing;
drop policy if exists "photos public read" on storage.objects;
drop policy if exists "photos own upload" on storage.objects;
drop policy if exists "photos own change" on storage.objects;
create policy "photos public read" on storage.objects for select using (bucket_id = 'photos');
create policy "photos own upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "photos own change" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- 11. MAKE YOURSELF ADMIN (run later, after you sign up on the site) -------------------------------------
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'YOUR_EMAIL_HERE');
