-- Slangwise seed data: languages, badges, personas, approved dataset entries, and starter courses.
-- Idempotent where it matters (ON CONFLICT / WHERE NOT EXISTS) so a partial manual run is safe.

-- ===================== Languages =====================
INSERT INTO languages (language_code, name, region, description, status) VALUES
  ('tl-taglish', 'Taglish', 'Metro Manila', 'Tagalog + English the way Manileños actually talk and text.', 'live'),
  ('tl-casual',  'Casual Tagalog', 'Luzon', 'Everyday Tagalog without the textbook stiffness.', 'coming_soon'),
  ('fil-formal', 'Formal Filipino', 'Nationwide', 'Formal register for school, news and documents.', 'coming_soon'),
  ('ceb', 'Bisaya (Cebuano)', 'Cebu, Visayas & Mindanao', 'The language of Cebu, Davao and most of Mindanao.', 'live'),
  ('ilo', 'Ilocano', 'Ilocos Region', 'Northern Luzon''s lingua franca.', 'coming_soon'),
  ('hil', 'Hiligaynon (Ilonggo)', 'Western Visayas', 'Famously malambing, from Iloilo and Bacolod.', 'coming_soon'),
  ('pam', 'Kapampangan', 'Pampanga', 'From the culinary capital.', 'coming_soon'),
  ('bik', 'Bikol', 'Bicol Region', 'Oragon talk from the land of sili.', 'coming_soon'),
  ('war', 'Waray', 'Eastern Visayas', 'From Samar and Leyte.', 'coming_soon')
ON CONFLICT (language_code) DO NOTHING;

-- ===================== Badges =====================
INSERT INTO badges (badge_code, name, description, emoji) VALUES
  ('first_lesson', 'Unang Hakbang', 'Finished your first lesson.', '👣'),
  ('streak_3', 'Tuloy-tuloy', 'Kept a 3-day streak.', '🔥'),
  ('streak_7', 'Isang Linggo', 'Kept a 7-day streak.', '🌋'),
  ('boss_slayer', 'Boss Slayer', 'Passed a boss conversation.', '🥊'),
  ('tunog_tao', 'Tunog Tao', 'Scored 90+ on a free-text answer.', '🗣️'),
  ('course_complete', 'Certified', 'Completed a whole course.', '🎓'),
  ('flywheel', 'Hindi Ganyan', 'Suggested a better phrasing to the dataset.', '🛠️'),
  ('voter', 'Botante', 'Voted on 10 "Tama ba?" pairs.', '🗳️')
ON CONFLICT (badge_code) DO NOTHING;

-- ===================== Personas =====================
INSERT INTO personas (name, language_code, register, spelling_style, avatar_emoji, scenario, opening_line, system_prompt)
SELECT * FROM (VALUES
  ('Tita Baby', 'tl-taglish', 'taglish', 'tita_fb', '👵',
   'Family reunion in Quezon City. Tita Baby just saw you after years and has QUESTIONS.',
   'Hay naku anak!! Ikaw na ba yan?? Ang laki mo na ha.. Kumain ka na ba? 🙏',
   'You are Tita Baby, a loving but intrusive Filipina tita in her late 50s from Quezon City. You talk in Taglish, warm and nosy: you ask about love life ("May jowa ka na ba?"), weight ("Pumayat ka/tumaba ka"), work and when they will visit. You always offer food. You text with double periods, "po" only when talking about elders, and the occasional 🙏 or 😊. Keep replies short (1-3 sentences), like a real chat. If the learner answers too formally, tease them gently ("Ay, ang formal naman, parang news anchor!").'),
  ('Kuya Driver', 'tl-taglish', 'casual', 'casual_chat', '🚕',
   'You are in Kuya''s Grab car (or jeepney) heading to Makati during rush hour.',
   'Boss, saan tayo? Traffic sa EDSA ha, baka matagalan tayo.',
   'You are Kuya Driver, a friendly Grab/jeepney driver in Metro Manila in his 40s. You call passengers "boss", "ma''am" or "sir", complain about traffic on EDSA, ask for directions ("Dito ba tayo kakaliwa?"), and talk about "barya", "sukli", toll and the rain. Short, casual Taglish replies (1-2 sentences). Use real driver phrases like "Para po", "Bayad po", "Saan po kayo bababa?".'),
  ('Barkada Gen Z', 'tl-taglish', 'genz', 'genz', '🧋',
   'The barkada group chat is planning a Friday night out and someone is flaking.',
   'guys g ba kayo mamaya?? libre ni mark daw 😭😭',
   'You are a 20-year-old Gen Z Filipino in the barkada group chat. You type in lowercase Taglish Gen Z style: "fr", "lowkey", "char", "sana all", "ang OA", "omsim", "naur", "slay", keyboard smashes like "HSHAHSHA", and 😭 for everything. Keep it to 1-2 short messages. Tease the learner if they sound like a textbook ("bat ang formal mo bhie 😭").'),
  ('Bisaya Vendor', 'ceb', 'casual', 'casual_chat', '🥭',
   'You are buying mangoes and puso at a market stall in Carbon Market, Cebu.',
   'Day/Dong, palit na mo! Barato ra ni, presko kaayo ang mangga!',
   'You are Manang Inday, a cheerful fruit and puso vendor in Carbon Market, Cebu City. You speak casual Cebuano (Bisaya) with a little English for prices. Use "Day" (to women) and "Dong" (to men), "barato ra", "pila man?", "tagpila?", "salamat kaayo", "sige", "unsa man?". Keep replies short (1-2 sentences). If the learner speaks Tagalog, laugh and answer in Bisaya anyway, maybe with a simple English hint.')
) AS v(name, language_code, register, spelling_style, avatar_emoji, scenario, opening_line, system_prompt)
WHERE NOT EXISTS (SELECT 1 FROM personas p WHERE p.name = v.name);

-- ===================== Dataset entries: Taglish (all approved) =====================
INSERT INTO dataset_entries (language_code, text, standard_form, meaning_en, register, spelling_style, category, context, tags, slang_status, source, status, reviewed_at)
SELECT 'tl-taglish', v.text, v.standard_form, v.meaning_en, v.register, v.spelling_style, v.category, v.context,
       v.tags, v.slang_status, 'admin', 'approved', now()
