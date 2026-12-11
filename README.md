# StudyYPT

Gamified study tracker with XP, leagues, avatars and a cyberpunk UI. Single-page app (Tailwind CDN + Firebase Auth/Firestore).

## Structure

```
StudyYPT/
├── index.html            # markup only
├── css/style.css         # all styles
├── js/
│   ├── main.js           # app logic, UI rendering, Firebase calls
│   ├── constants.js      # avatars, leagues, shop, achievements, study pass
│   └── firebase-config.js
├── assets/
│   ├── logo/             # StudyYPT.jpg
│   └── leagues/          # bronze … legend league icons
└── archive/              # old snapshots, kept for reference only
```

## Run locally

ES modules need a server (`file://` will not work):

```
python -m http.server 8000
```

Open http://localhost:8000
