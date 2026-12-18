-- nx7 database. Run once in Supabase > SQL editor (same project as Ainexbot).
-- Clients can only see and change their own rows. Joshua manages plans and channel status
-- in the Table editor (or with the service role key), never from the browser.

create table if not exists public.nx7_accounts (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  email         text,
  name          text,
  plan          text not null default 'trial' check (plan in ('trial','starter','growth','pro','paused')),
  trial_ends_at timestamptz not null default now() + interval '14 days',
  channels      jsonb not null default '{}'::jsonb,   -- e.g. {"messenger":"on","whatsapp":"on"}, set by Joshua
  created_at    timestamptz not null default now()
);

create table if not exists public.nx7_bots (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,      -- business info, services, FAQs, tone (from "Train your bot")
  updated_at timestamptz not null default now()
);

create table if not exists public.nx7_requests (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('channel','plan','golive','delete')),
  payload    jsonb not null default '{}'::jsonb,
  status     text not null default 'open',            -- Joshua sets 'done' when handled
  created_at timestamptz not null default now()
);

create table if not exists public.nx7_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  month   date not null,
  replies integer not null default 0,
  primary key (user_id, month)
);

alter table public.nx7_accounts enable row level security;
alter table public.nx7_bots     enable row level security;
alter table public.nx7_requests enable row level security;
alter table public.nx7_usage    enable row level security;

-- Let signed-in users reach these tables through the API (row level security still limits them to their own rows).
-- Needed when "Grant API access to new tables automatically" is off in Supabase.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.nx7_accounts, public.nx7_bots, public.nx7_requests to authenticated;
grant select on public.nx7_usage to authenticated;
grant all on public.nx7_accounts, public.nx7_bots, public.nx7_requests, public.nx7_usage to service_role;

-- accounts: read own; create own trial row once (cannot pick a paid plan or a long trial)
drop policy if exists "own account read" on public.nx7_accounts;
create policy "own account read" on public.nx7_accounts for select using (user_id = auth.uid());
drop policy if exists "own trial insert" on public.nx7_accounts;
create policy "own trial insert" on public.nx7_accounts for insert with check (
  user_id = auth.uid() and plan = 'trial' and channels = '{}'::jsonb and trial_ends_at <= now() + interval '15 days'
);

-- bots: full control of own row
drop policy if exists "own bot read" on public.nx7_bots;
create policy "own bot read" on public.nx7_bots for select using (user_id = auth.uid());
drop policy if exists "own bot insert" on public.nx7_bots;
create policy "own bot insert" on public.nx7_bots for insert with check (user_id = auth.uid());
drop policy if exists "own bot update" on public.nx7_bots;
create policy "own bot update" on public.nx7_bots for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- requests: read own, add own open requests
drop policy if exists "own requests read" on public.nx7_requests;
create policy "own requests read" on public.nx7_requests for select using (user_id = auth.uid());
drop policy if exists "own requests insert" on public.nx7_requests;
create policy "own requests insert" on public.nx7_requests for insert with check (user_id = auth.uid() and status = 'open');

-- usage: read own
drop policy if exists "own usage read" on public.nx7_usage;
create policy "own usage read" on public.nx7_usage for select using (user_id = auth.uid());

-- counts one AI reply; only the backend (service role) may call it
create or replace function public.nx7_count_reply(uid uuid)
returns integer
language sql
security definer
set search_path = public
as $$
  insert into public.nx7_usage (user_id, month, replies)
  values (uid, date_trunc('month', now())::date, 1)
  on conflict (user_id, month) do update set replies = public.nx7_usage.replies + 1
  returning replies;
$$;
revoke all on function public.nx7_count_reply(uuid) from public, anon, authenticated;
grant execute on function public.nx7_count_reply(uuid) to service_role;