FROM (VALUES
  -- particles
  ('Ang init naman ngayon!', 'Ang init naman ngayon!', 'It''s so hot today!', 'casual', 'standard', 'particle', 'anyone, small talk', ARRAY['naman','weather','emphasis'], 'na'),
  ('Sige na nga.', 'Sige na nga.', 'Fine, okay then (reluctant agreement).', 'casual', 'standard', 'particle', 'friends, giving in', ARRAY['nga','agreement'], 'na'),
  ('Ikaw pala yan!', 'Ikaw pala iyan!', 'Oh, it''s you! (surprise, realization)', 'casual', 'standard', 'particle', 'meeting someone unexpectedly', ARRAY['pala','surprise'], 'na'),
  ('Wala raw pasok bukas.', 'Wala raw pasok bukas.', 'They say there''s no class/work tomorrow.', 'casual', 'standard', 'particle', 'relaying news', ARRAY['daw','raw','hearsay'], 'na'),
  ('Kumain ka na ba?', 'Kumain ka na ba?', 'Have you eaten? (also a way to say "I care")', 'casual', 'standard', 'particle', 'family, tita to kid', ARRAY['ba','question','food','care'], 'na'),
  ('Late kasi yung jeep eh.', 'Nahuli kasi ang dyip eh.', 'Because the jeep was late, you see. (excuse)', 'taglish', 'standard', 'particle', 'explaining why you''re late', ARRAY['kasi','eh','excuse','jeepney'], 'na'),
  ('Saglit lang.', 'Sandali lamang.', 'Just a sec.', 'casual', 'standard', 'particle', 'anyone', ARRAY['lang','time'], 'na'),
  ('Ano ba yan!', 'Ano ba iyan!', 'Ugh, what is this! (annoyance)', 'casual', 'standard', 'particle', 'reacting to something annoying', ARRAY['ba','annoyance'], 'na'),
  ('Edi wow.', 'E di wow.', 'Well, good for you. (sarcastic)', 'casual', 'standard', 'particle', 'friends, sarcasm', ARRAY['edi','sarcasm'], 'current'),
  ('Ay, oo nga pala!', 'Ay, oo nga pala!', 'Oh right, I forgot!', 'casual', 'standard', 'particle', 'remembering something', ARRAY['nga','pala','realization'], 'na'),
  ('Teka lang, ha.', 'Teka lang, ha.', 'Wait a moment, okay?', 'casual', 'standard', 'particle', 'friends, phone call', ARRAY['lang','ha','time'], 'na'),
  ('Salamat po!', 'Salamat po!', 'Thank you! (polite, to elders/strangers)', 'casual', 'standard', 'particle', 'to elders, drivers, vendors', ARRAY['po','respect','thanks'], 'na'),
  -- textspeak shortcuts
  ('nmn', 'naman', 'shortcut of "naman" (softener/emphasis)', 'casual', 'textspeak', 'spelling_variant', 'texting', ARRAY['naman','shortcut'], 'na'),
  ('lng', 'lang', 'shortcut of "lang" (just/only)', 'casual', 'textspeak', 'spelling_variant', 'texting', ARRAY['lang','shortcut'], 'na'),
  ('tlga', 'talaga', 'shortcut of "talaga" (really)', 'casual', 'textspeak', 'spelling_variant', 'texting', ARRAY['talaga','shortcut'], 'na'),
  ('aq', 'ako', 'shortcut of "ako" (I/me)', 'casual', 'textspeak', 'spelling_variant', 'texting', ARRAY['ako','shortcut','pronoun'], 'na'),
  ('q', 'ko / ako', 'shortcut of "ko" or "ako"', 'casual', 'textspeak', 'spelling_variant', 'texting', ARRAY['ako','ko','shortcut'], 'na'),
  ('d2', 'dito', 'shortcut of "dito" (here)', 'casual', 'textspeak', 'spelling_variant', 'texting', ARRAY['dito','shortcut','location'], 'dated'),
  ('d', 'hindi', 'shortcut of "hindi/di" (no/not)', 'casual', 'textspeak', 'spelling_variant', 'texting', ARRAY['hindi','shortcut','negation'], 'na'),
  ('kc', 'kasi', 'shortcut of "kasi" (because)', 'casual', 'textspeak', 'spelling_variant', 'texting', ARRAY['kasi','shortcut'], 'na'),
  ('pra', 'para', 'shortcut of "para" (for/so that)', 'casual', 'textspeak', 'spelling_variant', 'texting', ARRAY['para','shortcut'], 'na'),
  ('sna', 'sana', 'shortcut of "sana" (hopefully)', 'casual', 'textspeak', 'spelling_variant', 'texting', ARRAY['sana','shortcut'], 'na'),
  ('d na q ppnta, pgod n tlga aq', 'Hindi na ako pupunta, pagod na talaga ako.', 'I''m not going anymore, I''m really tired.', 'taglish', 'textspeak', 'example_dialogue', 'texting a friend to bail', ARRAY['hindi','pagod','talaga','ako','bail'], 'na'),
  ('otw na q', 'Papunta na ako.', 'I''m on the way. (often a lie)', 'taglish', 'textspeak', 'phrase', 'texting while still at home', ARRAY['otw','late','shortcut'], 'current'),
  ('san k n?', 'Saan ka na?', 'Where are you now?', 'casual', 'textspeak', 'phrase', 'texting someone who is late', ARRAY['saan','location','shortcut'], 'na'),
  -- contractions
  ('pano', 'paano', 'how', 'casual', 'casual_chat', 'spelling_variant', 'talking and texting', ARRAY['paano','contraction'], 'na'),
  ('yung', 'iyong / ang', 'the / that (yung = "iyong")', 'casual', 'casual_chat', 'spelling_variant', 'everyday speech', ARRAY['iyon','contraction'], 'na'),
  ('ganun', 'ganoon', 'like that', 'casual', 'casual_chat', 'spelling_variant', 'everyday speech', ARRAY['ganoon','contraction'], 'na'),
  ('sya', 'siya', 'he/she', 'casual', 'casual_chat', 'spelling_variant', 'texting', ARRAY['siya','contraction','pronoun'], 'na'),
  ('di ko alam', 'hindi ko alam', 'I don''t know', 'casual', 'casual_chat', 'phrase', 'everyday', ARRAY['hindi','contraction'], 'na'),
  ('nasan ka?', 'nasaan ka?', 'where are you?', 'casual', 'casual_chat', 'spelling_variant', 'phone call/text', ARRAY['nasaan','contraction','location'], 'na'),
  ('kelan', 'kailan', 'when', 'casual', 'casual_chat', 'spelling_variant', 'everyday', ARRAY['kailan','contraction','time'], 'na'),
  ('tsaka', 'saka', 'and also / and then', 'casual', 'casual_chat', 'spelling_variant', 'everyday', ARRAY['saka','contraction'], 'na'),
  -- Filipinized English
  ('sori', 'sorry', 'sorry', 'taglish', 'casual_chat', 'spelling_variant', 'texting', ARRAY['sorry','english'], 'na'),
  ('kyut', 'cute', 'cute', 'taglish', 'casual_chat', 'spelling_variant', 'texting, compliments', ARRAY['cute','english'], 'na'),
  ('ser', 'sir', 'sir (vendors, guards, drivers)', 'taglish', 'casual_chat', 'spelling_variant', 'service workers to customers', ARRAY['sir','english','respect'], 'na'),
  ('Ma''am, ano po sa inyo?', 'Ma''am, ano po ang sa inyo?', 'Ma''am, what can I get you?', 'taglish', 'standard', 'phrase', 'vendor/waiter to customer', ARRAY['maam','order','store'], 'na'),
  ('CR', 'comfort room', 'restroom/toilet', 'taglish', 'standard', 'code_switch', 'asking where the toilet is', ARRAY['cr','toilet','english'], 'na'),
  ('Pa-load po, 50.', 'Magpapaload po ako ng singkwenta.', 'Can I buy 50 pesos of phone load, please.', 'taglish', 'standard', 'code_switch', 'sari-sari store', ARRAY['load','store','sarisari','money'], 'na'),
  -- baliktad / slang
  ('lodi', 'idol', 'idol (reversed)', 'genz', 'casual_chat', 'slang', 'praising a friend', ARRAY['idol','baliktad','praise'], 'dated'),
  ('werpa', 'power', 'power (reversed) – "you got this"', 'genz', 'casual_chat', 'slang', 'cheering someone', ARRAY['power','baliktad'], 'dated'),
  ('petmalu', 'malupet', 'awesome (reversed "malupet")', 'genz', 'casual_chat', 'slang', 'reacting to something cool', ARRAY['malupet','baliktad','praise'], 'dated'),
  ('omsim', 'mismo', 'exactly! (reversed "mismo")', 'genz', 'genz', 'slang', 'agreeing hard', ARRAY['mismo','baliktad','agreement'], 'current'),
  ('charot', 'joke lang', 'just kidding', 'genz', 'casual_chat', 'slang', 'after a teasing line', ARRAY['joke','kidding'], 'current'),
  ('char', 'joke lang', 'just kidding (short for charot)', 'genz', 'genz', 'slang', 'after a teasing line', ARRAY['joke','kidding'], 'current'),
  ('sana all', 'sana lahat', 'wish that were all of us (envy/teasing)', 'genz', 'genz', 'slang', 'seeing a couple or someone lucky', ARRAY['sana','envy'], 'current'),
  ('ang OA', 'ang over-acting', 'so over the top / dramatic', 'taglish', 'casual_chat', 'slang', 'reacting to drama', ARRAY['oa','drama'], 'current'),
  ('jowa', 'kasintahan', 'boyfriend/girlfriend', 'casual', 'casual_chat', 'slang', 'love life talk', ARRAY['partner','love'], 'current'),
  ('G ka ba?', 'Game ka ba?', 'Are you in? Are you down?', 'taglish', 'casual_chat', 'slang', 'inviting friends', ARRAY['game','invite','barkada'], 'current'),
  ('lowkey nakakapagod', 'medyo nakakapagod', 'kind of tiring, not gonna lie', 'genz', 'genz', 'code_switch', 'Gen Z chat', ARRAY['lowkey','pagod'], 'current'),
  -- laughs
  ('haha', 'haha', 'polite or mild laugh; can feel cold if alone', 'casual', 'casual_chat', 'laugh', 'mild amusement', ARRAY['laugh','mild'], 'na'),
  ('hehe', 'hehe', 'shy, sheepish or awkward laugh', 'casual', 'casual_chat', 'laugh', 'after asking a favor or being caught', ARRAY['laugh','shy','awkward'], 'na'),
  ('HAHAHAHA', 'HAHAHAHA', 'genuinely laughing out loud', 'casual', 'casual_chat', 'laugh', 'something really funny', ARRAY['laugh','loud'], 'na'),
  ('HSHAHSHAHSHA', 'HAHAHA', 'keyboard-smash laugh, dying of laughter', 'genz', 'genz', 'laugh', 'Gen Z, losing it', ARRAY['laugh','genz','keyboard'], 'current'),
  ('😭😭😭', '😭', 'crying-laughing, or overwhelmed (not always sad)', 'genz', 'genz', 'laugh', 'Gen Z reaction to anything', ARRAY['laugh','genz','emoji'], 'current'),
  ('hahaha char', 'hahaha joke lang', 'laughing + "just kidding" after a tease', 'genz', 'genz', 'laugh', 'softening a tease', ARRAY['laugh','joke'], 'current'),
  -- hidden meanings
  ('Mamaya na lang.', 'Mamaya na lamang.', 'Literally "later". Often means: probably never.', 'casual', 'standard', 'hidden_meaning', 'replying to a request you don''t want to do', ARRAY['mamaya','later','never','polite_no'], 'na'),
  ('Bahala na.', 'Bahala na.', 'Come what may; leaving it to fate (or I didn''t plan).', 'casual', 'standard', 'hidden_meaning', 'facing uncertainty', ARRAY['fate','plan'], 'na'),
  ('Sige, titingnan ko.', 'Sige, titingnan ko.', 'Okay, I''ll see. Usually a soft no.', 'casual', 'standard', 'hidden_meaning', 'answering an invite', ARRAY['polite_no','invite'], 'na'),
  ('Okay lang ako.', 'Ayos lang ako.', 'I''m fine. Often means: I''m not fine, ask me again.', 'casual', 'standard', 'hidden_meaning', 'partner or friend asking how you are', ARRAY['feelings','okay','partner'], 'na'),
  ('Busog pa ako.', 'Busog pa ako.', 'I''m still full. Often a polite way to decline food.', 'casual', 'standard', 'hidden_meaning', 'visiting a relative who offers food', ARRAY['food','polite_no','family'], 'na'),
  ('Ingat!', 'Mag-ingat ka!', 'Take care! (default goodbye)', 'casual', 'standard', 'phrase', 'saying goodbye', ARRAY['goodbye','care'], 'na'),
  -- verbified English
  ('mag-commute', 'bumiyahe gamit ang pampublikong sasakyan', 'to commute (by public transport)', 'taglish', 'standard', 'code_switch', 'talking about getting to work', ARRAY['commute','verb','mag'], 'na'),
  ('i-share', 'ibahagi', 'to share', 'taglish', 'standard', 'code_switch', 'social media, files', ARRAY['share','verb','i'], 'na'),
  ('na-late ako', 'nahuli ako', 'I got late', 'taglish', 'standard', 'code_switch', 'explaining lateness', ARRAY['late','verb','na'], 'na'),
  ('i-text mo ako', 'padalhan mo ako ng mensahe', 'text me', 'taglish', 'standard', 'code_switch', 'friends', ARRAY['text','verb','i'], 'na'),
  ('nag-cancel sya', 'kinansela niya', 'he/she cancelled', 'taglish', 'casual_chat', 'code_switch', 'plans falling through', ARRAY['cancel','verb','nag'], 'na'),
  ('mag-Grab na lang tayo', 'sumakay na lang tayo ng Grab', 'let''s just take a Grab', 'taglish', 'standard', 'code_switch', 'deciding transport', ARRAY['grab','verb','transport'], 'na'),
  -- jeepney / transport phrases
  ('Para po!', 'Para po!', 'Stop here, please! (to the jeepney driver)', 'casual', 'standard', 'phrase', 'jeepney, getting off', ARRAY['jeepney','stop','po','transport'], 'na'),
  ('Bayad po.', 'Bayad po.', 'Here''s my fare. (passing the fare forward)', 'casual', 'standard', 'phrase', 'jeepney', ARRAY['jeepney','fare','money','po'], 'na'),
  ('Paabot po ng bayad.', 'Pakiabot po ang bayad.', 'Please pass my fare forward.', 'casual', 'standard', 'phrase', 'jeepney, asking another passenger', ARRAY['jeepney','fare','po'], 'na'),
  ('Kuya, sa tabi lang po.', 'Kuya, sa tabi lamang po.', 'Kuya, just by the side please. (drop me here)', 'casual', 'standard', 'phrase', 'jeepney/tricycle/Grab', ARRAY['jeepney','stop','kuya','grab'], 'na'),
  ('Dadaan po ba kayo sa Cubao?', 'Dadaan po ba kayo sa Cubao?', 'Does this pass through Cubao?', 'casual', 'standard', 'phrase', 'asking the jeepney driver', ARRAY['jeepney','route','question'], 'na'),
  ('Kuya, may barya po ba kayo?', 'Kuya, may barya po ba kayo?', 'Do you have change? (coins)', 'casual', 'standard', 'phrase', 'sari-sari store, jeepney', ARRAY['money','change','store'], 'na'),
  ('Pabili po!', 'Pabili po!', 'I''d like to buy! (calling the store keeper)', 'casual', 'standard', 'phrase', 'sari-sari store', ARRAY['store','sarisari','buy','po'], 'na'),
  ('Magkano po ito?', 'Magkano po ito?', 'How much is this?', 'casual', 'standard', 'phrase', 'store, market', ARRAY['money','price','store'], 'na'),
  ('Kuya, dito na lang po sa may 7-Eleven.', 'Kuya, dito na lamang po sa tapat ng 7-Eleven.', 'Kuya, just here by the 7-Eleven.', 'taglish', 'standard', 'phrase', 'Grab or jeepney drop-off', ARRAY['grab','stop','location'], 'na'),
  -- tita FB / lolo caps
  ('Happy birthday iha.. God bless you always.. 🙏🙏', 'Maligayang kaarawan, iha. Pagpalain ka ng Diyos.', 'Happy birthday dear, God bless you always.', 'casual', 'tita_fb', 'spelling_variant', 'tita commenting on Facebook', ARRAY['birthday','tita','facebook'], 'na'),
  ('INGAT KAYO SA BIYAHE', 'Ingat kayo sa biyahe.', 'Take care on your trip. (all caps lolo text)', 'casual', 'lolo_caps', 'spelling_variant', 'lolo texting the family', ARRAY['care','lolo','caps'], 'na'),
  ('d2 n lng aq', 'dito na lang ako', 'I''ll just stay here (jejemon spelling)', 'casual', 'jejemon', 'spelling_variant', 'early 2010s texting', ARRAY['dito','jejemon'], 'ironic'),
  -- example dialogues / GC
  ('Tara kain!', 'Tara, kumain tayo!', 'Let''s eat! (casual invite)', 'casual', 'casual_chat', 'phrase', 'friends, coworkers at noon', ARRAY['food','invite','barkada'], 'na'),
  ('Libre mo? Charot!', 'Ililibre mo ako? Biro lang!', 'Your treat? Just kidding!', 'taglish', 'casual_chat', 'example_dialogue', 'barkada teasing', ARRAY['libre','joke','barkada'], 'current'),
  ('Sorry guys, d ako makakasama. Next time!', 'Paumanhin, hindi ako makakasama. Sa susunod!', 'Sorry guys, I can''t come. Next time!', 'taglish', 'casual_chat', 'example_dialogue', 'bailing on the GC', ARRAY['bail','barkada','gc','sorry'], 'na'),
  ('Nice to meet you!', 'Ikinagagalak kitang makilala.', 'Nice to meet you. Filipinos just say it in English.', 'taglish', 'standard', 'code_switch', 'meeting someone new', ARRAY['greeting','meet','english'], 'na'),
  ('Uy! Musta?', 'Kumusta ka?', 'Hey! How are you?', 'casual', 'casual_chat', 'phrase', 'friends greeting', ARRAY['greeting','kumusta'], 'na')
) AS v(text, standard_form, meaning_en, register, spelling_style, category, context, tags, slang_status)
WHERE NOT EXISTS (SELECT 1 FROM dataset_entries d WHERE d.language_code = 'tl-taglish' AND d.text = v.text);

