-- Counts what each member uses per UTC day, so one account cannot run up the AI bill.
create table if not exists daily_usage (
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  kind text not null,
  used integer not null default 0,
  primary key (user_id, day, kind)
);
