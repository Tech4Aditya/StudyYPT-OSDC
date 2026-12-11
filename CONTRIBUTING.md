# Contributing to StudyYPT

Thanks for helping out. This guide gets you from zero to a merged PR.

By contributing you agree your work is released under the project's [MIT License](LICENSE) and that you follow the Code of Conduct (be respectful, no harassment, assume good faith).

## 1. Find something to work on

- Browse [issues](../../issues). Start with `good first issue`; `help wanted` are bigger tasks.
- **Comment on the issue and wait to be assigned** before you start. One person per issue, so nobody wastes work.
- Want to do something not listed? Open an issue first and describe it. Do not send a surprise 2000-line PR.

## 2. Set up locally

```bash
git clone https://github.com/<your-username>/StudyYPT.git
cd StudyYPT
git remote add upstream https://github.com/Tech4Aditya/StudyYPT.git
```

### Firebase (use your own project)

The app needs Firebase Auth + Firestore. **Create your own free Firebase project. Do not ask for or use the maintainer's key.**

1. [Firebase Console](https://console.firebase.google.com) -> Add project.
2. Build -> Authentication -> Sign-in method -> enable **Email/Password**.
3. Build -> Firestore Database -> Create database (test mode is fine locally).
4. Project settings -> General -> Your apps -> Add web app -> copy the config.
5. Create your local config (gitignored):
   ```bash
   cp js/firebase-key.local.example.js js/firebase-key.local.js
   ```
   Paste your values into `js/firebase-key.local.js`.

Run it (ES modules need a server, `file://` will not work):

```bash
python -m http.server 8000
# open http://localhost:8000
```

> **Never commit keys.** `js/firebase-key.local.js` is gitignored. Before every commit run `git status` and `git diff --cached` and look for secrets. If you leak one, tell a maintainer immediately so it can be rotated.

## 3. Make your change

```bash
git fetch upstream
git checkout -b feat/short-description upstream/main
```

Branch prefixes: `feat/`, `fix/`, `docs/`, `refactor/`, `chore/`.

Rules:
- Keep PRs small and focused: one issue, one PR.
- Match the existing style: ES modules, 2-4 space indent consistent with the file, no new global variables.
- No secrets, no personal data, no large binaries.
- UI changes: attach a before/after screenshot.
- Do not reformat files you are not changing. It makes review impossible.
- Test by hand: login, add a task, complete it, check the leagues page, and check the browser console is clean.

## 4. Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org):

```
feat(tasks): add recurring task option
fix(auth): handle empty username on first setup
docs: explain Firebase setup
```

## 5. Open the pull request

```bash
git push origin feat/short-description
```

Open a PR against `main`. In the description:
- Write `Closes #<issue-number>` so the issue auto-closes.
- Say what changed and why, and how you tested it.
- Fill in the PR checklist.

Reviews usually come within a few days. Respond to comments by pushing more commits to the same branch. Do not open a new PR.

## 6. Report bugs and security problems

- Bugs: open an issue with steps to reproduce, expected vs actual behaviour, browser and OS.
- Security problems (leaked keys, Firestore rule holes): do **not** open a public issue. Use GitHub's **Security -> Report a vulnerability** on the repo.

## Programme participants (OSDC and similar events)

- Follow the same flow: claim an issue by commenting, one PR per issue, link it with `Closes #n`.
- Quality over quantity. Spam, trivial whitespace PRs and unclaimed work will be closed.
- Do not copy code from other projects without checking its license is compatible with MIT.

## License

MIT. See [LICENSE](LICENSE).
