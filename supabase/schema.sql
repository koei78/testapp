-- Extensions (UUID functions)
create extension if not exists pgcrypto;
create extension if not exists "uuid-ossp";

-- Users
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text,
  avatar_url text,
  created_at timestamp with time zone default now()
);

-- Jobs
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  price integer not null,
  location text not null,
  photo_url text,
  user_id uuid references public.users(id) on delete set null,
  created_at timestamp with time zone default now()
);

-- Reviews
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.jobs(id) on delete cascade,
  reviewer_id uuid references public.users(id) on delete set null,
  reviewee_id uuid references public.users(id) on delete set null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  created_at timestamp with time zone default now()
);

-- Messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.jobs(id) on delete cascade,
  sender_id uuid references public.users(id) on delete set null,
  content text not null,
  created_at timestamp with time zone default now()
);

-- Realtime enables for messages (idempotent; tolerate duplicates)
do $$
begin
  begin
    alter publication supabase_realtime add table public.messages;
  exception when duplicate_object then
    null;
  end;
end $$;

-- RLS sample policies (adjust as needed)
alter table public.users enable row level security;
alter table public.jobs enable row level security;
alter table public.reviews enable row level security;
alter table public.messages enable row level security;

-- users policies (idempotent)
do $$ begin
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='users' and policyname='users are viewable by all'
  ) then
    create policy "users are viewable by all" on public.users for select using (true);
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='users' and policyname='users can insert themselves'
  ) then
    create policy "users can insert themselves" on public.users for insert with check (auth.uid() = id);
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='users' and policyname='users can update themselves'
  ) then
    create policy "users can update themselves" on public.users for update using (auth.uid() = id);
  end if;
end $$;

-- jobs policies (idempotent)
do $$ begin
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='jobs' and policyname='jobs are viewable by all'
  ) then
    create policy "jobs are viewable by all" on public.jobs for select using (true);
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='jobs' and policyname='logged-in can insert jobs'
  ) then
    create policy "logged-in can insert jobs" on public.jobs for insert with check (auth.uid() = user_id);
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='jobs' and policyname='owner can update jobs'
  ) then
    create policy "owner can update jobs" on public.jobs for update using (auth.uid() = user_id);
  end if;
end $$;

-- reviews policies (idempotent)
do $$ begin
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='reviews' and policyname='reviews viewable by all'
  ) then
    create policy "reviews viewable by all" on public.reviews for select using (true);
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='reviews' and policyname='logged-in can insert reviews'
  ) then
    create policy "logged-in can insert reviews" on public.reviews for insert with check (auth.uid() = reviewer_id);
  end if;
end $$;

-- messages policies (idempotent)
do $$ begin
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='messages' and policyname='messages viewable by job participants'
  ) then
    create policy "messages viewable by job participants" on public.messages
    for select using (exists (select 1 from public.jobs j where j.id = job_id));
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='messages' and policyname='logged-in can insert messages'
  ) then
    create policy "logged-in can insert messages" on public.messages for insert with check (auth.uid() = sender_id);
  end if;
end $$;

-- Storage bucket for job photos (create via UI or SQL below)
-- Create bucket if missing (public read)
do $$
begin
  if not exists (select 1 from storage.buckets where id = 'job-photos') then
    perform storage.create_bucket('job-photos', true);
  end if;
end $$;

-- Enable RLS on storage.objects if possible (ignore if not owner)
do $$
begin
  begin
    alter table storage.objects enable row level security;
  exception when insufficient_privilege then
    null; -- not table owner; assume RLS already configured by Supabase
  end;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'Public read job-photos'
  ) then
    begin
      create policy "Public read job-photos"
      on storage.objects for select
      using (bucket_id = 'job-photos');
    exception when insufficient_privilege then
      null; -- not owner; create via Dashboard instead
    end;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'Authenticated upload job-photos'
  ) then
    begin
      create policy "Authenticated upload job-photos"
      on storage.objects for insert to authenticated
      with check (bucket_id = 'job-photos');
    exception when insufficient_privilege then
      null;
    end;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'Authenticated update job-photos'
  ) then
    begin
      create policy "Authenticated update job-photos"
      on storage.objects for update to authenticated
      using (bucket_id = 'job-photos')
      with check (bucket_id = 'job-photos');
    exception when insufficient_privilege then
      null;
    end;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'Authenticated delete job-photos'
  ) then
    begin
      create policy "Authenticated delete job-photos"
      on storage.objects for delete to authenticated
      using (bucket_id = 'job-photos');
    exception when insufficient_privilege then
      null;
    end;
  end if;
end $$;
