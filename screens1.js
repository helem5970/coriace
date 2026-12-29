/* Écrans : tableau de bord, musculation (fiches, séance guidée), football & cardio */
(function () {
  // Blocs de la séance athlétique
  const BLK = { mob: "1 · Mobilité", pow: "2 · Explosivité", force: "3 · Force", agi: "4 · Agilité et cardio", calm: "5 · Retour au calme" };
  const sideTxt = e => e.blk || ["Jambes", "Abdominaux", "Mobilité", "Retour au calme", "Agilité", "Explosivité"].includes(e.group) ? " par côté" : " par bras";
  const { useState, useEffect, useMemo, useRef } = React;
  const { html, Icon, Ring, Bar, MacroRow, LineChart, BarChart, NumField, TextField, TimeField, Select, Scale, Seg, Check, Sheet, Stat, Empty, Note } = window.UI;
  const B = window.BP, V = window.BPV, S = window.BPStore;

  // ---------- Aides partagées ----------
  const latest = (measures, field, date) => {
    const l = measures.list.filter(m => m[field] != null && (!date || m.date <= date)).sort((a, b) => a.date < b.date ? -1 : 1);
    return l.length ? l[l.length - 1] : null;
  };
  const schedFor = (core, type) => B.schedFor(core, type);
  const beep = (() => { let ctx = null; return { arm() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); } catch (e) { } }, play() { try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) { } try { if (!ctx) return; [0, 0.25, 0.5].forEach(t => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.3, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2); }); } catch (e) { } } }; })();

  const autoChecks = (day, core, date) => {
    const v = (day.food || []).filter(i => i.validated);
    const slot = s => v.some(i => i.meal === s);
    const type = B.dayType(date, core);
    const sl = B.sleepDur(day.sleep);
    const trained = (day.workouts || []).length > 0 || !!day.football || !!(day.cardio && B.num(day.cardio.minutes));
    return {
      pdj: slot("pdj"), dej: slot("dej"), col: slot("col") || slot("col2"), din: slot("din"),
      sport: trained || (["recup", "repos"].includes(type) ? null : false),
      crea: day.creatine && day.creatine.taken ? true : B.creatineTotal(day, core).g > 0 ? true : false,
      water: day.water >= core.goals.water,
      steps: B.num(day.steps) != null && B.num(day.steps) >= core.goals.steps,
      sleep: sl != null && sl >= core.goals.sleepMin * 60
    };
  };


  // Glisser vers le haut / le bas entre les exercices (façon stories verticales).
  // Le geste ne change d'exercice qu'une fois en bas (suivant) ou en haut (précédent) du contenu, pour ne pas gêner le défilement.
  function SwipeBody({ idx, canPrev, canNext, onPrev, onNext, nextName, children }) {
    const ref = useRef(null), g = useRef(null), dir = useRef(0);
    const [pull, setPull] = useState(0);
    const [anim, setAnim] = useState("");
    const prevIdx = useRef(idx);
    useEffect(() => { if (prevIdx.current !== idx) { setAnim(idx > prevIdx.current ? "sw-up" : "sw-down"); prevIdx.current = idx; if (ref.current) ref.current.scrollTop = 0; const t = setTimeout(() => setAnim(""), 380); return () => clearTimeout(t); } }, [idx]);
    const TH = 80;
    const start = ev => {
      if (ev.touches.length !== 1 || ev.target.closest("input,select,textarea")) { g.current = null; return; }
      const el = ref.current;
      g.current = { dx: 0, y: ev.touches[0].clientY, x: ev.touches[0].clientX, bottom: el.scrollTop + el.clientHeight >= el.scrollHeight - 4, top: el.scrollTop <= 2 };
    };
    const move = ev => {
      const s = g.current; if (!s) return;
      const dy = ev.touches[0].clientY - s.y, dx = ev.touches[0].clientX - s.x;
      s.dx = dx;
      if (Math.abs(dx) > Math.abs(dy)) { s.horiz = Math.abs(dx) > 12; if (pull) setPull(0); return; }
      if (dy < 0 && s.bottom && canNext) { dir.current = 1; setPull(Math.min(-dy, 160)); }
      else if (dy > 0 && s.top && canPrev) { dir.current = -1; setPull(Math.min(dy, 160)); }
      else if (pull) setPull(0);
    };
    const end = () => { const s = g.current;
      if (s && s.horiz && Math.abs(s.dx) >= 70) { if (s.dx < 0 && canNext) onNext(); else if (s.dx > 0 && canPrev) onPrev(); }
      else if (pull >= TH) (dir.current > 0 ? onNext : onPrev)();
      setPull(0); g.current = null; };
    const off = pull ? (dir.current > 0 ? -1 : 1) * pull * 0.45 : 0;
    return html`<div class=${"wo-b " + anim} ref=${ref} onTouchStart=${start} onTouchMove=${move} onTouchEnd=${end} onTouchCancel=${end}>
      ${pull && dir.current < 0 ? html`<div class=${"sw-hint top" + (pull >= TH ? " go" : "")}><${Icon} n="up" s=${16}/> ${pull >= TH ? "Lâche pour revenir" : "Exercice précédent"}</div>` : null}
      <div class="sw-in" style=${{ transform: off ? "translateY(" + off + "px)" : "", transition: pull ? "none" : "transform .25s ease" }}>${children}
        ${canNext ? html`<div class=${"sw-hint" + (pull >= TH && dir.current > 0 ? " go" : "")}><${Icon} n="up" s=${16}/> ${pull >= TH && dir.current > 0 ? "Lâche pour passer à : " + nextName : "Glisse vers la gauche ou le haut : " + nextName}</div>` : null}</div>
    </div>`;
  }

  // ---------- Tableau de bord ----------
  function Dashboard({ st, date, go, openWorkout }) {
    const { core, measures, days } = st;
    const day = days[date] || B.emptyDay(date);
    const pd = B.progDay(date), started = pd >= 1, ended = pd > B.total();
    const type = B.dayType(date, core), T = B.DAY_TYPES[type];
    const en = B.energy(day, core, measures);
    const g = core.goals, c = en.consumed;
    const wM = latest(measures, "weight", date), fM = latest(measures, "fat", date), mM = latest(measures, "muscle", date);
    const sl = B.sleepDur(day.sleep);
    const pct = B.clamp(pd / B.total() * 100, 0, 100);
    const ac = autoChecks(day, core, date);
    const sched = schedFor(core, type);
    const [showEnergy, setShowEnergy] = useState(false);
    const checksDef = [["pdj", "Petit-déjeuner"], ["dej", "Déjeuner"], ["col", "Collation"], ["din", "Dîner"], ["sport", T.kind === "muscu" ? "Musculation" : T.kind === "foot" ? "Football" : T.kind === "cardio" ? "Cardio (facultatif)" : "Récupération active"], ["crea", "Créatine (si utilisée)"], ["water", "Hydratation " + (g.water / 1000).toLocaleString("fr-FR") + " L"], ["steps", "Objectif de pas"], ["sleep", "Sommeil ≥ " + g.sleepMin + " h"]];
    const isOn = k => day.checks[k] != null ? day.checks[k] : !!ac[k];
    const doneCount = checksDef.filter(([k]) => isOn(k)).length;
    const active = day.active;
    // 7 derniers jours : calories validées
    const last7 = Array.from({ length: 7 }, (_, i) => B.addDays(date, i - 6)).map(d => { const dd = days[d]; const k = dd ? B.consumed(dd).kcal : 0; const has = dd && dd.food.some(x => x.validated); return { x: B.fmtDM(d).slice(0, 2), v: has ? k : null, color: has ? (k > g.kcal * 1.1 ? "var(--blue)" : "var(--acc)") : null }; });
    const wSeries = measures.list.filter(m => m.weight != null).sort((a, b) => a.date < b.date ? -1 : 1).slice(-14);
    const dColor = en.incomplete.length ? "var(--gray)" : B.deficitColor(en.deficit);
    const footToday = T.kind === "foot";

    return html`<div class="screen">
      <${window.SC5.Stories} st=${st} date=${date} go=${go} openWorkout=${openWorkout} checks=${{ def: checksDef, isOn, toggle: k => S.setDay(date, d => { d.checks[k] = !isOn(k); }) }}/>
      <section class="hero">
        <div class="hero-l">
          <p class="kick">${B.fmtLong(date)}</p>
          <h1>${!started ? "Début dans " + (1 - pd) + " jour" + (1 - pd > 1 ? "s" : "") : ended ? "Programme terminé" : "Jour " + pd + " sur " + B.total()}</h1>
          <p class="sub">${started && !ended ? "Semaine " + B.weekOf(date) + " sur " + B.weeks() + " · " : B.fmtLong(B.START) + " → " + B.fmtLong(B.END) + " · "}${T.long}</p>
          <div class="hero-train">
            <div><span class=${"tag t-" + type}>${T.label}</span>
              <p>${T.kind === "muscu" ? "Séance prévue" + (sched.training ? " à " + sched.training : " — horaire à définir") + " · objectif " + B.sessionTarget() + " min" : T.kind === "foot" ? "Football" + (sched.foot ? " à " + sched.foot : " — horaire à définir") : T.kind === "cardio" ? (core.plan && core.plan.cardio ? core.plan.cardio.txt : "Marche inclinée ou elliptique 30–40 min si récupération suffisante") : "Marche, mobilité, sommeil"}</p></div>
            ${active ? html`<button class="btn" onClick=${() => openWorkout(active.type)}><${Icon} n="play" s=${16}/> Reprendre la séance</button>` :
              T.kind === "muscu" ? html`<button class="btn" onClick=${() => openWorkout(type)}><${Icon} n="play" s=${16}/> Commencer ma séance</button>` :
              footToday ? html`<button class="btn" onClick=${() => go("training", "foot")}><${Icon} n="ball" s=${16}/> Saisir le football</button>` :
              T.kind === "cardio" ? html`<button class="btn ghost" onClick=${() => go("training", "foot")}>Saisir le cardio</button>` : null}
          </div>
        </div>
        <${Ring} value=${pct} max=${100} size=${132} stroke=${12}><b class="big">${Math.round(pct)}<small>%</small></b><small>du programme</small><//>
      </section>

      <div class="grid g3">
        <div class="card">
          <h4>Poids</h4>
          <div class="kpi"><b>${wM ? B.r1(wM.weight) : "—"}</b><small>kg</small></div>
          <p class="muted">${wM ? "Mesure du " + B.fmtShort(wM.date) : "Aucune mesure"} · objectif ${B.r1(g.targetMin)}–${B.r1(g.targetMax)} kg</p>
          ${wM ? (() => { const w0 = (st.measures.list.filter(m => m.weight != null).sort((a, b) => a.date < b.date ? -1 : 1)[0] || wM).weight, tg = (g.targetMin + g.targetMax) / 2; return w0 > tg ? html`<${Bar} value=${Math.max(0, w0 - wM.weight)} max=${w0 - tg}/>` : null; })() : null}
          <div class="mini2"><${Stat} k="Masse grasse" v=${fM ? B.r1(fM.fat) : "—"} u=" %"/><${Stat} k="Masse musculaire" v=${mM ? B.r1(mM.muscle) : "—"} u=" kg"/></div>
          <button class="link" onClick=${() => go("progress")}>Ajouter une mesure</button>
        </div>
        <div class="card">
          <h4>Calories</h4>
          <div class="row center gap">
            <${Ring} value=${c.kcal} max=${g.kcal} size=${118} over="var(--blue)"><b>${B.r0(c.kcal)}</b><small>/ ${B.r0(g.kcal)} kcal</small><//>
            <div class="stack-s">
              <${Stat} k="Restantes" v=${B.r0(g.kcal - c.kcal)} u=" kcal"/>
              <${Stat} k="Dépense estimée" v=${B.r0(en.low) + "–" + B.r0(en.high)} u=" kcal"/>
              <${Stat} k=${en.deficit >= 0 ? "Déficit estimé" : "Surplus estimé"} v=${en.incomplete.length ? "—" : B.r0(Math.abs(en.deficit))} u=${en.incomplete.length ? "" : " kcal"} color=${dColor}/>
            </div>
          </div>
          ${en.incomplete.length ? html`<p class="chip warn">Estimation incomplète : ${en.incomplete.join(", ")}</p>` : html`<p class="chip" style=${{ color: dColor }}>${B.deficitLabel(en.deficit)}</p>`}
          <button class="link" onClick=${() => setShowEnergy(true)}>Détail de la dépense</button>
        </div>
        <div class="card">
          <h4>Macros validées</h4>
          <${MacroRow} label="Protéines" v=${c.p} goal=${g.p} color="var(--acc)"/>
          <${MacroRow} label="Glucides" v=${c.g} goal=${g.g} color="#00d1ff"/>
          <${MacroRow} label="Lipides" v=${c.l} goal=${g.l} color="#ffb347"/>
          <${MacroRow} label="Fibres" v=${c.f} goal=${g.f} color="#c38bff"/>
        </div>
      </div>

      <div class="grid g3">
        <${WaterCard} day=${day} date=${date} goal=${g.water}/>
        <div class="card">
          <h4>Pas</h4>
          <div class="row center gap">
            <${Ring} value=${B.num(day.steps) || 0} max=${g.steps} size=${104} stroke=${10}><b>${day.steps != null ? B.r0(day.steps) : "—"}</b><small>/ ${B.r0(g.steps)}</small><//>
            <div class="grow"><${NumField} id="steps" label="Pas du jour" value=${day.steps} min=${0} max=${80000} onChange=${v => S.setDay(date, d => { d.steps = v; })}/></div>
          </div>
        </div>
        <div class="card">
          <h4>Sommeil (nuit précédente)</h4>
          <div class="row center gap">
            <${Ring} value=${sl || 0} max=${g.sleepMax * 60} size=${104} stroke=${10} color=${sl != null && sl < g.sleepMin * 60 ? "var(--orange)" : "var(--acc)"}><b>${sl != null ? B.hm(sl) : "—"}</b><small>cible ${g.sleepMin}–${g.sleepMax} h</small><//>
            <div class="grow"><p class="muted">${day.sleep && day.sleep.quality != null ? "Qualité " + day.sleep.quality + "/10" : "Non renseigné"}</p><button class="btn ghost sm" onClick=${() => go("sleep")}>Renseigner</button></div>
          </div>
        </div>
      </div>

      <div class="grid g2">
        <div class="card">
          <div class="row between"><h4>Ma journée</h4><span class="pill">${doneCount}/${checksDef.length}</span></div>
          <div class="checks">${checksDef.map(([k, l]) => html`<${Check} key=${k} on=${isOn(k)} label=${l} auto=${day.checks[k] == null && ac[k]} onClick=${() => S.setDay(date, d => { d.checks[k] = !isOn(k); })}/>`)}</div>
          <p class="muted small">Les cases se cochent seules quand les données sont saisies ; tu peux toujours les modifier à la main.</p>
        </div>
        <div class="card">
          <h4>Calories validées — 7 derniers jours</h4>
          <${BarChart} data=${last7} band=${[g.kcal * 0.9, g.kcal * 1.1]} empty="Aucun repas validé cette semaine."/>
          <h4 style=${{ marginTop: 14 }}>Poids — dernières mesures</h4>
          <${LineChart} h=${130} xs=${wSeries.map(m => B.fmtDM(m.date))} series=${[{ pts: wSeries.map((m, i) => [i, m.weight]), color: "var(--acc)" }]} band=${[g.targetMin, g.targetMax]} empty="Aucune pesée."/>
        </div>
      </div>
      ${showEnergy ? html`<${EnergySheet} en=${en} core=${core} day=${day} onClose=${() => setShowEnergy(false)}/>` : null}
    </div>`;
  }

  function WaterCard({ day, date, goal }) {
    const add = ml => S.setDay(date, d => { d.water = Math.max(0, (d.water || 0) + ml); });
    return html`<div class="card">
      <h4>Hydratation</h4>
      <div class="row center gap">
        <${Ring} value=${day.water || 0} max=${goal} size=${104} stroke=${10} color="#00d1ff"><b>${((day.water || 0) / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} L</b><small>/ ${(goal / 1000).toLocaleString("fr-FR")} L</small><//>
        <div class="water-b">
          ${[250, 500, 750].map(ml => html`<button key=${ml} class="btn sm" onClick=${() => add(ml)}>+ ${ml} ml</button>`)}
          <button class="btn ghost sm" onClick=${() => add(-250)} disabled=${!day.water}>− 250 ml</button>
        </div>
      </div>
      <p class="muted small">Repère indicatif 2–2,5 L de boissons ; ajoute 400–800 ml par heure de sport selon la transpiration.</p>
    </div>`;
  }

  function EnergySheet({ en, core, day, onClose }) {
    return html`<${Sheet} title="Dépense énergétique estimée" onClose=${onClose}>
      <div class="grid g2 tight">
        <${Stat} k="Métabolisme de base (Mifflin-St Jeor)" v=${B.r0(en.bmr)} u=" kcal" sub=${"Poids de référence " + B.r1(en.w) + " kg"}/>
        <${Stat} k="Dépense totale estimée" v=${B.r0(en.tdee)} u=" kcal" sub=${"Fourchette " + B.r0(en.low) + "–" + B.r0(en.high)}/>
        <${Stat} k="Calories consommées (validées)" v=${B.r0(en.consumed.kcal)} u=" kcal"/>
        <${Stat} k="Écart" v=${en.incomplete.length ? "incomplet" : (en.deficit >= 0 ? "−" : "+") + B.r0(Math.abs(en.deficit))} u=${en.incomplete.length ? "" : " kcal"} color=${B.deficitColor(en.deficit)}/>
      </div>
      <h4>Décomposition (${en.method === "factor" ? "méthode facteur d'activité" : "méthode base + activités"})</h4>
      <ul class="list">${en.parts.map((p, i) => html`<li key=${i}><span>${p.label}</span><b>${B.r0(p.v)} kcal${p.range ? html` <small>(${B.r0(p.range[0])}–${B.r0(p.range[1])})</small>` : null}</b></li>`)}</ul>
      ${en.method === "factor" && en.acts.length ? html`<${Note}>Avec la méthode « facteur d'activité », le sport est déjà inclus dans le facteur : les séances saisies ne sont pas ajoutées (pas de double comptage).<//>` : null}
      ${B.num(day.watchKcal) != null ? html`<${Note}>Les calories actives de ta montre remplacent l'estimation des pas et des activités pour ce jour.<//>` : null}
      <${NumField} id="watch" label="Calories actives de ma montre (facultatif)" unit="kcal" value=${day.watchKcal} min=${0} max=${4000} onChange=${v => S.setDay(day.date, d => { d.watchKcal = v; })}/>
      <p class="muted small">Formule : MB = 10 × poids + 6,25 × taille − 5 × âge + 5. Sport : MET × 3,5 × poids / 200 × minutes, en comptant MET − 1 au-dessus du repos. Ce sont des estimations : le déficit ne se traduit pas en une quantité certaine de graisse perdue.</p>
    <//>`;
  }

  // ---------- Musculation ----------
  function Training(props) {
    const c = props.st.core;
    if (!B.isLegacy(c) && c.plan && c.plan.week && ![0, 1, 2, 3, 4, 5, 6].some(d => B.DAY_TYPES[c.plan.week[d]] && B.DAY_TYPES[c.plan.week[d]].kind === "muscu"))
      return html`<div class="screen"><h2>Musculation</h2><div class="card"><h4>Pas de musculation pour l'instant</h4>
        <p class="muted">Ton programme est centré sur l'alimentation : menus, calories, eau et marche. Quand tu te sens prêt, ajoute des séances : l'appli te construit un programme selon ton niveau et ton matériel.</p>
        <div class="row wrap gap"><button class="btn" onClick=${() => window.BPRedo && window.BPRedo()}>Ajouter la musculation</button></div>
        <p class="muted small">Envie de bouger un jour sans programme ? Sur l'accueil, l'écran « Séance » propose une séance improvisée sur mesure.</p></div></div>`;
    return html`<${TrainingPlan} ...${props}/>`;
  }
  function TrainingPlan({ st, date, sub, setSub, openWorkout }) {
    const { core, days } = st;
    const legacy = B.isLegacy(core);
    const opts = legacy && !core.weekSet ? [["push", "Lundi · PUSH"], ["pull", "Mardi · PULL"], ["legs", "Jeudi · LEGS"], ["renfo", "Samedi · RENFO"]]
      : [1, 2, 3, 4, 5, 6, 0].map(d => [(core.weekSet && core.weekSet[d]) || (core.plan && core.plan.week ? core.plan.week[d] : ({ 1: "push", 2: "pull", 3: "recup", 4: "legs", 5: "foot", 6: B.isLegacy(core) ? "renfo" : "cardio", 0: "repos" })[d]), d]).filter(([t]) => B.DAY_TYPES[t] && B.DAY_TYPES[t].kind === "muscu").reduce((acc, [t, d]) => { const o = acc.find(x => x[0] === t); if (o) o[1] = o[1].replace(" · ", " + " + B.WD[d].slice(0, 3) + " · "); else acc.push([t, B.WD[d][0].toUpperCase() + B.WD[d].slice(1, 3) + " · " + B.DAY_TYPES[t].label]); return acc; }, []);
    const [dayT0, setDayT] = useState(opts.some(o => o[0] === B.dayType(date, core)) ? B.dayType(date, core) : (opts[0] || ["push"])[0]);
    const dayT = opts.some(o => o[0] === dayT0) ? dayT0 : (opts[0] || ["push"])[0];
    const [sheet, setSheet] = useState(null);
    const plan = B.planSets(dayT, !!core.express[dayT]);
    const full = B.planSets(dayT, false);
    const groups = [];
    const ath = plan.list.some(e => e.blk);
    plan.list.forEach(e => { const k = ath ? BLK[e.blk || "force"] : e.group; let g = groups.find(x => x.name === k); if (!g) groups.push(g = { name: k, ex: [] }); g.ex.push(e); });
    const totalSets = plan.list.reduce((a, e) => a + plan.sets[e.id], 0);
    const sched = schedFor(core, dayT);
    return html`<div class="screen">
      <div class="row between wrap"><h2>Musculation</h2><${Seg} value=${sub || "plan"} onChange=${setSub} options=${[["plan", "Séances"], ["week", "Semaine"], ["foot", "Football & cardio"], ["hist", "Historique"]]}/></div>
      ${(sub || "plan") === "plan" ? html`
        <${Seg} value=${dayT} onChange=${setDayT} options=${opts}/>
        <div class="card hero-card">
          <div class="row between wrap gap">
            <div><h3>${B.DAY_TYPES[dayT].long}</h3>
              <p class="muted">${totalSets} séries · durée estimée ${Math.round(plan.minutes)} min (échauffement 5 min et récupérations compris)${sched.training ? " · prévue à " + sched.training : ""}</p></div>
            <button class="btn" onClick=${() => openWorkout(dayT)}><${Icon} n="play" s=${16}/> Commencer ma séance</button>
          </div>
          ${full.minutes > B.expressCap() ? html`<div class="express"><${Check} on=${!!core.express[dayT]} onClick=${() => S.setCore(c => { c.express[dayT] = !c.express[dayT]; })} label=${"Version express ≤ " + B.expressCap() + " min"} sub=${"La séance complète est estimée à " + Math.round(full.minutes) + " min : la version express retire des séries d'isolation, sans toucher aux repos ni aux exercices de base."}/></div>` : html`<p class="muted small">La séance complète tient dans l'objectif de ${B.sessionTarget()} minutes.</p>`}
          ${legacy && dayT === "legs" ? html`<${Note} kind="warn">Amplitude sans douleur sur les exercices de jambes. Douleur importante ou qui augmente : on arrête l'exercice.<//>` : null}
        </div>
        ${groups.map(g => html`<div key=${g.name} class="card"><h4>${g.name}</h4>
          ${g.ex.map(e => { const h = B.history(days, e.id); const last = h[h.length - 1]; return html`<button key=${e.id} class="exrow" onClick=${() => setSheet(e.id)}>
            <${window.BPMedia.ExThumb} id=${e.id} photo=${e.photo}/>
            <div class="grow"><b>${e.name}</b><span>${plan.sets[e.id]}${plan.sets[e.id] !== e.sets ? " (au lieu de " + e.sets + ")" : ""} × ${e.rmin === e.rmax ? e.rmin : e.rmin + "–" + e.rmax} ${e.unit === "sec" ? "s" : "rép."}${e.perArm ? sideTxt(e) : ""}${e.rest || e.restTxt ? " · repos " + (e.restTxt || e.rest + " s") : ""}${e.superset ? " · superset possible" : ""}</span>
              <small>${last ? "Dernière fois : " + last.sets.map(s => (s.w != null && s.w !== "" ? B.r1(s.w) + " kg × " : "") + (s.reps || "?")).join(" · ") : "Aucune performance enregistrée"}</small></div>
            <${Icon} n="right" s=${18}/></button>`; })}
        </div>`)}
        <p class="muted small">${legacy ? "Total : " + [["push", "PUSH"], ["pull", "PULL"], ["legs", "LEGS"], ["renfo", "RENFO"]].map(([t, l]) => l + " " + B.exFor(t).reduce((a, e) => a + e.sets, 0) + " séries").join(" · ") + ". " : ""}Charges non pré-remplies : à la première séance de chaque exercice, un repère de départ s’affiche, à ajuster selon ton ressenti.</p>
      ` : null}
      ${sub === "week" ? html`<${WeekPlan} core=${core}/>` : null}
      ${sub === "foot" ? html`<${FootCardio} st=${st} date=${date}/>` : null}
      ${sub === "hist" ? html`<${History} st=${st} onOpen=${setSheet}/>` : null}
      ${sheet ? html`<${ExerciseSheet} ex=${groups.reduce((f, g) => f || g.ex.find(x => x.id === sheet), null) || B.EX[sheet]} days=${days} onClose=${() => setSheet(null)}/>` : null}
    </div>`;
  }

  function WeekPlan({ core }) {
    const rows = B.isLegacy(core) && !core.weekSet ? [["push", "Lundi", "PUSH"], ["pull", "Mardi", "PULL"], ["recup", "Mercredi", "Récupération"], ["legs", "Jeudi", "LEGS + abdos"], ["foot", "Vendredi", "Football"], ["renfo", "Samedi", "Renfo + marche"], ["repos", "Dimanche", "Repos ou match"]]
      : [1, 2, 3, 4, 5, 6, 0].map(d => { const t = (core.weekSet && core.weekSet[d]) || (core.plan && core.plan.week ? core.plan.week[d] : ({ 1: "push", 2: "pull", 3: "recup", 4: "legs", 5: "foot", 6: B.isLegacy(core) ? "renfo" : "cardio", 0: "repos" })[d]); return [t, B.WD[d][0].toUpperCase() + B.WD[d].slice(1), B.DAY_TYPES[t].label, d]; }).filter((r, i, arr) => arr.findIndex(x => x[0] === r[0]) === i || B.DAY_TYPES[r[0]].kind !== "muscu");
    return html`<div class="card"><h4>Planning hebdomadaire</h4>
      <p class="muted small">Renseigne tes horaires réels : aucun horaire n'est imposé.${B.isLegacy(core) ? "" : " Une même séance prévue deux fois par semaine partage ses horaires."}</p>
      ${rows.map(([t, d, l], ri) => { const s = schedFor(core, t); const isM = B.DAY_TYPES[t].kind === "muscu"; return html`<div key=${t + ri} class="wkrow">
        <div><b>${d}</b><span class=${"tag t-" + t}>${l}</span></div>
        <div class="row gap wrap">
          ${isM || t === "cardio" ? html`<${TimeField} id=${"tr-" + t} label=${isM ? "Début séance" : "Début cardio"} value=${s.training} onChange=${v => S.setCore(c => { c.schedule[t] = Object.assign({}, c.schedule[t], { training: v }); })}/>` : null}
          ${isM || t === "cardio" ? html`<${TimeField} id=${"te-" + t} label="Fin" value=${s.trainingEnd} onChange=${v => S.setCore(c => { c.schedule[t] = Object.assign({}, c.schedule[t], { trainingEnd: v }); })}/>` : null}
          ${t === "foot" || t === "repos" ? html`<${TimeField} id=${"ft-" + t} label=${t === "foot" ? "Début football" : "Match (si prévu)"} value=${s.foot} onChange=${v => S.setCore(c => { c.schedule[t] = Object.assign({}, c.schedule[t], { foot: v }); })}/>` : null}
          ${t === "foot" || t === "repos" ? html`<${TimeField} id=${"fe-" + t} label="Fin" value=${s.footEnd} onChange=${v => S.setCore(c => { c.schedule[t] = Object.assign({}, c.schedule[t], { footEnd: v }); })}/>` : null}
        </div></div>`; })}
    </div>`;
  }

  function History({ st, onOpen }) {
    const { days } = st;
    const sessions = [];
    Object.keys(days).sort().reverse().forEach(d => (days[d].workouts || []).forEach((w, i) => sessions.push({ d, w, i })));
    return html`<div class="card"><h4>Séances enregistrées</h4>
      ${!sessions.length ? html`<${Empty}>Aucune séance enregistrée. Lance « Commencer ma séance » : tout sera sauvegardé ici.<//>` :
        sessions.map(({ d, w, i }) => html`<details key=${d + i} class="hist"><summary><b>${B.fmtShort(d)}</b> · ${B.DAY_TYPES[w.type].label} · ${w.durationMin} min · ${w.setsDone} séries · ${B.r0(w.volume)} kg soulevés${w.prs && w.prs.length ? " · " + w.prs.length + " record" + (w.prs.length > 1 ? "s" : "") : ""}</summary>
          ${Object.keys(w.ex || {}).map(id => { const s = (w.ex[id] || []).filter(x => x.done); return s.length ? html`<div key=${id} class="hrow"><button class="link" onClick=${() => onOpen(id)}>${B.EX[id] ? B.EX[id].name : id}</button><span>${s.map(x => (x.w != null && x.w !== "" ? B.r1(x.w) + "×" : "") + x.reps + (x.rir != null && x.rir !== "" ? " @RIR" + x.rir : "")).join(" · ")}</span></div>` : null; })}
          ${w.fatigue != null ? html`<p class="muted small">Fatigue de fin de séance : ${w.fatigue}/10</p>` : null}
          <button class="btn ghost sm" onClick=${() => S.setDay(d, dd => { dd.workouts.splice(i, 1); })}><${Icon} n="trash" s=${14}/> Supprimer</button>
        </details>`)}
    </div>`;
  }

  function ExerciseSheet({ ex, days, onClose }) {
    const h = B.history(days, ex.id);
    const sug = B.suggestion(ex, h);
    const pts = h.map((x, i) => [i, B.bestOf(x.sets).v || null]);
    return html`<${Sheet} title=${ex.name} onClose=${onClose} wide>
      <div class="grid g2 tight">
        <div class="animbox"><${window.BPMedia.ExMedia} id=${ex.id} name=${ex.name} photo=${ex.photo}/><small>Démo de l'exercice · tes propres vidéos restent uniquement sur cet appareil</small></div>
        <div class="animbox"><${window.BPMuscle.MuscleMap} prim=${ex.prim} sec=${ex.sec}/></div>
      </div>
      <div class="grid g2 tight">
        <div><h5>Muscles principaux</h5><p>${ex.prim.map(k => V.MNAME[k]).join(", ")}</p></div>
        <div><h5>Muscles secondaires</h5><p>${ex.sec.length ? ex.sec.map(k => V.MNAME[k]).join(", ") : "—"}</p></div>
      </div>
      <div class="grid g4 tight">
        <${Stat} k="Séries" v=${ex.sets}/><${Stat} k=${ex.unit === "sec" ? "Durée" : "Répétitions"} v=${ex.rmin === ex.rmax ? ex.rmin : ex.rmin + "–" + ex.rmax} u=${ex.unit === "sec" ? " s" : ex.perArm ? " /bras" : ""}/>
        <${Stat} k="Récupération" v=${ex.restTxt || ex.rest + " s"}/><${Stat} k="Réserve" v=${ex.rir}/>
      </div>
      <h5>Position de départ</h5><p>${ex.start}</p>
      <h5>Exécution</h5><p>${ex.exec}</p>
      <h5>Respiration</h5><p>${ex.breath}</p>
      <h5>Erreurs à éviter</h5><ul class="bul">${ex.errors.map((e, i) => html`<li key=${i}>${e}</li>`)}</ul>
      <h5>Charge recommandée</h5><p>${ex.load}</p>
      ${ex.knee && B.kneeCare() ? html`<${Note} kind="warn">Adapte l'amplitude ${B.isLegacy() ? "à ton genou" : "à ton genou"} et aux recommandations de ton kinésithérapeute.<//>` : null}
      <h5>Charge réellement utilisée & progression</h5>
      <p class=${sug.up ? "acc" : ""}>${sug.text}</p>
      ${h.length ? html`<${LineChart} h=${150} xs=${h.map(x => B.fmtDM(x.date))} series=${[{ pts, color: "var(--acc)" }]} yfmt=${v => B.r0(v) + " kg"}/>
        <p class="muted small">Courbe : meilleur 1RM estimé (formule d'Epley) par séance — indicateur de tendance, pas une mesure de ton maximum réel.</p>
        <ul class="list">${h.slice().reverse().map((x, i) => html`<li key=${i}><span>${B.fmtShort(x.date)}</span><b>${x.sets.map(s => (s.w != null && s.w !== "" ? B.r1(s.w) + " kg × " : "") + s.reps + (s.rir != null && s.rir !== "" ? " (RIR " + s.rir + ")" : "")).join(" · ")}</b></li>`)}</ul>` : html`<${Empty}>Historique vide : tes performances apparaîtront après ta première séance.<//>`}
    <//>`;
  }

  // ---------- Séance guidée ----------
  function Workout({ st, date, type, onClose }) {
    const { core, days } = st;
    const day = days[date] || B.emptyDay(date);
    const [now, setNow] = useState(Date.now());
    const [swapOpen, setSwapOpen] = useState(false);
    const [histOpen, setHistOpen] = useState(false);
    useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
    const [cd, setCd] = useState(null);
    useEffect(() => { if (!cd) return; const t = setTimeout(() => { if (cd.n <= 1) { setCd(null); start(cd.express); } else setCd({ n: cd.n - 1, express: cd.express }); }, 900); return () => clearTimeout(t); }, [cd]);
    const a = day.active && day.active.type === type ? day.active : null;
    const start = express => { beep.arm(); S.setDay(date, d => { d.active = { type, startTs: Date.now(), express, idx: -1, ex: {}, pain: {}, restEnd: null, restTotal: 0, warmEnd: Date.now() + 300000, phase: "run" }; }); };
    const upd = fn => S.setDay(date, d => { if (d.active) fn(d.active); });
    const restLeft = a && a.restEnd ? Math.max(0, Math.round((a.restEnd - now) / 1000)) : 0;
    const beeped = useRef(null);
    useEffect(() => { document.title = a && a.restEnd && restLeft > 0 ? "⏱ " + Math.floor(restLeft / 60) + ":" + String(restLeft % 60).padStart(2, "0") + " · Coriace" : (window.__T0 || (window.__T0 = document.title.startsWith("⏱") ? "CORIACE" : document.title)); }, [restLeft, !!a]);
    useEffect(() => { let lock = null; const get = () => { if (a && navigator.wakeLock && document.visibilityState === "visible") navigator.wakeLock.request("screen").then(l => { lock = l; }).catch(() => { }); };
      get(); document.addEventListener("visibilitychange", get); return () => { document.removeEventListener("visibilitychange", get); if (lock) lock.release().catch(() => { }); }; }, [!!a]);
    useEffect(() => { if (a && a.restEnd && restLeft === 0 && beeped.current !== a.restEnd) { beeped.current = a.restEnd; if (core.settings.beep) beep.play(); const end = a.restEnd; setTimeout(() => upd(x => { if (x.restEnd === end) { x.restEnd = null; x.pr = null; if (x.restNext) { x.idx++; x.restNext = false; } } }), 1500); } }, [restLeft]);

    if (!a) {
      const plan = B.planSets(type, false), ex = B.planSets(type, true);
      const nSets = p => p.list.reduce((s, e) => s + p.sets[e.id], 0);
      const go = express => { beep.arm(); setCd({ n: 3, express }); };
      return html`<div class="wo wo-ready"><header class="wo-h wo-hc"><button class="ib" onClick=${onClose} aria-label="Fermer"><${Icon} n="x"/></button><b>${B.DAY_TYPES[type].long}</b><span class="ib-sp"></span></header>
        <div class="wo-b wr-b">
          ${day.active ? html`<${Note} kind="warn">Une autre séance (${B.DAY_TYPES[day.active.type].label}) est en cours ce jour-là : la démarrer la remplacera.<//>` : null}
          <div class="wr-top"><small>${B.fmtLong(date)}</small><h2>Prêt ?</h2><p>Choisis ta version</p></div>
          <div class="wr-ch">
            <button class="wr-c" onClick=${() => go(false)}><i><${Icon} n="dumbbell" s=${26}/></i><b>Séance complète</b><span>${nSets(plan)} séries · ≈ ${Math.round(plan.minutes)} min</span></button>
            <button class="wr-c ex" onClick=${() => go(true)} disabled=${plan.minutes <= B.expressCap()}><i><${Icon} n="bolt" s=${26}/></i><b>Version express</b><span>${nSets(ex)} séries · ≈ ${Math.round(ex.minutes)} min</span></button>
          </div>
          ${B.isLegacy() && type === "legs" ? html`<${Note} kind="warn">Jambes : vise RIR 3 (football le lendemain). Tu pourras noter douleur au genou et fatigue à chaque exercice.<//>` : null}
        </div>
        ${cd ? html`<div class="cd-ov" role="status" aria-live="assertive"><b key=${cd.n}>${cd.n}</b><small>${cd.express ? "⚡ Version express" : "Séance complète"}</small></div>` : null}
      </div>`;
    }
    const plan0 = B.planSets(type, a.express), sw = a.swap || {};
    // Exercices remplacés pendant la séance (machine prise…) : même place, même nombre de séries
    const list = plan0.list.map(e => sw[e.id] && B.EX[sw[e.id]] ? Object.assign({}, B.EX[sw[e.id]], { day: e.day, swappedFrom: e.id }) : e);
    const plan = Object.assign({}, plan0, { list, sets: Object.assign({}, plan0.sets, ...plan0.list.filter(e => sw[e.id]).map(e => ({ [sw[e.id]]: plan0.sets[e.id] }))) });
    const totalSets = list.reduce((s, e) => s + plan.sets[e.id], 0);
    const doneSets = list.reduce((s, e) => s + (a.ex[e.id] || []).filter(x => x.done).length, 0);
    const elapsed = Math.floor((now - a.startTs) / 1000);
    const mmss = s => B.pad(Math.floor(s / 60)) + ":" + B.pad(s % 60);

    if (a.phase === "end") return html`<${WorkoutEnd} a=${a} list=${list} plan=${plan} days=${days} date=${date} core=${core} st=${st} onClose=${onClose}/>`;

    const header = html`<header class="wo-h">
      <button class="ib" onClick=${onClose} aria-label="Réduire (la séance reste en cours)"><${Icon} n="left"/></button>
      <div class="wo-t"><b>${mmss(elapsed)}</b><small>${doneSets}/${totalSets} séries</small></div>
      <button class="btn sm" onClick=${() => upd(x => { x.phase = "end"; x.endTs = Date.now(); })}>Terminer</button>
    </header><div class="wo-p"><i style=${{ width: (doneSets / totalSets * 100) + "%" }}></i></div>`;

    if (a.idx === -1) {
      const wl = a.warmEnd ? Math.max(0, Math.round((a.warmEnd - now) / 1000)) : 300;
      const first = list.find(e => !e.iso);
      const h = first ? B.history(days, first.id) : [];
      const lastW = h.length ? Math.max(...h[h.length - 1].sets.map(s => B.num(s.w) || 0)) : 0;
      const N = 60, lit = Math.ceil(Math.max(0, Math.min(1, wl / 300)) * N);
      return html`<div class="wo wo-warm">${header}<div class="wo-b ww-b">
        <div class="wr-top"><small>Étape 0</small><h2>Échauffement</h2></div>
        <div class="rt-ring ww-ring"><svg viewBox="0 0 200 200">${Array.from({ length: N }, (_, k) => { const ang = k / N * 2 * Math.PI - Math.PI / 2, r1 = 84, r2 = k % 5 === 0 ? 98 : 94;
            return html`<line key=${k} x1=${100 + r1 * Math.cos(ang)} y1=${100 + r1 * Math.sin(ang)} x2=${100 + r2 * Math.cos(ang)} y2=${100 + r2 * Math.sin(ang)} class=${k < lit ? "on" : ""}/>`; })}</svg>
          <div class="rt-c"><b>${mmss(wl)}</b><small>${wl === 0 ? "Tu es chaud" : "minutes"}</small></div></div>
        ${a.warmEnd ? (wl === 0 ? null : html`<button class="btn ghost sm" onClick=${() => upd(x => { x.warmEnd = Date.now() + 300000; })}>Remettre à 5 min</button>`) : html`<button class="btn ghost" onClick=${() => { beep.arm(); upd(x => { x.warmEnd = Date.now() + 300000; }); }}><${Icon} n="play" s=${16}/> Lancer le minuteur</button>`}
        <ul class="bul ww-list">
          <li>2–3 min de vélo ou elliptique à allure facile.</li>
          ${/^full/.test(type) ? html`<li>Rotations d'épaules et de hanches, 10 squats au poids du corps, 10 pompes inclinées.</li>` : /^upper/.test(type) || type === "push" ? html`<li>Rotations d'épaules, face pull léger 15 rép., pompes inclinées 10 rép.</li>` : type === "pull" ? html`<li>Rotations d'épaules, tirage vertical très léger 15 rép., suspension passive 20 s.</li>` : html`<li>Mobilité hanches et chevilles, pont fessier 15 rép., ${B.isLegacy() ? "presse très légère 15 rép. sans douleur au genou" : "10 squats au poids du corps, sans douleur"}.</li>`}
          ${first ? html`<li><b>Séries de montée en charge sur ${first.name}</b> : ${lastW ? "≈ " + B.r1(lastW * 0.5) + " kg × 8 puis ≈ " + B.r1(lastW * 0.7) + " kg × 4 (50 % puis 70 % de ta dernière charge de travail)" : "1 série à ~50 % × 8 puis ~70 % × 4 de ta charge de travail prévue"}. Elles ne comptent pas dans les séries de travail.</li>` : null}
        </ul>
      </div>
      <div class="wo-foot"><button class="btn wf-next" onClick=${() => upd(x => { x.idx = 0; })}>Suivant <${Icon} n="right" s=${18}/></button></div>
      </div>`;
    }
    const e = list[a.idx];
    const n = plan.sets[e.id];
    const rows = (a.ex[e.id] || []).slice();
    while (rows.length < n) rows.push({ w: null, reps: null, rir: null, done: false });
    const h = B.history(days, e.id); const last = h[h.length - 1]; const sug = B.suggestion(e, h);
    const pains = (a.pain[e.id] || []);
    const painMax = pains.reduce((m, p) => Math.max(m, p.knee || 0), 0);
    const rising = pains.length >= 2 && (pains[pains.length - 1].knee || 0) > (pains[pains.length - 2].knee || 0);
    const setRow = (i, k, v) => upd(x => { const r = (x.ex[e.id] || []).slice(); while (r.length < n) r.push({ w: null, reps: null, rir: null, done: false }); r[i] = Object.assign({}, r[i], { [k]: v }); x.ex[e.id] = r; });
    const toggle = i => { beep.arm(); upd(x => { const r = (x.ex[e.id] || []).slice(); while (r.length < n) r.push({ w: null, reps: null, rir: null, done: false }); const was = r[i].done, pv = prevRow(i); r[i] = Object.assign({}, r[i], { done: !was }); if (!was && pv) { if ((r[i].w == null || r[i].w === "") && pv.w != null && pv.w !== "" && e.unit !== "sec") r[i].w = pv.w; if ((r[i].reps == null || r[i].reps === "") && pv.reps != null) r[i].reps = pv.reps; } x.ex[e.id] = r; if (!was) { const st0 = r[i], best = B.bestOf(h.flatMap(hh => hh.sets)), v = B.e1rm(B.num(st0.w), B.num(st0.reps)), prevBest = Math.max(best.v, ...((x.prs || []).filter(q => q.ex === e.id).map(q => q.v)));
        if (h.length && v > 0 && v > prevBest + 0.01) { x.pr = { ex: e.id, name: e.name, w: B.num(st0.w), reps: B.num(st0.reps), v, before: best.s ? B.r1(B.num(best.s.w)) + " kg × " + best.s.reps : "", bw: best.s ? B.num(best.s.w) : null, br: best.s ? B.num(best.s.reps) : null }; try { navigator.vibrate && navigator.vibrate([60, 40, 120]); } catch (er) {} x.prs = (x.prs || []).concat([{ ex: e.id, v }]); } else x.pr = null;
        const last = r.filter(z => z.done).length >= n && x.idx < list.length - 1; const rest = last ? Math.max(e.rest, e.blk === "mob" || e.blk === "calm" ? 20 : e.blk === "agi" ? 45 : 120) : e.rest; x.restEnd = Date.now() + rest * 1000; x.restTotal = rest; x.restNext = last; } }); };
    const noW = e.unit === "sec" || (!!e.blk && (e.equip || []).includes("pdc")); // sans charge : poids du corps
    const prevRow = i => (last && last.sets[i]) || (last && last.sets[last.sets.length - 1]) || null;
    const nextE = list[a.idx + 1];
    const tones = ["t-train", "t-water", "t-dawn", "t-food", "t-task"];
    return html`<div class=${"wo wo-st " + tones[a.idx % tones.length]}>${header}<${SwipeBody} idx=${a.idx} canPrev=${a.idx > 0} canNext=${a.idx < list.length - 1}
        onPrev=${() => upd(x => { x.idx--; })} onNext=${() => upd(x => { x.idx++; })} nextName=${nextE ? nextE.name : ""}>
      <div class="wo-bars">${list.map((x, i) => { const d = (a.ex[x.id] || []).filter(s => s.done).length, t = plan.sets[x.id] || 1; return html`<button key=${x.id} aria-label=${x.name} onClick=${() => upd(y => { y.idx = i; })}><i style=${{ width: (i === a.idx && !d ? 8 : Math.min(100, d / t * 100)) + "%" }}></i></button>`; })}</div>
      <p class="kick">Exercice ${a.idx + 1} / ${list.length} · ${list.some(x => x.blk) ? BLK[e.blk || "force"].replace(/^\d · /, "") + (e.blk ? "" : " · " + e.group) : e.group}</p>
      <h2 class="s-big wo-name">${e.name}</h2>
      <div class="wo-anim wo-story"><${window.BPMedia.ExMedia} id=${e.id} name=${e.name} compact=${true} photo=${e.photo}/></div>
      <div class="wo-mm"><${window.BPMuscle.MuscleMap} prim=${B.EX[e.id].prim} sec=${B.EX[e.id].sec} small=${true}/><div class="wo-mmt"><b>${B.EX[e.id].prim.map(k => V.MNAME[k]).join(" · ")}</b>${B.EX[e.id].sec.length ? html`<small>+ ${B.EX[e.id].sec.map(k => V.MNAME[k]).join(", ")}</small>` : null}</div></div>
      <div class="row wrap gap chips">
        <span class="pill">${n} × ${e.rmin === e.rmax ? e.rmin : e.rmin + "–" + e.rmax} ${e.unit === "sec" ? "s" : "rép."}${e.perArm ? sideTxt(e) : ""}</span>
        <span class="pill">Repos ${e.restTxt || e.rest + " s"}</span><span class="pill">${e.rir}</span>
        ${e.superset ? html`<span class="pill acc">Superset possible avec ${B.EX[e.superset].name}</span>` : null}
      </div>
      ${e.swappedFrom ? html`<p class="muted small">Remplace ${B.EX[e.swappedFrom].name}. <button class="link small" onClick=${() => upd(x => { x.swap = Object.assign({}, x.swap); delete x.swap[e.swappedFrom]; })}>Revenir à l'exercice prévu</button></p>` : null}
      ${(() => { const orig = e.swappedFrom || e.id; const done = (a.ex[e.id] || []).some(r => r.done);
        const eq = B.isLegacy() ? "salle" : (core.profile && core.profile.equip) || "salle", knee = B.kneeCare(core);
        const alts = Object.values(B.EX).filter(x => x.group === B.EX[orig].group && x.id !== e.id && !list.some(l => l.id === x.id) && x.equip.includes(eq) && !(knee && x.knee && !B.EX[orig].knee))
          .sort((p, q) => (p.iso === B.EX[orig].iso ? 0 : 1) - (q.iso === B.EX[orig].iso ? 0 : 1) || (B.history(days, q.id).length > 0) - (B.history(days, p.id).length > 0)).slice(0, 4);
        if (done || !alts.length || e.blk) return null;
        return swapOpen ? html`<div class="card inset swap"><b>Machine prise ? Remplace par :</b>
          ${alts.map(x => html`<button key=${x.id} class="btn ghost wide" onClick=${() => { setSwapOpen(false); upd(y => { y.swap = Object.assign({}, y.swap, { [orig]: x.id }); }); }}>${x.name}<small class="muted"> · ${x.group}${B.history(days, x.id).length ? " · déjà noté" : ""}</small></button>`)}
          <button class="link small" onClick=${() => setSwapOpen(false)}>Annuler</button></div>`
          : html`<button class="link small swap-l" onClick=${() => setSwapOpen(true)}>Machine prise ? Remplacer cet exo</button>`; })()}
      ${last ? html`<div class="wo-last">
          <div class="row between center"><b>La dernière fois</b><small>${B.fmtShort(last.date)}${h.length > 1 ? html` · <button class="link small" onClick=${() => setHistOpen(!histOpen)}>${histOpen ? "masquer" : "historique"}</button>` : null}</small></div>
          <div class="wo-lsets">${last.sets.map((s, i) => html`<span key=${i}><small>S${i + 1}</small>${s.w != null && s.w !== "" ? B.r1(s.w) + " kg × " : ""}${s.reps}${e.unit === "sec" ? " s" : ""}</span>`)}</div>
          ${histOpen ? html`<div class="wo-hist">${h.slice(-4, -1).reverse().map(x => html`<p key=${x.date}><small>${B.fmtShort(x.date)}</small> ${x.sets.map(s => (s.w != null && s.w !== "" ? B.r1(s.w) + "×" : "") + s.reps).join(" · ")}</p>`)}</div>` : null}
          <p class=${"wo-sug" + (sug.up ? " up" : "")}>${sug.up ? "💪 " : ""}${sug.text}</p>
          ${!rows.some(r => r.done || r.w != null || r.reps != null) ? html`<button class="btn ghost sm wide" onClick=${() => upd(x => { const r = []; for (let i = 0; i < n; i++) { const p = prevRow(i); r.push({ w: p && p.w != null && p.w !== "" ? p.w : null, reps: p ? p.reps : null, rir: null, done: false }); } x.ex[e.id] = r; })}>↺ Reprendre les mêmes charges</button>` : null}
        </div>` : html`${noW ? null : html`<p class="muted">Première fois sur cet exercice : note la charge utilisée, l'app s'en souviendra la prochaine fois.</p>`}<p class="muted">${sug.text}</p>`}
      <div class="sets">
        <div class=${"set-h" + (core.settings.rir ? "" : " norir")}><span>Série</span><span>${noW ? "—" : "Charge (kg)"}</span><span>${e.unit === "sec" ? "Secondes" : "Rép."}</span>${core.settings.rir ? html`<span>RIR</span>` : null}<span></span></div>
        ${rows.map((r, i) => { const p = prevRow(i), cur = rows.findIndex(z => !z.done), isCur = i === cur;
          const bump = (k, d) => { const base = r[k] != null && r[k] !== "" ? B.num(r[k]) : k === "w" ? (p && p.w != null && p.w !== "" ? B.num(p.w) : 0) : (p ? B.num(p.reps) : e.rmin); setRow(i, k, String(Math.max(0, Math.round((base + d) * 100) / 100))); };
          return html`<${React.Fragment} key=${i}><div class=${"set" + (r.done ? " done" : "") + (isCur ? " cur" : cur >= 0 && i > cur ? " next" : "") + (core.settings.rir ? "" : " norir")}>
          <span>${r.done ? html`<${Icon} n="check" s=${16} w=${3}/>` : i + 1}</span>
          ${noW ? html`<span class="muted">PDC</span>` : html`<input inputmode="decimal" aria-label=${"Charge série " + (i + 1)} value=${r.w == null ? "" : r.w} placeholder=${p && p.w != null && p.w !== "" ? String(p.w) : "kg"} onInput=${ev => setRow(i, "w", ev.target.value.replace(",", "."))}/>`}
          <input inputmode="numeric" aria-label=${"Répétitions série " + (i + 1)} value=${r.reps == null ? "" : r.reps} placeholder=${p ? String(p.reps) : String(e.rmax)} onInput=${ev => setRow(i, "reps", ev.target.value)}/>
          ${core.settings.rir ? html`<select aria-label=${"RIR série " + (i + 1)} value=${r.rir == null ? "" : r.rir} onChange=${ev => setRow(i, "rir", ev.target.value)}><option value="">–</option>${[0, 1, 2, 3, 4].map(v => html`<option key=${v} value=${v}>${v}</option>`)}</select>` : null}
          <button class=${"setok" + (r.done ? " on" : "")} aria-label=${"Valider la série " + (i + 1)} onClick=${() => toggle(i)}><${Icon} n="check" s=${18} w=${3}/></button>
        </div>
        ${isCur ? html`<div class="set-step">${noW ? html`<span></span>` : html`<div><button aria-label="Moins 2,5 kg" onClick=${() => bump("w", -2.5)}>−2,5</button><small>kg</small><button aria-label="Plus 2,5 kg" onClick=${() => bump("w", 2.5)}>+2,5</button></div>`}
          <div><button aria-label=${e.unit === "sec" ? "Moins 5 secondes" : "Une répétition de moins"} onClick=${() => bump("reps", e.unit === "sec" ? -5 : -1)}>−${e.unit === "sec" ? 5 : 1}</button><small>${e.unit === "sec" ? "s" : "rép."}</small><button aria-label=${e.unit === "sec" ? "Plus 5 secondes" : "Une répétition de plus"} onClick=${() => bump("reps", e.unit === "sec" ? 5 : 1)}>+${e.unit === "sec" ? 5 : 1}</button></div></div>` : null}<//>`; })}
      </div>
    ${a.restEnd ? (() => { const tot = a.restTotal || 60, frac = Math.max(0, Math.min(1, restLeft / tot)), N = 60, lit = Math.ceil(frac * N);
        const close = () => upd(x => { x.restEnd = null; x.pr = null; if (x.restNext) { x.idx++; x.restNext = false; } });
        const nd = (a.ex[e.id] || []).filter(z => z.done).length, ne = a.restNext ? nextE : e, np = a.restNext ? null : prevRow(nd);
        return html`<div class=${"rest-ov" + (restLeft === 0 ? " go" : "")} role="dialog" aria-label="Temps de repos">
        ${a.pr ? html`<div class="rt-pr"><div class="td-conf" aria-hidden="true">${["🏆", "🔥", "💪", "✨", "🎉", "⭐"].map((em, k) => html`<i key=${k} style=${{ "--k": k }}>${em}</i>`)}</div>
          <b>🏆 Nouveau record</b>${(() => { const dw = a.pr.bw != null ? Math.round((a.pr.w - a.pr.bw) * 10) / 10 : 0, dr = a.pr.br != null ? a.pr.reps - a.pr.br : 0; const t = dw > 0 ? "+" + B.r1(dw) + " kg" : dr > 0 ? "+" + dr + " rép." : null; return t ? html`<em class="rt-up">${t}</em>` : null; })()}<span>${a.pr.name}</span><span class="rt-now">${B.r1(a.pr.w)} kg × ${a.pr.reps}</span>${a.pr.before ? html`<small>La dernière fois : ${a.pr.before}</small>` : null}</div>` : null}
        <p class="kick">${a.restNext ? "Repos avant le prochain exercice" : "Repos · série " + (nd + 1) + " / " + n + " ensuite"}</p>
        <div class="rt-ring"><svg viewBox="0 0 200 200">${Array.from({ length: N }, (_, k) => { const ang = k / N * 2 * Math.PI - Math.PI / 2, r1 = 84, r2 = k % 5 === 0 ? 98 : 94;
            return html`<line key=${k} x1=${100 + r1 * Math.cos(ang)} y1=${100 + r1 * Math.sin(ang)} x2=${100 + r2 * Math.cos(ang)} y2=${100 + r2 * Math.sin(ang)} class=${k < lit ? "on" : ""}/>`; })}</svg>
          <div class="rt-c"><b>${restLeft >= 60 ? mmss(restLeft) : restLeft}</b><small>${restLeft === 0 ? "C'est reparti" : restLeft >= 60 ? "minutes" : "secondes"}</small></div></div>
        ${ne ? html`<div class="rt-next"><small>${a.restNext ? "Prochain exercice" : "Prochaine série"}</small><b>${ne.name}</b>${np ? html`<span>La dernière fois : ${np.w != null && np.w !== "" ? B.r1(np.w) + " kg × " : ""}${np.reps}</span>` : null}</div>` : null}
        <div class="row gap rt-btns">${restLeft > 0 ? html`<button class="btn ghost" onClick=${() => upd(x => { x.restEnd = Math.max(Date.now(), x.restEnd - 15000); })}>−15 s</button>
          <button class="btn ghost" onClick=${() => upd(x => { x.restEnd += 15000; x.restTotal += 15; })}>+15 s</button>
          <button class="btn" onClick=${close}>Passer</button>` : html`<button class="btn wide" onClick=${close}>${a.restNext ? "Exercice suivant" : "Série suivante"} <${Icon} n="right" s=${16}/></button>`}</div>
      </div>`; })() : null}
      ${e.blk ? html`<p class="muted small">${{ mob: "Mobilité : mouvement lent, sans douleur, amplitude un peu plus grande à chaque fois.", pow: "Explosivité : peu de répétitions, toutes à vitesse maximale, avec une réception propre. Arrête dès que la vitesse baisse.", agi: "Agilité : rapide et contrôlé, sur l'avant des pieds.", calm: "Retour au calme : respire lentement et laisse le corps se relâcher." }[e.blk]}</p>` : html`<p class="muted small">${core.settings.rir ? "" : "Garde quelques répétitions en réserve : "}${core.settings.rir ? "RIR : répétitions en réserve (3 = trois restantes, 0 = échec). " : ""}${B.isLegacy() ? (e.day === "legs" ? "Jambes : vise RIR 3 avant le football." : "Haut du corps : vise RIR 1–2.") : "Vise " + (e.rir || "RIR 1–2") + "."}</p>`}
      ${(B.isLegacy() && e.day === "legs") || (!B.isLegacy() && B.kneeCare() && e.knee) ? html`<div class="card inset">
        <h5>${B.isLegacy() ? "Genou gauche" : "Genou"} & fatigue sur cet exercice</h5>
        <${Scale} label="Douleur au genou (0 = aucune)" value=${pains.length ? pains[pains.length - 1].knee : null} danger=${4} onChange=${v => upd(x => { const l = (x.pain[e.id] || []).slice(); l.push({ knee: v, ts: Date.now() }); x.pain[e.id] = l; })}/>
        <${Scale} label="Fatigue des jambes" value=${a.legFatigue == null ? null : a.legFatigue} onChange=${v => upd(x => { x.legFatigue = v; })}/>
        ${painMax >= 4 || rising ? html`<${Note} kind="bad">Douleur ${rising ? "qui augmente" : "importante"} : arrête cet exercice. Ne force pas, réduis l'amplitude ou remplace-le selon les consignes de ton kinésithérapeute, et consulte si la douleur persiste.<//>` : null}
      </div>` : null}
      <div class="row between gap wo-nav">
        <button class="btn ghost" disabled=${a.idx === 0} onClick=${() => upd(x => { x.idx--; })}><${Icon} n="left" s=${16}/> Précédent</button>
        ${a.idx < list.length - 1 ? html`<button class="btn" onClick=${() => upd(x => { x.idx++; })}>Exercice suivant <${Icon} n="right" s=${16}/></button>` : html`<button class="btn" onClick=${() => upd(x => { x.phase = "end"; x.endTs = Date.now(); })}>Finir la séance</button>`}
      </div>
      <div class="dots">${list.map((x, i) => { const d = (a.ex[x.id] || []).filter(s => s.done).length; return html`<button key=${x.id} aria-label=${x.name} class=${"dot" + (i === a.idx ? " cur" : "") + (d >= plan.sets[x.id] ? " ok" : d ? " part" : "")} onClick=${() => upd(y => { y.idx = i; })}></button>`; })}</div>
    <//>
    </div>`;
  }

  const LOGO_SRC = (document.querySelector("#splash img") || {}).src || "";
  let LOGO_IMG = null;
  const logoImg = () => { if (!LOGO_IMG && LOGO_SRC) { LOGO_IMG = new Image(); LOGO_IMG.src = LOGO_SRC; } return LOGO_IMG; };
  // ---------- Carte de fin de séance à partager (format story 1080×1920) ----------
  function shareCardCanvas({ title, date, durationMin, setsDone, volume, prs, streak }) {
    const W = 1080, H = 1920, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d"), T = s => (window.I18N ? window.I18N.t(s) : s);
    let bg = g.createRadialGradient(W / 2, 520, 60, W / 2, 760, 1300); bg.addColorStop(0, "#1b1e25"); bg.addColorStop(.55, "#0b0c10"); bg.addColorStop(1, "#000"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 3) { g.fillStyle = "rgba(255,255,255," + (0.008 + ((y * 7919) % 13) / 1300) + ")"; g.fillRect(0, y, W, 1); }
    const silver = (y0, y1) => { const s = g.createLinearGradient(0, y0, 0, y1); [["0", "#FFFFFF"], [".38", "#E9EDF3"], [".55", "#9AA3B2"], [".72", "#F4F6FA"], ["1", "#B9C1CD"]].forEach(([o, c]) => s.addColorStop(+o, c)); return s; };
    const logo = logoImg();
    if (logo && logo.complete && logo.naturalWidth) { g.save(); g.beginPath(); g.arc(W / 2, 360, 210, 0, Math.PI * 2); g.clip(); g.drawImage(logo, W / 2 - 290, 70, 580, 580); g.restore(); }
    g.textAlign = "center"; g.shadowColor = "rgba(150,200,255,.35)"; g.shadowBlur = 30;
    g.font = '400 132px "Bebas Neue", sans-serif'; g.fillStyle = silver(600, 720); g.fillText("CORIACE", W / 2, 720);
    g.shadowBlur = 0; g.font = '600 30px Georgia, serif'; g.fillStyle = silver(745, 780);
    try { g.letterSpacing = "8px"; } catch (e) {} g.fillText("TA PERCEPTION CRÉE TA RÉALITÉ", W / 2, 775); try { g.letterSpacing = "0px"; } catch (e) {}
    g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 2; g.beginPath(); g.moveTo(140, 840); g.lineTo(W - 140, 840); g.stroke();
    g.font = '400 64px "Bebas Neue", sans-serif'; g.fillStyle = "#F5C451"; g.fillText(T("Séance terminée").toUpperCase(), W / 2, 930);
    g.font = '700 40px Manrope, sans-serif'; g.fillStyle = "#DDE2EA"; g.fillText(T(title), W / 2, 995);
    g.font = '500 30px Manrope, sans-serif'; g.fillStyle = "#8B93A1"; g.fillText(date, W / 2, 1045);
    const box = (x, y, v, u, k) => {
      g.fillStyle = "rgba(255,255,255,.05)"; g.strokeStyle = "rgba(255,255,255,.16)"; g.lineWidth = 2;
      g.beginPath(); g.roundRect ? g.roundRect(x, y, 400, 260, 36) : g.rect(x, y, 400, 260); g.fill(); g.stroke();
      g.font = '400 128px "Bebas Neue", sans-serif'; g.fillStyle = silver(y + 40, y + 170); g.fillText(v, x + 200, y + 160);
      if (u) { const w = g.measureText(v).width; g.font = '400 52px "Bebas Neue", sans-serif'; g.fillText(u, x + 200 + w / 2 + 30, y + 160); }
      g.font = '600 30px Manrope, sans-serif'; g.fillStyle = "#8B93A1"; g.fillText(T(k), x + 200, y + 220);
    };
    box(120, 1110, String(durationMin), "MIN", "Durée");
    box(560, 1110, String(setsDone), "", "Séries");
    box(120, 1410, volume >= 1000 ? (Math.round(volume / 100) / 10).toLocaleString("fr-FR") : String(Math.round(volume)), volume >= 1000 ? "T" : "KG", "Volume soulevé");
    box(560, 1410, String(prs), "", "Records");
    if (streak > 1) { g.font = '700 44px Manrope, sans-serif'; g.fillStyle = "#F5C451"; g.fillText("🔥 " + streak + " " + T("jours d'affilée"), W / 2, 1780); }
    g.font = '500 26px Manrope, sans-serif'; g.fillStyle = "rgba(255,255,255,.4)"; g.fillText("coriace", W / 2, 1860);
    return cv;
  }
  async function shareWorkout(info) {
    if (document.fonts && document.fonts.load) { try { await Promise.all([document.fonts.load('400 64px "Bebas Neue"'), document.fonts.load('700 40px Manrope')]); } catch (e) {} }
    const L = logoImg(); if (L && !L.complete) await new Promise(r => { L.onload = L.onerror = r; setTimeout(r, 1500); });
    const cv = shareCardCanvas(info);
    const blob = await new Promise(r => cv.toBlob(r, "image/png"));
    const file = new File([blob], "coriace-seance.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: "CORIACE" }); return "shared"; } catch (e) { if (e && e.name === "AbortError") return "cancel"; } }
    const url = URL.createObjectURL(blob), a = document.createElement("a"); a.href = url; a.download = "coriace-seance.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    return "downloaded";
  }

  function WorkoutEnd({ a, list, plan, days, date, core, st, onClose }) {
    const [fatigue, setFatigue] = useState(null);
    const [shared, setShared] = useState(null);
    const end = a.endTs || Date.now();
    const durationMin = Math.max(1, Math.round((end - a.startTs) / 60000));
    let setsDone = 0, volume = 0, exDone = 0; const prs = [];
    list.forEach(e => {
      const s = (a.ex[e.id] || []).filter(x => x.done); setsDone += s.length;
      if (s.length >= plan.sets[e.id]) exDone++;
      s.forEach(x => { volume += (B.num(x.w) || 0) * (B.num(x.reps) || 0) * (e.perArm ? 2 : 1); });
      if (s.length && e.unit !== "sec") {
        const before = B.history(Object.fromEntries(Object.entries(days).map(([d, v]) => [d, d === date ? Object.assign({}, v, { workouts: v.workouts }) : v])), e.id);
        const prev = before.reduce((m, x) => Math.max(m, B.bestOf(x.sets).v), 0);
        const now = B.bestOf(s);
        if (now.v > 0 && prev > 0 && now.v > prev + 0.01) prs.push({ id: e.id, name: e.name, w: now.s.w, reps: now.s.reps });
      }
    });
    const w = B.weightAt(st.measures, date);
    const lo = B.metActive(B.MET.muscu.low, w, durationMin), hi = B.metActive(B.MET.muscu.high, w, durationMin);
    const save = () => {
      S.setDay(date, d => {
        d.workouts = d.workouts || [];
        d.workouts.push({ type: a.type, start: B.fromMin(new Date(a.startTs).getHours() * 60 + new Date(a.startTs).getMinutes()), durationMin, express: a.express, ex: a.ex, pain: a.pain, legFatigue: a.legFatigue, fatigue, setsDone, volume, prs, ts: Date.now() });
        delete d.active;
      });
      onClose();
    };
    return html`<div class="wo"><header class="wo-h"><button class="ib" onClick=${() => S.setDay(date, d => { d.active.phase = "run"; })} aria-label="Retour"><${Icon} n="left"/></button><b>Bilan de séance</b><span></span></header>
      <div class="wo-b">
        <h2>Séance terminée</h2>
        <div class="grid g4 tight">
          <${Stat} k="Durée totale" v=${durationMin} u=" min"/><${Stat} k="Exercices terminés" v=${exDone + " / " + list.length}/>
          <${Stat} k="Séries réalisées" v=${setsDone}/><${Stat} k="Volume soulevé" v=${B.r0(volume)} u=" kg"/>
          <${Stat} k="Calories actives estimées" v=${B.r0(lo) + "–" + B.r0(hi)} u=" kcal" sub="Séance entière, repos compris (MET 3,5–6)"/>
          <${Stat} k="Records personnels" v=${prs.length} sub=${prs.map(p => p.name + " " + B.r1(p.w) + " kg × " + p.reps).join(" · ") || "1RM estimé comparé à tes séances précédentes"}/>
        </div>
        <${Scale} label="Niveau de fatigue" value=${fatigue} onChange=${setFatigue} lowTxt="Frais" highTxt="Épuisé"/>
        <button class="btn wide wo-share" onClick=${async () => { const r = await shareWorkout({ title: (B.DAY_TYPES[a.type] && B.DAY_TYPES[a.type].long) || "Séance", date: B.fmtLong(date), durationMin, setsDone, volume, prs: prs.length, streak: B.streakInfo(days, date).n }); setShared(r); }}><${Icon} n="share" s=${18}/> Partager ma séance (story)</button>
        ${shared === "downloaded" ? html`<p class="muted small center">Image enregistrée : publie-la en story depuis ta galerie.</p>` : null}
        <div class="row gap end"><button class="btn ghost" onClick=${() => S.setDay(date, d => { delete d.active; }) || onClose()}>Abandonner sans enregistrer</button><button class="btn" onClick=${save}>Enregistrer la séance</button></div>
      </div></div>`;
  }

  // ---------- Football & cardio ----------
  function FootCardio({ st, date }) {
    const { core, measures } = st;
    const day = st.days[date] || B.emptyDay(date);
    const fb = day.football || {};
    const w = B.weightAt(measures, date);
    const setFb = (k, v) => S.setDay(date, d => { d.football = Object.assign({}, d.football, { [k]: v }); });
    const dur = B.num(fb.duration) || B.durationOf(fb.start, fb.end);
    const met = B.footMET(Object.assign({ intensity: "modere" }, fb));
    const c = day.cardio || {};
    const setC = (k, v) => S.setDay(date, d => { d.cardio = Object.assign({}, d.cardio, { [k]: v }); });
    const cm = B.MET.cardio[c.type || "marche"];
    const tomorrow = B.dayType(B.addDays(date, 1), core);
    const matchSunday = B.parse(date).getDay() === 6 && !!(core.schedule.repos && core.schedule.repos.foot);
    return html`<div class="grid g2">
      <div class="card">
        <div class="row between"><h4>Football — ${B.fmtShort(date)}</h4>${day.football ? html`<button class="btn ghost sm" onClick=${() => S.setDay(date, d => { d.football = null; })}><${Icon} n="trash" s=${14}/> Effacer</button>` : null}</div>
        <div class="grid g3 tight">
          <${TimeField} id="fb-s" label="Heure de début" value=${fb.start} onChange=${v => setFb("start", v)}/>
          <${TimeField} id="fb-e" label="Heure de fin" value=${fb.end} onChange=${v => setFb("end", v)}/>
          <${NumField} id="fb-d" label="Durée" unit="min" value=${fb.duration != null ? fb.duration : B.durationOf(fb.start, fb.end)} min=${5} max=${240} onChange=${v => setFb("duration", v)}/>
        </div>
        <div class="grid g2 tight">
          <${Select} id="fb-p" label="Poste occupé" value=${fb.position || ""} onChange=${v => setFb("position", v)} options=${[["", "Choisir…"], ["Gardien", "Gardien de but"], ["Défenseur", "Défenseur"], ["Milieu", "Milieu"], ["Attaquant", "Attaquant"], ["Mixte (gardien + champ)", "Mixte (gardien + champ)"]]}/>
          <${Select} id="fb-i" label="Intensité" value=${fb.intensity || "modere"} onChange=${v => setFb("intensity", v)} options=${[["leger", "Légère (loisir, peu de sprints)"], ["modere", "Modérée"], ["intense", "Intense (match, nombreux sprints)"]]}/>
        </div>
        <div class="kcal-est">${dur && fb.position ? html`<b>${B.r0(B.metActive(met[0], w, dur))}–${B.r0(B.metActive(met[1], w, dur))} kcal actives</b><small>dépense brute ${B.r0(B.metKcal(met[0], w, dur))}–${B.r0(B.metKcal(met[1], w, dur))} kcal · MET ${B.r1(met[0])}–${B.r1(met[1])} · ${dur} min · ${B.r1(w)} kg</small>` : html`<small>Renseigne la durée et le poste pour estimer la dépense.</small>`}</div>
        <p class="muted small">Gardien : MET plus bas que joueur de champ (efforts brefs, plus de temps statique) — valeurs indicatives.</p>
        <${Scale} label="Fatigue après le match" value=${fb.fatigue == null ? null : fb.fatigue} onChange=${v => setFb("fatigue", v)}/>
        <${NumField} id="fb-h" label="Hydratation pendant le sport" unit="ml" value=${fb.hydration} min=${0} max=${5000} onChange=${v => setFb("hydration", v)}/>
        <${TextField} id="fb-mb" label="Repas avant le football" value=${fb.mealBefore} placeholder="ex. riz-poulet à 16 h, banane à 18 h 30" onChange=${v => setFb("mealBefore", v)}/>
        <${TextField} id="fb-ma" label="Repas après le football" value=${fb.mealAfter} placeholder="ex. repas de récupération" onChange=${v => setFb("mealAfter", v)}/>
        <${Note}>Avant un football en soirée : pas de pré-workout stimulant recommandé (sommeil). Repas complet 3 h avant, collation glucidique 60–90 min avant, repas de récupération dans l'heure qui suit.<//>
      </div>
      <div class="card">
        <div class="row between"><h4>Cardio — ${B.fmtShort(date)}</h4>${day.cardio ? html`<button class="btn ghost sm" onClick=${() => S.setDay(date, d => { d.cardio = null; })}><${Icon} n="trash" s=${14}/> Effacer</button>` : null}</div>
        <p class="muted">Samedi, si la récupération est suffisante : 30–40 min d'intensité modérée — tu dois pouvoir parler pendant l'effort. Gainage facultatif.</p>
        ${matchSunday ? html`<${Note} kind="warn">Match prévu dimanche : 20–30 min légères ou repos.<//>` : null}
        <${Select} id="c-t" label="Activité" value=${c.type || "marche"} onChange=${v => setC("type", v)} options=${[["marche", "Marche inclinée"], ["elliptique", "Vélo elliptique"], ["velo", "Vélo"]]}/>
        <${NumField} id="c-m" label="Durée" unit="min" value=${c.minutes} min=${1} max=${180} onChange=${v => setC("minutes", v)}/>
        <${Check} on=${!!c.core} onClick=${() => setC("core", !c.core)} label="Gainage réalisé"/>
        ${B.num(c.minutes) ? html`<div class="kcal-est"><b>${B.r0(B.metActive(cm[0], w, c.minutes))}–${B.r0(B.metActive(cm[1], w, c.minutes))} kcal actives</b><small>MET ${B.r1(cm[0])}–${B.r1(cm[1])} · estimation</small></div>` : null}
        <h4 style=${{ marginTop: 16 }}>Douleur & fatigue du jour</h4>
        ${B.kneeCare() ? html`<${Scale} label=${B.isLegacy() ? "Genou gauche (0 = aucune douleur)" : "Genou (0 = aucune douleur)"} value=${day.pain.knee == null ? null : day.pain.knee} danger=${4} onChange=${v => S.setDay(date, d => { d.pain = Object.assign({}, d.pain, { knee: v }); })}/>` : null}
        <${Scale} label="Fatigue générale" value=${day.pain.fatigue == null ? null : day.pain.fatigue} onChange=${v => S.setDay(date, d => { d.pain = Object.assign({}, d.pain, { fatigue: v }); })}/>
        ${(day.pain.knee || 0) >= 4 ? html`<${Note} kind="bad">Douleur au genou marquée : évite les exercices qui la réveillent et parles-en à ton kinésithérapeute.<//>` : null}
      </div>
    </div>`;
  }

  window.SC1 = { shareCardCanvas, logoImg, Dashboard, Training, Workout, FootCardio, WaterCard, latest, schedFor, autoChecks };
})();
