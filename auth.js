/* Comptes CORIACE avec Supabase (version web hors Claude).
   - Connexion / création de profil par e-mail + mot de passe (API Auth de Supabase).
   - Chaque compte a ses propres données : table « coriace_docs », protégée par des règles
     (chacun ne lit et n'écrit que ses lignes).
   - Rien n'est actif tant que l'adresse du projet et la clé publique ne sont pas renseignées dans sb-config.js.
   - Dans Claude (artefact), la sauvegarde reste celle de Claude : ce module ne fait rien. */
(function () {
  const C = window.CORIACE_SB || {};
  const URL0 = String(C.url || "").replace(/\/+$/, ""), KEY0 = String(C.key || "");
  const inClaude = !!(window.claude && window.claude.use);
  const enabled = !inClaude && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(URL0) && KEY0.length > 20;
  const SK = "coriace_sb_session";
  const T = "coriace_docs";

  const read = () => { try { return JSON.parse(localStorage.getItem(SK) || "null"); } catch (e) { return null; } };
  const write = s => { try { if (s) localStorage.setItem(SK, JSON.stringify(s)); else localStorage.removeItem(SK); } catch (e) { } };
  let sess = enabled ? read() : null;

  const keep = r => { // réponse d'Auth → session gardée sur le téléphone
    if (!r || !r.access_token) return null;
    sess = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: r.expires_at || Math.floor(Date.now() / 1000) + (r.expires_in || 3600),
      user: { id: r.user && r.user.id, email: r.user && r.user.email } };
    write(sess); return sess;
  };
  const err = (code, msg) => Object.assign(new Error(msg || code), { code });
  const FR = m => {
    m = String(m || "");
    if (/invalid login credentials/i.test(m)) return "E-mail ou mot de passe incorrect.";
    if (/email not confirmed/i.test(m)) return "Confirme d'abord ton adresse : clique sur le lien reçu par e-mail.";
    if (/already registered|already exists/i.test(m)) return "Un compte existe déjà avec cet e-mail : connecte-toi.";
    if (/password should be|at least 6/i.test(m)) return "Mot de passe trop court : 6 caractères minimum.";
    if (/valid email|invalid email|unable to validate email/i.test(m)) return "Cette adresse e-mail n'est pas valide.";
    if (/rate limit|too many/i.test(m)) return "Trop d'essais d'un coup : attends une minute.";
    return m || "Ça n'a pas marché. Réessaie.";
  };
  const call = async (path, opt) => {
    let r;
    try { r = await fetch(URL0 + path, Object.assign({}, opt, { headers: Object.assign({ apikey: KEY0, "Content-Type": "application/json" }, opt && opt.headers) })); }
    catch (e) { throw err("unavailable", "Pas de connexion internet."); }
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { }
    if (!r.ok) throw err(r.status === 401 || r.status === 403 ? "auth" : r.status >= 500 ? "unavailable" : "bad", FR((j && (j.msg || j.message || j.error_description || j.error)) || r.statusText));
    return j;
  };

  const auth = {
    enabled, inClaude,
    uid: () => (sess && sess.user && sess.user.id) || null,
    email: () => (sess && sess.user && sess.user.email) || "",
    async signUp(email, password) {
      const r = await call("/auth/v1/signup", { method: "POST", body: JSON.stringify({ email, password }) });
      const s = keep(r && r.access_token ? r : r && r.session);
      return { session: !!s, confirm: !s };
    },
    async signIn(email, password) {
      return keep(await call("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) }));
    },
    async recover(email) {
      await call("/auth/v1/recover", { method: "POST", body: JSON.stringify({ email, redirect_to: location.origin + location.pathname }) });
    },
    async setPassword(password) {
      await call("/auth/v1/user", { method: "PUT", headers: { Authorization: "Bearer " + (await token()) }, body: JSON.stringify({ password }) });
    },
    async signOut() {
      const t = sess && sess.access_token; write(null); sess = null;
      if (t) { try { await call("/auth/v1/logout", { method: "POST", headers: { Authorization: "Bearer " + t } }); } catch (e) { } }
    },
    // Retour depuis le lien du mail (confirmation ou nouveau mot de passe) : #access_token=…&type=…
    fromLink() {
      const h = new URLSearchParams(location.hash.replace(/^#/, ""));
      if (!h.get("access_token")) return null;
      const type = h.get("type") || "";
      keep({ access_token: h.get("access_token"), refresh_token: h.get("refresh_token"), expires_in: +h.get("expires_in") || 3600, user: null });
      history.replaceState(null, "", location.pathname + location.search);
      return type;
    },
    async whoami() { // complète l'identité après un retour par lien
      const u = await call("/auth/v1/user", { headers: { Authorization: "Bearer " + (await token()) } });
      if (u && u.id && sess) { sess.user = { id: u.id, email: u.email }; write(sess); }
      return u;
    }
  };

  let refreshing = null;
  async function token(force) {
    if (!sess) throw err("not_granted", "Non connecté.");
    if (force || !sess.expires_at || sess.expires_at - 60 < Date.now() / 1000) {
      refreshing = refreshing || call("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: sess.refresh_token }) })
        .then(r => { const u = sess && sess.user; const s = keep(r); if (s && !s.user.id && u) { s.user = u; write(s); } return s; })
        .catch(e => { if (e.code === "auth" || e.code === "bad") { write(null); sess = null; throw err("revoked", "Session expirée : reconnecte-toi."); } throw e; })
        .finally(() => { refreshing = null; });
      await refreshing;
    }
    return sess.access_token;
  }
  const rest = async (q, opt, again) => {
    try { return await call("/rest/v1/" + q, Object.assign({}, opt, { headers: Object.assign({ Authorization: "Bearer " + (await token()) }, opt && opt.headers) })); }
    catch (e) { if (e.code === "auth" && !again) { await token(true); return rest(q, opt, true); } throw e; }
  };

  // Même forme que la base de Claude utilisée par store.js : col.get(), col.doc(id).get/set/delete
  auth.collection = () => {
    const uid = auth.uid(), enc = encodeURIComponent;
    const wrap = row => ({ id: row.key, exists: true, data: () => { try { return JSON.parse(row.body); } catch (e) { return {}; } } });
    return {
      async get() {
        const rows = await rest(T + "?select=key,body,updated_at&user_id=eq." + uid);
        return { docs: (rows || []).map(wrap), metadata: { fromCache: false } };
      },
      doc: id => ({
        async get() { const rows = await rest(T + "?select=key,body,updated_at&user_id=eq." + uid + "&key=eq." + enc(id)); return rows && rows[0] ? wrap(rows[0]) : { id, exists: false, data: () => null }; },
        async set(v) { await rest(T + "?on_conflict=user_id,key", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify([{ user_id: uid, key: id, body: JSON.stringify(v), updated_at: (v && v.updatedAt) || Date.now() }]) }); },
        async delete() { await rest(T + "?user_id=eq." + uid + "&key=eq." + enc(id), { method: "DELETE", headers: { Prefer: "return=minimal" } }); }
      })
    };
  };

  // Clé locale propre à chaque compte : deux personnes sur le même téléphone ne mélangent jamais leurs données
  auth.ns = () => (enabled && auth.uid() ? "_" + auth.uid() : "");
  window.SBAuth = auth;
})();
