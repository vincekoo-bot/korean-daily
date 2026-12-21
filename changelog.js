// What's new, as data. The newest entry comes first, and its `v` is the app version.
// Ship a user-visible change: add an entry at the top, using the next version number.
window.KD_CHANGELOG = [
  { v: '1.9', date: '2026-12-21', items: [
    'Short on time? Tap "Quick 5" on Home: five phrases in about 5 minutes, and the day still counts toward your streak.',
    'Stopped partway? The lesson now picks up at the exact phrase where you left off, even on a later day.',
    'A nudge near the end: "Just 2 more and today counts." Home shows how many are left.'
  ]},
  { v: '1.8', date: '2026-12-15', items: [
    'New look built for speaking practice. On your phone the tabs sit at the bottom, in thumb reach.',
    'Practice is now a focus screen: one phrase at a time, a progress bar on top, a big mic in the middle, and the rating buttons docked at the bottom.',
    'Speech levels have their own colours everywhere: 반말 green, 요 blue, 습니다 purple.',
    'Lessons have filter chips (Not done, Essentials, each category) and a Preview for every lesson. Home shows your week at a glance.'
  ]},
  { v: '1.7', date: '2026-12-14', items: [
    'Sign in with a password. Set one once (from Home while signed in), then sign in on any device with no email link.',
    'The email sign-in link is still there for a first sign-in or a forgotten password.'
  ]},
  { v: '1.6', date: '2026-12-14', items: [
    'New Home screen: today\'s lesson with Start or Continue, your streak, weakest sound, and words to fill in. Tap the house or the app name to get back to it.',
    'After you speak, "What to fix" points to the exact syllables that came out wrong, says what it heard instead, and tells you how to move your mouth or tongue, with a button to hear that word slowly.',
    'Sounds that are the same in Seoul speech (like 애 and 에) no longer count against your score.',
    'Add the app to your Home Screen or Dock for a one-tap icon. It opens to Home, works offline, and stays signed in.',
    'You stay signed in until you tap Sign out, and signing out on one device no longer signs out the others.'
  ]},
  { v: '1.5', date: '2026-12-10', items: [
    'Sign in with your email to sync. Your progress stays the same on your computer and iPad.',
    'Feedback and practice data now reach the Thursday review on their own. No weekly send needed.',
    'Voice recordings stay on your device and are never uploaded.'
  ]},
  { v: '1.4', date: '2026-12-10', items: [
    'Feedback button on every screen. Tap it when a phrase feels wrong, too hard, too easy, or when you have an idea.',
    'The app now keeps a private log on this device of what you practice, blank on and score low on.',
    'Every Thursday, a "Send this week to Claude" banner sends your notes and a short usage summary for the weekly review.',
    'Version number and this "What\'s new" note.'
  ]},
  { v: '1.3', date: '2026-12-10', items: [
    'Recommended path: 8 essential lessons mixed in with your interests.',
    'Lessons are grouped by category and tagged with a level.'
  ]},
  { v: '1.2', date: '2026-12-10', items: [ 'Back and Next buttons to move through each lesson.' ]},
  { v: '1.1', date: '2026-12-10', items: [ 'Picks the most natural Korean voice on your device, with a voice picker.' ]},
  { v: '1.0', date: '2026-12-10', items: [ 'First version: daily scene, capped warm-up, one grammar why, speech-level switch, mic check and playback.' ]}
];
