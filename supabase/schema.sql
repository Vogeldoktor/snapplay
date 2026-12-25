-- SnapPlay: Tabellen, Zugriffsregeln und Tageslimit.
-- Einmal im SQL Editor von Supabase ausführen. Nochmals ausführen schadet nicht.

-- Ein Eintrag je Kind. Vom Kind steht hier nur ein Spitzname und der Spielstand.
create table if not exists public.kids (
  id uuid primary key default gen_random_uuid(),
  parent uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 20),
  data jsonb not null default '{}' check (octet_length(data::text) < 600000),
  rev integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists kids_parent on public.kids (parent);
alter table public.kids enable row level security;
revoke all on public.kids from anon, authenticated;
grant select, insert, update, delete on public.kids to authenticated;
drop policy if exists "Eltern sehen nur ihre Kinder" on public.kids;
create policy "Eltern sehen nur ihre Kinder" on public.kids for all to authenticated
  using (parent = (select auth.uid())) with check (parent = (select auth.uid()));

-- Zählt KI-Aufrufe. Niemand liest oder schreibt hier direkt, nur use_ai().
create table if not exists public.ai_usage (
  parent uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  calls integer not null default 0,
  primary key (parent, day)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

-- Ein Blatt braucht meist zwei bis vier Aufrufe. Limits: 40 je Konto und Tag, 120 für alle zusammen.
create or replace function public.use_ai() returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then return false; end if;
  perform pg_advisory_xact_lock(727001);
  if (select coalesce(sum(calls), 0) from public.ai_usage where day = current_date) >= 120 then return false; end if;
  insert into public.ai_usage as u (parent, calls) values (me, 1)
    on conflict (parent, day) do update set calls = u.calls + 1 where u.calls < 40;
  return found;
end $$;
revoke all on function public.use_ai() from public, anon;
grant execute on function public.use_ai() to authenticated;

-- Löscht das eigene Konto samt allen Kindern und Spielständen.
create or replace function public.delete_account() returns void
language sql security definer set search_path = '' as $$ delete from auth.users where id = auth.uid() $$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
