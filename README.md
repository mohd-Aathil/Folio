# Folio

*Every page holds a piece of you.*

Folio is a collaborative digital journal. Each notebook has its own cover, paper and
unique ID. Pages hold rich text, hand-drawn ink and photographs, and they turn like
real paper in reading mode. Notebooks stay private until the owner shares the ID and
approves who comes in.

## Stack

| Layer | Choice |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Tailwind, Zustand, React Router, Lucide |
| Rich text | Tiptap / ProseMirror (`@tiptap/extension-collaboration`) |
| Drawing | Fabric.js 6 (pen, pencil, highlighter, eraser, shapes, stickers, images) |
| Real time | Yjs + Hocuspocus v4 + `@hocuspocus/provider` (WebSocket) |
| Persistence | Yjs documents in SQLite on the collaboration server, IndexedDB cache in the browser |
| Backend | Firebase Auth, Firestore, Cloud Storage (Admin SDK only on the collab server) |
| Page turning | `react-pageflip` |

One page model is used everywhere: the editor, reading mode, page flip and print/PDF
all render the same `PageSurface` (Tiptap text fragment + Fabric artwork rendered as
SVG outside the editor).

## Repository

```
frontend/                 React app (Vite)
  src/features/editor      Hybrid editor: page surface, text layer, canvas layer, panels
  src/features/collaboration  Yjs model, provider hook, awareness, read-only page views
  src/features/{auth,dashboard,notebooks,reading,profile,landing,sharing}
  src/services             Firestore / Storage / Auth access, all rules-aligned
backend/collaboration/    Hocuspocus server: token check, role check, SQLite persistence
firebase/                 firestore.rules, storage.rules, firestore.indexes.json
```

## Requirements

- Node.js 22 or newer (Hocuspocus v4)
- Java 17 or newer for the Firebase Emulator Suite
- Firebase CLI (`npm i -g firebase-tools`)

## Run it locally (free, no billing)

```bash
npm run setup                      # install frontend + collaboration deps

cp frontend/.env.example frontend/.env   # then fill in the web config

# terminal 1 — collaboration server (WebSocket 1234, health 1235)
npm run dev:collab

# terminal 2 — app
npm run dev:frontend               # http://localhost:5173
```

The collaboration server needs no secret key. It checks each user's Firebase ID
token against Google's public signing keys, then reads the notebook and the
member role with that same token through the Firestore REST API. The security
rules decide who may read or edit, so a stranger is refused and a viewer stays
read-only.

To use the Firebase Emulator Suite instead, start `npm run emulators` and pass
the emulator hosts to the server:

```bash
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm run dev:collab
```

If the emulators refuse to start with an old Java, point `JAVA_HOME` at a current JDK
first, for example:

```bash
export JAVA_HOME=/path/to/jdk-21
export PATH="$JAVA_HOME/bin:$PATH"
```

The emulator UI at http://127.0.0.1:4000 shows the seeded Firestore and Storage data.

### Environment variables

`frontend/.env` (all optional in local dev; the emulator defaults are built in):

| Name | Purpose |
| --- | --- |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Web app config for a real project |
| `VITE_USE_EMULATORS` | `true` (default) sends Auth/Firestore/Storage to the emulators |
| `VITE_EMULATOR_HOST` | Emulator host, default `127.0.0.1` |
| `VITE_COLLAB_URL` | WebSocket URL, default `ws://127.0.0.1:1234` |

`backend/collaboration` (process env):

| Name | Purpose |
| --- | --- |
| `PORT`, `HOST` | WebSocket listener, default `1234` / `127.0.0.1`. Set `HOST=0.0.0.0` in a container |
| `FIREBASE_PROJECT_ID` | Defaults to `demo-folio` with the emulators, otherwise `folio-8f5c4` |
| `COLLAB_DB_FILE` | SQLite file, default `./data/collaboration.sqlite` |
| `FIREBASE_AUTH_EMULATOR_HOST`, `FIRESTORE_EMULATOR_HOST` | Both present switches the server to emulator mode |
| `GOOGLE_APPLICATION_CREDENTIALS` | Optional service account. Without it the server runs keyless |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Optional. The same service account as raw JSON or base64, for hosts that only accept env vars |
| `NODE_ENV=production` | Marks a hosted process. It does not change how tokens are checked |
| `AUDIT_LOG=false` | Turns off collab audit lines |

## Commands

```bash
npm run dev:frontend      # Vite dev server on localhost:5173
npm run dev:collab        # Hocuspocus with tsx watch
npm run emulators         # Firebase Emulator Suite, project demo-folio
npm run build             # typecheck + production build (frontend) and tsc (server)
npm run typecheck         # both packages, no emit
```

Deploy the site with `firebase deploy --only hosting,firestore:rules` after a build.

Deploy the collaboration server separately: `render.yaml` describes a free Render
web service built from `backend/collaboration/Dockerfile`. It needs no secret.
The live service is `wss://folio-collaboration.onrender.com` (free plan, project `folio-8f5c4`).
Then set `VITE_COLLAB_URL=wss://<service-host>` in `frontend/.env` and rebuild, so
the site talks to that server.

A free Render service has no permanent disk, so its SQLite file is cleared when
it restarts. That is why every notebook is also saved in Firestore
(`notebooks/{id}/collab/main`): the sync server is only for live editing, and
the Firestore copy survives restarts and is loaded on every device.

## Security notes

