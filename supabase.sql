-- شغّل هذا الملف مرة وحدة في Supabase → SQL Editor → New query → Run

create table if not exists public.food_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id),
  day date not null,
  name text not null check (char_length(name) between 1 and 120),
  kcal integer not null default 0 check (kcal between 0 and 9999),
  protein numeric(6,1) not null default 0 check (protein between 0 and 999),
  created_at timestamptz not null default now()
);
create index if not exists food_entries_user_day on public.food_entries (user_id, day);

create table if not exists public.weights (
  user_id uuid not null default auth.uid() references auth.users(id),
  day date not null,
  kg numeric(5,1) not null check (kg between 30 and 300),
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table if not exists public.quick_meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id),
  name text not null check (char_length(name) between 1 and 120),
  kcal integer not null default 0 check (kcal between 0 and 9999),
  protein numeric(6,1) not null default 0 check (protein between 0 and 999),
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  user_id uuid primary key default auth.uid() references auth.users(id),
  goal_kcal integer not null default 2000 check (goal_kcal between 800 and 6000),
  goal_protein integer not null default 150 check (goal_protein between 20 and 400)
);

-- كل مستخدم يشوف ويعدل بياناته هو بس
do $$
declare t text;
begin
  foreach t in array array['food_entries','weights','quick_meals','settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format('create policy own_rows on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- تحديث ٢: تقسيم الوجبات والكارب والدهون
alter table public.food_entries
  add column if not exists meal text check (meal in ('b','l','d','s')),
  add column if not exists carbs numeric(6,1) not null default 0 check (carbs between 0 and 999),
  add column if not exists fat numeric(6,1) not null default 0 check (fat between 0 and 999);
alter table public.quick_meals
  add column if not exists carbs numeric(6,1) not null default 0 check (carbs between 0 and 999),
  add column if not exists fat numeric(6,1) not null default 0 check (fat between 0 and 999);
alter table public.settings
  add column if not exists goal_carbs integer not null default 200 check (goal_carbs between 0 and 1000),
  add column if not exists goal_fat integer not null default 65 check (goal_fat between 0 and 400);

-- تحديث ٣: سجل التمارين والماي
create table if not exists public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id),
  day date not null,
  exercise text not null check (char_length(exercise) between 1 and 160),
  set_no integer not null check (set_no between 1 and 20),
  kg numeric(5,1) check (kg between 0 and 500),
  reps integer check (reps between 0 and 100),
  created_at timestamptz not null default now(),
  unique (user_id, day, exercise, set_no)
);
create index if not exists workout_sets_user_ex on public.workout_sets (user_id, exercise, day);
create table if not exists public.water (
  user_id uuid not null default auth.uid() references auth.users(id),
  day date not null,
  cups integer not null default 0 check (cups between 0 and 30),
  primary key (user_id, day)
);
do $$
declare t text;
begin
  foreach t in array array['workout_sets','water'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format('create policy own_rows on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- تحديث ٤: الخطوات والنوم (من الساعة عبر اختصار الآيفون)
create table if not exists public.health_daily (
  user_id uuid not null default auth.uid() references auth.users(id),
  day date not null,
  steps integer check (steps between 0 and 200000),
  sleep_min integer check (sleep_min between 0 and 1440),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.health_daily enable row level security;
drop policy if exists own_rows on public.health_daily;
create policy own_rows on public.health_daily for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.health_daily from anon;
grant select, insert, update, delete on public.health_daily to authenticated;

-- مفاتيح الإرسال (الاختصار يرسل بمفتاح سري بدل كلمة المرور). الجدول مقفول تماماً.
create table if not exists public.ingest_tokens (
  token text primary key,
  user_id uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
alter table public.ingest_tokens enable row level security;
revoke all on public.ingest_tokens from anon, authenticated;

create or replace function public.log_health(p_token text, p_day date, p_steps integer default null, p_sleep_min integer default null)
returns json language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  select user_id into uid from public.ingest_tokens where token = p_token;
  if uid is null then raise exception 'bad token' using errcode = '28000'; end if;
  if p_day is null or p_day > current_date + 1 or p_day < current_date - 60 then raise exception 'bad day'; end if;
  insert into public.health_daily (user_id, day, steps, sleep_min) values (uid, p_day, p_steps, p_sleep_min)
  on conflict (user_id, day) do update set
    steps = coalesce(excluded.steps, health_daily.steps),
    sleep_min = coalesce(excluded.sleep_min, health_daily.sleep_min),
    updated_at = now();
  return json_build_object('ok', true, 'day', p_day, 'steps', p_steps, 'sleep_min', p_sleep_min);
end $$;
revoke all on function public.log_health(text, date, integer, integer) from public;
grant execute on function public.log_health(text, date, integer, integer) to anon, authenticated;
-- بعدها أضف المفتاح (مو في هذا الملف، لأنه سري):
-- insert into public.ingest_tokens (token, user_id) values ('<TOKEN>', '<USER_ID>');
