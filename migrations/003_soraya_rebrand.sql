update users
set email = 'founder@soraya.club', name = 'Soraya'
where email = 'founder@kenza.club'
  and not exists (select 1 from users existing where existing.email = 'founder@soraya.club');

update users
set name = 'Soraya'
where role = 'founder' and name = 'Kenza';

update users
set email = replace(email, '@kenza.club', '@soraya.club')
where email like '%@kenza.club'
  and not exists (
    select 1 from users existing
    where existing.email = replace(users.email, '@kenza.club', '@soraya.club')
  );

update chat_messages
set sender = 'soraya'
where sender = 'kenza';
