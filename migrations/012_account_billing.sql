alter table users add column if not exists email_verified_at timestamptz;
alter table users add column if not exists trial_ends_at timestamptz;
alter table users add column if not exists current_period_end timestamptz;
alter table users add column if not exists cancel_at_period_end boolean not null default false;

create table if not exists auth_tokens (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  kind text not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists auth_tokens_user_idx on auth_tokens (user_id, kind, created_at);
