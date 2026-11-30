-- 셀프 컨트롤 앱 스키마 (Supabase SQL Editor 또는 마이그레이션으로 적용)
-- 모든 테이블: user_id = auth.uid() RLS

create extension if not exists "pgcrypto";

-- 설정 (사용자당 1행)
create table settings (
  user_id uuid primary key references auth.users on delete cascade default auth.uid(),
  bed_goal time not null default '01:00',
  wake_goal time not null default '09:00',
  monthly_budget integer not null default 3000000,
  day_starts_at time not null default '05:00',
  updated_at timestamptz not null default now()
);

-- 수면
create table sleep_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  slept_at timestamptz not null,
  woke_at timestamptz,
  condition smallint check (condition between 1 and 5),
  note text,
  created_at timestamptz not null default now()
);
create index on sleep_logs (user_id, slept_at desc);

-- 루틴
create table routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  name text not null,
  days smallint[] not null default '{0,1,2,3,4,5,6}', -- 0=일 ... 6=토
  meta text,              -- 예: '주 3회'
  sort integer not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table routine_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  routine_id uuid not null references routines on delete cascade,
  day date not null,      -- 05:00 경계 적용한 날짜
  checked_at timestamptz not null default now(),
  unique (routine_id, day)
);

-- 일정 / 작업 블록 (계획 vs 실제)
create table events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  title text not null,
  kind text not null default 'event' check (kind in ('event','work','workout','other')),
  starts_at timestamptz not null,
  ends_at timestamptz,
  all_day boolean not null default false,
  status text not null default 'planned' check (status in ('planned','done','skipped')),
  done_at timestamptz,
  note text,
  created_at timestamptz not null default now()
);
create index on events (user_id, starts_at);

-- 할 일
create table todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  day date not null,
  title text not null,
  done boolean not null default false,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
create index on todos (user_id, day);

-- 지출 카테고리
create table expense_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  name text not null,
  is_fixed boolean not null default false,
  sort integer not null default 0,
  archived boolean not null default false,
  unique (user_id, name)
);

-- 지출 (수입은 기록하지 않음)
create table expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  spent_on date not null,
  amount integer not null check (amount > 0),
  category_id uuid not null references expense_categories,
  is_date boolean not null default false,   -- 데이트 지출
  method text,                              -- 카카오뱅크/삼성카드/국민은행/현금
  memo text,
  recurring_key text,                       -- 고정비 자동 생성 중복 방지: '<recurring_id>:<yyyy-mm>'
  created_at timestamptz not null default now(),
  unique (user_id, recurring_key)
);
create index on expenses (user_id, spent_on desc);

-- 월별 목표
create table budget_months (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  month date not null,                      -- 해당 월 1일
  total_target integer not null default 3000000,
  primary key (user_id, month)
);

create table budgets (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  month date not null,
  category_id uuid not null references expense_categories on delete cascade,
  amount integer not null default 0,
  primary key (user_id, month, category_id)
);

-- 고정비 납부일
create table recurring_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  name text not null,
  day_of_month smallint not null check (day_of_month between 1 and 31),
  amount integer not null default 0,
  category_id uuid references expense_categories,
  method text,
  auto_record boolean not null default true,
  active boolean not null default true
);

-- 알림
create table reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  title text not null,
  body text,
  at_time time not null,
  days smallint[] not null default '{0,1,2,3,4,5,6}',
  condition text,          -- 예: 'no_wake_checkin', 'no_expense_today' (없으면 항상 발송)
  enabled boolean not null default true,
  last_sent_on date
);

create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- RLS: 모든 테이블 본인 행만
do $$
declare t text;
begin
  foreach t in array array['settings','sleep_logs','routines','routine_checks','events','todos',
    'expense_categories','expenses','budget_months','budgets','recurring_payments','reminders','push_subscriptions']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "own rows" on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- 로그인한 사용자(authenticated)에게 표 접근 권한 부여.
-- 실제로 어떤 행을 볼 수 있는지는 RLS(user_id = auth.uid())가 막는다. anon(비로그인)은 권한 없음.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
