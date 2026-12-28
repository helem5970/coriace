/* Coquille de l'application : navigation, date active, séance plein écran */
(function () {
  const { useState, useEffect, useSyncExternalStore } = React;
  const { html, Icon } = window.UI;
  const B = window.BP, S = window.BPStore;
  const { Dashboard, Training, Workout } = window.SC1;
  const { Nutrition, Shopping, Calendar } = window.SC2;
  const { Sleep, Supplements, Progress, Settings } = window.SC3;
  const { Onboarding } = window.SC4;

  const TABS = [
    ["dashboard", "Tableau de bord", "home"], ["training", "Musculation", "dumbbell"], ["nutrition", "Nutrition", "food"], ["calendar", "Calendrier", "cal"],
    ["sleep", "Sommeil", "moon"], ["supplements", "Compléments", "pill"], ["progress", "Progression", "chart"], ["shopping", "Courses", "cart"], ["style", "Mon style", "brush"], ["settings", "Paramètres", "gear"]
  ];
  const MAIN = ["dashboard", "training", "nutrition", "progress"];
  const readHash = () => { const h = (location.hash || "").slice(1); return TABS.some(t => t[0] === h) ? h : "dashboard"; };

  let ver = 0; S.sub(() => { ver++; });
  function useStore() { return useSyncExternalStore(f => S.sub(f), () => ver); }

  // Après l'inscription : vidéo tuto, guide écrit, ou plus tard (rejouable depuis Paramètres)
  function Welcome({ mode, setMode }) {
    const seen = () => { try { localStorage.setItem("coriace_tuto_jour", "1"); } catch (e) { } window.dispatchEvent(new Event("coriace-tuto-vu")); };
    const close = () => { if (mode !== "choose") seen(); setMode(null); };
    const noAI = !window.claude;
    const steps = [["Ta journée", "L'accueil montre tes calories restantes et ta journée : petit-déj, déjeuner, collation, dîner, séance."], ["Un geste", "« Mangé » quand tu as mangé le plat prévu. Autre chose ? Touche le repas puis « J'ai mangé autre chose » et prends-le en photo."],
      ["Ta séance", "« Go » : l'app te guide série par série, avec le minuteur de repos."], ["Ton eau", "Touche 💧 à chaque verre."], ["Nutrition", "Tes plats de la semaine, leurs ingrédients et ta liste de courses."], ["Ta série", "🔥 Un jour actif de plus chaque jour. Défie tes potes en touchant ta série."]];
    return html`<div class="welcome" role="dialog" aria-modal="true" aria-label="Découvrir Coriace"><div class="welcome-box">
      ${mode === "choose" ? html`<b class="w-kick">Ton programme est prêt</b><h2>Comment veux-tu découvrir l'app ?</h2>
        <button class="btn wide" onClick=${() => setMode("video")}><${Icon} n="play" s=${18}/> Regarder la vidéo (1 min 40)</button>
        ${!noAI ? html`<button class="btn wide" onClick=${() => setMode("bonus")}><${Icon} n="play" s=${18}/> Les bonus Claude : coach, photos, ticket de caisse (1 min)</button>` : null}
        <button class="btn ghost wide" onClick=${() => setMode("guide")}>Lire le guide rapide (30 s)</button>
        <button class="btn ghost wide" onClick=${() => setMode(null)}>Plus tard, je découvre seul</button>
        <p class="muted small">Tu peux revoir la vidéo et le guide à tout moment dans Plus › Paramètres.</p>` : null}
      ${mode === "video" ? html`<h2>Comment utiliser Coriace</h2>
        <video class="w-video" src="demos/tuto.mp4" poster="demos/tuto.jpg" controls playsinline autoplay preload="metadata"></video>
        ${noAI ? html`<p class="muted small">Dans cette version, l'analyse automatique des photos n'est pas disponible : tu notes les calories du plat à la main.</p>` : null}
        <button class="btn wide" onClick=${close}>C'est parti !</button>
        ${!noAI ? html`<button class="btn ghost wide" onClick=${() => setMode("bonus")}><${Icon} n="play" s=${18}/> Les bonus Claude (1 min)</button>` : null}
        <button class="btn ghost wide" onClick=${() => setMode("guide")}>Lire le guide plutôt</button>` : null}
      ${mode === "bonus" ? html`<h2>Les bonus de la version Claude</h2>
        <video class="w-video" src="demos/tuto-claude.mp4" poster="demos/tuto-claude.jpg" controls playsinline autoplay preload="metadata"></video>
        <p class="muted small">Photo de ton plat, bouton « + En-cas », coach qui répond à tes questions, scan du ticket de caisse, sauvegarde automatique. Les réponses du coach et l'analyse photo utilisent ton compte Claude.</p>
        <button class="btn wide" onClick=${close}>C'est parti !</button>
        <button class="btn ghost wide" onClick=${() => setMode("video")}><${Icon} n="play" s=${18}/> Voir aussi la vidéo de la journée</button>` : null}
      ${mode === "guide" ? html`<h2>Ta journée en 6 étapes</h2>
        <p class="muted">Tout se fait depuis l'accueil, en un geste.</p>
        <ol class="w-steps">${steps.map(([t, d]) => html`<li key=${t}><b>${t}</b><span>${d}</span></li>`)}</ol>
        <p class="muted small">Pour plus de détails : les onglets en bas (Musculation, Nutrition…).</p>
        <button class="btn wide" onClick=${close}>C'est parti !</button>
        <button class="btn ghost wide" onClick=${() => setMode("video")}><${Icon} n="play" s=${18}/> Voir la vidéo</button>` : null}
    </div></div>`;
  }

  function App() {
    useStore();
    const st = S.st, status = S.status;
    const skin0 = (st.core.settings && st.core.settings.skin) || "nuit", skin = ["nuit", "light", "ocean", "aurore", "rouge", "perle", "foret"].includes(skin0) ? skin0 : "nuit";
    useEffect(() => { document.documentElement.dataset.skin = skin; const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = (window.SC3.SKINS.find(x => x[0] === skin) || window.SC3.SKINS[0])[2][0]; }, [skin]);
    const [tab, setTab] = useState(readHash());
    const [subs, setSubs] = useState({});
    const [date, setDate] = useState(B.today());
    const [more, setMore] = useState(false);
    const [wo, setWo] = useState(null);
    const [redo, setRedo] = useState(false);
    const [welcome, setWelcome] = useState(null); // null | "choose" | "video" | "guide"
    useEffect(() => { window.BPTuto = m => setWelcome(m || "choose"); }, []);
    useEffect(() => { window.BPRedo = () => setRedo(true); }, []);
    useEffect(() => { const f = () => setTab(readHash()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
    useEffect(() => { window.scrollTo(0, 0); }, [tab]);
    useEffect(() => { const c = st.core; if (c && c.profile && !B.coachList(c).includes(c.coach)) S.setCore(x => { x.coach = B.coachPick(x); }); }, [st.core && st.core.profile && st.core.profile.sex]);
    const go = (t, sub) => { if (sub) setSubs(Object.assign({}, subs, { [t]: sub })); setMore(false); if (location.hash !== "#" + t) location.hash = t; else setTab(t); };
    const setSub = t => v => setSubs(Object.assign({}, subs, { [t]: v }));
    const day = st.days[date];
    const openWorkout = type => setWo({ type, date });
    const pd = B.progDay(date);
    const dot = status.saving ? "saving" : status.cloud === "on" && !status.error ? "ok" : status.local ? "local" : "none";
    const dotTxt = { saving: "Enregistrement…", ok: "Sauvegardé", local: "Sauvegarde sur l'appareil", none: "Non sauvegardé" }[dot];

    const needOnb = S.fresh && !(st.core.profile && st.core.profile.onboarded);
    if (needOnb && (status.cloud === "pending")) return html`<div id="boot"><b>CORIACE</b><p>Chargement de ton profil…</p></div>`;
    if (needOnb || redo) return html`<${Onboarding} redo=${redo && !needOnb} onClose=${() => { if (needOnb) setWelcome("choose"); setRedo(false); setDate(B.today()); window.scrollTo(0, 0); }}/>`;
    const screen = {
      dashboard: html`<div class="screen"><${window.SC5.Today} st=${st} date=${date} go=${go} openWorkout=${openWorkout}/></div>`,
      training: html`<${Training} st=${st} date=${date} sub=${subs.training} setSub=${setSub("training")} openWorkout=${openWorkout}/>`,
      nutrition: html`<${Nutrition} st=${st} date=${date} sub=${subs.nutrition} setSub=${setSub("nutrition")} go=${go}/>`,
      style: html`<${window.SC3.Style} st=${st}/>`,
      calendar: html`<${Calendar} st=${st} date=${date} setDate=${setDate} go=${go} sub=${subs.calendar} setSub=${setSub("calendar")}/>`,
      sleep: html`<${Sleep} st=${st} date=${date}/>`,
      supplements: html`<${Supplements} st=${st} date=${date}/>`,
      progress: html`<${Progress} st=${st} date=${date} sub=${subs.progress} setSub=${setSub("progress")}/>`,
      shopping: html`<${Shopping} st=${st}/>`,
      settings: html`<${Settings} st=${st} status=${status}/>`
    }[tab];

    return html`<div class="app">
      <aside class="side">
        <div class="brand"><b>CORIACE</b><span>TA PERCEPTION CRÉE TA RÉALITÉ</span></div>
        <nav>${TABS.map(([k, l, i]) => html`<button key=${k} class=${tab === k ? "on" : ""} onClick=${() => go(k)}><${Icon} n=${i}/><span>${l}</span></button>`)}</nav>
      </aside>
      <div class="main">
        <header class="top">
          <button class="dots-b" aria-label="Menu" aria-expanded=${more} onClick=${() => setMore(!more)}><${Icon} n="more" s=${24} w=${3}/></button>
          <div class="brand-m"><b>CORIACE</b><span>TA PERCEPTION CRÉE TA RÉALITÉ</span></div>
          <div class="datebar">
            <button class="ib" aria-label="Jour précédent" onClick=${() => setDate(B.addDays(date, -1))}><${Icon} n="left"/></button>
            <button class="datebtn" onClick=${() => setDate(B.today())} title="Revenir à aujourd'hui"><b>${date === B.today() ? "Aujourd'hui" : B.fmtShort(date)}</b><small>${pd >= 1 && pd <= B.total() ? "J" + pd + " · S" + B.weekOf(date) : pd < 1 ? "J-" + (1 - pd) : "Terminé"}</small></button>
            <button class="ib" aria-label="Jour suivant" onClick=${() => setDate(B.addDays(date, 1))}><${Icon} n="right"/></button>
          </div>
          <button class=${"save " + dot} onClick=${() => go("settings")} title=${dotTxt}><i></i><span>${dotTxt}</span></button>
        </header>
        ${day && day.active && !wo ? html`<button class="resume" onClick=${() => setWo({ type: day.active.type, date })}><${Icon} n="play" s=${16}/> Séance ${B.DAY_TYPES[day.active.type].label} en cours — reprendre</button>` : null}
        <main>${screen}</main>
      </div>
      <nav class="bottom">
        ${MAIN.map((k, i) => { const t = TABS.find(x => x[0] === k); const b = html`<button key=${k} class=${tab === k ? "on" : ""} onClick=${() => go(k)}><${Icon} n=${t[2]}/><span>${{ dashboard: "Aujourd'hui", training: "Muscu", nutrition: "Nutrition", progress: "Progrès" }[k] || t[1]}</span></button>`;
          if (i !== 2) return b;
          const gt = B.dayType(B.today(), st.core), isM = B.DAY_TYPES[gt] && B.DAY_TYPES[gt].kind === "muscu";
          return [html`<button key="go" class="go" aria-label=${isM ? "Lancer ma séance" : "Séance improvisée"} onClick=${() => { setMore(false); if (isM) setWo({ type: gt, date: B.today() }); else go("training"); }}><i><${Icon} n="play" s=${26}/></i><span>Go</span></button>`, b]; })}
      </nav>
      ${more ? html`<div class="drw-bg" onClick=${() => setMore(false)}><nav class="drw" aria-label="Menu" onClick=${e => e.stopPropagation()}
          onTouchStart=${e => { window.__drx = e.touches[0].clientX; }} onTouchEnd=${e => { if (window.__drx != null && window.__drx - e.changedTouches[0].clientX > 60) setMore(false); window.__drx = null; }}>
        <div class="drw-h"><b>CORIACE</b><button class="ib" aria-label="Fermer" onClick=${() => setMore(false)}><${Icon} n="x" s=${20}/></button></div>
        ${TABS.filter(t => !MAIN.includes(t[0]) && t[0] !== "calendar" && t[0] !== "style" && t[0] !== "sleep").map(([k, l, i]) => html`<button key=${k} class=${"drw-i" + (tab === k ? " on" : "")} onClick=${() => go(k)}><${Icon} n=${i} s=${20}/><span>${l}</span></button>`)}
      </nav></div>` : null}
      ${wo ? html`<${Workout} st=${st} date=${wo.date} type=${wo.type} onClose=${() => setWo(null)}/>` : null}
      ${welcome ? html`<${Welcome} mode=${welcome} setMode=${setWelcome}/>` : null}
      ${!wo ? html`<${window.SC5.Coach} st=${st} date=${date} home=${tab === "dashboard"}/>` : null}
    </div>`;
  }

  const gate = window.SCAuth && window.SCAuth.needed();
  ReactDOM.createRoot(document.getElementById("root")).render(gate ? html`<${window.SCAuth.AuthGate}/>` : html`<${App}/>`);
  document.getElementById("boot") && document.getElementById("boot").remove();
  if (!gate) S.initCloud();
  addEventListener("pagehide", () => S.saveLocal());
})();
