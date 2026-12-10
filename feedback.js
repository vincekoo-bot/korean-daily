// Feedback, usage log, version and "What's new".
// Kept apart from index.html so lesson/app work and product-loop work don't collide.
//
// Data stays on this device (localStorage) until the learner taps Send. Send opens a
// prefilled GitHub issue in a PRIVATE feedback repo, which the Thursday review reads.
// Scale path: when accounts and sync exist, flush the same event records to the server
// instead of (or as well as) the issue. Event shape: {t, type, av, ...fields}.
(function () {
  const REPO = 'vincekoo-bot/korean-daily-feedback';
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
    list.push(Object.assign({ t: Date.now(), type, av: VERSION }, data || {}));
    const cut = Date.now() - MAX_AGE_DAYS * DAY;
    let out = list.filter(e => e.t >= cut);
    if (out.length > MAX_EVENTS) out = out.slice(-MAX_EVENTS);
    write(LOG_KEY, out);
  }
  window.KD_LOG = log;
  log('open', { view: (location.hash || '#today').slice(1), ua: /iPad|iPhone/.test(navigator.userAgent) ? 'ios' : /Android/.test(navigator.userAgent) ? 'android' : 'desktop' });
  window.addEventListener('hashchange', () => log('view', { view: (location.hash || '#today').slice(1) }));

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
    c.view = c.view || (location.hash || '#today').slice(1);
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
      '<p>Saved on this device and sent with your Thursday notes. Use "Send now" for anything urgent.</p>' +
      '<div class="kd-row"><button class="kd-btn" data-kd="save">Save</button><button class="kd-btn2" data-kd="now">Save and send now</button><button class="kd-btn2" data-kd="close">Cancel</button></div>');
    m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; m.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)) });
    const keep = () => {
      const note = m.querySelector('#kd-note').value.trim();
      if (!kind && !note) { toast('Pick a reason or type a note'); return null }
      const fb = { t: Date.now(), kind: kind || 'note', note, av: VERSION, ...c, ko: c.phrase ? phraseText(c.phrase) : '' };
      const all = read(FB_KEY, []); all.push(fb); write(FB_KEY, all.slice(-300));
      log('feedback', { kind: fb.kind, lesson: c.lesson, phrase: c.phrase }); return fb;
    };
    m.querySelector('[data-kd=save]').onclick = () => { if (keep()) { m.remove(); toast('Saved. Thanks!'); refreshBanner() } };
    m.querySelector('[data-kd=now]').onclick = () => { const fb = keep(); if (!fb) return; m.remove(); sendIssue('Feedback: ' + (KINDS.find(k => k[0] === fb.kind) || [0, fb.kind])[1], fbLines([fb]).join('\n') + footer(), 'feedback'); fb.sent = true; markFbSent([fb.t]) };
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
  function sendIssue(title, body, label) {
    const url = 'https://github.com/' + REPO + '/issues/new?labels=' + encodeURIComponent(label) + '&title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body);
    window.open(url, '_blank', 'noopener');
  }
  function openSend() {
    const sm = summary();
    const m = modal('<h2>Send this week to Claude</h2><p>This opens GitHub with your notes and a usage summary filled in. Tap <b>Submit</b> there. It goes to a private repo that only you can see, and the Thursday review reads it.</p>' +
      '<div class="kd-pre">' + esc(sm.body) + '</div>' +
      '<div class="kd-row"><button class="kd-btn" data-kd="go">Open GitHub and send</button><button class="kd-btn2" data-kd="copy">Copy text instead</button><button class="kd-btn2" data-kd="close">Not now</button></div>' +
      '<p>Not signed in to GitHub on this device? Copy the text and paste it in the project chat.</p>');
    const done = () => { meta.lastSent = Date.now(); write(META_KEY, meta); markFbSent(sm.fb.map(f => f.t)); log('sent', { n: sm.count }); refreshBanner() };
    m.querySelector('[data-kd=go]').onclick = () => { sendIssue('Weekly notes ' + new Date().toISOString().slice(0, 10), sm.body, 'weekly-report'); done(); m.remove() };
    m.querySelector('[data-kd=copy]').onclick = async () => { try { await navigator.clipboard.writeText(sm.body); toast('Copied') } catch (e) { toast('Copy failed. Select the text above.') ; return } done(); m.remove() };
  }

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
    const p = pending(); const has = p.fb.length || p.ev.some(e => e.type === 'finish');
    const thu = new Date().getDay() === 4, stale = meta.lastSent && Date.now() - meta.lastSent > 7 * DAY;
    if (has && (thu || stale)) {
      h += '<div style="margin-top:8px"><div class="grow"><b>Thursday review</b><br><span style="font-size:14px;color:var(--soft)">Send this week\'s notes' + (p.fb.length ? ' (' + p.fb.length + ' feedback)' : '') + ' so Claude can plan what to improve next.</span></div><button class="kd-btn" data-kd="send">Send to Claude</button></div>';
    }
    banner.innerHTML = h;
  }
  banner.addEventListener('click', e => {
    const k = e.target.closest('[data-kd]'); if (!k) return;
    if (k.dataset.kd === 'news') openNews();
    if (k.dataset.kd === 'seen') { meta.seen = VERSION; write(META_KEY, meta); refreshBanner() }
    if (k.dataset.kd === 'send') openSend();
  });
  const foot = document.createElement('div'); foot.className = 'kd-foot';
  foot.innerHTML = '<span>v' + esc(VERSION) + '</span><button data-kd="news">What\'s new</button><button data-kd="send">Send notes to Claude</button>';
  foot.addEventListener('click', e => { const k = e.target.closest('[data-kd]'); if (!k) return; k.dataset.kd === 'news' ? openNews() : openSend() });
  main.parentNode.insertBefore(foot, main.nextSibling);
  const fab = document.createElement('button'); fab.className = 'kd-fab'; fab.type = 'button'; fab.setAttribute('aria-label', 'Give feedback');
  fab.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>Feedback';
  fab.onclick = openFeedback; document.body.appendChild(fab);
  refreshBanner();
  window.KD_FEEDBACK = { open: openFeedback, send: openSend, news: openNews, summary };
})();
