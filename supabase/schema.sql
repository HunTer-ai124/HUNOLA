-- HUNOLA database setup. Paste all of this into Supabase, SQL Editor, then press Run.
-- It is safe to run once on a fresh project.

-- 1. TABLES -------------------------------------------------------------

-- one row per person who signs up (member, artisan or admin)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('member','artisan','admin')),
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

-- the public profile of each artisan (user_id is empty when the admin creates it for someone)
create table public.artisans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  display_name text not null,
  category text not null check (category in ('Barber and stylist','Fitness trainer','Meal plans')),
  tagline text,
  bio text,
  years integer not null default 0,
  areas text,
  hours text,
  specialties text[] not null default '{}',
  photo_url text,
  gallery text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- the fixed price list. Only admin can change prices, so every provider charges the same.
create table public.catalog (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('Barber and stylist','Fitness trainer','Meal plans')),
  group_name text not null,
  name text not null,
  price integer not null check (price >= 0),
  sort integer not null default 100,
  active boolean not null default true
);

-- which price list items each provider offers (the price always comes from the catalog)
create table public.services (
  id uuid primary key default gen_random_uuid(),
  artisan_id uuid not null references public.artisans(id) on delete cascade,
  catalog_id uuid not null references public.catalog(id) on delete cascade,
  unique (artisan_id, catalog_id)
);

-- a provider's WhatsApp number. Only the provider, admin and members who booked can read it.
create table public.artisan_contacts (
  artisan_id uuid primary key references public.artisans(id) on delete cascade,
  whatsapp text not null check (char_length(whatsapp) between 10 and 20)
);

-- booking requests from members
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references auth.users(id) on delete cascade,
  artisan_id uuid not null references public.artisans(id) on delete cascade,
  artisan_name text,
  service_name text not null,
  items jsonb not null default '[]',
  price integer not null default 0,
  transport integer not null default 0,
  total integer not null default 0,
  lat double precision,
  lng double precision,
  booking_date date,
  booking_time text,
  customer_name text not null,
  customer_phone text not null,
  area text not null,
  notes text,
  status text not null default 'Pending' check (status in ('Pending','Confirmed','Done','Cancelled')),
  created_at timestamptz not null default now()
);

-- people who want the coming soon services
create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  contact text not null check (char_length(contact) between 5 and 120),
  interest text check (char_length(interest) <= 80),
  created_at timestamptz not null default now()
);

-- 2. HELPER FUNCTIONS ---------------------------------------------------

-- true when the person using the site is an admin
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

-- when someone signs up, make their profile row. Nobody can sign up as admin.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, full_name, phone)
  values (
    new.id,
    case when new.raw_user_meta_data->>'role' = 'artisan' then 'artisan' else 'member' end,
    left(new.raw_user_meta_data->>'full_name', 80),
    left(new.raw_user_meta_data->>'phone', 30)
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- stops people from making themselves admin
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.id := old.id;
  end if;
  return new;
end $$;
create trigger guard_profile_t before update on public.profiles
  for each row execute function public.guard_profile();

-- new artisan profiles always start as pending. Only admin can approve or verify.
create or replace function public.guard_artisan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null and not public.is_admin() then
      new.status := 'pending';
      new.verified := false;
    end if;
  else
    if auth.uid() is not null and not public.is_admin() then
      new.status := old.status;
      new.verified := old.verified;
      new.user_id := old.user_id;
    end if;
    new.updated_at := now();
  end if;
  return new;
end $$;
create trigger guard_artisan_t before insert or update on public.artisans
  for each row execute function public.guard_artisan();

-- on a booking only the status can change after it is sent
create or replace function public.guard_booking() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if (new.member_id, new.artisan_id, new.service_name, new.items, new.price, new.transport, new.total, new.lat, new.lng,
        new.booking_date, new.booking_time, new.customer_name, new.customer_phone, new.area, new.notes)
       is distinct from
       (old.member_id, old.artisan_id, old.service_name, old.items, old.price, old.transport, old.total, old.lat, old.lng,
        old.booking_date, old.booking_time, old.customer_name, old.customer_phone, old.area, old.notes) then
      raise exception 'Only the status of a booking can be changed';
    end if;
    if auth.uid() = old.member_id and new.status <> old.status and new.status <> 'Cancelled' then
      raise exception 'You can only cancel your own booking';
    end if;
  end if;
  return new;
end $$;
create trigger guard_booking_t before update on public.bookings
  for each row execute function public.guard_booking();


-- the database works out the price and the total itself, so nobody can change the price from the browser
create or replace function public.set_booking_totals() returns trigger
language plpgsql security definer set search_path = public as $$
declare fare integer;
begin
  if jsonb_typeof(new.services) <> 'array' or jsonb_array_length(new.services) = 0 then
    raise exception 'Please choose at least one service';
  end if;
  select coalesce(sum(s.price), 0), string_agg(s.name, ', ' order by s.name)
    into new.price, new.service_name
    from public.services s
    where s.artisan_id = new.artisan_id
      and s.name in (select e->>'name' from jsonb_array_elements(new.services) e);
  if new.price is null or new.service_name is null then
    raise exception 'Those services are not offered by this professional';
  end if;
  select coalesce((select value::integer from public.settings where key = 'transport_fare'), 0) into fare;
  new.transport := fare;
  new.total := new.price + fare;
  new.status := 'Pending';
  return new;
end $$;
create trigger set_booking_totals_t before insert on public.bookings
  for each row execute function public.set_booking_totals();

-- a service always gets the price from the Hunola price list. Only admin can add anything outside it.
create or replace function public.guard_service() returns trigger
language plpgsql security definer set search_path = public as $$
declare listed integer;
begin
  select p.price into listed
    from public.price_list p join public.artisans a on a.id = new.artisan_id
    where p.category = a.category and p.name = new.name and p.active;
  if found then
    new.price := listed;
  elsif not public.is_admin() then
    raise exception 'This service is not in the Hunola price list';
  end if;
  return new;
end $$;
create trigger guard_service_t before insert or update on public.services
  for each row execute function public.guard_service();

-- 3. RULES (row level security) -----------------------------------------

alter table public.profiles  enable row level security;
alter table public.artisans  enable row level security;
alter table public.catalog   enable row level security;
alter table public.services  enable row level security;
alter table public.artisan_contacts enable row level security;
alter table public.bookings  enable row level security;
alter table public.waitlist  enable row level security;
alter table public.price_list enable row level security;
alter table public.settings  enable row level security;
alter table public.artisan_contacts enable row level security;

-- profiles, you see and edit your own, admin sees all
create policy "own profile read"   on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own profile update" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- artisans, everyone sees approved ones, owners see their own, admin sees all
create policy "artisans read" on public.artisans for select
  using (status = 'approved' or user_id = auth.uid() or public.is_admin());
create policy "artisans insert" on public.artisans for insert
  with check (
    public.is_admin()
    or (user_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'artisan'))
  );
