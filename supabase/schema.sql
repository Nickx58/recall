-- Safe to run in Supabase SQL Editor more than once. Existing topic tables are upgraded too.
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  category text not null default 'Other',
  notes text not null default '',
  resource_url text not null default '',
  difficulty text not null default 'medium',
  review_count integer not null default 0 check (review_count >= 0),
  next_review date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.topics add column if not exists category text not null default 'Other';
alter table public.topics add column if not exists notes text not null default '';
alter table public.topics add column if not exists resource_url text not null default '';
alter table public.topics add column if not exists difficulty text not null default 'medium';
alter table public.topics add column if not exists review_count integer not null default 0;
alter table public.topics add column if not exists next_review date not null default current_date;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'topics_difficulty_valid') then
    alter table public.topics add constraint topics_difficulty_valid check (difficulty in ('easy', 'medium', 'hard'));
  end if;
end $$;

create index if not exists topics_user_next_review_idx on public.topics (user_id, next_review);
alter table public.topics enable row level security;
drop policy if exists "Users can read their own topics" on public.topics;
drop policy if exists "Users can add their own topics" on public.topics;
drop policy if exists "Users can update their own topics" on public.topics;
drop policy if exists "Users can delete their own topics" on public.topics;
create policy "Users can read their own topics" on public.topics for select using (auth.uid() = user_id);
create policy "Users can add their own topics" on public.topics for insert with check (auth.uid() = user_id);
create policy "Users can update their own topics" on public.topics for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own topics" on public.topics for delete using (auth.uid() = user_id);
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.topics to authenticated;

create table if not exists public.review_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  rating text not null default 'good',
  reviewed_at timestamptz not null default now()
);
alter table public.review_events add column if not exists rating text not null default 'good';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'review_events_rating_valid') then
    alter table public.review_events add constraint review_events_rating_valid check (rating in ('again', 'hard', 'good', 'easy'));
  end if;
end $$;

create index if not exists review_events_user_reviewed_idx on public.review_events (user_id, reviewed_at desc);
alter table public.review_events enable row level security;
drop policy if exists "Users can read their own review events" on public.review_events;
drop policy if exists "Users can add their own review events" on public.review_events;
create policy "Users can read their own review events" on public.review_events for select using (auth.uid() = user_id);
create policy "Users can add their own review events" on public.review_events for insert with check (auth.uid() = user_id);
grant select, insert on table public.review_events to authenticated;

create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  front text not null check (char_length(front) between 1 and 500),
  back text not null check (char_length(back) between 1 and 1200),
  due_date date not null default current_date,
  review_count integer not null default 0 check (review_count >= 0),
  created_at timestamptz not null default now()
);
create index if not exists flashcards_user_due_idx on public.flashcards (user_id, due_date);
alter table public.flashcards enable row level security;
drop policy if exists "Users can manage their own flashcards" on public.flashcards;
create policy "Users can manage their own flashcards" on public.flashcards for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (
    select 1 from public.topics t where t.id = topic_id and t.user_id = auth.uid()
  ));
grant select, insert, update, delete on table public.flashcards to authenticated;

create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 180),
  due_date date not null default current_date,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists study_tasks_user_due_idx on public.study_tasks (user_id, due_date);
alter table public.study_tasks enable row level security;
drop policy if exists "Users can manage their own study tasks" on public.study_tasks;
create policy "Users can manage their own study tasks" on public.study_tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on table public.study_tasks to authenticated;

create table if not exists public.karma_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null check (source_type in ('topic', 'flashcard', 'task')),
  source_id uuid not null,
  due_date date not null,
  points integer not null default 10 check (points > 0),
  awarded_at timestamptz not null default now(),
  unique (user_id, source_type, source_id, due_date)
);
create index if not exists karma_events_user_idx on public.karma_events (user_id, awarded_at desc);
alter table public.karma_events enable row level security;
drop policy if exists "Users can read their own karma" on public.karma_events;
drop policy if exists "Users can award their own karma" on public.karma_events;
create policy "Users can read their own karma" on public.karma_events for select using (auth.uid() = user_id);
create policy "Users can award their own karma" on public.karma_events for insert with check (
  auth.uid() = user_id and (
    (source_type = 'topic' and exists (select 1 from public.topics t where t.id = source_id and t.user_id = auth.uid())) or
    (source_type = 'flashcard' and exists (select 1 from public.flashcards f where f.id = source_id and f.user_id = auth.uid())) or
    (source_type = 'task' and exists (select 1 from public.study_tasks s where s.id = source_id and s.user_id = auth.uid()))
  )
);
grant select, insert on table public.karma_events to authenticated;
