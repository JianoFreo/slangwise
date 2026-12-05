-- 007 made the Gen Z persona avoid emoji almost entirely; real group chats use them now and then.
-- Only changes the sentence written by 007 (admin edits are left alone).
UPDATE personas
SET system_prompt = replace(system_prompt,
  'An emoji or a keyboard-smash laugh only when something is really funny or dramatic, and never two messages in a row.',
  'Use an emoji now and then, about one message in three (mix them up: 😂 💀 🥹 😤 👀 🙏), and a keyboard-smash laugh like "HSHAHSHA" when something is really funny. Never the same emoji twice in a row.')
WHERE name = 'Barkada Gen Z';
