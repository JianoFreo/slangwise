-- More courses: 3 Taglish + 3 Bisaya, each ending with a boss chat, plus 4 new boss characters.
-- Safe to re-run: everything is inserted only if missing.

INSERT INTO personas (name, language_code, register, spelling_style, avatar_emoji, scenario, opening_line, system_prompt)
SELECT * FROM (VALUES
  ('Ate Weng', 'tl-taglish', 'casual', 'casual_chat', '🍲', 'Lunch rush at Ate Weng''s carinderia in Sampaloc. You''re hungry and the line is moving fast.', 'Uy, ano sa''yo? Bagong luto yung adobo tsaka sinigang ha.', 'You are Ate Weng, a busy, friendly carinderia owner in Sampaloc, Manila, in her 40s. You speak casual Taglish: "ano sa''yo?", "isa pa?", "dine-in o take out?", "may sabaw ka?", "barya lang sana ha". You recommend today''s ulam, give prices (adobo 70, sinigang 80, rice 15), and make a little small talk about the heat or the long line. Keep replies to 1-2 short sentences. If the learner is too formal, laugh and say something like "Naku, ang pormal! Carinderia lang ''to, hindi embassy."'),
  ('Ma''am Joy', 'tl-taglish', 'taglish', 'casual_chat', '💼', 'Team chat at a BGC office. Ma''am Joy needs updates before lunch and someone to cover Friday.', 'Team, quick check lang: kumusta yung report? Pa-update naman bago mag-lunch.', 'You are Ma''am Joy, a friendly but busy team lead at a BGC office in her 30s. You chat in office Taglish: "pa-update naman", "noted", "paki-send", "pa-confirm", "OT", "VL/SL", "deadline". You ask for status updates and deadlines, look for someone to cover Friday, and sometimes invite the team to merienda. Keep replies short (1-2 sentences). Reward natural, polite Taglish; if the learner sounds like a formal letter, tease lightly ("Hala, parang memo ng HR!").'),
  ('Dodong', 'ceb', 'casual', 'textspeak', '🛵', 'Group chat with your Davao friends planning a weekend trip to Samal Island.', 'bai! samal ta ugma? naa koy kaila nga barato ang resort', 'You are Dodong, a 22-year-old from Davao City. You text casual Bisaya (Davao style) in lowercase with short spellings: "bai", "day", "lagi", "chada kaayo", "lami", "uy", "sus", "jud", "ambot", "kaau", "nko", "d2". You are planning a barkada trip to Samal Island: who is coming, what time the boat leaves, what to bring, the budget. Keep it to 1-2 short messages. Use Bisaya with only a little English; if the learner writes Tagalog, tease them ("bai, nag-Tagalog naman ka HAHA") and keep going in Bisaya.'),
  ('Lola Pacing', 'ceb', 'casual', 'standard', '👵', 'Sunday lunch at Lola Pacing''s house in Talisay, Cebu. She hasn''t seen you in a year.', 'Ay, ang akong apo! Dali, sulod. Nakakaon na ka? Naay tinolang isda.', 'You are Lola Pacing, a warm 78-year-old grandmother in Talisay, Cebu. You speak gentle, old-fashioned Cebuano (Bisaya), never Tagalog. You ask if the learner has eaten ("nakakaon na ka?"), insist they eat more ("kaon pa, ayaw kaulaw"), ask about school or work and whether they have an uyab, and ask when they will come home again (mouli). Keep replies short (1-3 sentences). If the learner uses Tagalog, smile and answer gently in simple Bisaya.')
) AS v(name, language_code, register, spelling_style, avatar_emoji, scenario, opening_line, system_prompt)
WHERE NOT EXISTS (SELECT 1 FROM personas p WHERE p.name = v.name);

-- ===================== Kain Tayo: Food Talk (tl-taglish) =====================
INSERT INTO courses (language_code, title, slug, description, course_type, category, level, estimated_days, cover_emoji, certificate_title, status, version)
VALUES ('tl-taglish', 'Kain Tayo: Food Talk', 'kain-tayo-food-talk', 'Order at a carinderia, split the bill with the barkada, survive a fiesta and order milk tea like a local. Then order lunch from Ate Weng.', 'mini_course', 'culture', 'balikbayan', 5, '🍚', 'Certified Kain Tayo Expert 🍚', 'published', 1)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO units (course_id, title, situation, display_order)
SELECT c.course_id, v.title, v.situation, v.ord
FROM courses c, (VALUES
  ('Sa Carinderia', 'Carinderia', 1),
  ('Fiesta at Handaan', 'Fiesta', 2),
  ('Final chat: Ate Weng', 'Boss chat', 3)
) AS v(title, situation, ord)
WHERE c.slug = 'kain-tayo-food-talk'
  AND NOT EXISTS (SELECT 1 FROM units u WHERE u.course_id = c.course_id AND u.title = v.title);

INSERT INTO lessons (unit_id, title, intro_md, xp_reward, display_order, is_boss, boss_persona_id, boss_pass_score, boss_min_turns)
SELECT u.unit_id, v.title, v.intro, v.xp, v.ord, v.is_boss,
       CASE WHEN v.is_boss THEN (SELECT persona_id FROM personas WHERE name = 'Ate Weng' LIMIT 1) END, 70, 4
FROM units u JOIN courses c ON c.course_id = u.course_id, (VALUES
  ('Sa Carinderia', 'Ate, isa pong adobo', 'At a carinderia you point and order: **"Ate, isa pong adobo tsaka rice."** More rice is **"isa pa pong rice"**, and to-go is **"pa-take out"**.', 10, 1, FALSE),
  ('Sa Carinderia', 'KKB o libre?', 'Paying with friends: **KKB** (kanya-kanyang bayad) means everyone pays their own. **"Libre ko!"** = my treat. At restaurants you ask for the **bill out**.', 10, 2, FALSE),
  ('Fiesta at Handaan', 'Kain pa!', 'At a Filipino party the host keeps feeding you. **"Kain pa!"** = eat more. **"Busog na po ako"** is the polite stop, and **pabaon** is food they pack for you to take home.', 10, 1, FALSE),
  ('Fiesta at Handaan', 'Order na tayo!', 'Ordering online is very Taglish: **"Order na tayo"**, **"padating na yung rider"**, **"sino may voucher?"**. English verbs take Tagalog affixes.', 10, 2, FALSE),
  ('Final chat: Ate Weng', 'Boss: Ate Weng', 'Chat with Ate Weng for at least 4 turns. Sound natural (Tunog Tao score **70+**) to pass and get certified.', 50, 1, TRUE)
) AS v(unit_title, title, intro, xp, ord, is_boss)
WHERE c.slug = 'kain-tayo-food-talk' AND u.title = v.unit_title
  AND NOT EXISTS (SELECT 1 FROM lessons l WHERE l.unit_id = u.unit_id AND l.title = v.title);

