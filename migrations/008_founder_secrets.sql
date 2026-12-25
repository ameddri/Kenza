create table if not exists founder_secrets (
  name text primary key,
  ciphertext text not null,
  last4 text not null,
  updated_at timestamptz not null default now()
);
