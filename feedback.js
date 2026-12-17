// Feedback, usage log, version and "What's new".
// Kept apart from index.html so lesson/app work and product-loop work don't collide.
//
// Events and feedback are written to localStorage first (works offline), then sync.js
// uploads them to the learner's account when signed in. Event shape: {t, type, av, ...fields}.
// Signed out, the footer offers "Copy my notes" as a manual fallback.
(function () {
  const LOG_KEY = 'kd.events.v1', FB_KEY = 'kd.feedback.v1', META_KEY = 'kd.meta.v1';
  const MAX_EVENTS = 4000, MAX_AGE_DAYS = 120, DAY = 864e5;
  const CL = window.KD_CHANGELOG || [];
  const VERSION = (CL[0] && CL[0].v) || '0';
  window.KD_VERSION = VERSION;

  const read = (k, d) => { try { const j = JSON.parse(localStorage.getItem(k) || 'null'); return j == null ? d : j } catch (e) { return d } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  const meta = Object.assign({ lastSent: 0, seen: '', did: 'd' + Math.random().toString(36).slice(2, 10), first: Date.now() }, read(META_KEY, {}));
  write(META_KEY, meta);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- usage log ----------
  function log(type, data) {
    const list = read(LOG_KEY, []);
    // A day's session is rebuilt on each open until the learner acts, so count 'start' once per lesson per day.
    if (type === 'start') { const day = new Date().toDateString(); if (list.some(e => e.type === 'start' && e.lesson === (data && data.lesson) && new Date(e.t).toDateString() === day)) return }
    list.push(Object.assign({ t: Date.now(), type, av: VERSION }, data || {}));
    const cut = Date.now() - MAX_AGE_DAYS * DAY;
    let out = list.filter(e => e.t >= cut);
    if (out.length > MAX_EVENTS) out = out.slice(-MAX_EVENTS);
    write(LOG_KEY, out);
  }
  window.KD_LOG = log;
  // Only log the screen name. The hash briefly holds sign-in tokens after an email link.
  function curView() { const v = (location.hash || '#home').slice(1); return /^[a-z]{1,20}$/.test(v) ? v : (/access_token|error/.test(v) ? 'signin' : 'other') }
  log('open', { view: curView(), ua: /iPad|iPhone/.test(navigator.userAgent) ? 'ios' : /Android/.test(navigator.userAgent) ? 'android' : 'desktop' });
  window.addEventListener('hashchange', () => log('view', { view: curView() }));

  // ---------- phrase lookup ----------
  const C = window.KD_CONTENT || { lessons: [] };
  function phraseText(id) {
    const m = /^([a-z]+\d+)-(\d+|lv[fsb])$/.exec(id || ''); if (!m) return '';
    const sc = C.lessons.find(s => s.id === m[1]); if (!sc) return '';
    if (m[2].startsWith('lv')) return sc.lvl && sc.lvl[m[2][2]] || '';
    const l = sc.lines[+m[2]]; return l ? l[1] : '';
  }
  const lessonTitle = id => { const sc = C.lessons.find(s => s.id === id); return sc ? sc.title : id };

  // ---------- styles ----------
  const css = document.createElement('style');
  css.textContent = `
  .kd-fab{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));z-index:50;background:var(--ind);color:#fff;border-radius:999px;box-shadow:0 8px 24px -10px rgba(0,0,0,.5);display:flex;align-items:center;gap:6px}
  .kd-banner{max-width:760px;margin:12px auto 0;padding:0 max(4vw,14px)}
  .kd-banner>div{background:var(--ind2);border:1px solid var(--line);border-radius:16px;padding:12px 14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  .kd-banner b{font-family:"Gothic A1",sans-serif}.kd-banner .grow{flex:1 1 220px}
  .kd-banner ul{margin:6px 0 0;padding-left:18px;font-size:14px}
  .kd-btn{background:var(--red);color:#fff}.kd-btn2{background:transparent;border:1px solid var(--line)}
  .kd-foot{max-width:760px;margin:-40px auto 90px;padding:0 max(4vw,14px);font-size:13px;color:var(--soft);display:flex;gap:14px;flex-wrap:wrap}
  .kd-foot button{min-height:32px;padding:0;background:none;color:var(--soft);text-decoration:underline;font-weight:400}
  .kd-modal{position:fixed;inset:0;z-index:60;background:rgba(10,14,30,.55);display:flex;align-items:flex-end;justify-content:center}
  .kd-sheet{background:var(--card);color:var(--ink);width:min(560px,100%);max-height:90vh;overflow:auto;border-radius:20px 20px 0 0;padding:20px;padding-bottom:max(20px,env(safe-area-inset-bottom))}
  @media(min-width:700px){.kd-modal{align-items:center}.kd-sheet{border-radius:20px}}
  .kd-sheet h2{font-size:20px;margin-bottom:6px}.kd-sheet p{margin:6px 0;color:var(--soft);font-size:14px}
  .kd-chips{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
  .kd-chips button{min-height:38px;background:var(--ind2);border:1px solid var(--line);font-weight:500;font-size:14px;padding:0 12px}
  .kd-chips button.on{background:var(--ind);color:#fff;border-color:var(--ind)}
  .kd-sheet textarea{width:100%;min-height:90px;border:1px solid var(--line);border-radius:12px;padding:10px;background:var(--bg)}
  .kd-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
  .kd-pre{white-space:pre-wrap;font-size:12px;background:var(--ind2);border-radius:12px;padding:10px;max-height:240px;overflow:auto}
  .kd-toast{position:fixed;left:50%;bottom:80px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:12px;z-index:70;font-size:14px}`;
  document.head.appendChild(css);

  function toast(msg) { const t = document.createElement('div'); t.className = 'kd-toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600) }
  function modal(html) {
    const m = document.createElement('div'); m.className = 'kd-modal'; m.innerHTML = '<div class="kd-sheet" role="dialog" aria-modal="true">' + html + '</div>';
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-kd=close]')) m.remove() });
    document.body.appendChild(m); return m;
  }

  // ---------- feedback ----------
  const KINDS = [['hard', 'Too hard'], ['easy', 'Too easy'], ['korean', 'Korean sounds wrong or unnatural'], ['translation', 'Translation is off'], ['audio', 'Audio or voice problem'], ['mic', "Mic didn't get me"], ['idea', 'Idea or want this'], ['bug', 'Something broke'], ['note', 'Note to self']];
  function context() {
    let c = {}; try { c = (window.KD_CTX && window.KD_CTX()) || {} } catch (e) { }
    c.view = c.view || curView();
    return c;
  }
  function ctxLabel(c) {
    const bits = [];
    if (c.lesson) bits.push(lessonTitle(c.lesson));
    if (c.phrase) bits.push('"' + (phraseText(c.phrase) || c.phrase) + '"');
    else bits.push(c.view + ' screen');
    return bits.join(' · ');
  }
  function openFeedback() {
    const c = context(); let kind = null;
    const m = modal('<h2>Feedback</h2><p>About: ' + esc(ctxLabel(c)) + '</p>' +
      '<div class="kd-chips">' + KINDS.map(([k, n]) => '<button data-k="' + k + '">' + esc(n) + '</button>').join('') + '</div>' +
      '<textarea id="kd-note" placeholder="Optional: what happened, or what you\'d want instead"></textarea>' +
      '<p>' + (signedIn() ? 'Saved and synced to your account for the Thursday review.' : 'Saved on this device. Sign in (bottom of the page) so it reaches the Thursday review.') + '</p>' +
      '<div class="kd-row"><button class="kd-btn" data-kd="save">Save</button><button class="kd-btn2" data-kd="close">Cancel</button></div>');
    m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; m.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)) });
    const keep = () => {
      const note = m.querySelector('#kd-note').value.trim();
      if (!kind && !note) { toast('Pick a reason or type a note'); return null }
      const fb = { t: Date.now(), kind: kind || 'note', note, av: VERSION, ...c, ko: c.phrase ? phraseText(c.phrase) : '' };
      const all = read(FB_KEY, []); all.push(fb); write(FB_KEY, all.slice(-300));
      log('feedback', { kind: fb.kind, lesson: c.lesson, phrase: c.phrase }); return fb;
    };
    m.querySelector('[data-kd=save]').onclick = () => { if (keep()) { m.remove(); toast('Saved. Thanks!'); refreshBanner(); if (window.KD_SYNC && KD_SYNC.dirty) KD_SYNC.dirty() } };
  }
  function markFbSent(ts) { const all = read(FB_KEY, []); all.forEach(f => { if (!ts || ts.includes(f.t)) f.sent = true }); write(FB_KEY, all) }
  function fbLines(list) {
    return list.map(f => '- **' + ((KINDS.find(k => k[0] === f.kind) || [0, f.kind])[1]) + '** (' + new Date(f.t).toLocaleDateString() + ', ' + (f.lesson ? lessonTitle(f.lesson) + (f.phrase ? ' / `' + f.phrase + '` ' + (f.ko || '') : '') : f.view + ' screen') + ')' + (f.note ? ': ' + f.note : ''));
  }
  const footer = () => '\n\n---\napp v' + VERSION + ' · device ' + meta.did + ' · ' + (/iPad|iPhone/.test(navigator.userAgent) ? 'iOS' : /Android/.test(navigator.userAgent) ? 'Android' : 'desktop') + ' · ' + navigator.language;

  // ---------- weekly summary ----------
  function since() { return meta.lastSent || Math.max(meta.first, Date.now() - 7 * DAY) - 1 }
  function pending() {
    const s = since();
    return { ev: read(LOG_KEY, []).filter(e => e.t > s), fb: read(FB_KEY, []).filter(f => !f.sent) };
  }
  function summary() {
    const { ev, fb } = pending(); const s = since();
    const fin = ev.filter(e => e.type === 'finish'), rates = ev.filter(e => e.type === 'rate'), says = ev.filter(e => e.type === 'say' && e.score != null);
    const days = new Set(fin.map(e => new Date(e.t).toDateString())).size;
    const opens = new Set(ev.filter(e => e.type === 'open').map(e => new Date(e.t).toDateString())).size;
    const mins = fin.reduce((a, e) => a + (e.mins || 0), 0);
    const r = { 1: 0, 2: 0, 3: 0 }; rates.forEach(e => r[e.r] = (r[e.r] || 0) + 1);
    const tally = (arr, keyf) => { const m = {}; arr.forEach(e => { const k = keyf(e); if (k) m[k] = (m[k] || 0) + 1 }); return Object.entries(m).sort((a, b) => b[1] - a[1]) };
    const blanked = tally(rates.filter(e => e.r === 3), e => e.id).slice(0, 10);
    const effort = tally(rates.filter(e => e.r === 2), e => e.id).slice(0, 6);
    const low = {}; says.forEach(e => { const o = low[e.id] || (low[e.id] = { n: 0, sum: 0, best: 0 }); o.n++; o.sum += e.score; o.best = Math.max(o.best, e.score) });
    const lowList = Object.entries(low).map(([id, o]) => [id, Math.round(o.sum / o.n), o.best, o.n]).filter(x => x[2] < 80).sort((a, b) => a[2] - b[2]).slice(0, 8);
    const avg = says.length ? Math.round(says.reduce((a, e) => a + e.score, 0) / says.length) : null;
    const picks = ev.filter(e => e.type === 'pick'), offPath = picks.filter(e => e.rec && e.lesson !== e.rec);
    const words = ev.filter(e => e.type === 'word');
    const started = ev.filter(e => e.type === 'start'), quitIds = started.filter(st => !fin.some(f => f.t > st.t && new Date(f.t).toDateString() === new Date(st.t).toDateString())).map(e => e.lesson);
    const lastFin = fin[fin.length - 1]; const snd = lastFin && lastFin.snd;
    const sndList = snd ? Object.entries(snd).filter(([, o]) => o.a >= 3).map(([k, o]) => [k, Math.round(100 * (1 - o.m / o.a)), o.a]).sort((a, b) => a[1] - b[1]).slice(0, 5) : [];
    const views = tally(ev.filter(e => e.type === 'view' || e.type === 'open'), e => e.view);
    const P = id => '`' + id + '` ' + (phraseText(id) || '');
    const L = [];
    L.push('**Period:** ' + new Date(s + 1).toLocaleDateString() + ' to ' + new Date().toLocaleDateString());
    L.push('**Practice:** ' + days + ' day(s) finished, ' + fin.length + ' session(s), about ' + mins + ' min. App opened on ' + opens + ' day(s).');
    L.push('**Lessons finished:** ' + (fin.length ? fin.map(e => lessonTitle(e.lesson)).join(', ') : 'none'));
    if (quitIds.length) L.push('**Started but not finished:** ' + [...new Set(quitIds)].map(lessonTitle).join(', '));
    L.push('**Ratings:** ' + r[1] + ' easy, ' + r[2] + ' effort, ' + r[3] + ' blanked');
    L.push('**Mic checks:** ' + says.length + (avg != null ? ' (average ' + avg + '%)' : ''));
    if (blanked.length) L.push('\n**Blanked most:**\n' + blanked.map(([id, n]) => '- ' + P(id) + ' ×' + n).join('\n'));
    if (effort.length) L.push('\n**Took effort:**\n' + effort.map(([id, n]) => '- ' + P(id) + ' ×' + n).join('\n'));
    if (lowList.length) L.push('\n**Pronunciation, lowest best score:**\n' + lowList.map(([id, a, b, n]) => '- ' + P(id) + ': best ' + b + '%, avg ' + a + '% over ' + n).join('\n'));
    if (sndList.length) L.push('\n**Sound contrasts (accuracy):** ' + sndList.map(([k, acc, n]) => k + ' ' + acc + '% (' + n + ')').join(', '));
    if (picks.length) L.push('**Lesson picks:** ' + picks.length + ' chosen by hand, ' + offPath.length + ' off the recommended path (' + [...new Set(offPath.map(e => lessonTitle(e.lesson)))].join(', ') + ')');
    if (words.length) L.push('**Words added to "couldn\'t remember":** ' + words.map(e => e.en + (e.ko ? ' (' + e.ko + ')' : '')).join(', '));
    L.push('**Screens used:** ' + views.map(([k, n]) => k + ' ' + n).join(', '));
    L.push('\n### Feedback notes (' + fb.length + ')\n' + (fb.length ? fbLines(fb).join('\n') : '_none_'));
    let body = L.join('\n') + footer();
    // keep the prefilled URL under GitHub's limit
    if (encodeURIComponent(body).length > 7000) { while (encodeURIComponent(body).length > 7000) body = body.slice(0, -200); body += '\n…(trimmed)' + footer() }
    return { body, count: ev.length + fb.length, fb };
  }
  function openSend() {
    const sm = summary();
    const m = modal('<h2>My notes this week</h2><p>' + (signedIn() ? 'You\'re signed in, so this already syncs to the Thursday review on its own. Copy it only if you want to paste it somewhere.' : 'You\'re signed out, so this is only on this device. Sign in to sync it, or copy it and paste it in the project chat.') + '</p>' +
      '<div class="kd-pre">' + esc(sm.body) + '</div>' +
      '<div class="kd-row"><button class="kd-btn" data-kd="copy">Copy text</button><button class="kd-btn2" data-kd="close">Close</button></div>');
    m.querySelector('[data-kd=copy]').onclick = async () => { try { await navigator.clipboard.writeText(sm.body); toast('Copied') } catch (e) { toast('Copy failed. Select the text above.'); return } if (!signedIn()) { meta.lastSent = Date.now(); write(META_KEY, meta); markFbSent(sm.fb.map(f => f.t)); log('sent', { n: sm.count }) } m.remove(); refreshBanner() };
  }
  const signedIn = () => !!(window.KD_SYNC && KD_SYNC.user);

  // ---------- account ----------
  const inp = (id, type, ac, ph, val) => '<input id="' + id + '" type="' + type + '" autocomplete="' + ac + '" placeholder="' + ph + '"' + (val ? ' value="' + esc(val) + '"' : '') + ' style="width:100%;min-height:44px;border:1px solid var(--line);border-radius:12px;padding:0 12px;background:var(--bg);margin-top:8px">';
  function openSignIn() {
    const S = window.KD_SYNC;
    if (!S || !S.client) { toast("Can't reach the sync service right now. Your practice is still saved on this device."); return }
    const m = modal('<h2>Sign in</h2><p>Keeps your progress the same on every device. You stay signed in until you tap Sign out. Recordings stay on your device.</p>' +
      '<div id="kd-s1">' + inp('kd-email', 'email', 'username', 'you@example.com', localStorage.getItem('kd.lastEmail') || '') + inp('kd-pw', 'password', 'current-password', 'Password', '') +
      '<div class="kd-row"><button class="kd-btn" data-kd="pw">Sign in</button><button class="kd-btn2" data-kd="close">Cancel</button></div>' +
      '<p style="margin-top:14px;font-size:14px">No password yet, or forgot it? <button class="kd-btn2" data-kd="link" style="min-height:36px">Email me a sign-in link</button></p></div>' +
      '<div id="kd-s2" hidden><p><b>Check your email.</b> Open the sign-in link <b>in this same browser</b> (on iPad or iPhone, long-press the link, copy it, and paste it into this browser or app). Once you\'re in, set a password from Home so you never need the email again.</p>' +
      '<p style="font-size:14px">If the email shows a number code instead, type it here:</p>' + inp('kd-code', 'text', 'one-time-code', 'Code', '') +
      '<div class="kd-row"><button class="kd-btn" data-kd="verify">Use code</button><button class="kd-btn2" data-kd="close">Close</button></div></div>');
    const em = () => m.querySelector('#kd-email').value.trim();
    m.querySelector('#kd-pw').addEventListener('keydown', e => { if (e.key === 'Enter') m.querySelector('[data-kd=pw]').click() });
    m.querySelector('[data-kd=pw]').onclick = async (e) => { const email = em(), pw = m.querySelector('#kd-pw').value; if (!/.+@.+\..+/.test(email) || !pw) { toast('Enter your email and password'); return } e.target.disabled = true;
      try { localStorage.setItem('kd.lastEmail', email); await S.signInPassword(email, pw); m.remove(); toast('Signed in. Syncing…') } catch (x) { toast(/invalid/i.test(x.message || '') ? 'Email or password didn\'t match. No password yet? Use "Email me a sign-in link".' : 'Could not sign in: ' + (x.message || x)); e.target.disabled = false } };
    m.querySelector('[data-kd=link]').onclick = async (e) => { const email = em(); if (!/.+@.+\..+/.test(email)) { toast('Enter your email first'); return } e.target.disabled = true;
      try { localStorage.setItem('kd.lastEmail', email); await S.sendCode(email); m.querySelector('#kd-s1').hidden = true; m.querySelector('#kd-s2').hidden = false } catch (x) { toast('Could not send: ' + (x.message || x)); e.target.disabled = false } };
    m.querySelector('[data-kd=verify]').onclick = async (e) => { const code = m.querySelector('#kd-code').value.replace(/\s/g, ''); e.target.disabled = true; try { await S.verify(em(), code); m.remove(); toast('Signed in. Syncing…') } catch (x) { toast('That code didn\'t work: ' + (x.message || x)); e.target.disabled = false } };
  }
  function openSetPassword() {
    const S = window.KD_SYNC; if (!S || !S.user) { openSignIn(); return }
    const m = modal('<h2>Set a password</h2><p>Then you can sign in on any device with ' + esc(S.user.email || 'your email') + ' and this password, with no email link. At least 8 characters.</p>' +
      '<input type="email" autocomplete="username" value="' + esc(S.user.email || '') + '" hidden>' + inp('kd-np', 'password', 'new-password', 'New password', '') + inp('kd-np2', 'password', 'new-password', 'Type it again', '') +
      '<div class="kd-row"><button class="kd-btn" data-kd="setpw">Save password</button><button class="kd-btn2" data-kd="close">Cancel</button></div>');
    m.querySelector('[data-kd=setpw]').onclick = async (e) => { const a = m.querySelector('#kd-np').value, b = m.querySelector('#kd-np2').value;
      if (a.length < 8) { toast('Use at least 8 characters'); return } if (a !== b) { toast('The two passwords don\'t match'); return } e.target.disabled = true;
      try { await S.setPassword(a); m.remove(); toast('Password saved. Use it to sign in on your other devices.') } catch (x) { toast('Could not save: ' + (x.message || x)); e.target.disabled = false } };
  }
  window.KD_SETPW = openSetPassword;

  window.KD_SIGNIN = openSignIn;

  // ---------- what's new ----------
  function openNews() {
    modal('<h2>What\'s new</h2>' + CL.map(c => '<h3 style="margin:14px 0 4px;font-size:16px">v' + esc(c.v) + ' <span style="font-weight:400;color:var(--soft);font-size:13px">' + esc(c.date) + '</span></h3><ul style="margin:0;padding-left:18px">' + c.items.map(i => '<li>' + esc(i) + '</li>').join('') + '</ul>').join('') +
      '<div class="kd-row"><button class="kd-btn2" data-kd="close">Close</button></div>');
    meta.seen = VERSION; write(META_KEY, meta); refreshBanner();
  }

  // ---------- banners + footer ----------
  const banner = document.createElement('div'); banner.className = 'kd-banner';
  const main = document.getElementById('app'); main.parentNode.insertBefore(banner, main);
  function refreshBanner() {
    let h = '';
    if (meta.seen !== VERSION && CL[0]) {
      h += '<div><div class="grow"><b>New in v' + esc(VERSION) + '</b><ul>' + CL[0].items.slice(0, 3).map(i => '<li>' + esc(i) + '</li>').join('') + '</ul></div><button class="kd-btn2" data-kd="news">See all</button><button class="kd-btn2" data-kd="seen" aria-label="Dismiss">Got it</button></div>';
    }
    const S = window.KD_SYNC;
    if (S && S.client && S.ready && !S.user && !meta.hideSignIn) {
      h += '<div style="margin-top:8px"><div class="grow"><b>Sync your progress</b><br><span style="font-size:14px;color:var(--soft)">Sign in once to keep your computer and iPad in step and send feedback to the Thursday review.</span></div><button class="kd-btn" data-kd="signin">Sign in</button><button class="kd-btn2" data-kd="later">Later</button></div>';
    }
    banner.innerHTML = h;
  }
  banner.addEventListener('click', e => {
    const k = e.target.closest('[data-kd]'); if (!k) return;
    if (k.dataset.kd === 'news') openNews();
    if (k.dataset.kd === 'seen') { meta.seen = VERSION; write(META_KEY, meta); refreshBanner() }
    if (k.dataset.kd === 'signin') openSignIn();
    if (k.dataset.kd === 'later') { meta.hideSignIn = true; write(META_KEY, meta); refreshBanner() }
  });
  const foot = document.createElement('div'); foot.className = 'kd-foot';
  function renderFoot() {
    const S = window.KD_SYNC; let acct = '';
    if (S && S.user) acct = '<span>' + (S.status === 'synced' ? 'Synced' : S.status === 'syncing' ? 'Syncing…' : S.status === 'offline' ? 'Offline, will sync later' : S.status === 'error' ? 'Sync problem, will retry' : '') + ' · ' + esc(S.user.email || '') + '</span>' + (S.hasPw() ? '' : '<button data-kd="setpw">Set password</button>') + '<button data-kd="out">Sign out</button>';
    else if (S && S.client) acct = '<button data-kd="signin">Sign in to sync</button>';
    foot.innerHTML = '<span>v' + esc(VERSION) + '</span><button data-kd="news">What\'s new</button><button data-kd="send">My notes</button>' + acct;
  }
  foot.addEventListener('click', e => { const k = e.target.closest('[data-kd]'); if (!k) return; const a = k.dataset.kd;
    if (a === 'news') openNews(); if (a === 'send') openSend(); if (a === 'signin') openSignIn(); if (a === 'setpw') openSetPassword(); if (a === 'out' && window.KD_SYNC) KD_SYNC.signOut() });
  renderFoot();
  main.parentNode.insertBefore(foot, main.nextSibling);
  const fab = document.createElement('button'); fab.className = 'kd-fab'; fab.type = 'button'; fab.setAttribute('aria-label', 'Give feedback');
  fab.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>Feedback';
  fab.onclick = openFeedback; document.body.appendChild(fab);
  refreshBanner();
  window.addEventListener('load', () => { if (window.KD_SYNC && KD_SYNC.on) KD_SYNC.on(() => { renderFoot(); refreshBanner() }) });
  window.KD_FEEDBACK = { open: openFeedback, send: openSend, news: openNews, summary };
})();
