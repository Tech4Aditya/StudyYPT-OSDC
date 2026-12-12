# StudyYPT

Gamified study tracker with XP, leagues, avatars and a cyberpunk UI. Single-page app (Tailwind CDN + Firebase Auth/Firestore).

## Screenshots

| Login | Dashboard |
|---|---|
| ![StudyYPT login screen](screenshots/login.png) | ![StudyYPT dashboard with missions, XP stats and upcoming events](screenshots/dashboard.png) |

| Leagues | Leaderboard |
|---|---|
| ![StudyYPT league system: Bronze to Legend](screenshots/leagues.png) | ![StudyYPT leaderboard ranking operatives by monthly XP](screenshots/leaderboard.png) |

> Captured locally from this repo's own UI (`index.html` + `css/style.css` + `js/main.js` rendering) with demo data and a stubbed Firebase backend, so no real account data is shown.

## Architecture

Static single-page app: `index.html` (markup) + `css/style.css` and
`js/main.js` (all rendering and Firebase calls). There is no app server;
the browser talks directly to Firebase Auth/Firestore.

```mermaid
flowchart LR
    subgraph Client["Browser (static hosting)"]
        UI["index.html + css/style.css<br/>js/main.js rendering"]
        C["js/constants.js<br/>avatars, leagues, shop,<br/>achievements, study pass"]
        B["1,000 in-memory bots<br/>(leaderboard filler)"]
    end
    Auth["Firebase Auth<br/>email + password"]
    Private[("artifacts/{appId}/users/{uid}/profile/data<br/>private full profile")]
    Public[("artifacts/{appId}/public/data/profiles/{uid}<br/>public projection")]
    FR[("artifacts/{appId}/public/data/friend_requests/{autoId}")]
    Act[("artifacts/{appId}/public/data/activity/{uid}/logs/{date}")]
    UN[("usernames/{username}")]
    UI -->|sign in / sign up| Auth
    UI <-->|onSnapshot in, setDoc merge out| Private
    Private -->|updatePublicProfile projection on every save| Public
    UI <-->|onSnapshot: leaderboard, leagues, search| Public
    UI <-->|pending → accepted → deleted| FR
    UI -->|increment counters on task completion| Act
    UI -->|unique-username check at signup| UN
    C --> UI
    B --> UI
```

How a typical update flows: completing a task mutates the private profile
(`saveUserData()`), which also refreshes the public projection and bumps
the daily activity counters. Friend requests are a handshake over
`friend_requests` docs (`pending` → `accepted` → deleted) that ends
with both users' private `friends[]` arrays updated.

Full collection/field reference: **[docs/data-model.md](docs/data-model.md)**.

## Structure

```
StudyYPT/
├── index.html            # markup only
├── css/style.css         # all styles
├── js/
│   ├── main.js           # app logic, UI rendering, Firebase calls
│   ├── game-logic.js     # pure XP/league/achievement maths (no DOM/Firestore)
│   ├── constants.js      # avatars, leagues, shop, achievements, study pass
│   └── firebase-config.js
├── tests/                # Node built-in test runner (npm test)
├── .github/workflows/    # Pages deploy (injects API key from secrets) + tests
├── .github/workflows/    # Pages deploy (injects API key from secrets)
├── docs/
│   └── data-model.md     # Firestore collections & fields
├── screenshots/          # README screenshots (demo data, see above)
├── assets/
│   ├── logo/             # StudyYPT.jpg
│   └── leagues/          # bronze … legend league icons
```

## Run locally

ES modules need a server (`file://` will not work):

```
python -m http.server 8000
```

Open http://localhost:8000

## Tests

Pure game logic (XP/levels, leagues, study pass, achievements) lives in
`js/game-logic.js` and is covered by Node's built-in test runner — no
dependencies to install:

```
npm test
```

## Firebase key

The API key is not in the repo.
- Local: copy `js/firebase-key.local.example.js` to `js/firebase-key.local.js` (gitignored) and fill in your values
- Deploy: add repo secret `FIREBASE_API_KEY`, and set Settings -> Pages -> Source to "GitHub Actions".

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Starter issues are created with `bash scripts/create-issues.sh` (needs the GitHub CLI).

## License

[MIT](LICENSE)
