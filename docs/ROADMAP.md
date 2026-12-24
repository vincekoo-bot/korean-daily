# Product roadmap and changelog

How the app improves from real use. Updated every Thursday after the weekly review.

## The loop

1. **Capture (every day).** The Feedback button on every screen saves a reason and note, tied to the lesson and phrase on screen. The app also logs, on the device only, what is practiced, rated blanked or effort, mic scores, lesson picks and words added. Code: `feedback.js`.
2. **Sync (automatic).** Signed in, the app uploads events and feedback to Supabase (project `korean-daily`, ref `jezjizupnfewaczejzcy`, Seoul region) and merges progress across devices. Code: `sync.js`. Offline or signed out, data waits on the device. "My notes" in the footer can copy a summary as a fallback.
3. **Review (Thursdays, about 9:40 Seoul).** Claude queries the week's `events` and `feedback` rows plus this file and posts a short report: what was hard, what feedback came in, and the 2 or 3 changes recommended next. Vincent picks what to build.
4. **Ship.** Each shipped change gets an entry at the top of `changelog.js` with the next version number. The app shows it as "What's new".

## Now (picked for the next version)

- **Make finishing easy** (picked 2026-12-21, shipped v1.9): Quick 5 session, resume at the exact phrase, "2 left" nudges. Check at the next review: do opens now end in finished days?

## Backlog

Ordered by expected value. Source in brackets: [V] Vincent asked, [U] seen in usage, [P] product plan.

| Idea | Why | Source |
|---|---|---|
| Acoustic pronunciation scoring (e.g. Azure pronunciation assessment, supports ko-KR) | Today's "What to fix" infers sounds from the words speech recognition heard; a scorer that listens to the audio catches errors the recognizer auto-corrects. Needs audio sent to a server, so opt-in and a privacy note | [V] |
| Batchim (받침) mini-drills | Weakest tracked contrast: batchim 50% (6 misses of 12) | [U] |
| Placement check for new users | Start each learner at the right level | [P] |
| Onboarding: interests, level, who you speak with | Builds each learner's recommended path | [P] |
| Native or recorded audio per line | Device voices vary in quality | [P] |
| Native iOS wrapper (Capacitor) | App Store, reliable mic, notifications | [P] |
| More categories: parenting and school, golf, baseball, movies | Personal-interest content | [V] |

## Weekly reviews

- **2026-12-24 (week 2).** No practice events synced since Dec 15, so v1.9 (Quick 5, resume) is untested by real use. No feedback. Server progress row still holds Dec 14 state. Next review: confirm sync shows "Synced" on each device, then judge v1.9.
- **2026-12-17 (week 1).** Opened 17 times over 3 days (Dec 10, 14, 15), mostly to set up sign-in and try new versions (v1.5 to v1.8). Lesson e1 (Everyday reactions) started, never finished; 0 phrases rated; 2 mic checks (best 85%). No feedback notes. Sound tracker: batchim 50%, others 83 to 100%. Fixed: sign-in tokens from email links were being logged as a screen name (2 rows redacted, logging now records only screen names); "start" now logged once per lesson per day.

## Decisions log

- 2026-12-10: First version sent feedback weekly through a GitHub issue. Replaced the same day (v1.5) by Supabase accounts and sync at Vincent's request.
- 2026-12-10: Backend is Supabase. Email sign-in (code or link), row-level security so each user sees only their own rows, progress merged per field so no device loses practice. Recordings stay on device. The same schema serves many users and a future iOS app (supabase-swift).
- 2026-12-14 (v1.6): Vincent asked to stay signed in, for pinpointed pronunciation help, and for a home screen. Added Home view (default), installable PWA (manifest, icons, offline service worker), sign-out scoped to one device, persistent storage request, and `pron.js` (syllable-level "What to fix" with mouth/tongue tips). Signed-out reports were new browsers/storage (a new device id and a Chrome session on 12-14), not expiring sessions: server sessions never expire.
- Tables: `progress` (one JSON row per user), `events` (usage log), `feedback` (notes, with `status` for triage).

## Shipped

See `changelog.js` (shown in the app as "What's new"). v1.4 added this loop and v1.5 added sync (both 2026-12-10).
