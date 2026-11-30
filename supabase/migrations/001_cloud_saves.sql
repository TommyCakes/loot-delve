-- Loot Delve cloud saves. Paste into the Supabase SQL editor once (or run with the Supabase CLI).
-- One save per player. Row-level security means a player can only ever read or write their own row.

create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  -- the game's own timestamp of this save (ms since epoch), used to decide which copy is newer
  saved_at bigint not null,
  -- a random id per browser/device, so the game can tell "my upload" from "another device's"
  device_id text not null,
  updated_at timestamptz not null default now(),
  constraint save_size check (octet_length(data::text) < 2000000)
);

alter table public.saves enable row level security;

drop policy if exists "read own save" on public.saves;
create policy "read own save" on public.saves
  for select using (auth.uid() = user_id);

drop policy if exists "insert own save" on public.saves;
create policy "insert own save" on public.saves
  for insert with check (auth.uid() = user_id);

drop policy if exists "update own save" on public.saves;
create policy "update own save" on public.saves
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- keep updated_at honest on every write
create or replace function public.touch_save() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists saves_touch on public.saves;
create trigger saves_touch before insert or update on public.saves
  for each row execute function public.touch_save();
