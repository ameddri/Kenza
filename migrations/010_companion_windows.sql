create table if not exists companions (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  nationality text not null,
  shape text not null,
  shade text not null,
  tone text not null,
  look text not null,
  language text not null default 'auto',
  vibe text not null default 'warm',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table users add column if not exists active_companion_id uuid;

insert into companions (id, user_id, name, nationality, shape, shade, tone, look, language, vibe)
select
  gen_random_uuid(),
  users.id,
  coalesce(nullif(users.companion_name, ''), 'Soraya'),
  coalesce(nullif(users.companion_nationality, ''), 'french'),
  coalesce(nullif(users.companion_shape, ''), 'soft-classic'),
  coalesce(nullif(users.companion_shade, ''), 'warm-beige'),
  coalesce(nullif(users.companion_tone, ''), 'warm'),
  coalesce(nullif(users.companion_look, ''), 'burgundy'),
  coalesce(nullif(users.companion_language, ''), 'auto'),
  coalesce(nullif(users.vibe, ''), 'warm')
from users
where not exists (
  select 1 from companions where companions.user_id = users.id
);

update users
set active_companion_id = companions.id
from companions
where companions.user_id = users.id
  and users.active_companion_id is null;

alter table chat_messages add column if not exists companion_id uuid;

update chat_messages
set companion_id = users.active_companion_id
from users
where chat_messages.user_id = users.id
  and chat_messages.companion_id is null;

create index if not exists companions_user_idx on companions (user_id, created_at);
create index if not exists chat_messages_companion_idx on chat_messages (user_id, companion_id, created_at);