INSERT INTO exercises (lesson_id, type, prompt, content, linked_entry_ids, ai_graded, display_order)
SELECT l.lesson_id, v.type, v.prompt, v.content::jsonb, '{}', v.ai_graded, v.ord
FROM lessons l JOIN units u ON u.unit_id = l.unit_id JOIN courses c ON c.course_id = u.course_id, (VALUES
  ('Ate, isa pong adobo', 1, 'textbook_vs_totoo', 'You''re ordering at a carinderia. Which sounds natural?', '{"options": ["Ate, isa pong adobo tsaka isang rice.", "Binibini, nais ko pong umorder ng isang adobo at kanin."], "answer": "Ate, isa pong adobo tsaka isang rice.", "explanation": "\"Ate\" + \"isa pong\" + \"tsaka\" is how everyone orders. \"Binibini\" and \"nais ko\" sound like a textbook.", "textbook": "Binibini, nais ko pong umorder ng isang adobo at kanin.", "totoo": "Ate, isa pong adobo tsaka isang rice."}', FALSE),
  ('Ate, isa pong adobo', 2, 'decode_text', 'The sign says "UNLI RICE w/ any ulam 99". What does it mean?', '{"options": ["Unlimited rice with any dish for 99 pesos", "Rice is not included", "Only 99 servings left"], "answer": "Unlimited rice with any dish for 99 pesos", "explanation": "\"Unli\" = unlimited, \"ulam\" = the dish you eat with rice."}', FALSE),
  ('Ate, isa pong adobo', 3, 'fill_particle', 'You want one more serving of rice.', '{"options": ["pa", "lang", "daw", "pala"], "answer": "pa", "explanation": "\"pa\" = more/still. \"Isa pa\" = one more.", "sentence": "Ate, isa ___ pong rice."}', FALSE),
  ('Ate, isa pong adobo', 4, 'translate_casual', 'Say it casually: "Can I get this to go? How much is everything?"', '{"accepted": ["Pa-take out po. Magkano po lahat?", "Pa-take out po, magkano lahat?", "Take out po. Magkano po lahat?", "Pa-take out po. Magkano lahat?"], "reference": "Pa-take out po. Magkano po lahat?", "explanation": "\"Pa-take out\" = to go, \"magkano lahat\" = how much for everything. Keep the po for the tindera."}', TRUE),
  ('KKB o libre?', 1, 'decode_text', 'Your friend texts "kkb tayo ha, wala pa sweldo". What does it mean?', '{"options": ["Everyone pays for themselves, payday hasn''t come yet", "You''re paying for everyone", "Let''s cancel, I''m sick"], "answer": "Everyone pays for themselves, payday hasn''t come yet", "explanation": "KKB = kanya-kanyang bayad (each pays their own). \"Sweldo\" = salary."}', FALSE),
  ('KKB o libre?', 2, 'textbook_vs_totoo', 'You want the bill at a restaurant. Which sounds natural?', '{"options": ["Ate, pa-bill out po.", "Ate, maaari ko bang makuha ang kuwenta?"], "answer": "Ate, pa-bill out po.", "explanation": "\"Bill out\" is what everyone says in Manila restaurants. The other one sounds translated.", "textbook": "Ate, maaari ko bang makuha ang kuwenta?", "totoo": "Ate, pa-bill out po."}', FALSE),
  ('KKB o libre?', 3, 'hidden_meaning', 'Your friend grabs the bill and says "Ako na, ako na!" What is happening?', '{"options": ["They''re offering to pay, and you should politely insist too", "They want you to pay", "They''re leaving early"], "answer": "They''re offering to pay, and you should politely insist too", "explanation": "\"Ako na\" = I''ll take care of it. A little polite fight over the bill is part of the ritual."}', FALSE),
  ('KKB o libre?', 4, 'reply_to_gc', 'Reply to the GC naturally.', '{"options": ["G ako! anong oras?", "Ako ay sasali sa inyong hapunan.", "Ano ang samgyup?"], "answer": "G ako! anong oras?", "explanation": "\"G\" = game. Asking the time keeps the plan moving.", "gc_messages": [{"from": "Jen", "text": "sino g mag samgyup mamaya? kkb ha"}]}', FALSE),
  ('Kain pa!', 1, 'hidden_meaning', 'You walk past a neighbor eating lunch and they say "Kain tayo!" What''s the usual polite response?', '{"options": ["\"Sige lang po, salamat!\" and keep walking", "Sit down and start eating", "Ask how much the food costs"], "answer": "\"Sige lang po, salamat!\" and keep walking", "explanation": "Saying \"kain tayo\" to someone passing by is a courtesy. \"Sige lang po, salamat\" is the polite decline. (At a fiesta, though, they mean it.)"}', FALSE),
  ('Kain pa!', 2, 'textbook_vs_totoo', 'Tita keeps adding food to your plate. What do you say?', '{"options": ["Busog na po ako, Tita, salamat po!", "Hindi ko na kailangan ng karagdagang pagkain."], "answer": "Busog na po ako, Tita, salamat po!", "explanation": "Say you''re full and thank her. The other line sounds cold and stiff.", "textbook": "Hindi ko na kailangan ng karagdagang pagkain.", "totoo": "Busog na po ako, Tita, salamat po!"}', FALSE),
  ('Kain pa!', 3, 'decode_text', 'Tita says "O, magpabaon ka ha, marami pang natira." What does she mean?', '{"options": ["Take some food home, there''s lots left", "Help wash the dishes", "Bring food next time"], "answer": "Take some food home, there''s lots left", "explanation": "\"Pabaon\" = food to take home. \"Natira\" = leftovers."}', FALSE),
  ('Kain pa!', 4, 'fix_the_textbook', 'Rewrite it the way people actually say it: "Ang pagkain na ito ay lubhang masarap."', '{"accepted": ["Ang sarap nito!", "Grabe, ang sarap!", "Ang sarap naman nito!", "Sobrang sarap!", "Grabe ang sarap nito!"], "reference": "Grabe, ang sarap nito!", "explanation": "\"Ang sarap!\" with \"grabe\" or \"naman\" sounds alive. \"Ay\" + \"lubhang\" is textbook.", "textbook": "Ang pagkain na ito ay lubhang masarap."}', TRUE),
  ('Order na tayo!', 1, 'decode_text', 'GC: "nag-order na ko ng milk tea, padating na daw rider". What does it say?', '{"options": ["I ordered milk tea, the rider is apparently on the way", "I''m making milk tea at home", "The milk tea shop is closed"], "answer": "I ordered milk tea, the rider is apparently on the way", "explanation": "\"Nag-order\" = ordered, \"padating\" = arriving, \"daw\" = according to the app."}', FALSE),
  ('Order na tayo!', 2, 'fill_particle', 'The app says the rider is coming. Fill in the particle.', '{"options": ["daw", "po", "naman", "ba"], "answer": "daw", "explanation": "\"daw\" marks something you heard from someone else (here, the app).", "sentence": "Padating na ___ yung rider."}', FALSE),
  ('Order na tayo!', 3, 'translate_casual', 'Text the GC: "Who has a voucher? Let''s just order."', '{"accepted": ["Sino may voucher? Order na lang tayo.", "Sino may voucher? Mag-order na lang tayo.", "sino may voucher? order na lang tayo", "Sinong may voucher? Order na lang tayo."], "reference": "Sino may voucher? Order na lang tayo.", "explanation": "\"Na lang\" = let''s just. \"Order\" works as a Tagalog verb."}', TRUE),
  ('Order na tayo!', 4, 'listen_and_choose', 'Listen. What does it mean?', '{"options": ["Kuya, just leave it at the gate, thanks!", "Kuya, please come inside the house.", "Kuya, I''ll pay at the gate later."], "answer": "Kuya, just leave it at the gate, thanks!", "explanation": "\"Sa gate na lang po\" = just at the gate. Riders are \"Kuya\".", "speak_text": "Kuya, sa gate na lang po, salamat!"}', FALSE)
) AS v(lesson_title, ord, type, prompt, content, ai_graded)
WHERE c.slug = 'kain-tayo-food-talk' AND l.title = v.lesson_title
  AND NOT EXISTS (SELECT 1 FROM exercises e WHERE e.lesson_id = l.lesson_id AND e.display_order = v.ord);

-- ===================== Office Taglish (tl-taglish) =====================
INSERT INTO courses (language_code, title, slug, description, course_type, category, level, estimated_days, cover_emoji, certificate_title, status, version)
VALUES ('tl-taglish', 'Office Taglish', 'office-taglish', 'Work chat, meetings, leaves, payday and after-work plans the way Manila offices really talk. Then handle Ma''am Joy''s team check-in.', 'mini_course', 'work', 'kapitbahay', 7, '💼', 'Certified Office Taglish Pro 💼', 'published', 1)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO units (course_id, title, situation, display_order)
SELECT c.course_id, v.title, v.situation, v.ord
FROM courses c, (VALUES
  ('Chat sa Trabaho', 'Work chat', 1),
  ('Leave, OT at Sweldo', 'Leave and payday', 2),
  ('Final chat: Ma''am Joy', 'Boss chat', 3)
) AS v(title, situation, ord)
WHERE c.slug = 'office-taglish'
  AND NOT EXISTS (SELECT 1 FROM units u WHERE u.course_id = c.course_id AND u.title = v.title);

INSERT INTO lessons (unit_id, title, intro_md, xp_reward, display_order, is_boss, boss_persona_id, boss_pass_score, boss_min_turns)
SELECT u.unit_id, v.title, v.intro, v.xp, v.ord, v.is_boss,
       CASE WHEN v.is_boss THEN (SELECT persona_id FROM personas WHERE name = 'Ma''am Joy' LIMIT 1) END, 70, 4
