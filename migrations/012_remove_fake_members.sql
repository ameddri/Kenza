-- Removes the made-up members and waitlist emails that early versions created.
-- Matches exact ids and the sample flag, so real members are never touched.
delete from users
where is_sample = true
  and role <> 'founder'
  and id in (
    '11111111-1111-4111-8111-111111111042',
    '11111111-1111-4111-8111-111111111107',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111118',
    '11111111-1111-4111-8111-111111111123',
    '11111111-1111-4111-8111-111111111131'
  );

delete from waitlist
where id in (
  '71111111-1111-4111-8111-111111111001',
  '71111111-1111-4111-8111-111111111002',
  '71111111-1111-4111-8111-111111111003'
);
