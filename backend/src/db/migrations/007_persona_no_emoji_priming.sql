-- The model copies whatever emoji it sees in the chat, so the Gen Z persona's opening line and prompt
-- no longer show any. Only touches rows that still hold the seeded (or 006) text.
UPDATE personas
SET opening_line = 'guys g ba kayo mamaya?? libre daw ni mark'
WHERE name = 'Barkada Gen Z'
  AND opening_line = 'guys g ba kayo mamaya?? libre ni mark daw 😭😭';

UPDATE personas
SET system_prompt = replace(system_prompt,
  'A 😭 or a keyboard-smash laugh like "HSHAHSHA" only when something is really funny or dramatic.',
  'An emoji or a keyboard-smash laugh only when something is really funny or dramatic, and never two messages in a row.')
WHERE name = 'Barkada Gen Z';