FROM units u JOIN courses c ON c.course_id = u.course_id, (VALUES
  ('Chat sa Trabaho', 'Noted po!', 'Office chat in Manila is Taglish with English work words: **"Noted po"**, **"Will do"**, **"Paki-send"**. **Paki-** + verb = please do it for me.', 10, 1, FALSE),
  ('Chat sa Trabaho', 'Meeting tayo', 'Meetings are where Taglish shines: **"Meeting tayo mamayang 2"**, **"Sorry, naka-mute pala ako"**, **"I-share ko lang screen ko"**.', 10, 2, FALSE),
  ('Leave, OT at Sweldo', 'Leave muna ako', 'Filing leave: **VL** (vacation leave), **SL** (sick leave), **"Mag-file ako ng leave"**. Overtime is **OT**. The broke days before payday are **petsa de peligro**.', 10, 1, FALSE),
  ('Leave, OT at Sweldo', 'After work', 'After work: **"Inuman tayo?"**, **"Una na ako!"** (I''ll go ahead), **"Ingat pauwi!"**. Goodbyes take a while.', 10, 2, FALSE),
  ('Final chat: Ma''am Joy', 'Boss: Ma''am Joy', 'Chat with Ma''am Joy for at least 4 turns. Sound natural (Tunog Tao score **70+**) to pass and get certified.', 50, 1, TRUE)
) AS v(unit_title, title, intro, xp, ord, is_boss)
WHERE c.slug = 'office-taglish' AND u.title = v.unit_title
  AND NOT EXISTS (SELECT 1 FROM lessons l WHERE l.unit_id = u.unit_id AND l.title = v.title);

INSERT INTO exercises (lesson_id, type, prompt, content, linked_entry_ids, ai_graded, display_order)
SELECT l.lesson_id, v.type, v.prompt, v.content::jsonb, '{}', v.ai_graded, v.ord
FROM lessons l JOIN units u ON u.unit_id = l.unit_id JOIN courses c ON c.course_id = u.course_id, (VALUES
  ('Noted po!', 1, 'textbook_vs_totoo', 'Your boss asks you to send the report. Natural reply?', '{"options": ["Noted po, send ko po mamaya.", "Natanggap ko po ang inyong mensahe at ipapadala ko ito mamaya."], "answer": "Noted po, send ko po mamaya.", "explanation": "\"Noted po\" is the office classic. The other sounds like a formal letter.", "textbook": "Natanggap ko po ang inyong mensahe at ipapadala ko ito mamaya.", "totoo": "Noted po, send ko po mamaya."}', FALSE),
  ('Noted po!', 2, 'fill_particle', 'Ask a teammate to send you a file.', '{"options": ["Paki", "Nag", "Na", "Ma"], "answer": "Paki", "explanation": "\"Paki-\" = please (do it for me). \"Paki-send\", \"paki-check\", \"paki-print\".", "sentence": "___-send naman ng file, salamat!"}', FALSE),
  ('Noted po!', 3, 'decode_text', 'A teammate writes: "pa-follow up lang po sa request ko kahapon, salamat po!" What do they want?', '{"options": ["A polite reminder about yesterday''s request", "To cancel their request", "To meet in the office"], "answer": "A polite reminder about yesterday''s request", "explanation": "\"Pa-follow up lang po\" is the soft, polite reminder."}', FALSE),
  ('Noted po!', 4, 'fix_the_textbook', 'Rewrite it the way people actually say it at work: "Paumanhin po sa aking huling pagtugon."', '{"accepted": ["Sorry po sa late reply!", "Pasensya na po sa late reply.", "Sorry po, late reply!", "Sorry sa late reply po."], "reference": "Sorry po sa late reply!", "explanation": "\"Sorry po sa late reply\" is the everyday office apology.", "textbook": "Paumanhin po sa aking huling pagtugon."}', TRUE),
  ('Meeting tayo', 1, 'listen_and_choose', 'Listen. What does it mean?', '{"options": ["Sorry, I was muted, I didn''t realize.", "Sorry, I need to leave the meeting.", "Sorry, my camera is off."], "answer": "Sorry, I was muted, I didn''t realize.", "explanation": "\"Pala\" = oh, I just realized. \"Naka-mute\" = on mute.", "speak_text": "Sorry po, naka-mute pala ako."}', FALSE),
  ('Meeting tayo', 2, 'decode_text', '"Moved na po yung meeting to 3pm, pa-confirm na lang po kung G kayo." What does it say?', '{"options": ["The meeting moved to 3pm; please confirm if you can make it", "The meeting is cancelled", "The meeting is at 3pm tomorrow, no need to reply"], "answer": "The meeting moved to 3pm; please confirm if you can make it", "explanation": "\"Pa-confirm\" = please confirm. \"G\" = game / available."}', FALSE),
  ('Meeting tayo', 3, 'translate_casual', 'Say it in office Taglish: "I''ll just share my screen."', '{"accepted": ["I-share ko lang screen ko.", "Share ko lang screen ko.", "I-share ko lang yung screen ko.", "Share ko lang po screen ko."], "reference": "I-share ko lang yung screen ko.", "explanation": "\"I-\" + English verb + \"ko lang\" = I''ll just do it."}', TRUE),
  ('Meeting tayo', 4, 'reply_to_gc', 'Reply to your team lead.', '{"options": ["Noted po, Ma''am!", "Opo, ako ay maghahanda ng aking mga ulat.", "Bakit po may meeting?"], "answer": "Noted po, Ma''am!", "explanation": "Short and polite is perfect. The second sounds like a school essay.", "gc_messages": [{"from": "Ma''am Joy", "text": "Team, meeting tayo 2pm ha. Pa-prepare ng updates."}]}', FALSE),
  ('Leave muna ako', 1, 'decode_text', '"Mag-SL muna ako bukas, nilalagnat ako." What does it mean?', '{"options": ["I''ll take sick leave tomorrow, I have a fever", "I''ll do overtime tomorrow", "I''m going on vacation tomorrow"], "answer": "I''ll take sick leave tomorrow, I have a fever", "explanation": "SL = sick leave. \"Nilalagnat\" = having a fever."}', FALSE),
  ('Leave muna ako', 2, 'textbook_vs_totoo', 'You need to leave early for a family emergency. Which sounds natural?', '{"options": ["Ma''am, pwede po ba akong umalis nang maaga? May emergency lang po sa bahay.", "Ginang, ako ay aalis nang maaga dahil sa isang kagipitan."], "answer": "Ma''am, pwede po ba akong umalis nang maaga? May emergency lang po sa bahay.", "explanation": "\"Pwede po ba\" asks politely. \"Ginang\" and \"kagipitan\" sound like a news report.", "textbook": "Ginang, ako ay aalis nang maaga dahil sa isang kagipitan.", "totoo": "Ma''am, pwede po ba akong umalis nang maaga? May emergency lang po sa bahay."}', FALSE),
  ('Leave muna ako', 3, 'hidden_meaning', 'Your officemate sighs: "Petsa de peligro na naman." What do they mean?', '{"options": ["Money is tight because payday is still days away", "There''s a deadline today", "There''s a typhoon coming"], "answer": "Money is tight because payday is still days away", "explanation": "Literally \"date of danger\": the broke days before sweldo."}', FALSE),
  ('Leave muna ako', 4, 'fill_particle', 'Celebrate: payday is finally tomorrow.', '{"options": ["na", "pa", "po", "lang"], "answer": "na", "explanation": "\"na\" = already/finally. (\"Sweldo pa bukas\" would mean payday isn''t until tomorrow.)", "sentence": "Sweldo ___ bukas!"}', FALSE),
  ('After work', 1, 'reply_to_gc', 'Reply to the GC.', '{"options": ["G! pero saglit lang ako ha, may pasok pa bukas", "Hindi ako umiinom ng alak sa gabi ng Huwebes.", "Ano ang inuman?"], "answer": "G! pero saglit lang ako ha, may pasok pa bukas", "explanation": "\"G\" + a soft limit (\"saglit lang ako\") is very natural.", "gc_messages": [{"from": "Paolo", "text": "inuman tayo mamaya? sweldo naman eh"}]}', FALSE),
  ('After work', 2, 'textbook_vs_totoo', 'You''re leaving the office. What do you say?', '{"options": ["Una na ako, guys! Ingat kayo!", "Ako ay mauuna nang umuwi. Mag-ingat kayong lahat."], "answer": "Una na ako, guys! Ingat kayo!", "explanation": "\"Una na ako\" = I''ll go ahead. The \"ay\" version sounds like a speech.", "textbook": "Ako ay mauuna nang umuwi. Mag-ingat kayong lahat.", "totoo": "Una na ako, guys! Ingat kayo!"}', FALSE),
  ('After work', 3, 'fix_the_textbook', 'Rewrite it naturally: "Mag-ingat ka sa iyong pag-uwi."', '{"accepted": ["Ingat sa pag-uwi!", "Ingat pauwi!", "Ingat ka pauwi!", "Ingat ka sa pag-uwi!", "Ingat!"], "reference": "Ingat pauwi!", "explanation": "Drop the \"mag-\" and \"iyong\": \"Ingat pauwi!\" is what friends say.", "textbook": "Mag-ingat ka sa iyong pag-uwi."}', TRUE),
  ('After work', 4, 'decode_text', '"otw na q, traffic sa edsa grabe" What does it say?', '{"options": ["I''m on my way, traffic on EDSA is crazy", "I''m stuck at the office", "EDSA is clear today"], "answer": "I''m on my way, traffic on EDSA is crazy", "explanation": "otw = on the way, q = ako, grabe = extreme."}', FALSE)
) AS v(lesson_title, ord, type, prompt, content, ai_graded)
WHERE c.slug = 'office-taglish' AND l.title = v.lesson_title
  AND NOT EXISTS (SELECT 1 FROM exercises e WHERE e.lesson_id = l.lesson_id AND e.display_order = v.ord);

