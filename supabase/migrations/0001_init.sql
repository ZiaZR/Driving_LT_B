-- Šviesa, phase 1: accounts and cloud backup of progress (no paywall, no device lock yet).
-- Design: device lock (phase 3), billing (phase 4) and content packs (phase 5) add later migrations.
-- Run against the EU-region Supabase project: `supabase db push` (or paste into the SQL editor).

create extension if not exists pgcrypto;
create schema if not exists app;

-- ===== Profiles: one row per account, created automatically at sign-up =====
create table public.profiles (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  created_at       timestamptz not null default now(),
  locale           text not null default 'en',
  marketing_opt_in boolean not null default false,
  last_transfer_at timestamptz,            -- phase 3: 30-day move-to-new-phone rule
  transfer_override_until timestamptz      -- phase 3: support can grant an extra move
);

create or replace function app.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function app.handle_new_user();

-- ===== Progress: one JSON document per local store (mirrors the ketm.* keys) =====
create table public.progress_docs (
  user_id    uuid not null references auth.users(id) on delete cascade,
  store      text not null check (store in ('srs.questions', 'srs.cards', 'activity', 'drill', 'junction.stats', 'prefs')),
  doc        jsonb not null default '{}'::jsonb,
  rev        bigint not null default 0,    -- increments on every write (optimistic sync)
  updated_at timestamptz not null default now(),
  primary key (user_id, store)
);

-- Exam history: append-only, idempotent by the attempt time sent from the device
create table public.exam_results (
  user_id   uuid not null references auth.users(id) on delete cascade,
  at        timestamptz not null,
  summary   jsonb not null,
  primary key (user_id, at)
);

-- GDPR: a record that a deletion was requested survives the deletion itself
create table public.deletion_requests (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null,
  requested_via text not null check (requested_via in ('app', 'web')),
  requested_at  timestamptz not null default now(),
  completed_at  timestamptz
);

-- ===== Row level security: every account sees and changes only its own rows =====
alter table public.profiles          enable row level security;
alter table public.progress_docs     enable row level security;
alter table public.exam_results      enable row level security;
alter table public.deletion_requests enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke update on public.profiles from authenticated;
grant update (locale, marketing_opt_in) on public.profiles to authenticated;

-- Phase 3 adds "and app.is_bound_session()" to the write policies (only the locked phone may write).
create policy prog_select on public.progress_docs for select to authenticated
  using (user_id = (select auth.uid()));
create policy prog_insert on public.progress_docs for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy prog_update on public.progress_docs for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy exam_select on public.exam_results for select to authenticated
  using (user_id = (select auth.uid()));
create policy exam_insert on public.exam_results for insert to authenticated
  with check (user_id = (select auth.uid()));
-- deletion_requests: no policies, so only Edge Functions (service role) can use it.

-- ===== Merge of spaced-repetition records (same rule as src/sync/merge.ts mergeSrs) =====
-- Per item the record with the larger lastAt wins whole; ties keep the server copy.
-- security invoker: row level security applies to the caller.
create or replace function public.merge_srs(p_store text, p_items jsonb)
returns table (doc jsonb, rev bigint)
language plpgsql security invoker set search_path = public as $$
declare cur jsonb; cur_rev bigint;
begin
  if p_store not in ('srs.questions', 'srs.cards') then raise exception 'bad store %', p_store; end if;
  insert into public.progress_docs (user_id, store) values (auth.uid(), p_store) on conflict do nothing;
  select d.doc, d.rev into cur, cur_rev from public.progress_docs d
    where d.user_id = auth.uid() and d.store = p_store for update;
  select coalesce(jsonb_object_agg(k, case
           when c.v is null then i.v
           when i.v is null then c.v
           when (i.v->>'lastAt')::bigint > (c.v->>'lastAt')::bigint then i.v
           else c.v end), '{}'::jsonb)
    into cur
    from (select key as k, value as v from jsonb_each(cur)) c
    full join (select key as k, value as v from jsonb_each(p_items)) i using (k);
  update public.progress_docs d set doc = cur, rev = cur_rev + 1, updated_at = now()
    where d.user_id = auth.uid() and d.store = p_store;
  return query select cur, cur_rev + 1;
end $$;

-- Per day the larger count wins (same rule as mergeActivity).
create or replace function public.merge_activity(p_items jsonb)
returns table (doc jsonb, rev bigint)
language plpgsql security invoker set search_path = public as $$
declare cur jsonb; cur_rev bigint;
begin
  insert into public.progress_docs (user_id, store) values (auth.uid(), 'activity') on conflict do nothing;
  select d.doc, d.rev into cur, cur_rev from public.progress_docs d
    where d.user_id = auth.uid() and d.store = 'activity' for update;
  select coalesce(jsonb_object_agg(k, greatest(coalesce((c.v)::text::int, 0), coalesce((i.v)::text::int, 0))), '{}'::jsonb)
    into cur
    from (select key as k, value as v from jsonb_each(cur)) c
    full join (select key as k, value as v from jsonb_each(p_items)) i using (k);
  update public.progress_docs d set doc = cur, rev = cur_rev + 1, updated_at = now()
    where d.user_id = auth.uid() and d.store = 'activity';
  return query select cur, cur_rev + 1;
end $$;

grant execute on function public.merge_srs(text, jsonb) to authenticated;
grant execute on function public.merge_activity(jsonb) to authenticated;
