-- Growsharies final Supabase schema / repair migration
-- Safe to re-run. It does NOT drop user data.
-- Designed for Supabase Postgres + Auth + Storage.
-- Intentionally does not use gen_random_bytes().

begin;

-- -----------------------------------------------------------------------------
-- 1) Core tables
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  user_code text not null,
  display_name text not null default 'User',
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists user_code text;
alter table public.profiles add column if not exists display_name text default 'User';
alter table public.profiles add column if not exists avatar_path text;
alter table public.profiles add column if not exists created_at timestamptz default now();
alter table public.profiles add column if not exists updated_at timestamptz default now();

create table if not exists public.grocery_lists (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null,
  creator_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  note text,
  status text not null default 'active',
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.grocery_lists add column if not exists reference_code text;
alter table public.grocery_lists add column if not exists creator_id uuid;
alter table public.grocery_lists add column if not exists name text;
alter table public.grocery_lists add column if not exists note text;
alter table public.grocery_lists add column if not exists status text default 'active';
alter table public.grocery_lists add column if not exists closed_at timestamptz;
alter table public.grocery_lists add column if not exists created_at timestamptz default now();
alter table public.grocery_lists add column if not exists updated_at timestamptz default now();

create table if not exists public.grocery_members (
  list_id uuid not null references public.grocery_lists(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (list_id, user_id)
);

alter table public.grocery_members add column if not exists list_id uuid;
alter table public.grocery_members add column if not exists user_id uuid;
alter table public.grocery_members add column if not exists joined_at timestamptz default now();

create table if not exists public.grocery_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.grocery_lists(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  name text not null,
  quantity text not null default '1',
  expected_price numeric(12,2) not null default 0,
  planned_store text not null default '',
  status text not null default 'open',
  actual_price numeric(12,2),
  actual_store text,
  bought_by uuid references auth.users(id) on delete set null,
  bought_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.grocery_items add column if not exists list_id uuid;
alter table public.grocery_items add column if not exists created_by uuid;
alter table public.grocery_items add column if not exists name text;
alter table public.grocery_items add column if not exists quantity text default '1';
alter table public.grocery_items add column if not exists expected_price numeric(12,2) default 0;
alter table public.grocery_items add column if not exists planned_store text default '';
alter table public.grocery_items add column if not exists status text default 'open';
alter table public.grocery_items add column if not exists actual_price numeric(12,2);
alter table public.grocery_items add column if not exists actual_store text;
alter table public.grocery_items add column if not exists bought_by uuid;
alter table public.grocery_items add column if not exists bought_at timestamptz;
alter table public.grocery_items add column if not exists created_at timestamptz default now();
alter table public.grocery_items add column if not exists updated_at timestamptz default now();

create table if not exists public.grocery_messages (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.grocery_lists(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.grocery_messages add column if not exists list_id uuid;
alter table public.grocery_messages add column if not exists sender_id uuid;
alter table public.grocery_messages add column if not exists message text;
alter table public.grocery_messages add column if not exists created_at timestamptz default now();

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.grocery_lists(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action_type text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.activities add column if not exists list_id uuid;
alter table public.activities add column if not exists actor_id uuid;
alter table public.activities add column if not exists action_type text;
alter table public.activities add column if not exists metadata jsonb default '{}'::jsonb;
alter table public.activities add column if not exists created_at timestamptz default now();

create table if not exists public.private_chats (
  id uuid primary key default gen_random_uuid(),
  pair_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.private_chats add column if not exists pair_key text;
alter table public.private_chats add column if not exists created_at timestamptz default now();
alter table public.private_chats add column if not exists updated_at timestamptz default now();

create table if not exists public.private_chat_members (
  chat_id uuid not null references public.private_chats(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (chat_id, user_id)
);

alter table public.private_chat_members add column if not exists chat_id uuid;
alter table public.private_chat_members add column if not exists user_id uuid;
alter table public.private_chat_members add column if not exists joined_at timestamptz default now();

create table if not exists public.private_messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.private_chats(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.private_messages add column if not exists chat_id uuid;
alter table public.private_messages add column if not exists sender_id uuid;
alter table public.private_messages add column if not exists message text;
alter table public.private_messages add column if not exists created_at timestamptz default now();

-- Remove legacy user-defined triggers on Growsharies-owned tables before repairing data.
-- Internal PostgreSQL/Supabase constraint triggers are left untouched. This prevents an
-- older broken trigger from firing during the repair pass or duplicating new activities.
do $$
declare
  r record;
begin
  for r in
    select n.nspname as schema_name, c.relname as table_name, t.tgname as trigger_name
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where not t.tgisinternal
      and n.nspname = 'public'
      and c.relname in (
        'profiles','grocery_lists','grocery_members','grocery_items','grocery_messages',
        'activities','private_chats','private_chat_members','private_messages'
      )
  loop
    execute format('drop trigger if exists %I on %I.%I', r.trigger_name, r.schema_name, r.table_name);
  end loop;
end $$;

-- Repair easy nullable/default values before indexes/constraints.
update public.profiles set display_name = 'User' where display_name is null or btrim(display_name) = '';
update public.profiles set user_code = upper(btrim(user_code)) where user_code is not null;
update public.grocery_lists set reference_code = upper(btrim(reference_code)) where reference_code is not null;
update public.grocery_lists set status = 'active' where status is null or status not in ('active','closed');
update public.grocery_items set status = 'open' where status is null or status not in ('open','bought');
update public.grocery_items set quantity = '1' where quantity is null or btrim(quantity) = '';
update public.grocery_items set expected_price = 0 where expected_price is null or expected_price < 0;
update public.grocery_items set planned_store = '' where planned_store is null;
update public.activities set metadata = '{}'::jsonb where metadata is null;

-- Remove duplicate membership rows left by partial/older SQL so ON CONFLICT works.
delete from public.grocery_members a using public.grocery_members b
where a.ctid < b.ctid and a.list_id = b.list_id and a.user_id = b.user_id;
delete from public.private_chat_members a using public.private_chat_members b
where a.ctid < b.ctid and a.chat_id = b.chat_id and a.user_id = b.user_id;

-- Code generators are defined early because the repair pass below uses them.
create or replace function public.make_six_char_code()
returns text
language sql
volatile
set search_path = public
as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, 6);
$$;

create or replace function public.next_user_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare v_code text;
begin
  loop
    v_code := public.make_six_char_code();
    exit when not exists (select 1 from public.profiles where upper(user_code) = v_code);
  end loop;
  return v_code;
end;
$$;

create or replace function public.next_list_reference()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare v_code text;
begin
  loop
    v_code := public.make_six_char_code();
    exit when not exists (select 1 from public.grocery_lists where upper(reference_code) = v_code);
  end loop;
  return v_code;
end;
$$;

-- Repair blank/duplicate user and list codes from failed older migrations before
-- creating unique indexes. This avoids the common "could not create unique index" failure.
do $$
declare r record;
begin
  for r in
    select id from (
      select id, user_code, row_number() over (partition by upper(nullif(btrim(user_code),'')) order by created_at nulls last, id) as rn
      from public.profiles
    ) q
    where user_code is null or btrim(user_code) = '' or user_code !~ '^[A-Z0-9]{6}$' or rn > 1
  loop
    update public.profiles set user_code = public.next_user_code() where id = r.id;
  end loop;
end $$;

do $$
declare r record;
begin
  for r in
    select id from (
      select id, reference_code, row_number() over (partition by upper(nullif(btrim(reference_code),'')) order by created_at nulls last, id) as rn
      from public.grocery_lists
    ) q
    where reference_code is null or btrim(reference_code) = '' or reference_code !~ '^[A-Z0-9]{6}$' or rn > 1
  loop
    update public.grocery_lists set reference_code = public.next_list_reference() where id = r.id;
  end loop;
end $$;

-- These unique indexes also repair older tables that were created without PK/UNIQUE constraints.
create unique index if not exists profiles_id_uidx on public.profiles (id);
create unique index if not exists grocery_lists_id_uidx on public.grocery_lists (id);
create unique index if not exists grocery_items_id_uidx on public.grocery_items (id);
create unique index if not exists grocery_messages_id_uidx on public.grocery_messages (id);
create unique index if not exists activities_id_uidx on public.activities (id);
create unique index if not exists private_chats_id_uidx on public.private_chats (id);
create unique index if not exists private_messages_id_uidx on public.private_messages (id);
create unique index if not exists grocery_members_pair_uidx on public.grocery_members (list_id, user_id);
create unique index if not exists private_chat_members_pair_uidx on public.private_chat_members (chat_id, user_id);

-- Normalize pair keys from membership data and merge legacy duplicate one-to-one chats.
-- This preserves messages by moving them into the oldest canonical chat.
update public.private_chats pc
set pair_key = q.pair_key
from (
  select chat_id,
         min(user_id::text) || ':' || max(user_id::text) as pair_key
  from public.private_chat_members
  where user_id is not null
  group by chat_id
  having count(distinct user_id) = 2
) q
where pc.id = q.chat_id
  and pc.pair_key is distinct from q.pair_key;

do $$
declare
  r record;
  v_keeper uuid;
  v_duplicate uuid;
begin
  for r in
    select pair_key
    from public.private_chats
    where pair_key is not null and btrim(pair_key) <> ''
    group by pair_key
    having count(*) > 1
  loop
    select id into v_keeper
    from public.private_chats
    where pair_key = r.pair_key
    order by created_at nulls last, id
    limit 1;

    for v_duplicate in
      select id
      from public.private_chats
      where pair_key = r.pair_key and id <> v_keeper
    loop
      insert into public.private_chat_members (chat_id, user_id, joined_at)
      select v_keeper, user_id, coalesce(joined_at, now())
      from public.private_chat_members
      where chat_id = v_duplicate and user_id is not null
      on conflict (chat_id, user_id) do nothing;

      update public.private_messages
      set chat_id = v_keeper
      where chat_id = v_duplicate;

      delete from public.private_chats where id = v_duplicate;
    end loop;
  end loop;
end $$;

drop index if exists public.private_chats_pair_key_uidx;
create unique index private_chats_pair_key_uidx
  on public.private_chats (pair_key)
  where pair_key is not null and btrim(pair_key) <> '';
create unique index if not exists profiles_user_code_uidx on public.profiles (upper(user_code));
create unique index if not exists grocery_lists_reference_code_uidx on public.grocery_lists (upper(reference_code));
create index if not exists grocery_members_user_idx on public.grocery_members (user_id, list_id);
create index if not exists grocery_items_list_idx on public.grocery_items (list_id, updated_at desc);
create index if not exists grocery_messages_list_idx on public.grocery_messages (list_id, created_at);
create index if not exists activities_list_idx on public.activities (list_id, created_at desc);
create index if not exists private_chat_members_user_idx on public.private_chat_members (user_id, chat_id);
create index if not exists private_messages_chat_idx on public.private_messages (chat_id, created_at);

-- Database-level integrity checks. Added idempotently for older projects.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'grocery_lists_status_chk' and conrelid = 'public.grocery_lists'::regclass) then
    alter table public.grocery_lists add constraint grocery_lists_status_chk check (status in ('active','closed'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'grocery_items_status_chk' and conrelid = 'public.grocery_items'::regclass) then
    alter table public.grocery_items add constraint grocery_items_status_chk check (status in ('open','bought'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'grocery_items_expected_price_chk' and conrelid = 'public.grocery_items'::regclass) then
    alter table public.grocery_items add constraint grocery_items_expected_price_chk check (expected_price >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'grocery_items_actual_price_chk' and conrelid = 'public.grocery_items'::regclass) then
    alter table public.grocery_items add constraint grocery_items_actual_price_chk check (actual_price is null or actual_price >= 0);
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 2) Utility functions and timestamps
-- -----------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at before update on public.profiles
for each row execute function public.touch_updated_at();

drop trigger if exists grocery_lists_touch_updated_at on public.grocery_lists;
create trigger grocery_lists_touch_updated_at before update on public.grocery_lists
for each row execute function public.touch_updated_at();

drop trigger if exists grocery_items_touch_updated_at on public.grocery_items;
create trigger grocery_items_touch_updated_at before update on public.grocery_items
for each row execute function public.touch_updated_at();

drop trigger if exists private_chats_touch_updated_at on public.private_chats;
create trigger private_chats_touch_updated_at before update on public.private_chats
for each row execute function public.touch_updated_at();

create or replace function public.assign_list_reference()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.reference_code is null or btrim(new.reference_code) = '' then
    new.reference_code := public.next_list_reference();
  else
    new.reference_code := upper(btrim(new.reference_code));
  end if;
  return new;
end;
$$;

drop trigger if exists grocery_lists_assign_reference on public.grocery_lists;
create trigger grocery_lists_assign_reference before insert on public.grocery_lists
for each row execute function public.assign_list_reference();

create or replace function public.guard_grocery_list_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Authentication required'; end if;

  if tg_op = 'INSERT' then
    if new.creator_id is distinct from v_uid then raise exception 'Invalid list creator'; end if;
    new.name := btrim(coalesce(new.name, ''));
    if new.name = '' then raise exception 'List name is required'; end if;
    new.note := nullif(btrim(coalesce(new.note, '')), '');
    new.status := 'active';
    new.closed_at := null;
    return new;
  end if;

  if old.creator_id is distinct from v_uid then
    -- Internal activity/message/item triggers touch only updated_at. Allow that for members,
    -- but never allow a non-creator to alter list data.
    if public.is_grocery_member(old.id, v_uid)
       and new.creator_id is not distinct from old.creator_id
       and new.reference_code is not distinct from old.reference_code
       and new.name is not distinct from old.name
       and new.note is not distinct from old.note
       and new.status is not distinct from old.status
       and new.closed_at is not distinct from old.closed_at then
      return new;
    end if;
    raise exception 'Only the creator can edit this list';
  end if;

  if new.creator_id is distinct from old.creator_id then raise exception 'List creator cannot be changed'; end if;
  if new.reference_code is distinct from old.reference_code then raise exception 'List reference cannot be changed'; end if;
  new.name := btrim(coalesce(new.name, ''));
  if new.name = '' then raise exception 'List name is required'; end if;
  new.note := nullif(btrim(coalesce(new.note, '')), '');

  if new.status = 'closed' then
    new.closed_at := coalesce(new.closed_at, now());
  elsif new.status = 'active' then
    new.closed_at := null;
  else
    raise exception 'Invalid list status';
  end if;
  return new;
end;
$$;

drop trigger if exists grocery_lists_guard_write on public.grocery_lists;
create trigger grocery_lists_guard_write before insert or update on public.grocery_lists
for each row execute function public.guard_grocery_list_write();

-- -----------------------------------------------------------------------------
-- 3) Auth profile creation + repair for existing Auth accounts
-- -----------------------------------------------------------------------------

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, user_code, display_name)
  values (
    new.id,
    public.next_user_code(),
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), 'User')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- Backfill accounts created while an old/broken trigger was installed.
do $$
declare
  r record;
begin
  for r in
    select u.id, coalesce(nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''), 'User') as display_name
    from auth.users u
    left join public.profiles p on p.id = u.id
    where p.id is null
  loop
    insert into public.profiles (id, user_code, display_name)
    values (r.id, public.next_user_code(), r.display_name)
    on conflict (id) do nothing;
  end loop;
end $$;

-- Repair any rows where a previous partial schema left user_code null/blank.
do $$
declare r record;
begin
  for r in select id from public.profiles where user_code is null or btrim(user_code) = '' loop
    update public.profiles set user_code = public.next_user_code() where id = r.id;
  end loop;
end $$;

create or replace function public.ensure_my_profile(p_display_name text default null)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select coalesce(
    nullif(btrim(p_display_name), ''),
    nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''),
    'User'
  ) into v_name
  from auth.users u where u.id = v_uid;

  insert into public.profiles (id, user_code, display_name)
  values (v_uid, public.next_user_code(), coalesce(v_name, 'User'))
  on conflict (id) do nothing;

  return v_uid;
end;
$$;

-- Keep the permanent 6-character User ID stable after account creation.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'Profile owner cannot be changed';
  end if;
  if new.user_code is distinct from old.user_code then
    raise exception 'User ID cannot be changed';
  end if;
  new.display_name := coalesce(nullif(btrim(new.display_name), ''), old.display_name, 'User');
  return new;
end;
$$;

drop trigger if exists profiles_guard_update on public.profiles;
create trigger profiles_guard_update before update on public.profiles
for each row execute function public.guard_profile_update();

-- -----------------------------------------------------------------------------
-- 4) Security helper functions (SECURITY DEFINER prevents RLS recursion)
-- -----------------------------------------------------------------------------

create or replace function public.is_grocery_member(p_list_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_user_id is not null and exists (
    select 1 from public.grocery_members gm
    where gm.list_id = p_list_id and gm.user_id = p_user_id
  );
$$;

create or replace function public.is_grocery_creator(p_list_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_user_id is not null and exists (
    select 1 from public.grocery_lists gl
    where gl.id = p_list_id and gl.creator_id = p_user_id
  );
$$;

create or replace function public.is_private_chat_member(p_chat_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_user_id is not null and exists (
    select 1 from public.private_chat_members pcm
    where pcm.chat_id = p_chat_id and pcm.user_id = p_user_id
  );
$$;


create or replace function public.can_view_profile(p_profile_id uuid, p_viewer_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_viewer_id is not null and (
    p_profile_id = p_viewer_id
    or exists (
      select 1
      from public.grocery_members mine
      join public.grocery_members theirs on theirs.list_id = mine.list_id
      where mine.user_id = p_viewer_id and theirs.user_id = p_profile_id
    )
    or exists (
      select 1
      from public.private_chat_members mine
      join public.private_chat_members theirs on theirs.chat_id = mine.chat_id
      where mine.user_id = p_viewer_id and theirs.user_id = p_profile_id
    )
  );
$$;

-- -----------------------------------------------------------------------------
-- 5) Business RPCs used by the app
-- -----------------------------------------------------------------------------

create or replace function public.join_grocery_list(p_reference_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_list_id uuid;
  v_inserted integer := 0;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if p_reference_code is null or length(btrim(p_reference_code)) <> 6 then
    raise exception 'Invalid 6-character reference';
  end if;

  select id into v_list_id
  from public.grocery_lists
  where upper(reference_code) = upper(btrim(p_reference_code))
    and status = 'active'
  limit 1;

  if v_list_id is null then
    raise exception 'List not found or already closed';
  end if;

  insert into public.grocery_members (list_id, user_id)
  values (v_list_id, v_uid)
  on conflict (list_id, user_id) do nothing;
  get diagnostics v_inserted = row_count;

  if v_inserted > 0 then
    insert into public.activities (list_id, actor_id, action_type, metadata)
    values (v_list_id, v_uid, 'member_joined', '{}'::jsonb);
    update public.grocery_lists set updated_at = now() where id = v_list_id;
  end if;

  return v_list_id;
end;
$$;

create or replace function public.find_user_by_code(p_user_code text)
returns table (id uuid, user_code text, display_name text, avatar_path text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.user_code, p.display_name, p.avatar_path
  from public.profiles p
  where auth.uid() is not null
    and upper(p.user_code) = upper(btrim(p_user_code))
  limit 1;
$$;

create or replace function public.get_or_create_private_chat(p_user_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_other uuid;
  v_key text;
  v_chat uuid;
begin
  if v_me is null then raise exception 'Authentication required'; end if;

  select p.id into v_other
  from public.profiles p
  where upper(p.user_code) = upper(btrim(p_user_code))
  limit 1;

  if v_other is null then raise exception 'User not found'; end if;
  if v_other = v_me then raise exception 'You cannot start a private chat with yourself'; end if;

  v_key := least(v_me::text, v_other::text) || ':' || greatest(v_me::text, v_other::text);

  -- Serialize creation for this user-pair even if an older schema allowed duplicates.
  perform pg_advisory_xact_lock(hashtext(v_key));
  select id into v_chat from public.private_chats where pair_key = v_key order by created_at limit 1;
  if v_chat is null then
    insert into public.private_chats (pair_key) values (v_key) returning id into v_chat;
  end if;

  insert into public.private_chat_members (chat_id, user_id)
  values (v_chat, v_me), (v_chat, v_other)
  on conflict (chat_id, user_id) do nothing;

  return v_chat;
end;
$$;

-- -----------------------------------------------------------------------------
-- 6) Integrity guards + activity triggers
-- -----------------------------------------------------------------------------

create or replace function public.after_grocery_list_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.grocery_members (list_id, user_id)
  values (new.id, new.creator_id)
  on conflict (list_id, user_id) do nothing;

  insert into public.activities (list_id, actor_id, action_type, metadata)
  values (new.id, new.creator_id, 'list_created', jsonb_build_object('list_name', new.name));
  return new;
end;
$$;

drop trigger if exists grocery_lists_after_insert on public.grocery_lists;
create trigger grocery_lists_after_insert after insert on public.grocery_lists
for each row execute function public.after_grocery_list_insert();

create or replace function public.after_grocery_list_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status is distinct from new.status then
    if new.status = 'closed' then
      insert into public.activities (list_id, actor_id, action_type, metadata)
      values (new.id, auth.uid(), 'list_closed', jsonb_build_object('list_name', new.name));
    elsif new.status = 'active' then
      insert into public.activities (list_id, actor_id, action_type, metadata)
      values (new.id, auth.uid(), 'list_reopened', jsonb_build_object('list_name', new.name));
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists grocery_lists_after_update on public.grocery_lists;
create trigger grocery_lists_after_update after update on public.grocery_lists
for each row execute function public.after_grocery_list_update();

create or replace function public.guard_grocery_item_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_creator uuid;
  v_list_status text;
begin
  select creator_id, status into v_creator, v_list_status
  from public.grocery_lists where id = coalesce(new.list_id, old.list_id);

  if v_uid is null then raise exception 'Authentication required'; end if;
  if v_list_status is null then raise exception 'Grocery list not found'; end if;
  if v_list_status <> 'active' then raise exception 'This grocery list is closed'; end if;

  if tg_op = 'INSERT' then
    if not public.is_grocery_member(new.list_id, v_uid) then
      raise exception 'You are not a member of this grocery list';
    end if;
    new.created_by := v_uid;
    new.name := btrim(new.name);
    new.quantity := btrim(coalesce(new.quantity, '1'));
    new.planned_store := btrim(coalesce(new.planned_store, ''));
    new.status := 'open';
    new.actual_price := null; new.actual_store := null; new.bought_by := null; new.bought_at := null;
    if new.name = '' then raise exception 'Item name is required'; end if;
    if new.quantity = '' then raise exception 'Quantity is required'; end if;
    if new.expected_price is null or new.expected_price < 0 then raise exception 'Expected price must be zero or more'; end if;
    if new.planned_store = '' then raise exception 'Store / where to buy is required'; end if;
    return new;
  end if;

  if not public.is_grocery_member(old.list_id, v_uid) then
    raise exception 'You are not a member of this grocery list';
  end if;

  -- The item can never move to another list or change its original creator.
  if new.list_id is distinct from old.list_id or new.created_by is distinct from old.created_by then
    raise exception 'Item ownership cannot be changed';
  end if;

  -- The item creator may maintain prepared item details; the list creator may also correct them.
  if v_uid <> v_creator and v_uid <> old.created_by and (
    new.name is distinct from old.name or
    new.quantity is distinct from old.quantity or
    new.expected_price is distinct from old.expected_price or
    new.planned_store is distinct from old.planned_store
  ) then
    raise exception 'Only the item creator or list creator can edit item details';
  end if;

  if v_uid = v_creator or v_uid = old.created_by then
    new.name := btrim(new.name);
    new.quantity := btrim(coalesce(new.quantity, '1'));
    new.planned_store := btrim(coalesce(new.planned_store, ''));
    if new.name = '' then raise exception 'Item name is required'; end if;
    if new.quantity = '' then raise exception 'Quantity is required'; end if;
    if new.expected_price is null or new.expected_price < 0 then raise exception 'Expected price must be zero or more'; end if;
    if new.planned_store = '' then raise exception 'Store / where to buy is required'; end if;
  end if;

  if old.status = 'open' and new.status = 'bought' then
    if new.bought_by is distinct from v_uid
       or new.actual_price is null or new.actual_price < 0
       or new.actual_store is null or btrim(new.actual_store) = ''
       or new.bought_at is null then
      raise exception 'Buyer, actual price, actual store and bought time are required';
    end if;
    new.actual_store := btrim(new.actual_store);
    return new;
  end if;

  if old.status = 'bought' and new.status = 'open' then
    if v_uid <> v_creator and old.bought_by is distinct from v_uid then
      raise exception 'Only the buyer or creator can undo this purchase';
    end if;
    if new.actual_price is not null or new.actual_store is not null or new.bought_by is not null or new.bought_at is not null then
      raise exception 'Purchase fields must be cleared when marking an item unbought';
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    raise exception 'Invalid item status change';
  end if;

  -- While open, purchase fields must stay empty.
  if old.status = 'open' then
    if new.actual_price is not null or new.actual_store is not null or new.bought_by is not null or new.bought_at is not null then
      raise exception 'Open items cannot contain purchase details';
    end if;
    if v_uid = v_creator or v_uid = old.created_by then return new; end if;
    raise exception 'Only the item creator or list creator can edit an open item';
  end if;

  -- Once bought, actual purchase data is immutable unless the purchase is undone.
  if new.actual_price is distinct from old.actual_price
     or new.actual_store is distinct from old.actual_store
     or new.bought_by is distinct from old.bought_by
     or new.bought_at is distinct from old.bought_at then
    raise exception 'Undo the purchase before changing purchase details';
  end if;
  if v_uid = v_creator or v_uid = old.created_by then return new; end if;

  raise exception 'This item update is not allowed';
end;
$$;

drop trigger if exists grocery_items_guard_write on public.grocery_items;
create trigger grocery_items_guard_write
before insert or update on public.grocery_items
for each row execute function public.guard_grocery_item_write();

create or replace function public.after_grocery_item_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    insert into public.activities (list_id, actor_id, action_type, metadata)
    values (new.list_id, coalesce(v_actor, new.created_by), 'item_added',
      jsonb_build_object('item_name', new.name, 'expected_price', new.expected_price, 'planned_store', new.planned_store));
  elsif old.status = 'open' and new.status = 'bought' then
    insert into public.activities (list_id, actor_id, action_type, metadata)
    values (new.list_id, new.bought_by, 'item_bought',
      jsonb_build_object('item_name', new.name, 'actual_price', new.actual_price, 'actual_store', new.actual_store));
  elsif old.status = 'bought' and new.status = 'open' then
    insert into public.activities (list_id, actor_id, action_type, metadata)
    values (new.list_id, coalesce(v_actor, old.bought_by), 'item_unbought', jsonb_build_object('item_name', new.name));
  elsif old.name is distinct from new.name
     or old.quantity is distinct from new.quantity
     or old.expected_price is distinct from new.expected_price
     or old.planned_store is distinct from new.planned_store then
    insert into public.activities (list_id, actor_id, action_type, metadata)
    values (new.list_id, v_actor, 'item_updated', jsonb_build_object('item_name', new.name));
  end if;

  update public.grocery_lists set updated_at = now() where id = new.list_id;
  return new;
end;
$$;

drop trigger if exists grocery_items_after_write on public.grocery_items;
create trigger grocery_items_after_write after insert or update on public.grocery_items
for each row execute function public.after_grocery_item_write();

create or replace function public.guard_grocery_message_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if new.sender_id is distinct from auth.uid() then raise exception 'Invalid sender'; end if;
  if not public.is_grocery_member(new.list_id, auth.uid()) then raise exception 'You are not a member of this grocery list'; end if;
  if not exists (select 1 from public.grocery_lists where id = new.list_id and status = 'active') then
    raise exception 'This grocery list is closed';
  end if;
  new.message := btrim(new.message);
  if new.message = '' or length(new.message) > 280 then raise exception 'Message must be 1 to 280 characters'; end if;
  return new;
end;
$$;

drop trigger if exists grocery_messages_guard_insert on public.grocery_messages;
create trigger grocery_messages_guard_insert before insert on public.grocery_messages
for each row execute function public.guard_grocery_message_insert();

create or replace function public.after_grocery_message_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.activities (list_id, actor_id, action_type, metadata)
  values (new.list_id, new.sender_id, 'message_sent', '{}'::jsonb);
  update public.grocery_lists set updated_at = now() where id = new.list_id;
  return new;
end;
$$;

drop trigger if exists grocery_messages_after_insert on public.grocery_messages;
create trigger grocery_messages_after_insert after insert on public.grocery_messages
for each row execute function public.after_grocery_message_insert();

create or replace function public.guard_private_message_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if new.sender_id is distinct from auth.uid() then raise exception 'Invalid sender'; end if;
  if not public.is_private_chat_member(new.chat_id, auth.uid()) then raise exception 'You are not a member of this private chat'; end if;
  new.message := btrim(new.message);
  if new.message = '' or length(new.message) > 280 then raise exception 'Message must be 1 to 280 characters'; end if;
  return new;
end;
$$;

drop trigger if exists private_messages_guard_insert on public.private_messages;
create trigger private_messages_guard_insert before insert on public.private_messages
for each row execute function public.guard_private_message_insert();

create or replace function public.after_private_message_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.private_chats set updated_at = now() where id = new.chat_id;
  return new;
end;
$$;

drop trigger if exists private_messages_after_insert on public.private_messages;
create trigger private_messages_after_insert after insert on public.private_messages
for each row execute function public.after_private_message_insert();

-- -----------------------------------------------------------------------------
-- 7) RLS policies
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.grocery_lists enable row level security;
alter table public.grocery_members enable row level security;
alter table public.grocery_items enable row level security;
alter table public.grocery_messages enable row level security;
alter table public.activities enable row level security;
alter table public.private_chats enable row level security;
alter table public.private_chat_members enable row level security;
alter table public.private_messages enable row level security;

-- Replace every legacy policy on Growsharies-owned public tables. Older SQL versions
-- used different policy names and some recursively queried membership tables, which can
-- cause "infinite recursion detected in policy" even when a new policy is also present.
do $$
declare
  r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'profiles','grocery_lists','grocery_members','grocery_items','grocery_messages',
        'activities','private_chats','private_chat_members','private_messages'
      )
  loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

create policy "profiles_authenticated_read" on public.profiles
for select to authenticated using (public.can_view_profile(id, auth.uid()));

create policy "profiles_update_self" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "grocery_lists_member_read" on public.grocery_lists
for select to authenticated
using (creator_id = auth.uid() or public.is_grocery_member(id, auth.uid()));

create policy "grocery_lists_creator_insert" on public.grocery_lists
for insert to authenticated with check (creator_id = auth.uid());

create policy "grocery_lists_creator_update" on public.grocery_lists
for update to authenticated using (creator_id = auth.uid()) with check (creator_id = auth.uid());

create policy "grocery_lists_creator_delete" on public.grocery_lists
for delete to authenticated using (creator_id = auth.uid());

create policy "grocery_members_member_read" on public.grocery_members
for select to authenticated
using (user_id = auth.uid() or public.is_grocery_member(list_id, auth.uid()));

create policy "grocery_items_member_read" on public.grocery_items
for select to authenticated using (public.is_grocery_member(list_id, auth.uid()));

create policy "grocery_items_member_insert" on public.grocery_items
for insert to authenticated with check (public.is_grocery_member(list_id, auth.uid()) and created_by = auth.uid());

create policy "grocery_items_member_update" on public.grocery_items
for update to authenticated
using (public.is_grocery_member(list_id, auth.uid()))
with check (public.is_grocery_member(list_id, auth.uid()));

create policy "grocery_items_creator_delete" on public.grocery_items
for delete to authenticated using (public.is_grocery_creator(list_id, auth.uid()));

create policy "grocery_messages_member_read" on public.grocery_messages
for select to authenticated using (public.is_grocery_member(list_id, auth.uid()));

create policy "grocery_messages_member_insert" on public.grocery_messages
for insert to authenticated
with check (sender_id = auth.uid() and public.is_grocery_member(list_id, auth.uid()));

create policy "activities_member_read" on public.activities
for select to authenticated using (public.is_grocery_member(list_id, auth.uid()));

create policy "private_chats_member_read" on public.private_chats
for select to authenticated using (public.is_private_chat_member(id, auth.uid()));

create policy "private_chat_members_member_read" on public.private_chat_members
for select to authenticated using (user_id = auth.uid() or public.is_private_chat_member(chat_id, auth.uid()));

create policy "private_messages_member_read" on public.private_messages
for select to authenticated using (public.is_private_chat_member(chat_id, auth.uid()));

create policy "private_messages_member_insert" on public.private_messages
for insert to authenticated
with check (sender_id = auth.uid() and public.is_private_chat_member(chat_id, auth.uid()));

-- Explicit API grants. RLS remains the actual authorization layer.
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.grocery_lists to authenticated;
grant select on public.grocery_members to authenticated;
grant select, insert, update, delete on public.grocery_items to authenticated;
grant select, insert on public.grocery_messages to authenticated;
grant select on public.activities to authenticated;
grant select on public.private_chats to authenticated;
grant select on public.private_chat_members to authenticated;
grant select, insert on public.private_messages to authenticated;

-- Do not expose SECURITY DEFINER helper/trigger functions as public APIs.
revoke all on function public.next_user_code() from public, anon;
revoke all on function public.next_list_reference() from public, anon;
revoke all on function public.handle_new_auth_user() from public, anon;
revoke all on function public.is_grocery_member(uuid, uuid) from public, anon;
revoke all on function public.is_grocery_creator(uuid, uuid) from public, anon;
revoke all on function public.is_private_chat_member(uuid, uuid) from public, anon;
revoke all on function public.can_view_profile(uuid, uuid) from public, anon;
grant execute on function public.is_grocery_member(uuid, uuid) to authenticated;
grant execute on function public.is_grocery_creator(uuid, uuid) to authenticated;
grant execute on function public.is_private_chat_member(uuid, uuid) to authenticated;
grant execute on function public.can_view_profile(uuid, uuid) to authenticated;

revoke all on function public.ensure_my_profile(text) from public, anon;
revoke all on function public.join_grocery_list(text) from public, anon;
revoke all on function public.find_user_by_code(text) from public, anon;
revoke all on function public.get_or_create_private_chat(text) from public, anon;
grant execute on function public.ensure_my_profile(text) to authenticated;
grant execute on function public.join_grocery_list(text) to authenticated;
grant execute on function public.find_user_by_code(text) to authenticated;
grant execute on function public.get_or_create_private_chat(text) to authenticated;

-- -----------------------------------------------------------------------------
-- 8) Avatar Storage bucket + ownership policies
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars_insert_own_folder" on storage.objects;
drop policy if exists "avatars_update_own_folder" on storage.objects;
drop policy if exists "avatars_delete_own_folder" on storage.objects;

create policy "avatars_insert_own_folder" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "avatars_update_own_folder" on storage.objects
for update to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_delete_own_folder" on storage.objects
for delete to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- -----------------------------------------------------------------------------
-- 9) Realtime publication (idempotent)
-- -----------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles','grocery_lists','grocery_members','grocery_items','grocery_messages',
    'activities','private_chats','private_chat_members','private_messages'
  ]
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Prompt PostgREST to refresh function/table metadata after this migration.
notify pgrst, 'reload schema';

commit;