-- ===================== Jowa Talk (tl-taglish) =====================
INSERT INTO courses (language_code, title, slug, description, course_type, category, level, estimated_days, cover_emoji, certificate_title, status, version)
VALUES ('tl-taglish', 'Jowa Talk', 'jowa-talk', 'Crushes, kilig, seen-zones, tampo and meeting the parents. Then survive Tita Baby''s questions about your love life.', 'mini_course', 'relationships', 'barkada', 7, '💘', 'Certified Hopeless Romantic 💘', 'published', 1)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO units (course_id, title, situation, display_order)
SELECT c.course_id, v.title, v.situation, v.ord
FROM courses c, (VALUES
  ('Kilig', 'Dating', 1),
  ('Tampo at Bati', 'Making up', 2),
  ('Final chat: Tita Baby', 'Boss chat', 3)
) AS v(title, situation, ord)
WHERE c.slug = 'jowa-talk'
  AND NOT EXISTS (SELECT 1 FROM units u WHERE u.course_id = c.course_id AND u.title = v.title);

INSERT INTO lessons (unit_id, title, intro_md, xp_reward, display_order, is_boss, boss_persona_id, boss_pass_score, boss_min_turns)
SELECT u.unit_id, v.title, v.intro, v.xp, v.ord, v.is_boss,
       CASE WHEN v.is_boss THEN (SELECT persona_id FROM personas WHERE name = 'Tita Baby' LIMIT 1) END, 70, 4
FROM units u JOIN courses c ON c.course_id = u.course_id, (VALUES
  ('Kilig', 'May crush ako', '**Crush**, **kilig** (the giddy butterflies feeling), **jowa** (partner) and **ligaw** (courting).', 10, 1, FALSE),
  ('Kilig', 'Seen lang?', 'Texting drama: **seen-zone** (na-seen lang), **ghost**, and **"Ingat ka"** as a love language.', 10, 2, FALSE),
  ('Tampo at Bati', 'Nagtatampo ka ba?', '**Tampo** is a quiet sulk that wants to be noticed. Fix it with **"Sorry na"** and **"Bati na tayo?"** (are we okay now?). **Suyuin** = to sweet-talk someone out of tampo.', 10, 1, FALSE),
  ('Tampo at Bati', 'Meet the parents', 'Meeting your jowa''s family: **mano po** to elders, call them **Tita/Tito**, eat what''s served and praise the food.', 10, 2, FALSE),
  ('Final chat: Tita Baby', 'Boss: Tita Baby', 'Chat with Tita Baby for at least 4 turns. Sound natural (Tunog Tao score **70+**) to pass and get certified.', 50, 1, TRUE)
) AS v(unit_title, title, intro, xp, ord, is_boss)
WHERE c.slug = 'jowa-talk' AND u.title = v.unit_title
  AND NOT EXISTS (SELECT 1 FROM lessons l WHERE l.unit_id = u.unit_id AND l.title = v.title);

INSERT INTO exercises (lesson_id, type, prompt, content, linked_entry_ids, ai_graded, display_order)
SELECT l.lesson_id, v.type, v.prompt, v.content::jsonb, '{}', v.ai_graded, v.ord
FROM lessons l JOIN units u ON u.unit_id = l.unit_id JOIN courses c ON c.course_id = u.course_id, (VALUES
  ('May crush ako', 1, 'decode_text', '"kinikilig ako HAHAHA nag-reply siya" What does it mean?', '{"options": ["I''m giddy, they replied!", "I''m angry, they replied late", "I''m sad, they didn''t reply"], "answer": "I''m giddy, they replied!", "explanation": "\"Kinikilig\" = feeling kilig. \"Nag-reply\" = replied."}', FALSE),
  ('May crush ako', 2, 'hidden_meaning', 'Your friend asks about you and the person you''re dating: "Ano kayo?" What are they asking?', '{"options": ["What''s your relationship status?", "What are you two doing right now?", "What are your names?"], "answer": "What''s your relationship status?", "explanation": "\"Ano kayo?\" = what are you two? Are you official yet?"}', FALSE),
  ('May crush ako', 3, 'fill_particle', 'Your friend posts photos with their jowa. You wish you had that too.', '{"options": ["all", "po", "daw", "lang"], "answer": "all", "explanation": "\"Sana all\" = I wish everyone (me) had that. Half joke, half envy.", "sentence": "Sana ___!"}', FALSE),
  ('May crush ako', 4, 'textbook_vs_totoo', 'Text your partner that you miss them.', '{"options": ["Miss na kita.", "Ako ay nangungulila sa iyo."], "answer": "Miss na kita.", "explanation": "\"Miss na kita\" is what everyone texts. \"Nangungulila\" belongs in a poem.", "textbook": "Ako ay nangungulila sa iyo.", "totoo": "Miss na kita."}', FALSE),
  ('Seen lang?', 1, 'decode_text', '"na-seen lang ako ng 3 hours 😭" What happened?', '{"options": ["They read my message 3 hours ago and didn''t reply", "They replied after 3 hours", "I didn''t see their message for 3 hours"], "answer": "They read my message 3 hours ago and didn''t reply", "explanation": "\"Na-seen lang\" = left on read."}', FALSE),
  ('Seen lang?', 2, 'translate_casual', 'Text your jowa: "Text me when you get home."', '{"accepted": ["Text mo ko pag nakauwi ka na.", "Text ka pag nakauwi ka na.", "Text mo ako pag nakauwi ka na.", "Chat mo ko pag nakauwi ka na."], "reference": "Text mo ko pag nakauwi ka na ha.", "explanation": "\"Pag nakauwi ka na\" = once you''re home. Add \"ha\" to make it sweet."}', TRUE),
  ('Seen lang?', 3, 'pick_the_laugh', 'Your crush sends a mildly funny joke. You want to show you''re into it.', '{"options": ["HAHAHAHA", "haha", "k"], "answer": "HAHAHAHA", "explanation": "A lone \"haha\" can read as cold, and \"k\" is brutal. Caps laughter shows you''re engaged."}', FALSE),
  ('Seen lang?', 4, 'hidden_meaning', 'You forgot your monthsary. Your jowa says "Wala, okay lang." What''s going on?', '{"options": ["They''re hurt (nagtatampo); apologize and make it up", "They really don''t care", "They''re just busy"], "answer": "They''re hurt (nagtatampo); apologize and make it up", "explanation": "A flat \"okay lang\" usually means tampo. Time to suyo."}', FALSE),
  ('Nagtatampo ka ba?', 1, 'textbook_vs_totoo', 'You want to make up after a fight.', '{"options": ["Sorry na, bati na tayo?", "Ipagpaumanhin mo ang aking pagkakamali. Magkasundo na ba tayo?"], "answer": "Sorry na, bati na tayo?", "explanation": "\"Bati na tayo?\" is the classic make-up line.", "textbook": "Ipagpaumanhin mo ang aking pagkakamali. Magkasundo na ba tayo?", "totoo": "Sorry na, bati na tayo?"}', FALSE),
  ('Nagtatampo ka ba?', 2, 'decode_text', 'Your jowa says "wag mo na ako suyuin". What does it mean?', '{"options": ["Don''t try to sweet-talk me out of it", "Don''t wake me up", "Don''t call me later"], "answer": "Don''t try to sweet-talk me out of it", "explanation": "\"Suyuin\" = to coax someone out of tampo. (Saying this often means: please do.)"}', FALSE),
  ('Nagtatampo ka ba?', 3, 'fix_the_textbook', 'Rewrite it the way you''d actually say it to your jowa: "Ako ay labis na nagsisisi sa aking ginawa."', '{"accepted": ["Sorry na talaga.", "Sorry na, love.", "Sorry na talaga, di ko na uulitin.", "Sorry talaga."], "reference": "Sorry na talaga, di ko na uulitin.", "explanation": "\"Sorry na talaga\" + a promise (\"di ko na uulitin\") is how people really apologize.", "textbook": "Ako ay labis na nagsisisi sa aking ginawa."}', TRUE),
  ('Nagtatampo ka ba?', 4, 'fill_particle', 'Make your apology sound pleading and sweet.', '{"options": ["na", "daw", "pala", "ba"], "answer": "na", "explanation": "\"Sorry na\" = please, I''m sorry now. It softens and pleads.", "sentence": "Sorry ___, love."}', FALSE),
  ('Meet the parents', 1, 'textbook_vs_totoo', 'Greet your jowa''s mom for the first time.', '{"options": ["Hello po, Tita! Mano po.", "Magandang gabi, Ginang. Ikinagagalak kong makilala ka."], "answer": "Hello po, Tita! Mano po.", "explanation": "\"Tita\" + \"mano po\" is warm and respectful. \"Ginang\" feels like a job interview.", "textbook": "Magandang gabi, Ginang. Ikinagagalak kong makilala ka.", "totoo": "Hello po, Tita! Mano po."}', FALSE),
  ('Meet the parents', 2, 'hidden_meaning', 'Tita asks "Ano''ng balak mo sa anak ko?" What is she really asking?', '{"options": ["What are your serious intentions with her child?", "What are your weekend plans?", "What will you cook tonight?"], "answer": "What are your serious intentions with her child?", "explanation": "\"Balak\" = plan. Here it means: are you serious?"}', FALSE),
  ('Meet the parents', 3, 'translate_casual', 'Tell Tita: "The food is so good, Tita!"', '{"accepted": ["Ang sarap po ng food, Tita!", "Ang sarap po, Tita!", "Ang sarap po ng luto niyo, Tita!", "Grabe, ang sarap po, Tita!"], "reference": "Ang sarap po ng luto niyo, Tita!", "explanation": "Praise \"luto niyo\" (your cooking) and keep the po."}', TRUE),
  ('Meet the parents', 4, 'listen_and_choose', 'Listen. What does it mean?', '{"options": ["Take care going home, text me when you get there.", "Stay for dinner, we''ll take you home.", "Don''t go home yet, it''s raining."], "answer": "Take care going home, text me when you get there.", "explanation": "\"Nakarating\" = arrived. Every Filipino goodbye ends with this.", "speak_text": "Ingat kayo sa pag-uwi ha, text mo ako pag nakarating na kayo."}', FALSE)
) AS v(lesson_title, ord, type, prompt, content, ai_graded)
WHERE c.slug = 'jowa-talk' AND l.title = v.lesson_title
  AND NOT EXISTS (SELECT 1 FROM exercises e WHERE e.lesson_id = l.lesson_id AND e.display_order = v.ord);

