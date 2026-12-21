-- RabiesRadar database setup (run once in the Supabase SQL Editor)

-- The reports table: one row = one dog report
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  photo_path text,
  wound boolean not null default false,
  limping boolean not null default false,
  very_thin boolean not null default false,
  drooling boolean not null default false,
  aggressive boolean not null default false,
  staggering boolean not null default false,
  notes text check (char_length(notes) <= 500),
  -- The database works out urgency itself, so a reporter can't fake a score.
  urgency smallint generated always as (
    drooling::int * 3 + staggering::int * 3 + aggressive::int * 3
    + wound::int * 2 + limping::int + very_thin::int
  ) stored
);

-- Row Level Security: anyone can add and view reports, nobody can edit or delete them
alter table public.reports enable row level security;
create policy "anyone can add a report" on public.reports
  for insert to anon, authenticated with check (true);
create policy "anyone can view reports" on public.reports
  for select to anon, authenticated using (true);

-- Public photo folder: images only, max 5 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dog-photos', 'dog-photos', true, 5242880, array['image/jpeg','image/png','image/webp']);
create policy "anyone can upload dog photos" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'dog-photos');
