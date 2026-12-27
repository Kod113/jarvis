-- Flash (flashcard e ripetizione spaziata, cartella /flash): mazzi e carte, visibili solo al proprietario (RLS).
create table public.flash_decks (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  made bigint not null
);
create table public.flash_cards (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  deck text not null references public.flash_decks(id) on delete cascade,
  front text not null,
  back text not null,
  made bigint not null,
  iv integer,
  reps integer,
  ease double precision,
  due date,
  first date
);
alter table public.flash_decks enable row level security;
alter table public.flash_cards enable row level security;
create policy flash_decks_own on public.flash_decks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy flash_cards_own on public.flash_cards for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.flash_decks, public.flash_cards from anon;
grant select, insert, update, delete on public.flash_decks, public.flash_cards to authenticated;
create index flash_decks_user_idx on public.flash_decks (user_id);
create index flash_cards_user_idx on public.flash_cards (user_id);
create index flash_cards_deck_idx on public.flash_cards (deck);
