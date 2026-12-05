# Slangwise

**Learn how Filipinos actually talk and text.** Lessons, AI chat partners, a Taglish translator, and natural-sounding text-to-speech.
<img width="1347" height="687" alt="image" src="https://github.com/user-attachments/assets/9c081cb7-b620-4be1-a203-4a756ca96e94" />
<img width="1507" height="716" alt="image" src="https://github.com/user-attachments/assets/6b50372c-3cc6-4516-bee0-5b9a1b0c6745" />
<img width="1497" height="642" alt="image" src="https://github.com/user-attachments/assets/b4326083-159d-4905-8d89-9d3e6247b5a4" />
<img width="1506" height="728" alt="image" src="https://github.com/user-attachments/assets/ccd9d525-9c9f-47c7-8aee-671d146071b8" />
<img width="1500" height="725" alt="image" src="https://github.com/user-attachments/assets/0fa22158-178a-4e77-9097-9befe895f638" />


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

---

## Features

- **Onboarding.** Pick the language you're learning, your goal, and how you want to learn.
- **Lessons and exercises.** Earn XP and streaks. Each course ends with a final chat that awards a certificate.
- **AI chat partners (personas).** Every reply gets a "tunog tao" (sounds human) score and tips.
- **Translator Studio.** Switches between formal, casual, Taglish and text-speak styles, guided by retrieval over the dataset (trigram + pgvector embeddings).
- **Tama ba? voting.** Learners vote on which phrasing sounds more natural, and the votes feed back into the dataset.
- **Text-to-speech.** ElevenLabs, then SapinSapin (local ONNX SpeechT5, Tagalog/Taglish), then the browser's voice.
- **Contributor and Admin Data Studio:**
  - dataset entries with review queue and edit history
  - CSV import and CSV/JSONL export
  - personas, users and activity log

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, React Router, Vite, Tailwind CSS v4, lucide-react |
| Backend | Express 5 (TypeScript, ESM), Zod 4, JWT auth with role guards |
| Database | Neon Postgres, `pg_trgm`, `pgvector` (HNSW), SQL migrations |
| AI | Gemini, Anthropic Claude, or local Ollama (`bge-m3` embeddings) |
| TTS | ElevenLabs (optional), SapinSapin via `onnxruntime`, browser voice fallback |

## Project structure

```
slangwise/
├── package.json        # root build/start scripts
├── render.yaml         # Render blueprint (single web service)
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
SAPINSAPIN_TTS=true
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
| `npm run build` / `npm start` | Production build and start (backend serves the frontend) |

## Roles

| Role | Access |
|---|---|
| `learner` | Lessons, chat, translator, Tama ba? voting, certificates |
| `contributor` | Data Studio for their assigned languages |
| `admin` | Everything: datasets, imports, personas, users, activity |

## Deploy (Render)

1. Push to GitHub, then on Render choose **New > Blueprint** and pick this repo.
2. Fill in the secrets `render.yaml` asks for: `DATABASE_URL`, `GEMINI_API_KEY`.
3. The build runs the migrations automatically, and the health check is `/api/health`.

## License

No license has been chosen yet. All rights reserved by the author.
