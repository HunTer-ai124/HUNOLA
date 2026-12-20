-- HUNOLA update 4. Run once in the Supabase SQL Editor. Safe to run again.
-- 1. base area for providers (run this even if you already ran update3, it only adds what is missing)
alter table public.artisans add column if not exists base_lat double precision;
alter table public.artisans add column if not exists base_lng double precision;
-- 2. social media links for each provider
alter table public.artisans add column if not exists socials jsonb not null default '{}'::jsonb;
