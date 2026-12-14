# Slangwise mobile

The Slangwise app for Android and iOS (and web), built with Expo SDK 58, Expo Router and TypeScript.
It talks to the same Express API as `frontend/` (`/api/*`, JWT bearer auth). No backend changes are needed.

## Run it

```bash
# 1. backend (from the repo root)
cd backend && npm run dev            # http://localhost:5000

# 2. app
cd mobile && npx expo start
```

Scan the QR code with Expo Go on a phone that is on the same Wi-Fi as the computer.
The app finds the API on port 5000 of that computer by itself. Press `a` for the Android emulator or `w` for web.

**Web only:** browsers enforce CORS, so add the Expo web origin to the backend's `.env`:

```
CORS_ORIGIN=http://localhost:5173,http://localhost:8081
```

Native apps send no `Origin` header and need nothing.

**Test accounts:** `npm run seed:demo` (learner) and `npm run admin:create` (admin) in `backend/`.

## Configuration

See `.env.example`. `EXPO_PUBLIC_API_BASE_URL` points a production build at the deployed API.

## Layout

Same architecture as the web app: thin route files, role shells, pages and feature components.

```
src/
  app/                     Expo Router routes only, each a one-line wrapper around a page
    _layout.tsx            fonts, session, toasts, root stack
    welcome / login / signup / cert/[id]
    learn/                 learner area   (tabs: Home, Courses, Studio, Chat, Profile)
    contribute/            contributor area (tabs: Review, Add entry, Mine, Tama ba?, Account)
    admin/                 admin area     (tabs: Courses, Datasets, Review, Users, More)
  users/<role>/
    <Role>.tsx             shell: role guard (ProtectedRoute), NAV, shared state, go(page, {id})
    pages/                 one file per destination
    components/<Feature>/  feature components
  components/              shared UI: ui/ kit, RoleShell, chat/, exercise/, dataset/, Mascot, ...
  lib/                     axios (api, errMsg), session, useApi, ProtectedRoute, tts, feedback, files, config
  interface/               shared types, copied from frontend/src/interface
  theme/tokens.ts          colours, fonts, radii, shadows from the web theme
```

## Differences from the web app

- **Google sign-in** is not wired yet: it needs native OAuth client IDs and a development build. Email and password work for the same accounts.
- **Voice** uses the device's speech engine (expo-speech) instead of the in-browser model.
- **Sound effects** are haptics, and can be turned off on the Profile page.
- **Reordering** (units, lessons, exercises, path courses) uses up and down buttons instead of drag and drop.

## Checks

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```
