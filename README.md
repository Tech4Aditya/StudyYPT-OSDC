# StudyYPT

Gamified study tracker with XP, leagues, avatars and a cyberpunk UI. Single-page app (Tailwind CDN + Firebase Auth/Firestore).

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
