# Classidy

Shared project timelines with reminders. Someone starts a project and shares its code; anyone with the code joins with a display name, adds timed activities, and everyone in the project is notified when each activity comes up.

| Folder | What it is | Runs on |
| --- | --- | --- |
| [`mobile/`](mobile) | The Android/iOS app (phones and 7"/10" tablets, portrait and landscape) — React Native with Expo Router | Expo / EAS |
| [`web/`](web) | Landing page, a read-only project viewer at `/p/CODE`, and the **API the app talks to** — Next.js | Vercel |
| [`store-assets/google-play/`](store-assets/google-play) | Play Console graphics exported from the design: 512 icon, 1024×500 feature graphic, phone and 7"/10" tablet screenshots | — |

## How it fits together

```
 Classidy app (Expo)  ──HTTPS──▶  web/ on Vercel  ──▶  Upstash Redis (Vercel Storage)
   local reminders                 /api/projects…
   ▲                                     │
   └──────── Expo push service ◀─────────┘  "Emily added Design review"
```

- **No accounts.** Each install creates a random device key. The API stores only its SHA-256 hash and uses it to know which member is calling. Members are public by name only.
- **Reminders are local notifications**, scheduled on each phone from the project timelines, so they fire on time without a network connection. The app re-syncs when opened, every minute while open, and when a push arrives saying someone added an activity.
- **Data expires** 30 days after a project's last day.

### API

| Method | Path | Who | Does |
| --- | --- | --- | --- |
| `POST` | `/api/projects` | anyone | Start a project → returns its code; caller becomes owner |
| `GET` | `/api/projects/{code}` | anyone with the code | Project, members, activities |
| `POST` | `/api/projects/{code}/members` | anyone with the code | Join (or update your name / push token) |
| `DELETE` | `/api/projects/{code}/members` | member | Leave |
| `POST` | `/api/projects/{code}/activities` | member | Add an activity; pushes to other members |
| `DELETE` | `/api/projects/{code}/activities/{id}` | its author or the owner | Remove an activity |

Members authenticate with `Authorization: Bearer <device key>`.

## Web app

The same app runs in a browser at **https://classidy.site/app**, using the 10" tablet layout (sidebar from 1000px wide, upright tablet layout from 700px, phone layout below that; centred at 1280px on big screens).

- It's built from `mobile/` with `expo export --platform web` by `web/scripts/export-web-app.sh`, which runs automatically before `next build` (the `prebuild` script) and writes to `web/public/app` (not committed). Set `SKIP_WEB_APP=1` to skip it.
- Browser-only pieces: dialogs drawn in the page instead of system alerts (`lib/dialog.tsx`), the browser's date/time inputs (`components/DateTimeField.tsx`; phones use `DateTimeField.native.tsx`), share falls back to copying, click opens an activity's options, live updates use `EventSource`, and reminders show as browser notifications while Classidy is open in a tab.
- Each browser is its own device: projects joined in one browser aren't in another unless you join there too.

## Live updates

Open project screens (in the app and at `/p/CODE` on the website) stay connected to
`GET /api/projects/CODE/events`, a Server-Sent Events stream. The server checks the
project's revision every second and sends `change` the moment anyone joins, leaves,
adds or removes an activity; clients then fetch the project again. Streams last about
4½ minutes, then reconnect (and catch up) on their own.

The red "now" line ticks every second, and today's timeline scrolls to it when opened.

## Deploy the website + API on Vercel

1. In Vercel, **Add New → Project** and import this repository.
2. Set **Root Directory** to `web`. Framework preset: Next.js (detected).
3. Deploy.
4. In the project's **Storage** tab, connect a database, then **redeploy**:
   - **Neon (Postgres)**: adds `DATABASE_URL` (or `STORAGE_DATABASE_URL` with the default prefix). Classidy creates its tables on first use.
   - or **Upstash Redis**: adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
   Without a database the API falls back to in-memory storage, which loses data between requests on Vercel.
5. Optional environment variables: `NEXT_PUBLIC_PLAY_STORE_URL` (landing page buttons), `NEXT_PUBLIC_SUPPORT_EMAIL`, `EXPO_ACCESS_TOKEN` (only if you enable Expo enhanced push security).

Local development:

```bash
cd web
npm install
npm run dev   # http://localhost:3000, in-memory data
```

## Run and build the app

```bash
cd mobile
npm install
# Uses https://classidy.site by default. To use a local API, set EXPO_PUBLIC_API_URL in .env
npx expo start
```

Scan the QR code with **Expo Go** to try it. Local reminders work there; push notifications (the "someone added an activity" ping) need a development or store build.

Building for Google Play with EAS:

```bash
npx eas-cli@latest init                       # links an Expo project and adds its id (needed for push tokens)
npx eas-cli@latest build -p android --profile production
npx eas-cli@latest submit -p android
```

For push on Android you also need to upload FCM credentials once: `npx eas-cli@latest credentials`. The Android package is `com.classidy.app` (change it in `mobile/app.json` before the first upload if you want another).

## Known limits

- Reminders are rescheduled when the app runs (open, foreground, or a push arrives). If someone else changes the timeline while your app has not run since, your phone reminds you of the version it last saw.
- Android may deliver scheduled reminders up to a few minutes late in battery-saving modes; exact alarms would need the `SCHEDULE_EXACT_ALARM` permission and a Play policy declaration.
- iOS keeps at most 64 pending notifications per app, so the app schedules the next 60.
- The web project page is read-only; adding activities happens in the app.
- There is no rate limiting on the API yet. Consider Vercel Firewall rules before a public launch.