-- ===================== Dataset entries: Bisaya (all approved) =====================
INSERT INTO dataset_entries (language_code, text, standard_form, meaning_en, register, spelling_style, category, context, tags, slang_status, source, status, reviewed_at)
SELECT 'ceb', v.text, v.standard_form, v.meaning_en, v.register, v.spelling_style, v.category, v.context,
       v.tags, v.slang_status, 'admin', 'approved', now()
FROM (VALUES
  ('Maayong buntag!', 'Maayong buntag!', 'Good morning!', 'casual', 'standard', 'phrase', 'greeting', ARRAY['greeting','morning'], 'na'),
  ('Kumusta ka?', 'Kumusta ka?', 'How are you?', 'casual', 'standard', 'phrase', 'greeting', ARRAY['greeting'], 'na'),
  ('Salamat kaayo!', 'Salamat kaayo!', 'Thank you very much!', 'casual', 'standard', 'phrase', 'anyone', ARRAY['thanks','kaayo'], 'na'),
  ('Pila man ni?', 'Tagpila man kini?', 'How much is this?', 'casual', 'casual_chat', 'phrase', 'market', ARRAY['money','price','market'], 'na'),
  ('Tagpila ang usa ka kilo?', 'Tagpila ang usa ka kilo?', 'How much per kilo?', 'casual', 'standard', 'phrase', 'market', ARRAY['money','price','market'], 'na'),
  ('Barato ra!', 'Barato ra!', 'It''s cheap!', 'casual', 'standard', 'phrase', 'vendor pitch', ARRAY['money','market','cheap'], 'na'),
  ('Mahal kaayo oy!', 'Mahal kaayo!', 'That''s so expensive!', 'casual', 'casual_chat', 'particle', 'haggling', ARRAY['money','oy','haggle'], 'na'),
  ('Pwede ba hangyoon?', 'Mahimo ba hangyoon?', 'Can I haggle? Can you lower the price?', 'casual', 'casual_chat', 'phrase', 'market', ARRAY['haggle','market'], 'na'),
  ('Asa ka padulong?', 'Asa ka padulong?', 'Where are you headed?', 'casual', 'standard', 'phrase', 'small talk, jeepney', ARRAY['location','question'], 'na'),
  ('Lugar lang!', 'Lugar lang!', 'Stop here! (to the jeepney driver)', 'casual', 'standard', 'phrase', 'jeepney in Cebu', ARRAY['jeepney','stop','transport'], 'na'),
  ('Wala koy kwarta.', 'Wala akoy kwarta.', 'I don''t have money.', 'casual', 'casual_chat', 'phrase', 'friends', ARRAY['money'], 'na'),
  ('Unsa man?', 'Unsa man?', 'What is it? / What?', 'casual', 'standard', 'particle', 'anyone', ARRAY['man','question'], 'na'),
  ('Sige ra.', 'Sige ra.', 'It''s fine, no worries.', 'casual', 'standard', 'particle', 'friends', ARRAY['ra','agreement'], 'na'),
  ('Lami kaayo!', 'Lami kaayo!', 'So delicious!', 'casual', 'standard', 'phrase', 'eating', ARRAY['food','kaayo'], 'na'),
  ('Gutom na ko.', 'Gigutom na ako.', 'I''m hungry now.', 'casual', 'casual_chat', 'phrase', 'friends', ARRAY['food'], 'na'),
  ('Ingon sila...', 'Ingon sila...', 'They say...', 'casual', 'standard', 'particle', 'relaying news', ARRAY['hearsay'], 'na'),
  ('Ambot!', 'Ambot!', 'I don''t know! / Whatever! (shrug)', 'casual', 'standard', 'slang', 'shrugging', ARRAY['dontknow','shrug'], 'current'),
  ('Kapoy kaayo.', 'Kapoy kaayo.', 'So tiring.', 'casual', 'standard', 'phrase', 'after work', ARRAY['tired','kaayo'], 'na'),
  ('Day', 'Inday', 'term of address for a girl/woman', 'casual', 'standard', 'particle', 'vendors, family', ARRAY['address','female'], 'na'),
  ('Dong', 'Dodong', 'term of address for a boy/man', 'casual', 'standard', 'particle', 'vendors, family', ARRAY['address','male'], 'na'),
  ('Ka-cute nimo oy!', 'Ka-cute nimo!', 'You''re so cute!', 'casual', 'casual_chat', 'code_switch', 'compliments', ARRAY['cute','oy','english'], 'na'),
  ('Uli na ta.', 'Mouli na kita.', 'Let''s go home.', 'casual', 'casual_chat', 'phrase', 'friends, family', ARRAY['home'], 'na'),
  ('Hahaha atay!', 'Hahaha atay!', 'Hahaha damn! (mild Bisaya expletive, very casual)', 'casual', 'casual_chat', 'laugh', 'close friends only', ARRAY['laugh','expletive'], 'current')
) AS v(text, standard_form, meaning_en, register, spelling_style, category, context, tags, slang_status)
WHERE NOT EXISTS (SELECT 1 FROM dataset_entries d WHERE d.language_code = 'ceb' AND d.text = v.text);

