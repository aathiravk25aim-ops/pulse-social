# Pulse - Mini Social Post App 🌊

A clean, mobile-friendly social feed inspired by the TaskPlanet Social page. Create an account, post text and/or a photo, see everyone's posts in a public feed, like and comment - all updating instantly.

**Stack:** React (Vite) - Node.js + Express - MongoDB (Mongoose) - plain CSS (no Tailwind)

## Run it in one click

Requires only [Node.js LTS](https://nodejs.org).

| OS | Do this |
| --- | --- |
| Windows | double-click **`start.bat`** |
| macOS | double-click **`start.command`** (first time: right-click > Open) |
| Linux | run **`./start.sh`** |

The launcher installs the server packages on first run, starts the app and opens it in its own window (Chrome/Edge app mode, or your default browser) at http://localhost:5000.

No database setup needed: if `MONGODB_URI` is not set, an embedded MongoDB starts automatically and keeps your data in `backend/data/`. The very first run downloads the MongoDB engine (~100 MB, one time, needs internet).

## Features

- Sign up / log in with email + password (bcrypt-hashed, JWT session, stays logged in)
- Create post with text, image or both (either one is enough); images are compressed in the browser before upload
- Public feed of everyone's posts with username, content, like count and comment count
- Like / unlike and comment on any post - updates are optimistic, so they show instantly
- Usernames of everyone who liked or commented are saved and shown (tap "Liked by ..." to see the list)
- Cursor-based pagination with infinite scroll (10 posts per page, no duplicates when new posts arrive)
- Extras: glassmorphism UI with animated aurora background, emoji avatars, dark mode
- Hashtags (click to filter), @mentions, emoji picker, drag-and-drop / paste photos
- Feed tabs: Home, Popular (likes + comments), My posts, Saved (bookmarks); live search; keyboard shortcuts (`n`, `/`)
- Trending tags and top creators, profiles with stats, badges and editable bio
- Notifications bell (likes and comments on your posts), double-tap a photo to like, share button
- Delete your own post, skeleton loaders, toasts, photo viewer, installable (PWA manifest)
- Demo data is added to an empty database; try it with **demo@pulse.app / demo1234**

Exactly **two MongoDB collections**: `users` and `posts` (likes and comments are embedded in the post).

## Project structure

```
backend/    Express API  (server.js, src/routes, src/models, src/middleware)
frontend/   React app    (src/components, src/lib)
start.bat / start.command / start.sh   one-click launchers
render.yaml                            Render blueprint for the API
```

### API

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/auth/signup` `/api/auth/login` | returns `{ token, user }` |
| GET | `/api/auth/me` | validate session |
| GET | `/api/posts?cursor=&limit=` | feed, newest first |
| POST | `/api/posts` | `{ text?, image? }` |
| POST | `/api/posts/:id/like` | toggles like |
| POST | `/api/posts/:id/comments` | `{ text }` |
| DELETE | `/api/posts/:id` | author only |

## Development

```bash
npm run setup          # install both apps
npm run dev:api        # API on :5000   (set MONGODB_URI in backend/.env, or leave empty for embedded DB)
npm run dev:web        # React on :5173 (proxies /api to :5000)
npm test               # API smoke test (server must be running)
```

## Deployment

See **DEPLOY-EASY.md** - three steps: free MongoDB Atlas link, double-click `publish.bat` / `publish.command`, click Deploy on Render. One service hosts the API and the website together.

## Notes

- Images are stored as compressed base64 inside the post document, so hosting needs no extra file storage and stays within the two-collection rule.
- Passwords are never stored in plain text; the API returns the same error for unknown email and wrong password.
