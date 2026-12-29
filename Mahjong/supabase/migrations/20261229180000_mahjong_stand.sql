-- Stand der Mahjong-Seite. Liegt im selben Supabase-Projekt wie die Mandarin-Seite,
-- damit dieselben Konten gelten; berührt deren Tabellen nicht.
-- Eine Zeile je Stück: „partie:<id>“, „stat:<gerät>“, „einstieg“, „spiel“, „regeln“.
-- `zeit` ist der Zeitpunkt der letzten Änderung auf dem Gerät.
--
-- Einspielen (im Ordner der Mandarin-Seite, dort liegt der Zugang):
--   node scripts/migrate.mjs ../Fun/Mahjong/supabase/migrations/20261229180000_mahjong_stand.sql
-- Ein zweiter Lauf macht nichts kaputt.

create table if not exists public.mahjong_stand (
  user_id    uuid        not null references auth.users(id) on delete cascade,
  schluessel text        not null check (char_length(schluessel) between 1 and 80),
  wert       jsonb       not null check (pg_column_size(wert) < 200000),
  zeit       timestamptz not null,
  primary key (user_id, schluessel)
);

alter table public.mahjong_stand enable row level security;
drop policy if exists "eigener mahjong-stand" on public.mahjong_stand;
create policy "eigener mahjong-stand" on public.mahjong_stand
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on public.mahjong_stand from anon;
grant select, insert, update, delete on public.mahjong_stand to authenticated;
