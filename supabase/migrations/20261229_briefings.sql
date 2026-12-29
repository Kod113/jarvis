-- Briefing del mattino: una riga al giorno, scritta dall'attività programmata; l'app la legge soltanto (RLS del proprietario).
create table public.briefings (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  day date not null,
  headline text not null,
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.briefings enable row level security;
create policy briefings_read_own on public.briefings for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.briefings from anon, authenticated;
grant select on public.briefings to authenticated;
