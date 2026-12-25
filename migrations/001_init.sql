create table if not exists users (
  id uuid primary key,
  email text not null unique,
  password_hash text not null,
  name text not null,
  role text not null default 'member',
  tier text not null default 'none',
  member_number integer unique,
  xp integer not null default 0,
  streak integer not null default 0,
  last_play_date date,
  last_mood_date date,
  vibe text not null default 'warm',
  is_sample boolean not null default false,
  stripe_customer_id text,
  stripe_subscription_id text,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists waitlist (
  id uuid primary key,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists chat_messages (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  sender text not null,
  content text not null,
  vibe text not null default 'warm',
  created_at timestamptz not null default now()
);

create table if not exists tasks (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  category text not null default 'life',
  is_priority boolean not null default false,
  completed boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists schedule_blocks (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  slot text not null,
  title text not null,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists habits (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists habit_logs (
  id uuid primary key,
  habit_id uuid not null references habits(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  unique (habit_id, day)
);

create table if not exists mood_checkins (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  mood text not null,
  energy integer not null,
  unique (user_id, day)
);

create table if not exists game_rounds (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  game text not null,
  score integer not null,
  xp_earned integer not null,
  created_at timestamptz not null default now()
);

create table if not exists wyr_votes (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  prompt_id text not null,
  choice text not null,
  created_at timestamptz not null default now(),
  unique (user_id, prompt_id)
);

create table if not exists app_kv (
  key text primary key,
  value text not null
);

create table if not exists member_counter (
  id integer primary key,
  next_number integer not null
);

create table if not exists checkout_sessions (
  id text primary key,
  user_id uuid not null references users(id) on delete cascade,
  tier text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists trivia_rounds (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  question_ids text not null,
  created_at timestamptz not null default now()
);

create table if not exists mystery_rounds (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  puzzle_id text not null,
  clues_shown integer not null default 1,
  solved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_user_idx on chat_messages (user_id, created_at);
create index if not exists tasks_user_idx on tasks (user_id);
create index if not exists schedule_user_day_idx on schedule_blocks (user_id, day);
create index if not exists sessions_user_idx on sessions (user_id);
create index if not exists sessions_expires_idx on sessions (expires_at);
create index if not exists game_rounds_user_idx on game_rounds (user_id, created_at);

insert into member_counter (id, next_number) values (1, 1)
on conflict (id) do nothing;