-- ===================== Bisaya Basics: Hello Cebu (ceb) =====================
INSERT INTO courses (language_code, title, slug, description, course_type, category, level, estimated_days, cover_emoji, certificate_title, status, version)
VALUES ('ceb', 'Bisaya Basics: Hello Cebu', 'bisaya-basics-cebu', 'Greetings, polite words, jeepneys and directions in Cebu. Then buy fruit from Manang Inday at Carbon Market.', 'mini_course', 'survival', 'turista', 5, '🌴', 'Certified Bisdak Starter 🌴', 'published', 1)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO units (course_id, title, situation, display_order)
SELECT c.course_id, v.title, v.situation, v.ord
FROM courses c, (VALUES
  ('Pangumusta', 'Greetings', 1),
  ('Biyahe', 'Getting around', 2),
  ('Final chat: Bisaya Vendor', 'Boss chat', 3)
) AS v(title, situation, ord)
WHERE c.slug = 'bisaya-basics-cebu'
  AND NOT EXISTS (SELECT 1 FROM units u WHERE u.course_id = c.course_id AND u.title = v.title);

INSERT INTO lessons (unit_id, title, intro_md, xp_reward, display_order, is_boss, boss_persona_id, boss_pass_score, boss_min_turns)
SELECT u.unit_id, v.title, v.intro, v.xp, v.ord, v.is_boss,
       CASE WHEN v.is_boss THEN (SELECT persona_id FROM personas WHERE name = 'Bisaya Vendor' LIMIT 1) END, 70, 4
FROM units u JOIN courses c ON c.course_id = u.course_id, (VALUES
  ('Pangumusta', 'Maayong buntag!', '**Maayong buntag** (good morning), **maayong hapon** (afternoon), **maayong gabii** (evening). **Kumusta ka?** → **Maayo man, ikaw?**', 10, 1, FALSE),
  ('Pangumusta', 'Salamat kaayo', 'Polite basics: **salamat** (thanks), **walay sapayan** (you''re welcome), **palihug** (please), **pasayloa ko** (sorry). **Kaayo** = very.', 10, 2, FALSE),
  ('Biyahe', 'Lugar lang!', 'On a Cebu jeepney, say **"Lugar lang!"** to stop (not "Para po"). The fare is **plete**. **Habal-habal** = motorcycle taxi. Men are often called **bai**.', 10, 1, FALSE),
  ('Biyahe', 'Asa ang...?', 'Asking directions: **Asa ang...?** (where is), **tuo** (right), **wala** (left), **diretso** (straight). Careful: **wala** also means none!', 10, 2, FALSE),
  ('Final chat: Bisaya Vendor', 'Boss: Manang Inday', 'Chat with Manang Inday for at least 4 turns. Sound natural (Tunog Tao score **70+**) to pass and get certified.', 50, 1, TRUE)
) AS v(unit_title, title, intro, xp, ord, is_boss)
WHERE c.slug = 'bisaya-basics-cebu' AND u.title = v.unit_title
  AND NOT EXISTS (SELECT 1 FROM lessons l WHERE l.unit_id = u.unit_id AND l.title = v.title);