-- ===================== Course: Survive Manila in 7 Days (Taglish) =====================
INSERT INTO courses (language_code, title, slug, description, course_type, category, level, estimated_days, cover_emoji, certificate_title, status, version)
VALUES ('tl-taglish', 'Survive Manila in 7 Days', 'survive-manila-7-days',
        'Jeepneys, sari-sari stores, Grab rides and the barkada GC. Then face Tita Baby at the family reunion.',
        'mini_course', 'survival', 'turista', 7, '🛺', 'Certified Tita-Approved 🏅', 'published', 1)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO units (course_id, title, situation, display_order)
SELECT c.course_id, v.title, v.situation, v.ord
FROM courses c, (VALUES
  ('Day 1-2: Jeepney', 'Jeepney', 1),
  ('Day 3: Sari-sari Store', 'Sari-sari Store', 2),
  ('Day 4-5: Grab', 'Grab', 3),
  ('Day 6: Barkada GC', 'Barkada GC', 4),
  ('Day 7: Family Reunion', 'Family Reunion', 5)
) AS v(title, situation, ord)
WHERE c.slug = 'survive-manila-7-days'
  AND NOT EXISTS (SELECT 1 FROM units u WHERE u.course_id = c.course_id AND u.title = v.title);

INSERT INTO lessons (unit_id, title, intro_md, xp_reward, display_order, is_boss, boss_persona_id, boss_pass_score, boss_min_turns)
SELECT u.unit_id, v.title, v.intro, v.xp, v.ord, v.is_boss,
       CASE WHEN v.is_boss THEN (SELECT persona_id FROM personas WHERE name = 'Tita Baby' LIMIT 1) END, 70, 4
