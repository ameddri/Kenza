alter table companions add column if not exists nickname text not null default '';
alter table companions add column if not exists voice_enabled boolean not null default true;
alter table companions add column if not exists voice_speed real not null default 1;
alter table companions add column if not exists standing_notes text not null default '';

alter table chat_messages add column if not exists card_kind text;
alter table chat_messages add column if not exists card_ref uuid;
alter table chat_messages add column if not exists card_title text;

create table if not exists companion_tasks (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  companion_id uuid not null references companions(id) on delete cascade,
  title text not null,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists companion_files (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  companion_id uuid not null references companions(id) on delete cascade,
  name text not null,
  mime text not null default 'text/plain',
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists companion_tasks_owner_idx on companion_tasks (user_id, companion_id, created_at);
create index if not exists companion_files_owner_idx on companion_files (user_id, companion_id, created_at);