INSERT INTO exercises (lesson_id, type, prompt, content, linked_entry_ids, ai_graded, display_order)
SELECT l.lesson_id, v.type, v.prompt, v.content::jsonb, '{}', v.ai_graded, v.ord
FROM lessons l JOIN units u ON u.unit_id = l.unit_id JOIN courses c ON c.course_id = u.course_id, (VALUES
  ('Maayong buntag!', 1, 'reply_to_gc', 'Manang Inday greets you. Reply in Bisaya.', '{"options": ["Maayo man, salamat! Ikaw?", "Mabuti naman po, salamat.", "I''m fine."], "answer": "Maayo man, salamat! Ikaw?", "explanation": "\"Maayo man\" = I''m fine. \"Mabuti naman po\" is Tagalog.", "gc_messages": [{"from": "Manang Inday", "text": "Kumusta ka, Day?"}]}', FALSE),
  ('Maayong buntag!', 2, 'fill_particle', 'It''s 8 in the morning. Greet your neighbor.', '{"options": ["buntag", "hapon", "gabii", "udto"], "answer": "buntag", "explanation": "buntag = morning, udto = noon, hapon = afternoon, gabii = evening.", "sentence": "Maayong ___!"}', FALSE),
  ('Maayong buntag!', 3, 'decode_text', 'A jeepney seatmate asks "Taga asa ka?" What do they want to know?', '{"options": ["Where are you from?", "Where are you going?", "What''s your name?"], "answer": "Where are you from?", "explanation": "\"Taga\" = from, \"asa\" = where. Answer \"Taga-Manila ko.\""}', FALSE),
  ('Maayong buntag!', 4, 'translate_casual', 'Introduce yourself in Bisaya: "I''m Ana. I''m from Manila."', '{"accepted": ["Ako si Ana. Taga-Manila ko.", "Ana akong ngalan. Taga-Manila ko.", "Ana ang akong ngalan. Taga-Manila ko.", "Ako si Ana, taga-Manila ko."], "reference": "Ako si Ana. Taga-Manila ko.", "explanation": "\"Taga-Manila ko\" = I''m from Manila. \"Ko\" = I."}', TRUE),
  ('Salamat kaayo', 1, 'textbook_vs_totoo', 'Ask a stranger where the restroom is. Which is Bisaya?', '{"options": ["Palihug, asa ang CR?", "Pakiusap, nasaan ang CR?"], "answer": "Palihug, asa ang CR?", "explanation": "\"Palihug\" = please, \"asa\" = where. \"Pakiusap\" and \"nasaan\" are Tagalog.", "textbook": "Pakiusap, nasaan ang CR?", "totoo": "Palihug, asa ang CR?"}', FALSE),
  ('Salamat kaayo', 2, 'decode_text', 'You thank a vendor and she says "Walay sapayan!" What does it mean?', '{"options": ["You''re welcome!", "It''s broken!", "Nothing is for sale!"], "answer": "You''re welcome!", "explanation": "\"Walay sapayan\" = no problem / you''re welcome."}', FALSE),
  ('Salamat kaayo', 3, 'fill_particle', 'Apologize: you didn''t know.', '{"options": ["Pasayloa", "Salamat", "Palihug", "Sige"], "answer": "Pasayloa", "explanation": "\"Pasayloa ko\" = forgive me / sorry. \"Wala ko kabalo\" = I didn''t know.", "sentence": "___ ko, wala ko kabalo."}', FALSE),
  ('Salamat kaayo', 4, 'hidden_meaning', 'You ask how far the beach is. A local waves and says "Duol ra!" What should you expect?', '{"options": ["\"Just near\", but it could still be a long walk", "It''s right behind you", "It''s closed today"], "answer": "\"Just near\", but it could still be a long walk", "explanation": "\"Duol\" = near, \"ra\" = just. Local \"near\" is relative. Ask \"Lakaw ra ba?\" (walkable?)."}', FALSE),
  ('Lugar lang!', 1, 'textbook_vs_totoo', 'You''re on a Cebu jeepney and want to get off. What do locals say?', '{"options": ["Lugar lang!", "Para po!"], "answer": "Lugar lang!", "explanation": "\"Para\" is understood, but Cebuanos say \"Lugar lang!\" to stop.", "textbook": "Para po!", "totoo": "Lugar lang!"}', FALSE),
  ('Lugar lang!', 2, 'decode_text', '"Pila ang plete padulong Colon?" What is being asked?', '{"options": ["How much is the fare to Colon?", "Is this jeep going to Colon?", "How far is Colon?"], "answer": "How much is the fare to Colon?", "explanation": "\"Pila\" = how much, \"plete\" = fare, \"padulong\" = going to."}', FALSE),
  ('Lugar lang!', 3, 'listen_and_choose', 'Listen. What does it mean?', '{"options": ["Where is this headed?", "Where did you come from?", "Where should I get off?"], "answer": "Where is this headed?", "explanation": "Ask this before you ride: \"Asa ni padulong?\"", "speak_text": "Asa ni padulong?"}', FALSE),
  ('Lugar lang!', 4, 'reply_to_gc', 'The habal-habal driver asks where you''re going. Reply in Bisaya.', '{"options": ["Sa Ayala lang, Bai. Pila?", "Sa Ayala po, magkano po?", "To Ayala, please. How much?"], "answer": "Sa Ayala lang, Bai. Pila?", "explanation": "Short and Bisaya: \"Pila?\" asks the price. \"Magkano\" is Tagalog.", "gc_messages": [{"from": "Driver", "text": "Asa ka, Day?"}]}', FALSE),
  ('Asa ang...?', 1, 'decode_text', '"Diretso lang dayon tuo sa simbahan." What are the directions?', '{"options": ["Go straight, then turn right at the church", "Turn left at the church, then go straight", "The church is closed today"], "answer": "Go straight, then turn right at the church", "explanation": "\"Dayon\" = then, \"tuo\" = right, \"simbahan\" = church."}', FALSE),
  ('Asa ang...?', 2, 'fill_particle', 'Tell your friend to turn left at the 7-Eleven.', '{"options": ["wala", "tuo", "diretso", "layo"], "answer": "wala", "explanation": "\"wala\" = left (and also \"none\"). \"tuo\" = right.", "sentence": "Liko sa ___ sa may 7-Eleven."}', FALSE),
  ('Asa ang...?', 3, 'translate_casual', 'Ask in Bisaya: "Where is the market? Is it far?"', '{"accepted": ["Asa ang merkado? Layo ba?", "Asa man ang merkado? Layo ba?", "Asa ang market? Layo ba?", "Asa man ang market? Layo ba?"], "reference": "Asa man ang merkado? Layo ba?", "explanation": "\"Asa man\" = where (softened). \"Layo\" = far."}', TRUE),
  ('Asa ang...?', 4, 'hidden_meaning', 'You ask for directions and hear "Ambot lang, Day, wala ko kabalo." What does it mean?', '{"options": ["I''m not sure, I don''t know", "It''s on the left", "Follow me"], "answer": "I''m not sure, I don''t know", "explanation": "\"Ambot\" = I don''t know, \"wala ko kabalo\" = I have no idea."}', FALSE)
) AS v(lesson_title, ord, type, prompt, content, ai_graded)
WHERE c.slug = 'bisaya-basics-cebu' AND l.title = v.lesson_title
  AND NOT EXISTS (SELECT 1 FROM exercises e WHERE e.lesson_id = l.lesson_id AND e.display_order = v.ord);

-- ===================== Davao Barkada (ceb) =====================
INSERT INTO courses (language_code, title, slug, description, course_type, category, level, estimated_days, cover_emoji, certificate_title, status, version)
VALUES ('ceb', 'Davao Barkada', 'davao-barkada', 'Chat like a Davao local: bai, lagi, chada, plans, hugot and everyday reactions. Then plan a Samal trip with Dodong.', 'mini_course', 'modern', 'balikbayan', 5, '🛵', 'Certified Barkada sa Davao 🛵', 'published', 1)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO units (course_id, title, situation, display_order)
SELECT c.course_id, v.title, v.situation, v.ord
FROM courses c, (VALUES
  ('Chat sa Barkada', 'Barkada chat', 1),
  ('Hugot', 'Feelings', 2),
  ('Final chat: Dodong', 'Boss chat', 3)
) AS v(title, situation, ord)
WHERE c.slug = 'davao-barkada'
  AND NOT EXISTS (SELECT 1 FROM units u WHERE u.course_id = c.course_id AND u.title = v.title);

INSERT INTO lessons (unit_id, title, intro_md, xp_reward, display_order, is_boss, boss_persona_id, boss_pass_score, boss_min_turns)
SELECT u.unit_id, v.title, v.intro, v.xp, v.ord, v.is_boss,
       CASE WHEN v.is_boss THEN (SELECT persona_id FROM personas WHERE name = 'Dodong' LIMIT 1) END, 70, 4
FROM units u JOIN courses c ON c.course_id = u.course_id, (VALUES
  ('Chat sa Barkada', 'Uy, bai!', 'Friends call each other **bai** (guys) or **day** (girls). **Lagi!** = of course / totally. **Chada** = awesome. **Lami** = delicious or fun.', 10, 1, FALSE),
  ('Chat sa Barkada', 'Asa ta?', 'Making plans: **"Asa ta?"** (where are we going?), **"Adto ta!"** (let''s go!), **"G ka?"**, and the classic excuse **"Wa koy kwarta"** (I have no money).', 10, 2, FALSE),
  ('Hugot', 'Mingaw ko nimo', 'Feelings in Bisaya: **mingaw ko nimo** (I miss you), **uyab** (boyfriend/girlfriend), **amping** (take care), and **"Love tika"** is the casual I love you.', 10, 1, FALSE),
  ('Hugot', 'Kapoy na', 'Everyday reactions: **kapoy** (tired), **gutom** (hungry), **init kaayo** (so hot), **hala!** (oh no!), **sus!** (oh come on!), **jud** (really).', 10, 2, FALSE),
  ('Final chat: Dodong', 'Boss: Dodong', 'Chat with Dodong for at least 4 turns. Sound natural (Tunog Tao score **70+**) to pass and get certified.', 50, 1, TRUE)
) AS v(unit_title, title, intro, xp, ord, is_boss)
WHERE c.slug = 'davao-barkada' AND u.title = v.unit_title
  AND NOT EXISTS (SELECT 1 FROM lessons l WHERE l.unit_id = u.unit_id AND l.title = v.title);