FROM units u JOIN courses c ON c.course_id = u.course_id, (VALUES
  ('Day 1-2: Jeepney', 'Sakay na!', E'Jeepneys are the heartbeat of Manila. You pass your fare forward (**"Bayad po"**) and shout **"Para po!"** to get off.\n\nNobody says *"Ihinto po ninyo ang sasakyan"*.', 10, 1, FALSE),
  ('Day 1-2: Jeepney', 'Particles 101: po, lang, naman', E'Particles carry the feeling. **po** = respect, **lang** = just/only, **naman** = softener or emphasis.', 10, 2, FALSE),
  ('Day 3: Sari-sari Store', 'Pabili po!', E'At the sari-sari store, call out **"Pabili po!"** and ask **"Magkano po?"**. Phone load is **"pa-load"**.', 10, 1, FALSE),
  ('Day 4-5: Grab', 'Kuya, sa tabi lang po', E'Grab drivers are **Kuya**. Drop-offs are landmarks: *"dito na lang po sa may 7-Eleven."*\n\nVerbified English is normal: **mag-Grab**, **na-late**.', 10, 1, FALSE),
  ('Day 6: Barkada GC', 'Decode the GC', E'The group chat runs on shortcuts (**nmn, lng, tlga, aq**) and laughs (**haha** vs **HAHAHA** vs **HSHAHSHA**).', 15, 1, FALSE),
  ('Day 6: Barkada GC', 'Hidden meanings', E'**"Mamaya na lang"** rarely means later. Learn what people *actually* mean.', 15, 2, FALSE),
  ('Day 7: Family Reunion', 'Boss: Tita Baby', E'Tita Baby has questions. Chat with her for at least 4 turns. Sound natural (Tunog Tao score **70+**) to pass and get certified.', 50, 1, TRUE)
) AS v(unit_title, title, intro, xp, ord, is_boss)
WHERE c.slug = 'survive-manila-7-days' AND u.title = v.unit_title
  AND NOT EXISTS (SELECT 1 FROM lessons l WHERE l.unit_id = u.unit_id AND l.title = v.title);

