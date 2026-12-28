/* Synchronos — couche réseau.
   Même API pour deux back-ends :
   - FirebaseDB : Realtime Database (actif si window.SYNCHRONOS_FIREBASE.databaseURL est renseigné, voir firebase-config.js)
   - LocalDB    : « salon local » synchronisé entre onglets du même navigateur (BroadcastChannel) — pour tester sans serveur
   API : get(path) set(path,v) update(path,obj) remove(path) on(path,cb)->off tx(path,fn)->{committed,value} onDisconnectRemove(path) */
const Net = (() => {
  const clone = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
  const parts = (p) => String(p).split('/').filter(Boolean);
  const getAt = (t, p) => { let c = t; for (const k of parts(p)) { if (c == null || typeof c !== 'object') return null; c = c[k]; } return c === undefined ? null : c; };
  const setAt = (t, p, v) => {
    const ks = parts(p); if (!ks.length) return v == null ? {} : v;
    let c = t;
    for (let i = 0; i < ks.length - 1; i++) { if (c[ks[i]] == null || typeof c[ks[i]] !== 'object') c[ks[i]] = {}; c = c[ks[i]]; }
    const last = ks[ks.length - 1]; if (v == null) delete c[last]; else c[last] = v;
    return t;
  };
  const related = (a, b) => { const x = parts(a).join('/'), y = parts(b).join('/'); return x === y || !x || !y || x.startsWith(y + '/') || y.startsWith(x + '/'); };

  class LocalDB {
    constructor() {
      this.mode = 'local'; this.tree = {}; this.subs = new Set(); this.dc = []; this.txMeta = {}; this.id = Math.random().toString(36).slice(2);
      this.bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('synchronos-local-db') : null;
      if (this.bc) {
        this.bc.onmessage = (e) => this._recv(e.data || {});
        this.bc.postMessage({ t: 'hello', from: this.id });
      }
      addEventListener('pagehide', () => this.dc.forEach((p) => this.set(p, null)));
    }
    _recv(m) {
      if (m.from === this.id) return;
      if (m.t === 'hello') this.bc.postMessage({ t: 'snap', from: this.id, to: m.from, tree: this.tree });
      else if (m.t === 'snap' && m.to === this.id) { if (!Object.keys(this.tree).length) { this.tree = m.tree || {}; this._notify(''); } }
      else if (m.t === 'op') {
        if (m.tx) {   // transaction concurrente : on n'applique que si le point de départ correspond ; en cas de conflit, l'onglet d'id le plus petit gagne
          const cur = JSON.stringify(clone(getAt(this.tree, m.path)));
          const mine = this.txMeta[m.path];
          if (cur !== m.prev && !(mine && m.from < mine.from)) return;
          this.txMeta[m.path] = { from: m.from };
        }
        this.tree = setAt(this.tree, m.path, m.value); this._notify(m.path);
      }
    }
    _notify(path) { [...this.subs].forEach((s) => { if (related(s.path, path)) s.cb(clone(getAt(this.tree, s.path))); }); }
    async get(p) { return clone(getAt(this.tree, p)); }
    async set(p, v) {
      v = clone(v); this.tree = setAt(this.tree, p, v);
      this.bc?.postMessage({ t: 'op', from: this.id, path: p, value: v }); this._notify(p);
    }
    async update(p, obj) { for (const [k, v] of Object.entries(obj)) await this.set(p + '/' + k, v); }
    async remove(p) { return this.set(p, null); }
    on(p, cb) { const s = { path: p, cb }; this.subs.add(s); Promise.resolve().then(() => this.subs.has(s) && cb(clone(getAt(this.tree, p)))); return () => this.subs.delete(s); }
    async tx(p, fn) {
      const cur = clone(getAt(this.tree, p)); let next = fn(clone(cur));
      if (next === undefined || (next === null && cur === null)) return { committed: false, value: cur };
      next = clone(next); this.tree = setAt(this.tree, p, next); this.txMeta[p] = { from: this.id };
      this.bc?.postMessage({ t: 'op', tx: true, prev: JSON.stringify(cur), from: this.id, path: p, value: next }); this._notify(p);
      return { committed: true, value: next };
    }
    async onDisconnectRemove(p) { this.dc.push(p); }
  }

  class FirebaseDB {
    constructor(cfg) { this.mode = 'firebase'; this.cfg = cfg; this.ready = this._init(); }
    async _init() {
      const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
      const [A, D] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-database.js')]);
      this.D = D; this.app = A.initializeApp(this.cfg); this.rdb = D.getDatabase(this.app);
    }
    _r(p) { return this.D.ref(this.rdb, p); }
    async get(p) { await this.ready; return (await this.D.get(this._r(p))).val(); }
    async set(p, v) { await this.ready; return this.D.set(this._r(p), v === undefined ? null : v); }
    async update(p, o) { await this.ready; return this.D.update(this._r(p), o); }
    async remove(p) { await this.ready; return this.D.remove(this._r(p)); }
    on(p, cb) {
      let off = () => {}, dead = false;
      this.ready.then(() => { if (!dead) off = this.D.onValue(this._r(p), (s) => cb(s.val())); }).catch(() => cb(null));
      return () => { dead = true; off(); };
    }
    async tx(p, fn) {
      await this.ready;
      const r = await this.D.runTransaction(this._r(p), (cur) => (cur === null ? null : fn(cur)));
      return { committed: r.committed, value: r.snapshot.val() };
    }
    async onDisconnectRemove(p) { await this.ready; return this.D.onDisconnect(this._r(p)).remove(); }
  }

  const cfg = window.SYNCHRONOS_FIREBASE;
  const db = cfg && cfg.databaseURL ? new FirebaseDB(cfg) : new LocalDB();
  let uid;
  try { uid = sessionStorage.getItem('synchronos:uid'); } catch { /* stockage indisponible */ }
  if (!uid) { uid = 'u' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3); try { sessionStorage.setItem('synchronos:uid', uid); } catch { /* ignoré */ } }
  return { db, uid, mode: db.mode, now: () => Date.now() };
})();