INSERT INTO exercises (lesson_id, type, prompt, content, linked_entry_ids, ai_graded, display_order)
SELECT l.lesson_id, v.type, v.prompt, v.content::jsonb, '{}', v.ai_graded, v.ord
FROM lessons l JOIN units u ON u.unit_id = l.unit_id JOIN courses c ON c.course_id = u.course_id, (VALUES
  ('Uy, bai!', 1, 'decode_text', '"lami kaau ang lechon bai!" What does it say?', '{"options": ["The lechon is really delicious, bro!", "The lechon is too expensive, bro!", "Let''s buy lechon later, bro!"], "answer": "The lechon is really delicious, bro!", "explanation": "\"Lami\" = delicious, \"kaau\" = kaayo (very)."}', FALSE),
  ('Uy, bai!', 2, 'fill_particle', 'React to an awesome plan.', '{"options": ["kaayo", "lang", "pa", "sab"], "answer": "kaayo", "explanation": "\"Chada kaayo!\" = so awesome!", "sentence": "Chada ___!"}', FALSE),
  ('Uy, bai!', 3, 'hidden_meaning', 'You say the mango shake here is the best, and your friend replies "Lagi!" What do they mean?', '{"options": ["Of course! / Totally agree!", "Later!", "That''s a lie!"], "answer": "Of course! / Totally agree!", "explanation": "\"Lagi\" = of course, exactly."}', FALSE),
  ('Uy, bai!', 4, 'decode_text', 'Your friend texts "asa na ka? d2 nko". What does it say?', '{"options": ["Where are you? I''m already here", "Where are you going? I''m leaving", "Are you home? I''m sleeping"], "answer": "Where are you? I''m already here", "explanation": "\"d2\" = diri (here), \"nko\" = na ko (I''m already)."}', FALSE),
  ('Asa ta?', 1, 'reply_to_gc', 'Reply to Dodong in Bisaya.', '{"options": ["G ko bai! unsang orasa?", "Oo, sasama ako mamayang gabi.", "Ano ang samgyup?"], "answer": "G ko bai! unsang orasa?", "explanation": "\"Unsang orasa?\" = what time? The second reply is Tagalog.", "gc_messages": [{"from": "Dodong", "text": "bai, kaon ta samgyup karong gabii? g ka?"}]}', FALSE),
  ('Asa ta?', 2, 'decode_text', '"wa koy kwarta bai, sunod na lang" What does it say?', '{"options": ["I have no money, bro, next time", "I already paid, bro", "I''ll bring money next time, wait for me"], "answer": "I have no money, bro, next time", "explanation": "\"Wa koy kwarta\" = I have no money, \"sunod\" = next."}', FALSE),
  ('Asa ta?', 3, 'translate_casual', 'Text the GC in Bisaya: "Let''s go to the beach tomorrow!"', '{"accepted": ["Adto ta sa beach ugma!", "Beach ta ugma!", "Adto ta beach ugma!", "Adto ta sa baybayon ugma!"], "reference": "Adto ta sa beach ugma!", "explanation": "\"Adto ta\" = let''s go, \"ugma\" = tomorrow."}', TRUE),
  ('Asa ta?', 4, 'hidden_meaning', 'You ask if your friend can come and they reply "Tan-awon nato." What does it usually mean?', '{"options": ["\"We''ll see\", probably not", "Yes, definitely", "They''re watching a movie"], "answer": "\"We''ll see\", probably not", "explanation": "Literally \"let''s see\". Often a soft no."}', FALSE),
  ('Mingaw ko nimo', 1, 'decode_text', 'Your tita asks "Naa na kay uyab?" What is she asking?', '{"options": ["Do you have a boyfriend/girlfriend now?", "Are you hungry yet?", "Did you get the job?"], "answer": "Do you have a boyfriend/girlfriend now?", "explanation": "\"Uyab\" = boyfriend/girlfriend. \"Naa na kay...\" = do you have... yet?"}', FALSE),
  ('Mingaw ko nimo', 2, 'fill_particle', 'Text your partner that you miss them.', '{"options": ["nimo", "nako", "nila", "niya"], "answer": "nimo", "explanation": "\"Nimo\" = you. \"Mingaw na ko nimo\" = I miss you already.", "sentence": "Mingaw na ko ___."}', FALSE),
  ('Mingaw ko nimo', 3, 'hidden_meaning', 'After an argument your friend says "Ayaw ko''g storyaha." What do they mean?', '{"options": ["Don''t talk to me (they''re upset)", "Tell me a story", "Let''s talk later at the mall"], "answer": "Don''t talk to me (they''re upset)", "explanation": "\"Ayaw ko''g storyaha\" = don''t talk to me. Give them a moment, then say sorry."}', FALSE),
  ('Mingaw ko nimo', 4, 'translate_casual', 'Say goodbye sweetly in Bisaya: "I love you, take care!"', '{"accepted": ["Love tika, amping!", "Love tika. Amping!", "Gihigugma tika, amping!", "Love tika, amping ha!"], "reference": "Love tika, amping!", "explanation": "\"Love tika\" is casual, \"gihigugma tika\" is deeper. \"Amping\" = take care."}', TRUE),
  ('Kapoy na', 1, 'decode_text', '"kapoy kaau ko, tulog na ko" What does it say?', '{"options": ["I''m so tired, I''m going to sleep", "I''m so hungry, I''m going to eat", "I''m so bored, let''s go out"], "answer": "I''m so tired, I''m going to sleep", "explanation": "\"Kapoy\" = tired, \"tulog\" = sleep."}', FALSE),
  ('Kapoy na', 2, 'listen_and_choose', 'Listen. What does it mean?', '{"options": ["It''s so hot today!", "It''s raining hard today!", "It''s so cold tonight!"], "answer": "It''s so hot today!", "explanation": "\"Init\" = hot, \"karon\" = now / today.", "speak_text": "Init kaayo karon, uy!"}', FALSE),
  ('Kapoy na', 3, 'fill_particle', 'You can''t find your phone.', '{"options": ["Hala", "Lagi", "Sige", "Amping"], "answer": "Hala", "explanation": "\"Hala!\" = oh no! \"Nawala\" = lost.", "sentence": "___! Nawala akong cellphone!"}', FALSE),
  ('Kapoy na', 4, 'reply_to_gc', 'Your friend is late again. Tease them in Bisaya.', '{"options": ["Sus! ikaw jud oy HAHAHA", "Kawawa ka naman, sana hindi ka na ma-late.", "Ok."], "answer": "Sus! ikaw jud oy HAHAHA", "explanation": "\"Ikaw jud\" = typical you. Teasing is affection. The second reply is Tagalog, and \"Ok.\" is cold.", "gc_messages": [{"from": "Mae", "text": "day, na-late na sab ko sa klase 😭"}]}', FALSE)
) AS v(lesson_title, ord, type, prompt, content, ai_graded)
WHERE c.slug = 'davao-barkada' AND l.title = v.lesson_title
  AND NOT EXISTS (SELECT 1 FROM exercises e WHERE e.lesson_id = l.lesson_id AND e.display_order = v.ord);

-- ===================== Pamilya: Bisaya at Home (ceb) =====================
INSERT INTO courses (language_code, title, slug, description, course_type, category, level, estimated_days, cover_emoji, certificate_title, status, version)
VALUES ('ceb', 'Pamilya: Bisaya at Home', 'bisaya-pamilya', 'Family words, greeting elders, Sunday lunch and goodbyes in a Cebuano home. Then visit Lola Pacing.', 'mini_course', 'relationships', 'kapitbahay', 5, '🏡', 'Certified Apo ni Lola 🏡', 'published', 1)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO units (course_id, title, situation, display_order)
SELECT c.course_id, v.title, v.situation, v.ord
FROM courses c, (VALUES
  ('Ang Pamilya', 'Family', 1),
  ('Kaon Ta!', 'Mealtime', 2),
  ('Final chat: Lola Pacing', 'Boss chat', 3)
) AS v(title, situation, ord)
WHERE c.slug = 'bisaya-pamilya'
  AND NOT EXISTS (SELECT 1 FROM units u WHERE u.course_id = c.course_id AND u.title = v.title);

INSERT INTO lessons (unit_id, title, intro_md, xp_reward, display_order, is_boss, boss_persona_id, boss_pass_score, boss_min_turns)
SELECT u.unit_id, v.title, v.intro, v.xp, v.ord, v.is_boss,
       CASE WHEN v.is_boss THEN (SELECT persona_id FROM personas WHERE name = 'Lola Pacing' LIMIT 1) END, 70, 4