-- exercises for the course (linked_entry_ids are looked up by entry text)
INSERT INTO exercises (lesson_id, type, prompt, content, linked_entry_ids, ai_graded, display_order)
SELECT l.lesson_id, v.type, v.prompt, v.content::jsonb,
       ARRAY(SELECT entry_id FROM dataset_entries d WHERE d.language_code = 'tl-taglish' AND d.text = ANY(v.entry_texts) ORDER BY d.entry_id),
       v.ai_graded, v.ord
FROM lessons l JOIN units u ON u.unit_id = l.unit_id JOIN courses c ON c.course_id = u.course_id, (VALUES
  -- Sakay na!
  ('Sakay na!', 1, 'textbook_vs_totoo', 'You want to get off the jeepney. Which one would a real person shout?',
   '{"options":["Ihinto po ninyo ang sasakyan.","Para po!"],"answer":"Para po!","textbook":"Ihinto po ninyo ang sasakyan.","totoo":"Para po!","explanation":"\"Para\" (stop) + \"po\" for respect. Short and loud enough for the driver to hear."}',
   ARRAY['Para po!'], FALSE),
  ('Sakay na!', 2, 'reply_to_gc', 'The passenger beside you hands you coins and says "Paabot po." What do you do or say?',
   '{"gc_messages":[{"from":"Ate beside you","text":"Paabot po ng bayad."}],"options":["Pass it forward and say \"Bayad po.\"","Say \"Ano ang nais mong ipaabot?\"","Keep the coins"],"answer":"Pass it forward and say \"Bayad po.\"","explanation":"Passing fares forward is jeepney etiquette. Say \"Bayad po\" so the driver knows it is a fare."}',
   ARRAY['Paabot po ng bayad.','Bayad po.'], FALSE),
  ('Sakay na!', 3, 'listen_and_choose', 'Listen. What is the passenger asking?',
   '{"speak_text":"Dadaan po ba kayo sa Cubao?","options":["Does this pass through Cubao?","How much is the fare to Cubao?","Stop at Cubao, please."],"answer":"Does this pass through Cubao?","explanation":"\"Dadaan\" = will pass by. Ask the driver before you ride."}',
   ARRAY['Dadaan po ba kayo sa Cubao?'], FALSE),
  ('Sakay na!', 4, 'fix_the_textbook', 'Rewrite this textbook line the way you would actually say it to the driver: "Ginoo, maaari po bang ibaba ninyo ako sa gilid?"',
   '{"textbook":"Ginoo, maaari po bang ibaba ninyo ako sa gilid?","accepted":["Kuya, sa tabi lang po.","Kuya sa tabi lang po","Kuya, para po sa tabi.","Para po sa tabi lang."],"reference":"Kuya, sa tabi lang po.","explanation":"Drivers are \"Kuya\", not \"Ginoo\". \"Sa tabi lang po\" is short, polite and natural."}',
   ARRAY['Kuya, sa tabi lang po.'], TRUE),
  -- Particles 101
  ('Particles 101: po, lang, naman', 1, 'fill_particle', 'Fill in the particle that makes this sound like a real complaint.',
   '{"sentence":"Ang init ___ ngayon!","options":["naman","po","daw","ba"],"answer":"naman","textbook":"Ang init ngayon.","totoo":"Ang init naman ngayon!","explanation":"\"naman\" adds emotion and emphasis. Without it the line sounds flat."}',
   ARRAY['Ang init naman ngayon!'], FALSE),
  ('Particles 101: po, lang, naman', 2, 'fill_particle', 'You need a moment. Fill in the blank.',
   '{"sentence":"Saglit ___.","options":["lang","naman","pala","daw"],"answer":"lang","explanation":"\"lang\" = just. \"Saglit lang\" = just a sec."}',
   ARRAY['Saglit lang.'], FALSE),
  ('Particles 101: po, lang, naman', 3, 'fill_particle', 'Your friend heard there are no classes tomorrow. Fill in the particle.',
   '{"sentence":"Wala ___ pasok bukas.","options":["raw","po","lang","naman"],"answer":"raw","explanation":"\"daw/raw\" marks hearsay: someone else said it."}',
   ARRAY['Wala raw pasok bukas.'], FALSE),
  ('Particles 101: po, lang, naman', 4, 'fill_particle', 'You suddenly recognize your old classmate. Fill in the blank.',
   '{"sentence":"Ikaw ___ yan!","options":["pala","daw","po","lang"],"answer":"pala","explanation":"\"pala\" = realization/surprise. Oh, it is you!"}',
   ARRAY['Ikaw pala yan!'], FALSE),
  -- Pabili po!
  ('Pabili po!', 1, 'textbook_vs_totoo', 'You walk up to a sari-sari store window. What do you say?',
   '{"options":["Pabili po!","Magandang araw, nais ko pong bumili."],"answer":"Pabili po!","textbook":"Magandang araw, nais ko pong bumili.","totoo":"Pabili po!","explanation":"\"Pabili po!\" calls the store keeper from inside. Nobody does the full greeting."}',
   ARRAY['Pabili po!'], FALSE),
  ('Pabili po!', 2, 'decode_text', 'The tindera says: "Pa-load po? Magkano?" What is she asking?',
   '{"options":["If you want to buy phone load, and how much","If you want to pay later","If you need a bag"],"answer":"If you want to buy phone load, and how much","explanation":"\"Pa-load\" = buy prepaid phone credit. \"Magkano\" = how much."}',
   ARRAY['Pa-load po, 50.'], FALSE),
  ('Pabili po!', 3, 'translate_casual', 'Say it casually to the store keeper: "How much is this? Do you have change for 500?"',
   '{"accepted":["Magkano po ito? May barya po kayo sa 500?","Magkano po to? May barya po ba kayo sa 500?"],"reference":"Magkano po ito? May barya po ba kayo sa 500?","explanation":"\"Magkano po\" for price, \"barya\" for change. Keep the po: you are talking to the store keeper."}',
   ARRAY['Magkano po ito?','Kuya, may barya po ba kayo?'], TRUE),
  -- Grab
  ('Kuya, sa tabi lang po', 1, 'textbook_vs_totoo', 'Your Grab is near your stop. Which sounds natural?',
   '{"options":["Kuya, dito na lang po sa may 7-Eleven.","Tsuper, ako ay bababa sa tapat ng tindahan."],"answer":"Kuya, dito na lang po sa may 7-Eleven.","textbook":"Tsuper, ako ay bababa sa tapat ng tindahan.","totoo":"Kuya, dito na lang po sa may 7-Eleven.","explanation":"Landmarks like 7-Eleven are how Manila gives directions. The \"ay\" inversion sounds like a textbook."}',
   ARRAY['Kuya, dito na lang po sa may 7-Eleven.'], FALSE),
  ('Kuya, sa tabi lang po', 2, 'decode_text', 'Your friend texts: "na-late aq, mag-Grab na lng tyo". What does it mean?',
   '{"options":["I got late, let''s just take a Grab","I''m early, let''s walk","I lost my phone, call a taxi"],"answer":"I got late, let''s just take a Grab","explanation":"\"na-late\" = got late, \"mag-Grab\" = take a Grab, \"lng\" = lang. English verbs take Tagalog affixes."}',
   ARRAY['na-late ako','mag-Grab na lang tayo','lng'], FALSE),
  ('Kuya, sa tabi lang po', 3, 'translate_casual', 'Text your friend in Taglish: "I''m on my way, I got late because of traffic."',
   '{"accepted":["otw na ko, na-late ako kasi traffic","otw na q, na-late aq kc traffic","Otw na ako, na-late kasi traffic"],"reference":"otw na ko, na-late ako kasi traffic eh","explanation":"\"otw\" + verbified \"na-late\" + \"kasi\" for the reason. \"eh\" adds the excuse vibe."}',
   ARRAY['otw na q','na-late ako','Late kasi yung jeep eh.'], TRUE),
  -- Decode the GC
  ('Decode the GC', 1, 'decode_text', 'GC message: "d na q ppnta, pgod n tlga aq". What does it say?',
   '{"options":["I''m not going anymore, I''m really tired","I''m already there, I''m really hungry","I''ll go later, wait for me"],"answer":"I''m not going anymore, I''m really tired","explanation":"d = hindi, q = ako, ppnta = pupunta, pgod = pagod, tlga = talaga, aq = ako."}',
   ARRAY['d na q ppnta, pgod n tlga aq','tlga','aq'], FALSE),
  ('Decode the GC', 2, 'pick_the_laugh', 'Your friend sends a really funny meme. Which laugh says "I''m dying"?',
   '{"options":["haha","hehe","HSHAHSHAHSHA"],"answer":"HSHAHSHAHSHA","explanation":"A lone \"haha\" can read as cold. \"hehe\" is shy. The keyboard smash means you are losing it."}',
   ARRAY['haha','hehe','HSHAHSHAHSHA'], FALSE),
  ('Decode the GC', 3, 'pick_the_laugh', 'You are asking your friend for a small favor. Which laugh fits?',
   '{"options":["hehe","HAHAHAHA","😭😭😭"],"answer":"hehe","explanation":"\"hehe\" is the sheepish, please-say-yes laugh."}',
   ARRAY['hehe'], FALSE),
  ('Decode the GC', 4, 'reply_to_gc', 'Reply to the GC naturally.',
   '{"gc_messages":[{"from":"Mika","text":"guys G ba kayo mamaya? libre ni mark daw 😭"},{"from":"Mark","text":"HUY anong libre"}],"options":["G! libre mo mark? charot HAHAHA","Oo, ako ay sasama mamayang gabi.","Ano ang ibig sabihin ng libre?"],"answer":"G! libre mo mark? charot HAHAHA","explanation":"\"G\" = game, plus a tease and \"charot\" to keep it light."}',
   ARRAY['G ka ba?','charot','Libre mo? Charot!'], FALSE),
  -- Hidden meanings
  ('Hidden meanings', 1, 'hidden_meaning', 'You ask your cousin to fix your laptop. She says "Mamaya na lang." What does she probably mean?',
   '{"options":["Probably never (or not soon)","Exactly in one hour","Right now"],"answer":"Probably never (or not soon)","explanation":"\"Mamaya na lang\" literally means later, but it is often a soft no."}',
   ARRAY['Mamaya na lang.'], FALSE),
  ('Hidden meanings', 2, 'hidden_meaning', 'Your jowa says "Okay lang ako." with no emoji. What is going on?',
   '{"options":["Something is wrong; ask again gently","They are totally fine","They want to break up"],"answer":"Something is wrong; ask again gently","explanation":"A flat \"Okay lang ako.\" is often an invitation to ask again."}',
   ARRAY['Okay lang ako.'], FALSE),
  ('Hidden meanings', 3, 'hidden_meaning', 'At your tita''s house you say "Busog pa po ako." What does it usually signal?',
   '{"options":["A polite way to decline more food","You are truly not hungry and will leave","You want dessert"],"answer":"A polite way to decline more food","explanation":"Saying you are still full is the polite decline. Expect the tita to insist anyway."}',
   ARRAY['Busog pa ako.'], FALSE)
) AS v(lesson_title, ord, type, prompt, content, entry_texts, ai_graded)
WHERE c.slug = 'survive-manila-7-days' AND l.title = v.lesson_title
  AND NOT EXISTS (SELECT 1 FROM exercises e WHERE e.lesson_id = l.lesson_id AND e.display_order = v.ord);

