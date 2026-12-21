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
    ["sleep", "Sommeil", "moon"], ["supplements", "Compléments", "pill"], ["progress", "Progression", "chart"], ["shopping", "Courses", "cart"], ["settings", "Paramètres", "gear"]
  ];
  const MAIN = ["dashboard", "training", "nutrition", "calendar"];
  const readHash = () => { const h = (location.hash || "").slice(1); return TABS.some(t => t[0] === h) ? h : "dashboard"; };

  let ver = 0; S.sub(() => { ver++; });
  function useStore() { return useSyncExternalStore(f => S.sub(f), () => ver); }

  function App() {
    useStore();
    const st = S.st, status = S.status;
    const [tab, setTab] = useState(readHash());
    const [subs, setSubs] = useState({});
    const [date, setDate] = useState(B.today());
    const [more, setMore] = useState(false);
    const [wo, setWo] = useState(null);
    const [redo, setRedo] = useState(false);
    useEffect(() => { window.BPRedo = () => setRedo(true); }, []);
    useEffect(() => { const f = () => setTab(readHash()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
    useEffect(() => { window.scrollTo(0, 0); }, [tab]);
    const go = (t, sub) => { if (sub) setSubs(Object.assign({}, subs, { [t]: sub })); setMore(false); if (location.hash !== "#" + t) location.hash = t; else setTab(t); };
    const setSub = t => v => setSubs(Object.assign({}, subs, { [t]: v }));
    const day = st.days[date];
    const openWorkout = type => setWo({ type, date });
    const pd = B.progDay(date);
    const dot = status.saving ? "saving" : status.cloud === "on" && !status.error ? "ok" : status.local ? "local" : "none";
    const dotTxt = { saving: "Enregistrement…", ok: "Sauvegardé", local: "Sauvegarde sur l'appareil", none: "Non sauvegardé" }[dot];

    const needOnb = S.fresh && !(st.core.profile && st.core.profile.onboarded);
    if (needOnb && (status.cloud === "pending")) return html`<div id="boot"><b>CORIACE</b><p>Chargement de ton profil…</p></div>`;
    if (needOnb || redo) return html`<${Onboarding} redo=${redo && !needOnb} onClose=${() => { setRedo(false); setDate(B.today()); window.scrollTo(0, 0); }}/>`;
    const screen = {
      dashboard: html`<${Dashboard} st=${st} date=${date} go=${go} openWorkout=${openWorkout}/>`,
      training: html`<${Training} st=${st} date=${date} sub=${subs.training} setSub=${setSub("training")} openWorkout=${openWorkout}/>`,
      nutrition: html`<${Nutrition} st=${st} date=${date} sub=${subs.nutrition} setSub=${setSub("nutrition")}/>`,
      calendar: html`<${Calendar} st=${st} date=${date} setDate=${setDate} go=${go} sub=${subs.calendar} setSub=${setSub("calendar")}/>`,
      sleep: html`<${Sleep} st=${st} date=${date}/>`,
      supplements: html`<${Supplements} st=${st} date=${date}/>`,
      progress: html`<${Progress} st=${st} date=${date} sub=${subs.progress} setSub=${setSub("progress")}/>`,
      shopping: html`<${Shopping} st=${st}/>`,
      settings: html`<${Settings} st=${st} status=${status}/>`
    }[tab];

    return html`<div class="app">
      <aside class="side">
        <div class="brand"><b>CORIACE</b><span>LÂCHE RIEN</span></div>
        <nav>${TABS.map(([k, l, i]) => html`<button key=${k} class=${tab === k ? "on" : ""} onClick=${() => go(k)}><${Icon} n=${i}/><span>${l}</span></button>`)}</nav>
      </aside>
      <div class="main">
        <header class="top">
          <div class="brand-m"><b>CORIACE</b><span>LÂCHE RIEN</span></div>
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
        ${MAIN.map(k => { const t = TABS.find(x => x[0] === k); return html`<button key=${k} class=${tab === k ? "on" : ""} onClick=${() => go(k)}><${Icon} n=${t[2]}/><span>${t[1].split(" ")[0] === "Tableau" ? "Accueil" : t[1]}</span></button>`; })}
        <button class=${!MAIN.includes(tab) ? "on" : ""} onClick=${() => setMore(!more)} aria-expanded=${more}><${Icon} n="more"/><span>Plus</span></button>
      </nav>
      ${more ? html`<div class="more-bg" onClick=${() => setMore(false)}><div class="more" onClick=${e => e.stopPropagation()}>
        ${TABS.filter(t => !MAIN.includes(t[0])).map(([k, l, i]) => html`<button key=${k} class=${tab === k ? "on" : ""} onClick=${() => go(k)}><${Icon} n=${i} s=${24}/><span>${l}</span></button>`)}
      </div></div>` : null}
      ${wo ? html`<${Workout} st=${st} date=${wo.date} type=${wo.type} onClose=${() => setWo(null)}/>` : null}
    </div>`;
  }

  ReactDOM.createRoot(document.getElementById("root")).render(html`<${App}/>`);
  document.getElementById("boot") && document.getElementById("boot").remove();
  S.initCloud();
  addEventListener("pagehide", () => S.saveLocal());
})();