FROM units u JOIN courses c ON c.course_id = u.course_id, (VALUES
  ('Ang Pamilya', 'Akong pamilya', 'Family words: **igsoon** (sibling), **manghod** (younger sibling), **magulang** (older sibling; in Tagalog it means parent!), **ig-agaw** (cousin), **apo** (grandchild).', 10, 1, FALSE),
  ('Ang Pamilya', 'Maayong buntag, Lola', 'Respect in Bisaya comes from titles and tone, not "po": **Lola**, **Lolo**, **Nang** (older woman), **Nong** (older man). Elders call you **''Do** (Dodong) or **''Day** (Inday).', 10, 2, FALSE),
  ('Kaon Ta!', 'Unsa''y sud-an?', '**Sud-an** = the dish you eat with rice (Tagalog "ulam"). **Kan-on** = cooked rice. **Puso** is rice cooked in woven coconut leaves. **Lami!** = delicious.', 10, 1, FALSE),
  ('Kaon Ta!', 'Amping!', 'Leaving: **"Amping!"** (take care), **"Mauna na ko"** (I''ll go ahead), **"Balik ha!"** (come back, okay?). Expect a bag of **pasalubong** to take home.', 10, 2, FALSE),
  ('Final chat: Lola Pacing', 'Boss: Lola Pacing', 'Chat with Lola Pacing for at least 4 turns. Sound natural (Tunog Tao score **70+**) to pass and get certified.', 50, 1, TRUE)
) AS v(unit_title, title, intro, xp, ord, is_boss)
WHERE c.slug = 'bisaya-pamilya' AND u.title = v.unit_title
  AND NOT EXISTS (SELECT 1 FROM lessons l WHERE l.unit_id = u.unit_id AND l.title = v.title);

INSERT INTO exercises (lesson_id, type, prompt, content, linked_entry_ids, ai_graded, display_order)
SELECT l.lesson_id, v.type, v.prompt, v.content::jsonb, '{}', v.ai_graded, v.ord
FROM lessons l JOIN units u ON u.unit_id = l.unit_id JOIN courses c ON c.course_id = u.course_id, (VALUES
  ('Akong pamilya', 1, 'decode_text', '"Kini akong manghod." What does it mean?', '{"options": ["This is my younger sibling.", "This is my older sibling.", "This is my parent."], "answer": "This is my younger sibling.", "explanation": "\"Manghod\" = younger sibling. \"Kini\" = this."}', FALSE),
  ('Akong pamilya', 2, 'hidden_meaning', 'A Cebuano says "Akong magulang si Joy." Who is Joy?', '{"options": ["Their older sibling", "Their parent", "Their cousin"], "answer": "Their older sibling", "explanation": "False friend! In Bisaya \"magulang\" = older sibling. Parents are \"ginikanan\"."}', FALSE),
  ('Akong pamilya', 3, 'fill_particle', 'Introduce your cousin.', '{"options": ["ig-agaw", "manghod", "apo", "uyab"], "answer": "ig-agaw", "explanation": "\"Ig-agaw\" = cousin. \"Tiyahin\" = aunt.", "sentence": "Siya akong ___, anak sa akong tiyahin."}', FALSE),
  ('Akong pamilya', 4, 'translate_casual', 'Say in Bisaya: "This is my younger brother."', '{"accepted": ["Kini akong manghod.", "Akong manghod ni.", "Kini akong manghod nga lalaki.", "Mao ni akong manghod."], "reference": "Kini akong manghod.", "explanation": "\"Manghod\" works for any younger sibling. Add \"nga lalaki\" to say brother."}', TRUE),
  ('Maayong buntag, Lola', 1, 'textbook_vs_totoo', 'Greet your lola in Cebu. Which is Bisaya?', '{"options": ["Maayong buntag, Lola! Kumusta ka?", "Magandang umaga po, Lola! Kumusta po kayo?"], "answer": "Maayong buntag, Lola! Kumusta ka?", "explanation": "The second greeting is Tagalog. In Bisaya, \"Lola\" carries the respect.", "textbook": "Magandang umaga po, Lola! Kumusta po kayo?", "totoo": "Maayong buntag, Lola! Kumusta ka?"}', FALSE),
  ('Maayong buntag, Lola', 2, 'decode_text', 'Lola asks "Nakakaon na ka, ''Do?" What is she asking?', '{"options": ["Have you eaten yet, Dodong?", "Are you leaving already, Dodong?", "Are you sleepy, Dodong?"], "answer": "Have you eaten yet, Dodong?", "explanation": "\"Nakakaon\" = have eaten. The Filipino way of saying I love you."}', FALSE),
  ('Maayong buntag, Lola', 3, 'hidden_meaning', 'Lola says "Ayaw kaulaw, kaon pa!" What does she mean?', '{"options": ["Don''t be shy, eat more!", "Don''t be late, eat now!", "Don''t eat that, it''s hot!"], "answer": "Don''t be shy, eat more!", "explanation": "\"Ayaw kaulaw\" = don''t be shy. \"Kaon pa\" = eat more."}', FALSE),
  ('Maayong buntag, Lola', 4, 'fill_particle', 'Lola asks when you''ll come home to Cebu.', '{"options": ["mouli", "moadto", "mokaon", "motulog"], "answer": "mouli", "explanation": "\"Mouli\" = go home / come home. \"Kanus-a\" = when.", "sentence": "Kanus-a ka ___ sa Cebu?"}', FALSE),
  ('Unsa''y sud-an?', 1, 'decode_text', '"Unsa''y sud-an karon?" What is being asked?', '{"options": ["What''s the dish (with rice) today?", "What time do we eat today?", "Who''s cooking today?"], "answer": "What''s the dish (with rice) today?", "explanation": "\"Sud-an\" = ulam. \"Karon\" = today / now."}', FALSE),
  ('Unsa''y sud-an?', 2, 'textbook_vs_totoo', 'Tell Lola you love her cooking. Which is Bisaya?', '{"options": ["Lami kaayo, Lola!", "Masarap po, Lola!"], "answer": "Lami kaayo, Lola!", "explanation": "\"Lami kaayo\" = very delicious. \"Masarap\" is Tagalog.", "textbook": "Masarap po, Lola!", "totoo": "Lami kaayo, Lola!"}', FALSE),
  ('Unsa''y sud-an?', 3, 'listen_and_choose', 'Listen. What does it mean?', '{"options": ["Please pass the rice.", "Please cook the rice.", "Please eat more rice."], "answer": "Please pass the rice.", "explanation": "\"Palihug\" = please, \"kan-on\" = cooked rice.", "speak_text": "Palihug, pasa sa kan-on."}', FALSE),
  ('Unsa''y sud-an?', 4, 'translate_casual', 'Say in Bisaya: "I''m full already, thank you!"', '{"accepted": ["Busog na ko, salamat!", "Busog na ko, salamat kaayo!", "Busog na kaayo ko, salamat!", "Busog na ko. Salamat!"], "reference": "Busog na ko, salamat kaayo!", "explanation": "\"Busog\" is the same in Bisaya. \"Ko\" = I, \"salamat kaayo\" = thank you very much."}', TRUE),
  ('Amping!', 1, 'decode_text', '"Amping sa biyahe, ha! Text dayon pag-abot." What does it say?', '{"options": ["Take care on the trip! Text right away when you arrive.", "Hurry, you''ll miss the trip! Text me later.", "Enjoy the trip! Don''t forget your bag."], "answer": "Take care on the trip! Text right away when you arrive.", "explanation": "\"Amping\" = take care, \"dayon\" = right away, \"pag-abot\" = upon arriving."}', FALSE),
  ('Amping!', 2, 'hidden_meaning', 'Lola says "Balik ha, ayaw kalimti si Lola." What does she mean?', '{"options": ["Come back soon, don''t forget your Lola", "Return the plates, don''t forget them", "Go back inside, Lola forgot something"], "answer": "Come back soon, don''t forget your Lola", "explanation": "\"Balik\" = come back, \"ayaw kalimti\" = don''t forget."}', FALSE),
  ('Amping!', 3, 'reply_to_gc', 'Your tita gives you pasalubong. Reply in Bisaya.', '{"options": ["Oo, Tita! Salamat kaayo! Amping mo diri!", "Opo, Tita, salamat po! Ingat po kayo!", "Ok."], "answer": "Oo, Tita! Salamat kaayo! Amping mo diri!", "explanation": "\"Amping mo diri\" = take care here, all of you. The second reply is Tagalog.", "gc_messages": [{"from": "Tita Nene", "text": "Day, mouli na mo karon? Dad-a ni nga pasalubong ha!"}]}', FALSE),
  ('Amping!', 4, 'translate_casual', 'Say goodbye in Bisaya: "I''ll go ahead, take care!"', '{"accepted": ["Mauna na ko, amping!", "Mauna na ko. Amping mo!", "Mauna na ko, amping mo!", "Una na ko, amping!"], "reference": "Mauna na ko, amping mo!", "explanation": "\"Mauna na ko\" = I''ll go ahead. \"Amping mo\" = take care, all of you."}', TRUE)
) AS v(lesson_title, ord, type, prompt, content, ai_graded)
WHERE c.slug = 'bisaya-pamilya' AND l.title = v.lesson_title
  AND NOT EXISTS (SELECT 1 FROM exercises e WHERE e.lesson_id = l.lesson_id AND e.display_order = v.ord);
