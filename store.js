/* Sauvegarde réelle : base de données Claude (privée, data/users/<id>) + copie locale (localStorage).
   Le statut affiché dans l'app reflète l'état réel des écritures. */
(function () {
  const B = window.BP;
  // Avec un compte (version web + Supabase), chaque compte a sa propre copie sur le téléphone
  const NS = window.SBAuth ? window.SBAuth.ns() : "";
  const KEY = "bp12_state_v1" + NS, PKEY = "bp12_photos_v1" + NS;
  const clone = o => JSON.parse(JSON.stringify(o));
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("délai dépassé")), ms))]);

  // Réglages « vides » (jamais remplis) : pas d'horaires, pas de questionnaire, pas d'historique d'objectifs
  const blankCore = c => !c || ((!c.schedule || !Object.keys(c.schedule).length) && !(c.profile && c.profile.onboarded) && !(c.goalsHistory || []).length && !Object.keys(c.typeOverride || {}).length && !Object.keys(c.reviews || {}).length);
  const mergeCore = c => {
    const d = B.defaultCore();
    const out = Object.assign(d, c || {});
    out.goals = Object.assign(B.defaultCore().goals, c && c.goals);
    out.settings = Object.assign(B.defaultCore().settings, c && c.settings);
    out.supp = Object.assign(B.defaultCore().supp, c && c.supp);
    out.profile = Object.assign(B.defaultCore().profile, c && c.profile);
    out.shopping = Object.assign({ w1: {}, w2: {} }, c && c.shopping);
    if (!Array.isArray(out.menuPlan) || out.menuPlan.length !== 14) out.menuPlan = B.defaultCore().menuPlan;
    return out;
  };

  const S = {
    st: null, meta: {}, fresh: false, dirty: new Set(), subs: new Set(), photos: {},
    status: { local: B.LS.ok, cloud: "pending", lastLocal: null, lastCloud: null, error: null, saving: false },
    db: null, col: null, uid: null, ready: false, timer: null, busy: false, again: false,

    load() {
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { }
      const s = B.LS.get(KEY);
      if (s && s.core) {
        this.st = { core: mergeCore(s.core), measures: s.measures || B.seedMeasures(), days: s.days || {} };
        this.meta = s.meta || {};
      } else {
        // Nouvelle personne : aucune donnée d'exemple, le questionnaire d'inscription remplit le profil
        this.st = { core: B.defaultCore(), measures: { list: [] }, days: {} };
        this.meta = {}; this.fresh = true;
      }
      this.photos = B.LS.get(PKEY) || {};
    },
    sub(f) { this.subs.add(f); return () => this.subs.delete(f); },
    emit() { this.subs.forEach(f => f()); },
    touch(key) { this.meta[key] = Date.now(); this.dirty.add(key); this.schedule(); },
    valueOf(key) {
      if (key === "core") return this.st.core;
      if (key === "measures") return this.st.measures;
      if (key.startsWith("d-")) return this.st.days[key.slice(2)] || null;
      return null;
    },
    setCore(fn) { const c = clone(this.st.core); const r = fn(c) || c; this.st = Object.assign({}, this.st, { core: r }); this.touch("core"); this.emit(); },
    setMeasures(fn) { const c = clone(this.st.measures); const r = fn(c) || c; this.st = Object.assign({}, this.st, { measures: r }); this.touch("measures"); this.emit(); },
    setDay(date, fn) {
      const cur = this.st.days[date] ? clone(this.st.days[date]) : B.emptyDay(date);
      const r = fn(cur) || cur;
      this.st = Object.assign({}, this.st, { days: Object.assign({}, this.st.days, { [date]: r }) });
      this.touch("d-" + date); this.emit();
    },
    schedule() { clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 700); },
    saveLocal() {
      const ok = B.LS.set(KEY, { core: this.st.core, measures: this.st.measures, days: this.st.days, meta: this.meta });
      this.status.local = ok; if (ok) this.status.lastLocal = Date.now();
      return ok;
    },
    async flush() {
      if (this.busy) { this.again = true; return; }
      this.busy = true; this.status.saving = true; this.emit();
      this.saveLocal();
      if (this.col && this.ready) {
        for (const key of Array.from(this.dirty)) {
          const v = this.valueOf(key); this.dirty.delete(key);
          try {
            if (v == null) await this.col.doc(key).delete();
            else await this.writeDoc(key, v);
            this.status.lastCloud = Date.now(); this.status.error = null;
          } catch (e) {
            this.dirty.add(key); this.status.error = (e && (e.code || e.message)) || "erreur";
            if (e && (e.code === "revoked" || e.code === "not_granted")) this.status.cloud = "off";
            break;
          }
        }
      }
      this.busy = false; this.status.saving = false; this.emit();
      if (this.again) { this.again = false; this.flush(); }
    },
    async writeDoc(key, v) {
      const json = JSON.stringify(v);
      try { await this.col.doc(key).set({ json, updatedAt: this.meta[key] || Date.now() }); }
      catch (e) { if (e && e.code === "unavailable") { await new Promise(r => setTimeout(r, 600 + Math.random() * 600)); await this.col.doc(key).set({ json, updatedAt: this.meta[key] || Date.now() }); } else throw e; }
    },
    async initCloud() {
      try {
        const SB = window.SBAuth;
        if (SB && SB.enabled && SB.uid()) { this.uid = SB.uid(); this.col = SB.collection(); this.backend = "supabase"; }
        else {
          if (!window.claude || !window.claude.use) { this.status.cloud = "off"; this.emit(); return; }
          const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
          if (!db || !user) { this.status.cloud = "off"; this.emit(); return; }
          const id = await user.id();
          if (!id) { this.status.cloud = "off"; this.emit(); return; }
          this.db = db; this.uid = id; this.col = db.collection("data/users/" + id); this.backend = "claude";
        }
        const snap = await withTimeout(this.col.get(), 12000);
        const seen = {};
        snap.docs.forEach(d => {
          if (!d.exists || d.id.startsWith("bk")) return;
          const body = d.data(); const key = d.id; seen[key] = body.updatedAt || 0;
          // Appareil sans données locales : le cloud fait toujours foi (on n'écrase jamais tes données avec des réglages vides)
          if (this.fresh || !this.meta[key] || (body.updatedAt || 0) > this.meta[key]) {
            try {
              const v = JSON.parse(body.json);
              if (key === "core" && !this.fresh && blankCore(v) && !blankCore(this.st.core)) { this.dirty.add("core"); this.meta.core = Date.now(); return; }
              if (this.fresh) this.dirty.delete(key);
              if (key === "core") this.st.core = mergeCore(v);
              else if (key === "measures") this.st.measures = v;
              else if (key.startsWith("d-")) this.st.days[key.slice(2)] = v;
              this.meta[key] = body.updatedAt || Date.now();
            } catch (e) { }
          }
        });
        if (this.fresh && seen.core) { this.fresh = false; if (!seen.measures && !(this.st.core.profile && this.st.core.profile.onboarded)) this.st.measures = B.seedMeasures(); }
        this.st = Object.assign({}, this.st);
        // Ce qui est plus récent ici que dans le cloud y est envoyé
        Object.keys(this.meta).forEach(k => { if (!seen[k] || this.meta[k] > seen[k]) this.dirty.add(k); });
        this.ready = true; this.status.cloud = snap.metadata && snap.metadata.fromCache ? "cache" : "on";
        this.saveLocal(); this.emit(); this.flush();
      } catch (e) {
        this.status.cloud = "error"; this.status.error = (e && (e.code || e.message)) || "erreur"; this.emit();
      }
    },
    full() { return { app: "CORIACE", version: 1, exportedAt: new Date().toISOString(), core: this.st.core, measures: this.st.measures, days: this.st.days }; },
    replaceAll(data) {
      if (!data || !data.core || !data.measures) throw new Error("Fichier invalide : core et measures attendus.");
      const old = Object.keys(this.st.days);
      this.st = { core: mergeCore(data.core), measures: data.measures, days: data.days || {} };
      const now = Date.now();
      ["core", "measures"].concat(Object.keys(this.st.days).map(d => "d-" + d)).forEach(k => { this.meta[k] = now; this.dirty.add(k); });
      old.filter(d => !this.st.days[d]).forEach(d => { this.meta["d-" + d] = now; this.dirty.add("d-" + d); });
      this.emit(); return this.flush();
    },
    // Sauvegarde manuelle : point de restauration dans le cloud (découpé en blocs < 200 Ko)
    async backup() {
      await this.flush();
      const res = { local: this.saveLocal(), cloud: false };
      B.LS.set(KEY + "_backup", this.full());
      if (this.col && this.ready) {
        const s = JSON.stringify(this.full()); const size = 180000; const n = Math.ceil(s.length / size);
        for (let i = 0; i < n; i++) await this.col.doc("bk-" + i).set({ part: s.slice(i * size, (i + 1) * size) });
        await this.col.doc("bkmeta").set({ n, ts: Date.now() });
        res.cloud = true;
      }
      return res;
    },
    async lastBackup() {
      if (this.col && this.ready) {
        const m = await this.col.doc("bkmeta").get();
        if (m.exists) {
          const { n, ts } = m.data(); let s = "";
          for (let i = 0; i < n; i++) { const p = await this.col.doc("bk-" + i).get(); s += p.exists ? p.data().part : ""; }
          return { ts, data: JSON.parse(s), where: "cloud" };
        }
      }
      const l = B.LS.get(KEY + "_backup");
      return l ? { ts: Date.parse(l.exportedAt), data: l, where: "local" } : null;
    },
    async resetAll() {
      const keys = ["core", "measures"].concat(Object.keys(this.st.days).map(d => "d-" + d));
      this.st = { core: B.defaultCore(), measures: B.seedMeasures(), days: {} };
      const now = Date.now(); keys.forEach(k => { this.meta[k] = now; this.dirty.add(k); });
      this.photos = {}; B.LS.set(PKEY, {});
      try { if (window.BPMedia) await window.BPMedia.clear(); } catch (e) { }
      this.emit(); await this.flush();
    },
    savePhoto(id, dataUrl) { this.photos[id] = dataUrl; const ok = B.LS.set(PKEY, this.photos); if (!ok) delete this.photos[id]; return ok; },
    delPhoto(id) { delete this.photos[id]; B.LS.set(PKEY, this.photos); }
  };
  S.load();
  window.BPStore = S;
})();
