-- The Plate: one row per saved thing (meal, page, clipping, price...) per account.
-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.

create table if not exists public.plate_items (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text        not null,              -- 'meals', 'pages', 'ideas', 'goals', ...
  item_id    text        not null,              -- the item's id ('value' for single settings)
  data       jsonb,                             -- null when deleted
  deleted    boolean     not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, item_id)
);

create index if not exists plate_items_user_updated on public.plate_items (user_id, updated_at);

-- The server stamps every write, so devices with wrong clocks still sync in order.
create or replace function public.plate_items_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists plate_items_touch on public.plate_items;
create trigger plate_items_touch before insert or update on public.plate_items
  for each row execute function public.plate_items_touch();

-- Each account can only ever see and change its own rows.
alter table public.plate_items enable row level security;

drop policy if exists "own rows" on public.plate_items;
create policy "own rows" on public.plate_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
