-- App Brain: il second brain diventa scrivibile direttamente su Supabase (fonte), Notion resta una copia.
-- dirty = modificata in Brain/Jarvis e non ancora copiata su Notion (la funzione brain, azione push, la copia).
-- deleted = da togliere: push archivia la pagina su Notion e cancella la riga.
-- archived = "Archivio": note da tenere che servono di rado (fuori dalla vista di tutti i giorni, sempre cercabili).
alter table public.brain_notes alter column notion_page_id drop not null;
alter table public.brain_notes add column if not exists pinned boolean not null default false;
alter table public.brain_notes add column if not exists dirty boolean not null default false;
alter table public.brain_notes add column if not exists deleted boolean not null default false;
alter table public.brain_notes add column if not exists push_error text;
alter table public.brain_notes add column if not exists created_at timestamptz not null default now();
update public.brain_notes set created_at = coalesce(edited_at::timestamptz, created_at);

create policy brain_notes_insert_own on public.brain_notes for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy brain_notes_update_own on public.brain_notes for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create index if not exists brain_notes_dirty_idx on public.brain_notes (user_id) where dirty;
