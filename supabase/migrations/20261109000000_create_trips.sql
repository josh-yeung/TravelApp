-- Slice 5: persist generated trips (anonymous auth + RLS)

create table if not exists public.trips (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  date_range text not null,
  start_date date not null,
  end_date date not null,
  image_url text,
  center_lng double precision not null,
  center_lat double precision not null,
  geo jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists trips_user_id_created_at_idx
  on public.trips (user_id, created_at desc);

alter table public.trips enable row level security;

create policy "Users can select own trips"
  on public.trips
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert own trips"
  on public.trips
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update own trips"
  on public.trips
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own trips"
  on public.trips
  for delete
  to authenticated
  using (auth.uid() = user_id);
