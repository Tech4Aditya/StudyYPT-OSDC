# Firestore data model

StudyYPT is a client-only single-page app: all game logic and all Firestore
reads/writes live in `js/main.js`. There is no backend server and no
`firestore.rules` file in this repo — security rules are managed in the
Firebase console (see [Security rules](#security-rules)).

Paths below use `{appId}`, exported from `js/firebase-config.js` (currently
`"studyypt-1fa01"`). Line references point at `js/main.js` unless noted.

## Overview

```
artifacts/{appId}/
├── users/{uid}/profile/data                 private full profile (1 doc per user)
└── public/data/
    ├── profiles/{uid}                        public projection (leaderboard, leagues, search)
    ├── friend_requests/{autoId}              friend-request handshake docs
    └── activity/{uid}/logs/{YYYY-MM-DD}      daily activity counters (write-only today)

usernames/{username}                          top-level: username → { email, uid }
```

Authentication is Firebase Auth (email + password). The Auth `uid` is the
key used everywhere below (`js/main.js:61-130`).

## 1. Private profile — `artifacts/{appId}/users/{uid}/profile/data`

The single source of truth for one user. Written by
`createInitialUserData()` (`js/main.js:265-298`) and by `saveUserData()`
(`js/main.js:300-314`, `setDoc(..., { merge: true })`); read in real time with
`onSnapshot()` in `loadUserData()` (`js/main.js:142-244`).

| Field | Type | Notes |
|---|---|---|
| `uid` | string | Firebase Auth uid |
| `displayName` | string | shown in UI; set at signup / first-time setup |
| `username` | string | lower-cased at signup (`js/main.js:112`) |
| `email` | string | from Firebase Auth |
| `profilePicUrl` | string | avatar URL (mostly `placehold.co` URLs, league icons under `assets/leagues/`) |
| `unlockedAvatars` | string\[\] | avatar ids from `AVATAR_OPTIONS` (`js/constants.js:2-18`); starts as `["default"]` |
| `unlockedTitles` | string\[\] | shop title ids |
| `equippedTitle` | string \| null | shop title id currently equipped |
| `setupComplete` | boolean | false until the first-time display-name modal is completed |
| `createdAt` | string | ISO 8601 timestamp |
| `level` | number | starts at 1; XP needed for next level is `floor(level^1.2 * 100)` |
| `xp` | number | XP progress *within* the current level |
| `coins` | number | soft currency (starts at 50) |
| `sp` | number | Study Points (starts at 5) |
| `monthlyXP` | number | XP this season; drives league + Study Pass tier |
| `totalXP` | number | lifetime XP |
| `totalHoursStudied` | number | lifetime hours from completed/partial tasks |
| `todayXP` | number | XP earned today; reset on new day |
| `tasksCompletedToday` | number | reset on new day; completes are capped at 20/day |
| `tasks` | map: `YYYY-MM-DD` → Task\[\] | see [Task](#task) |
| `events` | Event\[\] | calendar events, see [Event](#event) |
| `dayLabels` | map: `YYYY-MM-DD` → string | one of `productive`, `wasted`, `holiday` |
| `achievements` | Achievement\[\] | per-user copy of the catalogue, see [Achievement](#achievement) |
| `studyPassProgress` | `{ claimedTiers: number[] }` | Study Pass tiers already claimed |
| `friends` | string\[\] | uids of accepted friends |
| `purchasedItems` | string\[\] | initialised to `[]`; currently not written by any purchase path (purchases update `unlockedAvatars`/`unlockedTitles` instead) |
| `seasonHistory` | map: seasonId → `{ xp, league }` | final XP/league of finished seasons |
| `lastLoginDate` | string | `Date.toDateString()` of last login day |
| `lastSeasonId` | string | `"${year}-${monthIndex}"`, month is 0-based (e.g. Dec 2026 → `"2026-11"`) |
| `lastQuoteDate` | string | day the daily quote was last rolled |
| `currentQuoteText`, `currentQuoteAuthor` | string | added lazily by `updateDailyQuote()` (`js/main.js:1147-1151`); absent on a brand-new profile |

Backwards-compatibility fixes run on every load in `loadUserData()`
(`js/main.js:154-228`): missing achievements are merged in from
`MOCK_ACHIEVEMENTS`, `tasks`/`events`/`dayLabels` default to empty, a missing
`totalXP`/`totalHoursStudied` is reconstructed from history, day counters
reset when the calendar day changes, and on season rollover the finished
season's `monthlyXP`/league is archived into `seasonHistory`, then
`monthlyXP` and `studyPassProgress` reset.

### Task

Stored inside `tasks[date]` (`js/main.js:342-354`):

```jsonc
{
  "id": "task_<timestamp>",
  "title": "Physics - motion notes",
  "duration": 1,            // hours
  "subject": "Physics",
  "xp": 30, "coins": 15, "sp": 3,
  "status": "pending"       // "pending" | "completed" | "partial"
}
```

Rewards are derived from duration: `xp = 30` for 1h, otherwise
`30 + (hours - 1) * 20`; `coins = ceil(xp / 2)`; `sp = ceil(xp / 10)`.
Completing awards half rewards for `partial` (`js/main.js:397-449`).

### Event

```jsonc
{
  "id": "event_<timestamp>",
  "title": "Mock exam",
  "date": "2026-12-14",     // YYYY-MM-DD
  "time": "10:00",          // HH:MM, or null
  "description": null       // string, or null
}
```
(`js/main.js:1959-1965`)

### Achievement

Per-user copies of the static catalogue in `MOCK_ACHIEVEMENTS`
(`js/constants.js:39-58`):

```jsonc
{
  "id": "first_mission",
  "name": "First Mission",
  "description": "Complete your first task",
  "icon": "fa-shoe-prints",          // Font Awesome class
  "achieved": false,
  "rarity": "Common"                  // Common | Rare | Legendary | Mythic
}
```

## 2. Public profile — `artifacts/{appId}/public/data/profiles/{uid}`

A deliberately small projection of the private profile, so other users'
clients can build the leaderboard, leagues page, social search and profile
modals without reading anyone's private data. Written on every
`saveUserData()` by `updatePublicProfile()` (`js/main.js:316-331`, merge);
the whole collection is streamed with `onSnapshot()` in `fetchAllUsers()`
(`js/main.js:84-97`).

| Field | Type |
|---|---|
| `uid` | string |
| `displayName` | string |
| `profilePicUrl` | string |
| `monthlyXP` | number |
| `totalXP` | number (defaults to 0) |
| `level` | number |
| `achievements` | Achievement\[\] (same shape as the private copy) |
| `equippedTitle` | string \| null |
| `seasonHistory` | map: seasonId → `{ xp, league }` |

No `email`, `tasks`, `coins`, `sp` or `friends` are copied here.

## 3. Friend requests — `artifacts/{appId}/public/data/friend_requests/{autoId}`

Created with `addDoc()` in `sendFriendRequest()` (`js/main.js:1373-1405`):

```jsonc
{
  "senderId": "<uid>",
  "senderName": "Display name snapshot",
  "senderProfilePic": "https://…",
  "receiverId": "<uid>",
  "status": "pending",          // "pending" | "accepted"
  "createdAt": "<serverTimestamp>"
}
```

Lifecycle:

1. **Send** — a pending doc is created after checking no
   `(senderId, receiverId)` pair exists yet.
2. **Incoming** — the receiver listens with
   `where("receiverId", "==", me), where("status", "==", "pending")`
   (`js/main.js:1279-1293`).
3. **Accept** — the receiver adds `senderId` to their own private
   `friends[]` with `arrayUnion`, then flips the doc to
   `status: "accepted"` (`js/main.js:1407-1427`).
4. **Handshake** — the sender's listener for
   `where("senderId", "==", me), where("status", "==", "accepted")` adds
   `receiverId` to the sender's `friends[]` and **deletes** the request doc
   (`js/main.js:1295-1318`). So `accepted` is a transient state, not a
   permanent record.
5. **Decline** — the doc is simply deleted (`js/main.js:1429-1440`).

## 4. Daily activity — `artifacts/{appId}/public/data/activity/{uid}/logs/{YYYY-MM-DD}`

One doc per user per day, written on task completion by
`updatePublicActivity()` (`js/main.js:383-395`):

| Field | Type | Notes |
|---|---|---|
| `tasksCompleted` | number | `increment(1)` per completion |
| `hoursStudied` | number | `increment(duration)` per completion |

Note: the current client writes these counters but never reads them back —
they exist for future/external aggregation.

## 5. Username registry — `usernames/{username}`

Top-level collection (outside `artifacts/{appId}/…`), written once at
signup (`js/main.js:295-296`):

```jsonc
{ "email": "user@example.com", "uid": "<uid>" }
```

The doc id is the lower-cased username. Signup first `getDoc()`s this path
and rejects the registration if it already exists (`js/main.js:119-124`), so
usernames stay unique. Note there is no matching cleanup on account
deletion (accounts cannot be deleted from the UI today).

## Not in Firestore

- **Static game data** — avatars, league thresholds, shop items, the
  achievement catalogue, Study Pass rewards and quotes live in
  `js/constants.js`; league icons are image files under `assets/leagues/`.
- **Bots** — the leaderboard also shows 1,000 locally generated bot profiles
  (`generateBotProfiles()`, `js/main.js:21-46`). Their daily XP drip is
  kept in `localStorage` (`bot_update_<name>`), not Firestore.
- **Firebase config/API key** — `js/firebase-config.js`, with the real key
  injected at deploy time or supplied via the gitignored
  `js/firebase-key.local.js` (see README).

## Security rules

There is **no rules file in this repo**; rules must be configured in the
Firebase console for each project. The one rule the app itself surfaces
(when a `permission-denied` error occurs on friend requests,
`showPermissionErrorAlert()`, `js/main.js:1265-1272`) is:

```
match /artifacts/{appId}/public/data/friend_requests/{requestId} {
  allow read, create, update, delete: if request.auth != null;
}
```

Keep private profile docs (`users/{uid}/…`) owner-only: the design above
assumes other clients can only read the public projection in
`public/data/profiles`, never the full profile.
