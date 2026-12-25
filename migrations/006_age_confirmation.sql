alter table users add column if not exists age_confirmed_at timestamptz;
alter table waitlist add column if not exists age_confirmed boolean not null default false;
