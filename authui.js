/* Écran « Créer un profil / Se connecter » (version web avec comptes Supabase).
   Il s'affiche juste après l'écran CORIACE, avec un fond animé aux couleurs du style choisi. */
(function () {
  const { html, Icon } = window.UI;
  const { useState, useEffect } = React;
  const A = window.SBAuth;
  const LOGO = (document.querySelector("#splash img") || {}).src || "";

  // Les données déjà sur ce téléphone (avant les comptes) passent dans le nouveau profil
  const adopt = () => {
    const ns = A.ns(); if (!ns) return;
    try {
      ["bp12_state_v1", "bp12_photos_v1"].forEach(k => { const v = localStorage.getItem(k); if (v && !localStorage.getItem(k + ns)) localStorage.setItem(k + ns, v); });
    } catch (e) { }
  };

  function Bg() {
    return html`<div class="au-bg" aria-hidden="true">
      <i class="au-orb o1"></i><i class="au-orb o2"></i><i class="au-orb o3"></i>
      <div class="au-ring"></div><div class="au-ring r2"></div>
      <div class="au-dots">${Array.from({ length: 18 }, (_, k) => html`<b key=${k} style=${{ "--x": (k * 37 % 100) + "%", "--d": (6 + k % 7) + "s", "--w": (k % 5) * -1.3 + "s", "--s": (2 + k % 3) + "px" }}></b>`)}</div>
      <div class="au-grain"></div>
    </div>`;
  }

  function AuthGate() {
    const [mode, setMode] = useState("home"); // home | signup | login | forgot | newpw | sent | wait
    const [email, setEmail] = useState(""), [pw, setPw] = useState(""), [show, setShow] = useState(false);
    const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [info, setInfo] = useState("");

    // Retour depuis un lien reçu par e-mail
    useEffect(() => {
      const type = A.fromLink(); if (!type) return;
      setMode("wait");
      A.whoami().then(() => { if (type === "recovery") { setMode("newpw"); return; } if (type === "signup") adopt(); location.reload(); })
        .catch(e => { setErr(e.message); setMode("login"); });
    }, []);

    const go = m => { setErr(""); setInfo(""); setMode(m); };
    const submit = async e => {
      e && e.preventDefault(); if (busy) return;
      const em = email.trim();
      if (mode !== "newpw" && !/^\S+@\S+\.\S+$/.test(em)) return setErr("Entre une adresse e-mail valide.");
      if ((mode === "signup" || mode === "login" || mode === "newpw") && pw.length < 6) return setErr("Mot de passe : 6 caractères minimum.");
      setBusy(true); setErr("");
      try {
        if (mode === "signup") { const r = await A.signUp(em, pw); if (r.session) { adopt(); location.reload(); return; } setMode("sent"); }
        else if (mode === "login") { await A.signIn(em, pw); location.reload(); return; }
        else if (mode === "forgot") { await A.recover(em); setInfo("C'est envoyé : ouvre le lien reçu par e-mail pour choisir un nouveau mot de passe."); }
        else if (mode === "newpw") { await A.setPassword(pw); location.reload(); return; }
      } catch (x) { setErr(x.message || "Ça n'a pas marché. Réessaie."); }
      setBusy(false);
    };

    const head = html`<div class="au-head">
      ${LOGO ? html`<div class="au-logo"><img src=${LOGO} alt=""/></div>` : null}
      <b class="au-name">CORIACE</b><span class="au-slo">Ta perception crée ta réalité</span></div>`;

    const T = { signup: ["Créer mon profil", "C'est parti"], login: ["Content de te revoir", "Se connecter"], forgot: ["Mot de passe oublié", "M'envoyer un lien"], newpw: ["Nouveau mot de passe", "Enregistrer"] }[mode];
    const form = T ? html`<form class="au-card" onSubmit=${submit} noValidate>
      <button type="button" class="au-back" onClick=${() => go("home")} aria-label="Retour"><${Icon} n="left" s=${18}/></button>
      <h2>${T[0]}</h2>
      ${mode !== "newpw" ? html`<label class="au-f"><span>E-mail</span><input type="email" inputmode="email" autocomplete="email" value=${email} onInput=${e => setEmail(e.target.value)} placeholder="toi@exemple.fr"/></label>` : null}
      ${mode !== "forgot" ? html`<label class="au-f"><span>Mot de passe</span><div class="au-pw"><input type=${show ? "text" : "password"} autocomplete=${mode === "login" ? "current-password" : "new-password"} value=${pw} onInput=${e => setPw(e.target.value)} placeholder="6 caractères minimum"/>
        <button type="button" class="au-eye" onClick=${() => setShow(!show)}>${show ? "Masquer" : "Voir"}</button></div></label>` : null}
      ${err ? html`<p class="au-err" role="alert">${err}</p>` : null}${info ? html`<p class="au-ok">${info}</p>` : null}
      <button class="au-btn au-go" disabled=${busy}>${busy ? "Un instant…" : T[1]}</button>
      ${mode === "login" ? html`<button type="button" class="au-link" onClick=${() => go("forgot")}>Mot de passe oublié ?</button>` : null}
      ${mode === "signup" ? html`<button type="button" class="au-link" onClick=${() => go("login")}>J'ai déjà un compte</button>` : mode === "login" ? html`<button type="button" class="au-link" onClick=${() => go("signup")}>Pas encore de compte ? Créer un profil</button>` : null}
      <p class="au-small">Tes données sont liées à ton compte et privées : toi seul y as accès. Tes photos restent sur ton téléphone.</p>
    </form>` : null;

    return html`<div class="au">
      <${Bg}/>
      <div class=${"au-in" + (mode === "home" ? "" : " up")}>
        ${head}
        ${mode === "home" ? html`<div class="au-cta">
            <button class="au-btn au-go" onClick=${() => go("signup")}>Créer un profil</button>
            <button class="au-btn ghost" onClick=${() => go("login")}>Se connecter</button>
          </div>` : null}
        ${mode === "sent" ? html`<div class="au-card"><h2>Vérifie tes e-mails 📩</h2><p class="au-p">On t'a envoyé un lien à <b>${email.trim()}</b>. Ouvre-le sur ce téléphone pour activer ton profil.</p>
          <button class="au-btn ghost" onClick=${() => go("login")}>J'ai cliqué sur le lien : me connecter</button></div>` : null}
        ${mode === "wait" ? html`<p class="au-p">Connexion…</p>` : null}
        ${form}
      </div>
    </div>`;
  }

  // Bouton « Se déconnecter » (Paramètres)
  async function logout() {
    try { if (window.BPStore) { await window.BPStore.flush(); window.BPStore.saveLocal(); } } catch (e) { }
    await A.signOut(); location.hash = ""; location.reload();
  }

  window.SCAuth = { AuthGate, logout, needed: () => !!(A && A.enabled && !A.uid()) };
})();
