# Bingo Bit Rewards

Production-oriented Expo + Firebase rewards platform with:

- Expo React Native app code in [`src/`](/c:/Users/cjkis/OneDrive/文档/bingo-bit-rewards/src)
- Firebase Cloud Functions in [`backend/`](/c:/Users/cjkis/OneDrive/文档/bingo-bit-rewards/backend)
- Firestore rules in [`firestore.rules`](/c:/Users/cjkis/OneDrive/文档/bingo-bit-rewards/firestore.rules)

## Startup

Use Node `20.19.4` for this project. Expo SDK `54.0.0` requires Node `20.19.x` minimum, and this repo is pinned to the supported LTS range in [`package.json`](/c:/Users/cjkis/OneDrive/文档/bingo-bit-rewards/package.json) and [`.nvmrc`](/c:/Users/cjkis/OneDrive/文档/bingo-bit-rewards/.nvmrc).

### First-time setup

```powershell
cmd /c npm install
```

Copy [`.env.example`](/c:/Users/cjkis/OneDrive/文档/bingo-bit-rewards/.env.example) to `.env` and fill in the Firebase values.

Required environment variables:

- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `EXPO_PUBLIC_FIREBASE_APP_ID`
- `EXPO_PUBLIC_APP_SCHEME`

Keep `.env` local only. This repository should track [`.env.example`](/c:/Users/cjkis/OneDrive/文档/bingo-bit-rewards/.env.example), not live secrets.

### Start Expo

```powershell
cmd /c npx expo start -c
```

Equivalent npm script:

```powershell
cmd /c npm run start:clear
```

## Verification Commands

```powershell
cmd /c npm run typecheck
cmd /c npm run build --prefix backend
cmd /c npm test --prefix backend
```

## Fastest Free Deploy

The fastest free deploy for this repo is the Expo web build on Firebase Hosting. This repo already points at Firebase project `bingo-bit-rewards-fdf22`, and Hosting is now configured to serve the exported `dist/` folder with SPA rewrites.

Build the web app:

```powershell
cmd /c npm run build:web
```

Deploy it:

```powershell
cmd /c npx firebase-tools login
cmd /c npx firebase-tools deploy --only hosting
```

If you prefer npm scripts after logging in once:

```powershell
cmd /c npm run deploy:web
```

Firebase will print a Hosting URL when deploy finishes. On the free tier, this is usually the quickest path to get a shareable live link without setting up a server.

## Approved User Import

Use [`scripts/import-approved-users.js`](/c:/Users/cjkis/OneDrive/文档/bingo-bit-rewards/scripts/import-approved-users.js) to import approved students and faculty.

```powershell
cmd /c node scripts/import-approved-users.js --file students.xlsx --sheet Students --faculty-sheet Faculty --dry-run true
```

The importer validates campus emails before writing and only creates Firebase Auth users when a password is explicitly available.

## Why `EXPO_NO_DEPENDENCY_VALIDATION=1` is set

Expo CLI performs a remote dependency validation request to Expo's API before Metro finishes starting. In environments where outbound HTTPS access to `api.expo.dev` is blocked, that validation crashes startup even though the project itself is otherwise valid.

This project sets `EXPO_NO_DEPENDENCY_VALIDATION=1` in local env files so Metro can start reliably for development. This only skips Expo's version-check network call. It does not affect Firebase config or app runtime logic.

Use `EXPO_OFFLINE=1` only as a fallback when you intentionally want all Expo network requests disabled.

## Windows notes

If PowerShell blocks `npm` scripts because of execution policy, use `cmd /c npm ...` or `cmd /c npx ...`.

The current project path inside OneDrive is supported. Startup and verification were run from this workspace after the fixes above.
