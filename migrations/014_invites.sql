-- Private links the founder hands to testers. Only a hash of each link is kept.
create table if not exists invites (
  id uuid primary key,
  token_hash text not null unique,
  label text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_by uuid references users(id) on delete set null,
  used_at timestamptz
);

-- Guests use the club free until this time.
alter table users add column if not exists guest_until timestamptz;
