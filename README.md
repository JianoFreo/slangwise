<div align="center">

# Slangwise

**Learn how Filipinos actually talk and text.**<br>
Lessons, AI chat partners, a Taglish translator, and natural-sounding text-to-speech.

[**Live demo → slangwise.jianofreo.com**](https://slangwise.jianofreo.com)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-5FA04E?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Neon_Postgres-pgvector-4169E1?logo=postgresql&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-4-3E67B1?logo=zod&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Gemini_%7C_Claude_%7C_Ollama-8E75B2?logo=googlegemini&logoColor=white)
![Render](https://img.shields.io/badge/Deploy-Render-46E3B7?logo=render&logoColor=black)
![Last commit](https://img.shields.io/github/last-commit/JianoFreo/slangwise)
![Repo size](https://img.shields.io/github/repo-size/JianoFreo/slangwise)

<br>

<img src="https://github.com/user-attachments/assets/9c081cb7-b620-4be1-a203-4a756ca96e94" alt="Slangwise landing page" width="100%">

</div>

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="https://github.com/user-attachments/assets/6b50372c-3cc6-4516-bee0-5b9a1b0c6745" alt="Slangwise screenshot 2"></td>
    <td width="50%"><img src="https://github.com/user-attachments/assets/b4326083-159d-4905-8d89-9d3e6247b5a4" alt="Slangwise screenshot 3"></td>
  </tr>
  <tr>
    <td width="50%"><img src="https://github.com/user-attachments/assets/ccd9d525-9c9f-47c7-8aee-671d146071b8" alt="Slangwise screenshot 4"></td>
    <td width="50%"><img width="1512" height="722" alt="image" src="https://github.com/user-attachments/assets/85ba6169-91a9-4dee-90d2-c58df4e88ffa" />
</td>
  </tr>
</table>

---

## About the project

Most language apps teach **textbook Tagalog**: grammatically correct, but nobody actually talks that way. Slangwise teaches the Filipino people really use in chats, at work and with family, including Taglish, text-speak and Gen Z slang.

The app is built around one idea: **sounding natural ("tunog tao")**, not just being correct. Every part of it, from lessons to AI feedback, scores and teaches how a real Filipino would say something.

### How it works

1. **Onboarding.** New learners pick which language they're learning (e.g. Tagalog or Bisaya), their goal (family, partner, travel, work, heritage or just for fun) and how they like to learn. Slangwise then recommends courses that fit.
2. **Courses and lessons.** Short, situation-based lessons ("Ordering food", "Meeting the family", "Small talk at work") with exercise types built for real Filipino:
   - **Textbook vs totoo:** spot which version people actually say.
   - **Fix the textbook:** rewrite a stiff sentence the natural way.
   - **Fill the particle:** add *po*, *naman*, *nga*, *kasi* and other particles.
   - **Decode the text:** read jejemon and shortened text-speak.
   - **Reply to the GC:** answer a group-chat message naturally.
   - **Hidden meaning:** understand what someone really means.
   - **Pick the laugh:** choose the reaction that fits (*HAHAHA*, *char*, *lt*…).
   - **Listen and choose**, and **translate casually**.

   Learners earn XP and keep daily streaks.
3. **Practice chats with AI personas.** Learners chat with AI characters such as **Tita Baby**, **Kuya Driver** and **Barkada Gen Z**, each with their own scenario and personality. Every reply gets:
   - a **tunog tao score** (0–100) for how natural it sounds,
   - what sounded natural and what sounded too formal,
   - a **better version** of what they wrote.
4. **Final chat and certificate.** Each course ends with a "boss" conversation. The learner must reply a minimum number of times and reach the pass mark, scored from the AI's overall judgment plus their per-message scores. Passing awards a shareable certificate.
5. **Translator Studio.** Type any sentence and get it in four styles: **Textbook, Casual, Texting and Gen Z**. It can also check whether your own message sounds machine-written. Answers are grounded in the phrase dataset through hybrid search (trigram similarity plus vector embeddings), so they follow real usage instead of guessing.
6. **"Tama ba?" voting.** Learners see two ways to say the same thing and vote on which sounds more natural. Votes are weighted: contributors and admins count more than learners. The results feed back into the dataset.
7. **Text-to-speech.** Phrases, lessons and chat replies can be played aloud. The voice comes from ElevenLabs when configured, then a local SapinSapin Tagalog/Taglish model, and finally the browser's own voice as a fallback.

### Data Studio (contributors and admins)

The AI is only as good as its examples, so Slangwise includes a full tool for managing the phrase dataset:

- **Dataset entries:** phrase, standard form, meaning, style, region and language, with search, filters and inline editing.
- **Review queue:** contributors submit entries and other reviewers approve them; you can't approve your own. Editing an approved entry sends it back for review.
- **Edit history:** every change is recorded with who made it and the before/after values.
- **Import and export:** CSV import with a preview step; CSV and JSONL export.
- **External data:** a script that pulls Filipino phrases from Wiktionary and Tatoeba into the review queue.
- **Admin tools:** personas and their sandbox, user roles and languages, vote results and an activity log.

### Roles

| Role | Access |
|---|---|
| `learner` | Lessons, chat, translator, Tama ba? voting, certificates |
| `contributor` | Data Studio for their assigned languages |
| `admin` | Everything: datasets, imports, personas, users, activity |

## Tech stack

### Frontend
| Tool | Used for |
|---|---|
| **React 19** + **TypeScript** | UI |
| **Vite 8** | Dev server and build |
| **Tailwind CSS 4** | Styling, design tokens and animations |
| **React Router** | Routing and role-protected pages |
| **Axios** | API client, with the JWT added to every request |
| **lucide-react** | Icons |
| **Transformers.js** (`@huggingface/transformers`) | Optional in-browser text-to-speech |

### Backend
| Tool | Used for |
|---|---|
| **Node.js 24** + **Express 5** (TypeScript, ESM) | REST API |
| **Zod 4** | Request validation and DTOs |
| **jsonwebtoken** + **bcryptjs** | Login, JWT access tokens and password hashing |
| **cors**, **multer** | Cross-origin rules and CSV uploads |
| **tsx**, **nodemon** | Running TypeScript in development |

### Database
| Tool | Used for |
|---|---|
| **Neon Postgres** (`@neondatabase/serverless`) | Main database |
| **pgvector** (HNSW index) | Vector embeddings for semantic phrase search |
| **pg_trgm** | Fuzzy trigram text matching |
| **SQL migrations** | Additive schema changes tracked in `schema_migrations`; IDs generated by database sequences |

### AI
| Tool | Used for |
|---|---|
| **Google Gemini** (`gemini-flash-lite-latest`) | Default model for chat, grading and translation |
| **Anthropic Claude** (`@anthropic-ai/sdk`) | Alternative provider when an Anthropic key is set |
| **Ollama** (e.g. `qwen2.5-coder:7b`) | Fully local, offline option |
| **bge-m3** embeddings | 1024-dimension vectors for retrieval |
| **Hybrid retrieval** | Trigram + vector similarity, to pick real examples that guide the AI |

### Voice
| Tool | Used for |
|---|---|
| **ElevenLabs** | Hosted natural voice (optional) |
| **SapinSapin SpeechT5** on **ONNX Runtime** | Local Tagalog/Taglish voice (optional) |
| **Web Speech API** | Browser voice fallback |

### Hosting
| Tool | Used for |
|---|---|
| **Render** | Static site (frontend) and web service (API) |
| **Hostinger DNS** | `slangwise.jianofreo.com` custom subdomain |

## Project structure

```
slangwise/
├── package.json        # root build/start scripts
├── backend/
│   └── src/
│       ├── server.ts, app.ts
│       ├── config/       # env, db
│       ├── db/migrations # 001_init … 005_learning_language
│       ├── routes/, middlewares/
│       ├── controllers/<role>/{get,post,update,delete}Requests.controller.ts + dto/
│       ├── services/     # ai/, tts, sapinsapinTts
│       └── scripts/      # initDb, createAdmin, embedDataset, fetchExternalData
├── frontend/
│   └── src/              # App, auth/, lib/, components/, users/<role>/pages
└── tts/                  # optional Python TTS server
```

## Getting started

**Requirements:**
- Node.js 24+
- A [Neon](https://neon.tech) Postgres database
- One AI provider: a Gemini key, an Anthropic key, or [Ollama](https://ollama.com) running locally

```bash
git clone https://github.com/JianoFreo/slangwise.git
cd slangwise
npm --prefix backend install
npm --prefix frontend install
```

Create `backend/.env`:

```env
DATABASE_URL=postgres://...
JWT_SECRET=change-me

# AI: set one of these, or leave both empty to use Ollama
GEMINI_API_KEY=
ANTHROPIC_API_KEY=
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5-coder:7b
EMBED_MODEL=bge-m3

# Optional TTS
ELEVENLABS_API_KEY=
ELEVENLABS_VOICE_ID=
SAPINSAPIN_TTS=0          # 1 = local SapinSapin voice (heavy, keep off on free hosting)
```

Set up the database and an admin account, then run the app:

```bash
npm --prefix backend run db:init          # apply migrations (additive, tracked)
ADMIN_USERNAME=admin ADMIN_PASSWORD=secret npm --prefix backend run admin:create

npm run dev:backend    # http://localhost:5000
npm run dev:frontend   # http://localhost:5173 (proxies /api to :5000)
```

### Useful scripts

| Command | What it does |
|---|---|
| `npm --prefix backend run db:init` | Apply pending SQL migrations |
| `npm --prefix backend run admin:create` | Create an admin from `ADMIN_USERNAME` / `ADMIN_PASSWORD` |
| `npm --prefix backend run db:embed` | Compute embeddings for dataset entries |
| `npm --prefix backend run data:fetch` | Import curated Filipino phrases (Wiktionary, Tatoeba) for review |

## Deploy (Render)

Two Render services, with the frontend on a custom subdomain:

| Service | Type | Root dir | Build / start | Environment |
|---|---|---|---|---|
| `slangwise` | Static site | `frontend` | `npm install && npm run build`, publish `dist` | `VITE_API_BASE_URL=https://slangwise-server.onrender.com` |
| `slangwise-server` | Web service | `backend` | `npm install && npm run build` / `npm run start` | `DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `CORS_ORIGIN=https://slangwise.jianofreo.com` |

- **Static site rewrite:** `/*` → `/index.html` (Rewrite), so deep links like `/learn` load.
- **Custom domain:** `slangwise.jianofreo.com` is a CNAME to `slangwise.onrender.com`.
- **Health check:** `/api/health`.
- **Migrations:** run `npm --prefix backend run db:init` after adding a new migration file.

## License

No license has been chosen yet. All rights reserved by the author.