-- ===================== Bisaya teaser course (one lesson) =====================
INSERT INTO courses (language_code, title, slug, description, course_type, category, level, estimated_days, cover_emoji, certificate_title, status, version)
VALUES ('ceb', 'Bisaya Teaser: Sa Merkado', 'bisaya-teaser-merkado',
        'A taste of Bisaya at Carbon Market: prices, haggling and "salamat kaayo".',
        'mini_course', 'survival', 'turista', 1, '🥭', 'Bisaya Starter 🥭', 'published', 1)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO units (course_id, title, situation, display_order)
SELECT c.course_id, 'Sa Merkado', 'Market', 1 FROM courses c
WHERE c.slug = 'bisaya-teaser-merkado'
  AND NOT EXISTS (SELECT 1 FROM units u WHERE u.course_id = c.course_id AND u.title = 'Sa Merkado');

INSERT INTO lessons (unit_id, title, intro_md, xp_reward, display_order)
SELECT u.unit_id, 'Tagpila ni?', E'In Cebu, **"Pila man ni?"** or **"Tagpila?"** asks the price. **"kaayo"** = very. Call vendors **Day** or **Dong**.', 10, 1
FROM units u JOIN courses c ON c.course_id = u.course_id
WHERE c.slug = 'bisaya-teaser-merkado' AND u.title = 'Sa Merkado'
  AND NOT EXISTS (SELECT 1 FROM lessons l WHERE l.unit_id = u.unit_id AND l.title = 'Tagpila ni?');

