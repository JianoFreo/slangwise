import { sql } from "../config/db.js";
import { personaTurn, type PersonaRow, type Turn } from "../services/ai/tutor.js";
console.log(await sql`SELECT name FROM schema_migrations WHERE name LIKE '008%'`);
const [p] = (await sql`SELECT persona_id, name, language_code, register, spelling_style, system_prompt, scenario, opening_line FROM personas WHERE name = 'Barkada Gen Z'`) as (PersonaRow & { opening_line: string })[];
const [u] = await sql`SELECT user_id FROM users ORDER BY created_at LIMIT 1`;
const history: Turn[] = [{ sender: "persona", text: p.opening_line }];
const emoji = /\p{Extended_Pictographic}/gu;
let withEmoji = 0, consecutive = 0, prev = false;
const msgs = ["g ako!", "anong oras tayo?", "huy si carlo daw di sasama", "grabe sya lagi nalang", "ok sige kita kits", "wait sino magbabayad ng grab?"];
for (const msg of msgs) {
  const out = await personaTurn(u.user_id, p, history, msg);
  const has = (out.reply.match(emoji) ?? []).length > 0;
  if (has) withEmoji++; if (has && prev) consecutive++; prev = has;
  console.log(`YOU: ${msg}\nBG:  ${out.reply}`);
  history.push({ sender: "user", text: msg }, { sender: "persona", text: out.reply });
}
console.log(`\nreplies with an emoji: ${withEmoji} of ${msgs.length} | back-to-back: ${consecutive}`);
process.exit(0);
