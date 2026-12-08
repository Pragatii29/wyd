-- Class exercise ("Load the same five messages"): the shared test inbox, category still empty.
insert into public.contact_messages (name, email, message) values
  ('Test 1', 'test1@example.com', 'Do you have eggless chocolate cakes? Need one for Saturday.'),
  ('Test 2', 'test2@example.com', 'Delivery came 2 hours late and the cake was squashed.'),
  ('Test 3', 'test3@example.com', 'Make ₹50,000 a week from home!!! Click here'),
  ('Test 4', 'test4@example.com', '50 cupcakes for an office party on 12 Dec? Price?'),
  ('Test 5', 'test5@example.com', 'I''d like to apply for the baker position.');

-- Clear labels (before the agent run, so it starts from zero):
-- update public.contact_messages set category = null, urgent = null;
