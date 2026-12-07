<div align="center">

# Slangwise

**Learn Filipino the way Filipinos actually talk and text.**<br>
For non-Filipino speakers: partners, friends, expats, travelers and heritage learners.

### [Try it live → slangwise.jianofreo.com](https://slangwise.jianofreo.com)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-5FA04E?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Neon_Postgres-pgvector-4169E1?logo=postgresql&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-4-3E67B1?logo=zod&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Gemini_%7C_Claude_%7C_Ollama-8E75B2?logo=googlegemini&logoColor=white)
![Render](https://img.shields.io/badge/API-Render-46E3B7?logo=render&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/Frontend-GitHub_Pages-222222?logo=githubpages&logoColor=white)
![Last commit](https://img.shields.io/github/last-commit/JianoFreo/slangwise)
![Repo size](https://img.shields.io/github/repo-size/JianoFreo/slangwise)

<br>

<img src="https://github.com/user-attachments/assets/9c081cb7-b620-4be1-a203-4a756ca96e94" alt="Slangwise landing page" width="100%">

</div>

## Screenshots

<img src="https://github.com/user-attachments/assets/6b50372c-3cc6-4516-bee0-5b9a1b0c6745" alt="Slangwise screenshot 2" width="100%">

<img src="https://github.com/user-attachments/assets/b4326083-159d-4905-8d89-9d3e6247b5a4" alt="Slangwise screenshot 3" width="100%">

<img src="https://github.com/user-attachments/assets/ccd9d525-9c9f-47c7-8aee-671d146071b8" alt="Slangwise screenshot 4" width="100%">

<img src="https://github.com/user-attachments/assets/85ba6169-91a9-4dee-90d2-c58df4e88ffa" alt="Slangwise screenshot 5" width="100%">

---

## About the project

Slangwise is for **people who don't speak Filipino yet**: someone dating or married into a Filipino family, an expat or remote worker with Filipino colleagues, a traveler, or a heritage learner who grew up hearing it but never spoke it.

Most courses teach **textbook Tagalog**. It's grammatically correct, but nobody actually talks that way, so learners end up sounding stiff and still can't follow a group chat or a family dinner. Slangwise teaches the Filipino people really use, including **Taglish** (Tagalog mixed with English), text-speak and everyday slang, explained in English.

The app is built around one idea: **sounding natural ("tunog tao", literally "sounds human")**, not just being correct. Every lesson, chat and piece of AI feedback is about how a real Filipino would say it.

### How it works

1. **Sign up in seconds.** Create an account with email and password, or tap **Sign up with Google**: no new password, and your name comes from your Google account. Signing in with Google on an existing account (same email) links the two.
2. **Onboarding.** New learners pick which language they're learning (e.g. Tagalog or Bisaya), their goal (family, partner, travel, work, heritage or just for fun) and how they like to learn. Slangwise then recommends courses that fit.
3. **Courses and lessons.** Short, situation-based lessons ("Ordering food", "Meeting the family", "Small talk at work") with exercise types built for real Filipino:
   - **Textbook vs totoo:** spot which version people actually say.
   - **Fix the textbook:** rewrite a stiff sentence the natural way.
   - **Fill the particle:** add *po*, *naman*, *nga*, *kasi* and other particles.
   - **Decode the text:** read jejemon and shortened text-speak.
   - **Reply to the GC:** answer a group-chat message naturally.
   - **Hidden meaning:** understand what someone really means.
   - **Pick the laugh:** choose the reaction that fits (*HAHAHA*, *char*, *lt*…).
   - **Listen and choose**, and **translate casually**.

   Learners earn XP, level up (Turista → Balikbayan → Kapitbahay → Barkada → Pinoy na Pinoy) and collect badges.

   **Daily streak ("Tuloy-tuloy").** Passing at least one lesson a day (Asia/Manila time) keeps the streak going:
   - The Home card shows the current streak, the last 7 days, and whether today is done or the streak is **at risk** (it resets at midnight Manila time).
   - The **longest streak** is kept as a personal best on Home and Profile.
   - The lesson result screen says when a lesson **extended the streak**; 3- and 7-day streaks earn badges.
   - Only a passed lesson counts. A missed day shows the streak as 0 everywhere, and the next passed lesson starts it again at 1.
4. **Practice chats with AI personas.** Learners chat with AI characters such as **Tita Baby**, **Kuya Driver** and **Barkada Gen Z**, each with their own scenario and personality. Every reply gets:
   - a **tunog tao score** (0–100) for how natural it sounds,
   - what sounded natural and what sounded too formal,
   - a **better version** of what they wrote.
5. **Final chat and certificate.** Each course ends with a "boss" conversation. The learner must reply a minimum number of times and reach the pass mark, scored from the AI's overall judgment plus their per-message scores. Passing awards a shareable certificate.
6. **Translator Studio.** Type any sentence and get it in four styles: **Textbook, Casual, Texting and Gen Z**. It can also check whether your own message sounds machine-written. Answers are grounded in the phrase dataset through hybrid search (trigram similarity plus vector embeddings), so they follow real usage instead of guessing.
7. **"Tama ba?" voting.** Learners see two ways to say the same thing and vote on which sounds more natural. Votes are weighted: contributors and admins count more than learners. The results feed back into the dataset.
8. **Text-to-speech.** Phrases, lessons and chat replies can be played aloud. The voice comes from ElevenLabs when configured, then [SapinSapin](https://www.sapinsapin.ai/), a Filipino AI voice model for natural Tagalog and Taglish speech ([model on Hugging Face](https://huggingface.co/sapinsapin/speecht5_tts-fsc-ONNX)), and finally the browser's own voice as a fallback.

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
| **Google Identity Services** | The official "Sign in with Google" button |
| **lucide-react** | Icons |
| **Transformers.js** (`@huggingface/transformers`) | Optional in-browser text-to-speech |

### Backend
| Tool | Used for |
|---|---|
| **Node.js 24** + **Express 5** (TypeScript, ESM) | REST API |
| **Zod 4** | Request validation and DTOs |
| **jsonwebtoken** + **bcryptjs** | Login, JWT access tokens and password hashing |
| **google-auth-library** | Verifies Google ID tokens for Sign in with Google |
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
| **[SapinSapin](https://www.sapinsapin.ai/)** SpeechT5 ([`sapinsapin/speecht5_tts-fsc-ONNX`](https://huggingface.co/sapinsapin/speecht5_tts-fsc-ONNX)) on **ONNX Runtime** | Local Tagalog/Taglish voice (optional) |
| **Web Speech API** | Browser voice fallback |

### Hosting
| Tool | Used for |
|---|---|
| **GitHub Pages** | Frontend, built and deployed by GitHub Actions on every push to `main` (`.github/workflows/deploy-frontend.yml`) |
| **Render** | Web service (API) |
| **Hostinger DNS** | `slangwise.jianofreo.com` custom subdomain |

## Run it locally

You need **Node.js 24** and a **Neon Postgres** database (the free tier works).

```bash
# backend (http://localhost:5000)
cd backend
cp .env.example .env        # fill in DATABASE_URL, JWT_SECRET and one AI key (GEMINI_API_KEY is free)
npm install
npm run dev                 # applies any new migrations on start
npm run admin:create        # optional: an admin account (ADMIN_* in .env)
npm run seed:demo           # optional: a demo learner with XP, a streak, badges and a certificate

# frontend (http://localhost:5173, /api is proxied to the backend)
cd frontend
cp .env.example .env
npm install
npm run dev
```

### Environment variables

| Where | Variable | Required | Notes |
|---|---|---|---|
| backend | `DATABASE_URL` | yes | Neon connection string |
| backend | `JWT_SECRET` | yes | Long random string |
| backend | `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` | one of them | Without either, a local Ollama model is used |
| backend | `CORS_ORIGIN` | in production | e.g. `https://slangwise.jianofreo.com` |
| backend | `GOOGLE_CLIENT_ID` | no | Turns on Sign in with Google |
| frontend | `VITE_API_BASE_URL` | in production | The API's URL; leave empty locally (the dev server proxies `/api`) |
| frontend | `VITE_GOOGLE_CLIENT_ID` | no | Same value as the backend's; empty hides the Google button |

See `backend/.env.example` for the optional AI, voice and rate-limit settings. `.env` files are git-ignored: never commit them.

### Sign in with Google (optional)

It's free and needs no billing account or card. Without a client ID the app works as before, with email and password only.

1. Create a project at [console.cloud.google.com/projectcreate](https://console.cloud.google.com/projectcreate).
2. Under [Google Auth Platform → Branding](https://console.cloud.google.com/auth/branding), set the app name, support email, home page (`https://slangwise.jianofreo.com`), privacy policy (`https://slangwise.jianofreo.com/privacy.html`) and the authorized domain (`jianofreo.com`). Skip the logo: uploading one requires a review by Google.
3. Under [Audience](https://console.cloud.google.com/auth/audience), choose **External**, then **Publish app**. While it's still in Testing, only the test users you add there can sign in.
4. Under [Clients](https://console.cloud.google.com/auth/clients/create), create a **Web application** client. Add `http://localhost:5173` and `https://slangwise.jianofreo.com` as **Authorized JavaScript origins**; no redirect URIs are needed.
5. Put the client ID in `backend/.env` (`GOOGLE_CLIENT_ID`) and `frontend/.env` (`VITE_GOOGLE_CLIENT_ID`). In production, set `GOOGLE_CLIENT_ID` on Render and `VITE_GOOGLE_CLIENT_ID` as a GitHub Actions variable, then redeploy.

The client ID is public by design (it ends up in the browser), so it's safe in a build. The **client secret** is not used: don't put it anywhere.

### Deploying

- **Frontend:** push to `main`. GitHub Actions builds with the repository variables `VITE_API_BASE_URL` and `VITE_GOOGLE_CLIENT_ID` and publishes to GitHub Pages.
- **Backend:** Render deploys from `render.yaml` (Blueprint). The root `npm run build` builds the frontend and backend and applies migrations (`db:init`); `npm start` runs the API, which also serves its own copy of the frontend. Set `GOOGLE_CLIENT_ID` (and `VITE_GOOGLE_CLIENT_ID` for that copy) in the service's Environment.

## Privacy

What Slangwise collects and why is described in the [Privacy Policy](https://slangwise.jianofreo.com/privacy.html) (`frontend/public/privacy.html`). Keep it up to date when the app starts collecting something new.
