# Daily Korean speaking: structure and roadmap

The app starts as a personal web app. The long-term goal is an App Store app for other learners. Everything below is organized so that content and code can grow toward that goal.

## Files

| File | What it holds |
|---|---|
| `index.html` | The app: UI, daily session flow, speech check, recordings, review scheduling, local progress. |
| `content.js` | All lesson content as data (`window.KD_CONTENT`). Add lessons here, not in the app code. |
| `docs/STRUCTURE.md` | This file. |
| `changelog.js` | Version history as data (`window.KD_CHANGELOG`). The top entry is the app version and feeds "What's new". |
| `feedback.js` | Feedback button, on-device usage log, Thursday send, version and "What's new". See `docs/ROADMAP.md`. |
| `sync.js` | Supabase sign-in and sync: merges progress across devices and uploads events and feedback. `vendor/supabase.js` is the client library, kept in the repo so the app has no CDN dependency. |
| `docs/ROADMAP.md` | Feedback loop, backlog and decisions. |

## Content model (`content.js`)

- `levels`: `1 Starter`, `2 Everyday`, `3 Confident`.
- `categories`: areas of life. `essentials` is for every learner. The rest map to interests, such as family, food, travel, work and hobbies.
- `order`: the recommended path. Essentials come first, mixed in with interest lessons. The app picks the first lesson in `order` that hasn't been done yet. Once every lesson is done, it picks the one done longest ago.
- `lessons[]`: one lesson per real-life scene.
  - `id` stays the same forever, because review data and recordings are keyed on `id` and the line index.
  - `title`, `kt` (Korean title), `category`, `level`, `essential` (bool), `tags` (interests such as golf or kids), and `who` (who you're speaking to and at what speech level).
  - `lines`: `[English, Korean, optional "sounds like" note]`. Five lines per lesson.
  - `why`: one grammar point, given as `t` (title), `b` (explanation) and `ex` (`[Korean, English]` examples).
  - `lvl`: one sentence in three speech levels, `f` (반말), `s` (polite 요) and `b` (formal 습니다).
- `sounds[]`: pronunciation groups (contrast key, tip, and minimal pairs) used by the tracker and drills.

Rules for new content: keep `id`s stable, never reuse one, and keep 5 lines per lesson. Every lesson needs `category`, `level`, `who`, `why` and `lvl`.

## Learning design (what we've learned from use)

- Recall beats recognition. The learner sees English and speaks Korean, then compares.
- Review is capped at 6 per day, so it never turns into a growing pile. Ratings: easy (spacing grows), effort (tomorrow), blanked (start over).
- One grammar "why" per lesson, tied to a phrase the learner just said.
- Every lesson practices switching speech levels.
- Speech recognition marks mismatched syllables and tallies typical contrasts (ㅓ/ㅗ, plain/tense/aspirated consonants, ㅡ/ㅜ, batchim).
- The mic both checks and records. The latest take per phrase is kept so the learner can compare it with the model audio.

## Roadmap toward an App Store app

1. **Onboarding:** choose interests (categories and tags), a starting level, and who you speak Korean with (partner, family, coworkers). Then build `order` per user from essentials plus their picks.
2. **Placement and levels:** a short speaking placement test. Unlock level 2 or 3 lessons once level 1 essentials hold up in review.
3. **Content growth:** more categories (school and parenting, dating, real estate, banking and phone plans, church, military and family events). Aim for 10 or more lessons per category per level, with a native-speaker review of every lesson.
4. **Audio:** recorded or neural model audio per line, instead of device voices.
5. **Accounts and sync:** sign-in, with progress synced across devices.
6. **Native app:** wrap the web app (for example with Capacitor), or rebuild it natively, for App Store distribution, reliable mic and speech access, and notifications for streak reminders.
7. **Feedback:** better pronunciation scoring (phoneme-level), and a conversation mode with an AI partner at the learner's level.