create policy "artisans update" on public.artisans for update
  using (user_id = auth.uid() or public.is_admin());
create policy "artisans delete" on public.artisans for delete using (public.is_admin());

-- price list, everyone can read, only admin can change prices
create policy "catalog read"  on public.catalog for select using (true);
create policy "catalog write" on public.catalog for all using (public.is_admin()) with check (public.is_admin());

-- services follow the artisan
create policy "services read" on public.services for select
  using (exists (select 1 from public.artisans a where a.id = artisan_id
        and (a.status = 'approved' or a.user_id = auth.uid() or public.is_admin())));
create policy "services write" on public.services for all
  using (exists (select 1 from public.artisans a where a.id = artisan_id and (a.user_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.artisans a where a.id = artisan_id and (a.user_id = auth.uid() or public.is_admin())));

-- WhatsApp numbers, only seen by the provider, admin and members who have booked that provider
create policy "contacts read" on public.artisan_contacts for select
  using (public.is_admin()
         or exists (select 1 from public.artisans a where a.id = artisan_id and a.user_id = auth.uid())
         or exists (select 1 from public.bookings b where b.artisan_id = artisan_contacts.artisan_id and b.member_id = auth.uid()));
create policy "contacts write" on public.artisan_contacts for all
  using (public.is_admin() or exists (select 1 from public.artisans a where a.id = artisan_id and a.user_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.artisans a where a.id = artisan_id and a.user_id = auth.uid()));

-- bookings, members see their own, artisans see theirs, admin sees all
create policy "bookings read" on public.bookings for select
  using (member_id = auth.uid() or public.is_admin()
         or exists (select 1 from public.artisans a where a.id = artisan_id and a.user_id = auth.uid()));
create policy "bookings insert" on public.bookings for insert
  with check (member_id = auth.uid()
         and exists (select 1 from public.artisans a where a.id = artisan_id and a.status = 'approved'));
create policy "bookings update" on public.bookings for update
  using (member_id = auth.uid() or public.is_admin()
         or exists (select 1 from public.artisans a where a.id = artisan_id and a.user_id = auth.uid()));

-- waitlist, anyone can join, only admin can read
create policy "waitlist insert" on public.waitlist for insert with check (true);
create policy "waitlist read"   on public.waitlist for select using (public.is_admin());


-- price list and settings, everyone can read, only admin can change
create policy "price read"  on public.price_list for select using (true);
create policy "price write" on public.price_list for all using (public.is_admin()) with check (public.is_admin());
create policy "settings read"  on public.settings for select using (true);
create policy "settings write" on public.settings for all using (public.is_admin()) with check (public.is_admin());

-- WhatsApp numbers, shown only to the artisan, admin, and members who booked that artisan
create policy "contacts read" on public.artisan_contacts for select
  using (public.is_admin()
    or exists (select 1 from public.artisans a where a.id = artisan_id and a.user_id = auth.uid())
    or exists (select 1 from public.bookings b where b.artisan_id = artisan_contacts.artisan_id and b.member_id = auth.uid()));
create policy "contacts write" on public.artisan_contacts for all
  using (public.is_admin() or exists (select 1 from public.artisans a where a.id = artisan_id and a.user_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.artisans a where a.id = artisan_id and a.user_id = auth.uid()));

-- 4. PHOTO STORAGE ------------------------------------------------------

insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
  on conflict (id) do nothing;

create policy "photos upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos update own folder" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos delete own folder" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos public read" on storage.objects for select using (bucket_id = 'photos');


-- 4b. STARTING PRICES (Shola's list). The transport fare is added once per visit.
insert into public.settings (key, value) values ('transport_fare', '10000');

insert into public.price_list (category, grp, name, price, sort) values
  ('Barber and stylist','Haircuts and colour','Haircut',10000,1),
  ('Barber and stylist','Haircuts and colour','Female haircut',15000,2),
  ('Barber and stylist','Haircuts and colour','Black dye',10000,3),
  ('Barber and stylist','Haircuts and colour','Tint (gold and brown)',25000,4),
  ('Barber and stylist','Haircuts and colour','White tint',40000,5),
  ('Barber and stylist','Haircuts and colour','Coloured (adore)',60000,6),
  ('Barber and stylist','Haircuts and colour','Texturizer',15000,7),
  ('Barber and stylist','Haircuts and colour','Spotting wave',15000,8),
  ('Barber and stylist','Locs','Relocking',40000,9),
  ('Barber and stylist','Locs','Fresh locs',80000,10),
  ('Barber and stylist','Locs','Dread dye (black)',20000,11),
  ('Barber and stylist','Braids','Braids',25000,12),
  ('Barber and stylist','Braids','Cornrow',40000,13);
-- Fitness training and meal plan prices are added later in the Admin page, under Prices, once you and Chicago agree.

-- 5. STARTING PRICES AND SHOLA'S PROFILE ---------------------------------
-- These are Shola's prices. They are the fixed prices for every barber and stylist who joins.
-- Fitness prices are added later, from the Admin page, once they are agreed.

insert into public.catalog (category, group_name, name, price, sort) values
  ('Barber and stylist','Haircuts and colour','Haircut',10000,10),
  ('Barber and stylist','Haircuts and colour','Female haircut',15000,20),
  ('Barber and stylist','Haircuts and colour','Black dye',10000,30),
  ('Barber and stylist','Haircuts and colour','Tint (gold and brown)',25000,40),
  ('Barber and stylist','Haircuts and colour','White tint',40000,50),
  ('Barber and stylist','Haircuts and colour','Coloured (adore)',60000,60),
  ('Barber and stylist','Haircuts and colour','Texturizer',15000,70),
  ('Barber and stylist','Haircuts and colour','Spotting wave',15000,80),
  ('Barber and stylist','Locs','Relocking',40000,110),
  ('Barber and stylist','Locs','Fresh locs',80000,120),
  ('Barber and stylist','Locs','Dread dye (black)',20000,130),
  ('Barber and stylist','Braids','Braids',25000,210),
  ('Barber and stylist','Braids','Cornrow',40000,220);

with a as (
  insert into public.artisans (display_name, category, tagline, bio, years, areas, specialties, status)
  values (
    'Adedeji Theophilus Shola', 'Barber and stylist',
    'Home barber and stylist. 6 years experience.',
    'I have been cutting hair for 6 years, and I am known for sharp fades, neat braids and clean dreadlocks. I did an advanced class at Kay''s Place, one of the biggest barbing salon chains in Nigeria, and trained there for a year. I used to manage Black&White Salon at Spar Market, Apple Junction, and today I lead the team at Lakeshood Unisex Salon in Abule Egba. Now I bring that same standard to your door.',
    6, 'Lagos mainland to start',
    array['Sharp fades','Line ups','Braids','Dreadlocks','Hair colour and tint','Hair dye'],
    'approved')
  returning id
)
insert into public.services (artisan_id, catalog_id)
select a.id, c.id from a, public.catalog c where c.category = 'Barber and stylist';

-- 6. MAKE YOURSELF ADMIN (run this AFTER you have signed up on the site) ---
-- Remove the two dashes at the start of the next line, put your own email, and run it.
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'YOUR_EMAIL_HERE');
