-- CORIACE : à coller une seule fois dans Supabase › SQL Editor › New query, puis « Run ».
-- Crée la table des données de chaque compte, avec des règles : chacun ne voit et ne modifie que ses propres lignes.

create table if not exists public.coriace_docs (
  user_id    uuid   not null default auth.uid() references auth.users (id) on delete cascade,
  key        text   not null,
  body       text   not null,
  updated_at bigint not null,
  primary key (user_id, key)
);

alter table public.coriace_docs enable row level security;

drop policy if exists "coriace lire mes donnees" on public.coriace_docs;
drop policy if exists "coriace ajouter mes donnees" on public.coriace_docs;
drop policy if exists "coriace modifier mes donnees" on public.coriace_docs;
drop policy if exists "coriace supprimer mes donnees" on public.coriace_docs;

create policy "coriace lire mes donnees"      on public.coriace_docs for select to authenticated using (auth.uid() = user_id);
create policy "coriace ajouter mes donnees"   on public.coriace_docs for insert to authenticated with check (auth.uid() = user_id);
create policy "coriace modifier mes donnees"  on public.coriace_docs for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "coriace supprimer mes donnees" on public.coriace_docs for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.coriace_docs to authenticated;