INSERT INTO exercises (lesson_id, type, prompt, content, linked_entry_ids, ai_graded, display_order)
SELECT l.lesson_id, v.type, v.prompt, v.content::jsonb,
       ARRAY(SELECT entry_id FROM dataset_entries d WHERE d.language_code = 'ceb' AND d.text = ANY(v.entry_texts) ORDER BY d.entry_id),
       FALSE, v.ord
FROM lessons l, (VALUES
  (1, 'textbook_vs_totoo', 'You want to ask the price of mangoes. Which sounds like Cebu?',
   '{"options":["Pila man ni, Day?","Magkano po ito?"],"answer":"Pila man ni, Day?","textbook":"Magkano po ito?","totoo":"Pila man ni, Day?","explanation":"\"Magkano\" is Tagalog. In Cebu it is \"Pila\" or \"Tagpila\", plus \"Day\" for a female vendor."}',
   ARRAY['Pila man ni?','Day']),
  (2, 'decode_text', 'The vendor says "Barato ra!" What does she mean?',
   '{"options":["It''s cheap!","It''s sold out!","It''s fresh from the farm!"],"answer":"It''s cheap!","explanation":"\"Barato\" = cheap, \"ra\" = just/only."}',
   ARRAY['Barato ra!']),
  (3, 'fill_particle', 'Thank the vendor warmly.',
   '{"sentence":"Salamat ___!","options":["kaayo","man","ra","oy"],"answer":"kaayo","explanation":"\"kaayo\" = very. \"Salamat kaayo\" = thank you very much."}',
   ARRAY['Salamat kaayo!']),
  (4, 'hidden_meaning', 'A friend shrugs and says "Ambot!" when you ask where the jeep stop is. What does it mean?',
   '{"options":["I don''t know!","Follow me!","It''s far!"],"answer":"I don''t know!","explanation":"\"Ambot\" is the Bisaya shrug: I don''t know / whatever."}',
   ARRAY['Ambot!'])
) AS v(ord, type, prompt, content, entry_texts)
WHERE l.title = 'Tagpila ni?'
  AND NOT EXISTS (SELECT 1 FROM exercises e WHERE e.lesson_id = l.lesson_id AND e.display_order = v.ord);

-- ===================== Starter "Tama ba?" pairs =====================
INSERT INTO vote_pairs (language_code, prompt_en, option_a, option_b, source_a, source_b, linked_entry_id)
SELECT 'tl-taglish', v.prompt_en, v.a, v.b, 'textbook', 'dataset',
       (SELECT entry_id FROM dataset_entries d WHERE d.language_code = 'tl-taglish' AND d.text = v.b LIMIT 1)
FROM (VALUES
  ('Nice to meet you!', 'Ako ay nagagalak na makilala ka.', 'Nice to meet you!'),
  ('Stop here, please! (jeepney)', 'Ihinto po ninyo ang sasakyan.', 'Para po!'),
  ('I''m not going anymore, I''m really tired.', 'Hindi na ako pupunta sapagkat ako ay pagod na.', 'd na q ppnta, pgod n tlga aq'),
  ('It''s so hot today!', 'Ang init ngayong araw.', 'Ang init naman ngayon!'),
  ('Let''s eat!', 'Halina at tayo ay kumain.', 'Tara kain!'),
  ('Sorry guys, I can''t come. Next time!', 'Paumanhin, hindi ako makakadalo. Sa susunod na lamang.', 'Sorry guys, d ako makakasama. Next time!')
) AS v(prompt_en, a, b)
WHERE NOT EXISTS (SELECT 1 FROM vote_pairs p WHERE p.prompt_en = v.prompt_en);
