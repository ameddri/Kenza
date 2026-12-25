-- Lounge and Parlor keep separate conversation threads with the same companion.
alter table chat_messages add column if not exists room text not null default 'lounge';
create index if not exists chat_messages_room_idx on chat_messages (user_id, companion_id, room, created_at);
