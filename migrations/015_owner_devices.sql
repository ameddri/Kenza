-- Browsers the founder has used. While the club is invite-only, owner sign-in works only from these.
create table if not exists owner_devices (
  token_hash text primary key,
  created_at timestamptz not null default now()
);