- Secrets stay out of git. Only `.env.example` files are tracked; every real
  `.env` is ignored. The Firebase web config in `frontend/.env` is public by
  design: it ships inside the browser bundle. It must not be treated as a secret.
  Keep service account keys and any `FIREBASE_SERVICE_ACCOUNT_JSON` in the host
  settings only.
- Firestore and Storage rules are the authority. A notebook, its pages and its
  files are readable only by its owner and members. A viewer gets a read-only
  socket on the collaboration server.
- The collaboration server keeps the last 60 authentication attempts per
  address per minute, 20 open sockets per account and 60 per address, and caps a
  single WebSocket message at 4 MB.
- Firebase Auth limits new account creation to 100 per hour per IP address. For
  extra brute-force protection, lower the quota of the Identity Toolkit API in
  the Google Cloud console.
- The no-cost Spark plan allows 50,000 document reads and 20,000 writes per day.
  Heavy use needs the Blaze plan. Enable App Check for the web app to reject
  scripts that are not your site.

## Data model (Firestore)

```
users/{uid}                          profile, username, avatar
usernameIndex/{username}             unique username reservation
notebooks/{id}                       title, cover, theme, ownerId, sharing, settings, pageCount
notebooks/{id}/pages/{pageId}        index, title, background
notebooks/{id}/collab/main           full Yjs document backup (base64), written by editors
notebooks/{id}/members/{uid}         role: owner | editor | viewer
notebooks/{id}/accessRequests/{uid}  pending / approved / declined requests
notebooks/{id}/activity/{eventId}    audit trail (create, share, invite, role change)
notebooks/{id}/invitations/{id}      owner-issued invitations
notebookIds/{publicId}               public registry card (title only while sharing is on)
users/{uid}/shared/{notebookId}      denormalised "shared with me" cards
users/{uid}/favorites/{notebookId}   favourites
userPreferences/{uid}                font / theme / notification preferences
```

Live content lives in one Yjs document = one notebook (`notebook:{id}`): a `pages` map,
each page holding a `text` XML fragment (Tiptap) and an `objects` map of serialised
Fabric objects keyed by stable object IDs. The whole document is also stored as a
base64 snapshot in `notebooks/{id}/collab/main` (editors only, 850 000 character cap).
Image binaries go to Cloud Storage (`notebooks/{id}/images/...`), never into Firestore
or Yjs.

### Security model

- Roles are read from Firestore (`notebooks.ownerId`, `members/{uid}.role`) by both the
  Firestore rules and the Hocuspocus `onAuthenticate` hook. A client-supplied role is
  never trusted.
- A public notebook ID only resolves a notebook. It grants nothing: access needs
  membership, an approved request, or an invitation.
- Firestore rules allow page writes only for owners and editors; viewers can read pages
  and activity but not write. Notebook edits by editors are limited to
  `excerpt`, `pageCount` and timestamps. The notebook snapshot (`collab/{docId}`) is readable
  by members and writable only by owners and editors.
- The collaboration server verifies the Firebase ID token with the Admin SDK, then
  binds the requested document name to a notebook the caller owns or belongs to, and
  opens a read-only connection for viewers.
- Storage rules mirror membership for reads, and allow writes only for owners and editors
  (image MIME type, 10 MB limit; avatars 5 MB).
- Notebook deletion, membership changes and role changes go through owner-only rules and
  Firestore transactions; each change writes an activity entry.

## Testing the product by hand

1. Sign up, then create a notebook (title, cover, theme, paper, generated or custom ID).
2. Write on page 1, switch to the pen and draw, add a photo, drop a sticker.
3. Reload: text, ink and images return (IndexedDB first, then the collab server).
4. Open *Reading mode*: page flip, page numbers, print / full screen.
5. Add, duplicate, reorder and delete pages from the page list; insert an image.
6. Settings → Sharing → enable sharing and pick *Ask to join*.
7. In a second browser profile, sign up, *Join with an ID*, send a request.
8. As the owner, approve the request as Viewer, then change the role to Editor in People.
   The second user gains edit tools without reloading; a viewer sees disabled tools and a
   `contenteditable="false"` page.
9. Profile: display name, username, avatar, default handwriting font.

## Known limits

- **Notifications** are not implemented. Requests and role changes are visible in
  Settings (Requests badge, People, History) but there is no inbox collection or bell.
- **No Cloud Functions package.** Privileged membership operations run as owner-only
  Firestore transactions plus strict rules, which keeps the free tier usable. The
  `backend/functions` folder from the original spec was intentionally not created; move
  to Functions if server-side notifications, email or rate limiting are needed.
- **Rate limiting** on ID lookup and request creation is not implemented; it needs a
  server-side component (Functions) or App Check.
- **Cloud Storage needs a billing-enabled project in production.** Locally the Storage
  emulator serves uploads for free. Without billing, image upload will fail on a real
  project; drawing and text still work. Compress before upload (the app downsizes to
  1500 px JPEG).
- **SQLite on the sync server is only a cache.** The durable copy is the Firestore
  snapshot (`notebooks/{id}/collab/main`). For many live instances, also back the Hocuspocus
  server with a shared store (Postgres/Redis via the database extension).
- **PDF export** uses the browser print dialog from reading mode, not a server renderer.
- Google sign-in needs an authorised domain; in local dev only email/password is seeded.
- The dev builds expose `window.__folio`, `__folioDoc` and `__folioCanvas` for debugging.
  They are compiled out of production builds.
