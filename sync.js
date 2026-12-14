// Account sign-in and sync (Supabase).
// - Progress (kspeak.v1) is merged across devices, so nothing done on one device is lost.
// - Usage events and feedback upload on their own. Recordings never leave the device.
// - Row-level security: each signed-in user can only read and write their own rows.
// The app works fully offline and signed out; sync just catches up when it can.
(function () {
  const URL = 'https://jezjizupnfewaczejzcy.supabase.co';
  const KEY = 'sb_publishable_31lRX4ykMx-R9kVV_UIO8w_CVGXXa0J'; // publishable key: safe in client code
  const PKEY = 'kspeak.v1', LOG_KEY = 'kd.events.v1', FB_KEY = 'kd.feedback.v1', SKEY = 'kd.sync.v1';
  const read = (k, d) => { try { const j = JSON.parse(localStorage.getItem(k) || 'null'); return j == null ? d : j } catch (e) { return d } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
  const st = Object.assign({ evT: 0, progT: 0 }, read(SKEY, {}));
  const device = () => (read('kd.meta.v1', {}).did || 'd');
  const api = { user: null, ready: false, status: 'off', listeners: [] };
  window.KD_SYNC = api;
  const emit = () => api.listeners.forEach(f => { try { f(api) } catch (e) { } });
  api.on = f => { api.listeners.push(f); f(api) };

  if (!window.supabase || !window.supabase.createClient) { api.status = 'unavailable'; return }
  const sb = window.supabase.createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } });
  api.client = sb;

  // ---------- merge ----------
  function merge(a, b) { // a = local, b = remote; never loses a practiced day, card or word
    if (!a || !a.v) return b; if (!b || !b.v) return a;
    const newer = (a.t || 0) >= (b.t || 0) ? a : b, older = newer === a ? b : a;
    const m = JSON.parse(JSON.stringify(newer));
    m.days = Object.assign({}, older.days || {}, newer.days || {});
    m.cards = Object.assign({}, older.cards || {});
    Object.entries(newer.cards || {}).forEach(([id, c]) => { const o = m.cards[id]; if (!o || (c.n || 0) >= (o.n || 0)) m.cards[id] = c });
    const seen = new Set(); m.hist = [...(older.hist || []), ...(newer.hist || [])].filter(x => { const k = x.d + x.s; if (seen.has(k)) return false; seen.add(k); return true }).sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0).slice(-400);
    const ids = new Set((newer.stuck || []).map(w => w.id)); m.stuck = [...(older.stuck || []).filter(w => !ids.has(w.id)), ...(newer.stuck || [])];
    m.snd = Object.assign({}, older.snd || {}); Object.entries(newer.snd || {}).forEach(([k, o]) => { const p = m.snd[k]; if (!p || o.a >= p.a) m.snd[k] = o });
    m.sessions = Math.max(a.sessions || 0, b.sessions || 0);
    if (a.today && b.today && a.today.date === b.today.date) m.today = (a.today.done || !b.today.done) ? a.today : b.today;
    m.t = Math.max(a.t || 0, b.t || 0);
    return m;
  }

  // ---------- push / pull ----------
  let busy = false, again = false, timer = null;
  async function syncNow() {
    if (!api.user) return; if (busy) { again = true; return } busy = true; api.status = 'syncing'; emit();
    try {
      // progress
      const local = read(PKEY, null);
      const { data: row, error: e1 } = await sb.from('progress').select('data,updated_at').maybeSingle(); if (e1) throw e1;
      const remote = row && row.data;
      const merged = merge(local, remote);
      if (merged && JSON.stringify(merged) !== JSON.stringify(remote)) {
        const { error } = await sb.from('progress').upsert({ user_id: api.user.id, data: merged, updated_at: new Date().toISOString() }); if (error) throw error;
      }
      if (merged && JSON.stringify(merged) !== JSON.stringify(local)) {
        write(PKEY, merged);
        if (!sessionStorage.getItem('kd.reloaded')) { sessionStorage.setItem('kd.reloaded', '1'); location.reload(); return }
      }
      sessionStorage.removeItem('kd.reloaded');
      // events
      const ev = read(LOG_KEY, []).filter(e => e.t > st.evT);
      for (let i = 0; i < ev.length; i += 200) {
        const chunk = ev.slice(i, i + 200).map(e => { const { t, type, av, ...data } = e; return { client_id: device() + ':' + t + ':' + type, t: new Date(t).toISOString(), type, av, device: device(), data } });
        const { error } = await sb.from('events').upsert(chunk, { onConflict: 'user_id,client_id', ignoreDuplicates: true }); if (error) throw error;
        st.evT = ev[Math.min(i + 199, ev.length - 1)].t; write(SKEY, st);
      }
      // feedback
      const fbAll = read(FB_KEY, []); const fb = fbAll.filter(f => !f.synced);
      if (fb.length) {
        const rows = fb.map(f => ({ client_id: device() + ':' + f.t, t: new Date(f.t).toISOString(), kind: f.kind, note: f.note || null, lesson: f.lesson || null, phrase: f.phrase || null, ko: f.ko || null, view: f.view || null, av: f.av, device: device() }));
        const { error } = await sb.from('feedback').upsert(rows, { onConflict: 'user_id,client_id', ignoreDuplicates: true }); if (error) throw error;
        const done = new Set(fb.map(f => f.t)); const now = read(FB_KEY, []); now.forEach(f => { if (done.has(f.t)) { f.synced = true; f.sent = true } }); write(FB_KEY, now);
      }
      api.status = 'synced'; api.last = Date.now();
    } catch (e) { api.status = navigator.onLine === false ? 'offline' : 'error'; api.err = String(e && e.message || e) }
    busy = false; emit(); if (again) { again = false; schedule(2000) }
  }
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(syncNow, ms) }
  api.dirty = () => schedule(4000);
  api.sync = syncNow;

  // ---------- auth ----------
  api.sendCode = async (email) => {
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
    if (error) throw error;
  };
  api.signInPassword = async (email, password) => { const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error };
  // has_pw in user metadata (synced across devices) tells the app not to keep offering "Set a password".
  api.setPassword = async (password) => { const { data, error } = await sb.auth.updateUser({ password, data: { has_pw: true } }); if (error) throw error; if (data && data.user) api.user = data.user; emit() };
  api.hasPw = () => !!(api.user && api.user.user_metadata && api.user.user_metadata.has_pw);
  api.verify = async (email, token) => { const { error } = await sb.auth.verifyOtp({ email, token, type: 'email' }); if (error) throw error };
  api.signOut = async () => { await sb.auth.signOut({ scope: 'local' }); // this device only; other devices stay signed in
    api.user = null; api.status = 'off'; emit() };
  sb.auth.onAuthStateChange((_ev, session) => {
    const u = session && session.user; const was = api.user && api.user.id;
    api.user = u || null; api.ready = true; api.status = u ? (api.status === 'off' ? 'syncing' : api.status) : 'off'; emit();
    if (u && was !== u.id) { schedule(300); if (/access_token|error_description/.test(location.hash)) history.replaceState(null, '', location.pathname + '#home') }
  });
  // Staying signed in: the session (with its refresh token) lives in localStorage and renews itself, so it lasts
  // until Sign out (supabase-js also renews it when the tab comes back to the foreground). Ask the browser not
  // to clear this site's storage under pressure.
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()) } catch (e) { }
  window.addEventListener('online', () => schedule(500));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') syncNow() });
  setInterval(() => { if (api.user && read(LOG_KEY, []).some(e => e.t > st.evT)) syncNow() }, 60000);
})();
