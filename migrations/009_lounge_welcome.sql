update chat_messages
set content = regexp_replace(
  content,
  '^Welcome in, (.+)\. The lounge is yours\. Tell me how the day is actually going — the polished version can wait\.$',
  'Hey \1. I saved you a seat. What''s on your mind, or what are you in the mood for?'
)
where sender = 'soraya'
  and content like 'Welcome in, %The lounge is yours.%';
