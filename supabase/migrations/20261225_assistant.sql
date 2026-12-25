-- Assistente: briefing del mattino, uno per giorno. Lo scrive Claude (connettore Supabase), l'app lo legge soltanto.
create table if not exists public.briefings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  headline text not null,
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  updated_at timestamptz not null default now(),
  unique (user_id, day)
);
alter table public.briefings enable row level security;
create policy briefings_select_own on public.briefings for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.briefings from anon;
grant select on public.briefings to authenticated;
