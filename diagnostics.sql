-- Growsharies diagnostics (read-only)
-- Run AFTER final_schema.sql.
-- Expected: all `ok` values = true and all issue counts = 0.

-- 1) Required tables and RPCs
select expected.object_type, expected.object_name,
  case expected.object_type
    when 'table' then to_regclass('public.' || expected.object_name) is not null
    when 'function' then to_regprocedure(expected.object_name) is not null
  end as ok
from (values
  ('table','profiles'),
  ('table','grocery_lists'),
  ('table','grocery_members'),
  ('table','grocery_items'),
  ('table','grocery_messages'),
  ('table','activities'),
  ('table','private_chats'),
  ('table','private_chat_members'),
  ('table','private_messages'),
  ('function','public.ensure_my_profile(text)'),
  ('function','public.join_grocery_list(text)'),
  ('function','public.find_user_by_code(text)'),
  ('function','public.get_or_create_private_chat(text)')
) as expected(object_type, object_name)
order by expected.object_type, expected.object_name;

-- 2) RLS must be enabled on every client-facing table
select c.relname as table_name, c.relrowsecurity as rls_enabled, c.relrowsecurity as ok
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'profiles','grocery_lists','grocery_members','grocery_items','grocery_messages',
    'activities','private_chats','private_chat_members','private_messages'
  )
order by c.relname;

-- 3) Critical indexes used by ON CONFLICT / lookups
select expected.index_name, to_regclass('public.' || expected.index_name) is not null as ok
from (values
  ('profiles_user_code_uidx'),
  ('grocery_lists_reference_code_uidx'),
  ('grocery_members_pair_uidx'),
  ('private_chat_members_pair_uidx'),
  ('private_chats_pair_key_uidx')
) expected(index_name)
order by expected.index_name;

-- 4) Critical triggers
select expected.trigger_name,
  exists (
    select 1 from pg_trigger t
    where t.tgname = expected.trigger_name and not t.tgisinternal
  ) as ok
from (values
  ('on_auth_user_created'),
  ('profiles_guard_update'),
  ('grocery_lists_assign_reference'),
  ('grocery_lists_guard_write'),
  ('grocery_lists_after_insert'),
  ('grocery_lists_after_update'),
  ('grocery_items_guard_write'),
  ('grocery_items_after_write'),
  ('grocery_messages_guard_insert'),
  ('grocery_messages_after_insert'),
  ('private_messages_guard_insert'),
  ('private_messages_after_insert')
) expected(trigger_name)
order by expected.trigger_name;

-- 5) Avatar Storage bucket
select id, name, public, file_size_limit, allowed_mime_types,
  (id = 'avatars' and public and file_size_limit = 5242880) as ok
from storage.buckets
where id = 'avatars';

-- 6) Policies installed
select schemaname, tablename, policyname, cmd, roles
from pg_policies
where schemaname in ('public','storage')
  and tablename in (
    'profiles','grocery_lists','grocery_members','grocery_items','grocery_messages',
    'activities','private_chats','private_chat_members','private_messages','objects'
  )
order by schemaname, tablename, policyname;

-- 7) Realtime publication
select expected.table_name,
  exists (
    select 1 from pg_publication_tables p
    where p.pubname = 'supabase_realtime'
      and p.schemaname = 'public'
      and p.tablename = expected.table_name
  ) as ok
from (values
  ('profiles'),('grocery_lists'),('grocery_members'),('grocery_items'),
  ('grocery_messages'),('activities'),('private_chats'),
  ('private_chat_members'),('private_messages')
) expected(table_name)
order by expected.table_name;

-- 8) Data consistency. Every issue_count should be 0.
select 'auth_users_without_profile' as check_name, count(*)::bigint as issue_count
from auth.users u left join public.profiles p on p.id = u.id where p.id is null
union all
select 'invalid_user_codes', count(*)::bigint
from public.profiles where user_code is null or user_code !~ '^[A-Z0-9]{6}$'
union all
select 'duplicate_user_codes', count(*)::bigint
from (select upper(user_code) from public.profiles group by upper(user_code) having count(*) > 1) q
union all
select 'invalid_list_references', count(*)::bigint
from public.grocery_lists where reference_code is null or reference_code !~ '^[A-Z0-9]{6}$'
union all
select 'duplicate_list_references', count(*)::bigint
from (select upper(reference_code) from public.grocery_lists group by upper(reference_code) having count(*) > 1) q
union all
select 'duplicate_grocery_memberships', count(*)::bigint
from (select list_id,user_id from public.grocery_members group by list_id,user_id having count(*) > 1) q
union all
select 'duplicate_private_memberships', count(*)::bigint
from (select chat_id,user_id from public.private_chat_members group by chat_id,user_id having count(*) > 1) q
union all
select 'duplicate_private_chat_pairs', count(*)::bigint
from (select pair_key from public.private_chats where pair_key is not null and btrim(pair_key) <> '' group by pair_key having count(*) > 1) q
union all
select 'private_chats_without_two_members', count(*)::bigint
from (
  select pc.id
  from public.private_chats pc
  left join public.private_chat_members pcm on pcm.chat_id = pc.id
  group by pc.id
  having count(distinct pcm.user_id) <> 2
) q;
