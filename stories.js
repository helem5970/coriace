/* Accueil en « stories » plein écran : une info par écran, on touche à droite pour avancer, à gauche pour revenir.
   Couleur dynamique selon le moment : réveil (violet), repas (vert), séance (orange), bilan (rose), soirée (bleu nuit). */
(function () {
  const { useState, useRef, useEffect } = React;
  const { html, Icon } = window.UI;
  const B = window.BP, S = window.BPStore, V = window.BPV;
  const KIND_TO_SLOT = { pdj: "pdj", dej: "dej", col: "col", din: "din", col2: "col2", perso: "col" };
  const SLOTN = { pdj: "Petit-déjeuner", dej: "Déjeuner", col: "Collation", din: "Dîner", col2: "Collation du soir" };
  const fr = n => Math.round(n).toLocaleString("fr-FR");

  // Jauge horizontale qui monte en douceur quand on valide
  const Gauge = ({ v, max, label, unit }) => {
    const p = max > 0 ? Math.min(100, v / max * 100) : 0;
    return html`<div class="sg"><div class="sg-h"><span>${label}</span><b>${fr(v)}<small> / ${fr(max)} ${unit}</small></b></div><div class="sg-t"><i style=${{ width: p + "%" }}></i></div></div>`;
  };

  function Stories({ st, date, go, openWorkout, checks }) {
    const [nb, setNb] = useState({ bed: "", wake: "" });
    const [tuto, setTuto] = useState(() => { try { return !localStorage.getItem("coriace_tuto_jour"); } catch (e) { return false; } });
    const done = checks ? checks.def.filter(([k]) => checks.isOn(k)).length : 0;
    const closeTuto = e => { e && e.stopPropagation(); try { localStorage.setItem("coriace_tuto_jour", "1"); } catch (x) { } setTuto(false); };
    const { core, days } = st;
    const day = days[date] || B.emptyDay(date);
    const g = core.goals, c = B.consumed(day);
    const type = B.dayType(date, core), T = B.DAY_TYPES[type];
    const sched = core.schedule[type] || {};
    const name = (core.profile && core.profile.name) || "";
    const pd = B.progDay(date);
    const menu = (core.menuPlan || [])[B.menuIndex(date)] || [];
    const logged = mid => { const m = B.getMeal(mid, core); return !m || (day.food || []).some(x => x.src === m.name && x.meal === KIND_TO_SLOT[m.kind]); };
    const nextMid = menu.find(mid => !logged(mid));
    const meal = nextMid && B.getMeal(nextMid, core);
    const mm = nextMid && B.mealMacro(nextMid, core);
    const sl = B.sleepDur(day.sleep);
    const need = (g.sleepNeed || 8) * 60;
    const wake = sched.wake || "07:00";
    const bedRec = B.fromMin(((B.toMin(wake) - need - 15) % 1440 + 1440) % 1440);
    const ex = T.kind === "muscu" ? B.exFor(type, core) : [];
    const h = new Date().getHours();

    const logMeal = mid => S.setDay(date, d => {
      const m = B.getMeal(mid, core), slot = KIND_TO_SLOT[m.kind] || "col";
      m.items.forEach(([id, gg]) => { const f = B.food(id, core); d.food.push({ id: B.uid(), foodId: id, name: f.name, grams: gg, per100: { kcal: f.kcal, p: f.p, g: f.g, l: f.l, f: f.f || 0 }, meal: slot, validated: true, src: m.name }); });
    });

    const slides = [
      { k: "matin", tone: "t-dawn", body: html`
        <small class="s-kick">${B.fmtLong(date)}${pd >= 1 && pd <= B.total() ? " · jour " + pd + "/" + B.total() : ""}</small>
        <h1 class="s-big">${h < 12 ? "Bonjour" : h < 18 ? "Salut" : "Bonsoir"}${name ? " " + name : ""}.</h1>
        ${sl != null ? html`<p class="s-p">Tu as dormi <b>${B.hm(sl)}</b>${sl >= need - 20 ? " : bonne récupération." : " : un peu court, vise " + B.hm(need) + " ce soir."}</p>`
          : html`<p class="s-p"><b>Question du matin :</b> à quelle heure tu t'es couché et levé ?</p>
            <div class="s-row s-times"><label>Couché à<input type="time" value=${nb.bed || bedRec} onInput=${e => setNb(Object.assign({}, nb, { bed: e.target.value }))}/></label>
              <label>Levé à<input type="time" value=${nb.wake || wake} onInput=${e => setNb(Object.assign({}, nb, { wake: e.target.value }))}/></label></div>
            <button class="s-cta" onClick=${e => { e.stopPropagation(); const bed = nb.bed || bedRec, wk = nb.wake || wake; S.setDay(date, d => { d.sleep = Object.assign({}, d.sleep, { bed, wake: wk }); }); }}><${Icon} n="check" s=${18} w=${3}/> Valider ma nuit</button>`}
        <p class="s-p">Aujourd'hui : <b>${T.long}</b>.</p>` },
      { k: "repas", tone: "t-food", body: meal ? html`
        <small class="s-kick">Prochain repas · ${SLOTN[KIND_TO_SLOT[meal.kind]] || "Repas"}</small>
        <div class="s-plate"><${V.Plate} items=${meal.items} size=${150} seed=${nextMid.length}/></div>
        <h2 class="s-mid">${meal.name}</h2>
        <p class="s-p">${fr(mm.kcal)} kcal · ${fr(mm.p)} g de protéines</p>
        <${Gauge} v=${c.kcal} max=${g.kcal} label="Calories du jour" unit="kcal"/>
        <button class="s-cta" onClick=${e => { e.stopPropagation(); logMeal(nextMid); }}><${Icon} n="check" s=${18} w=${3}/> J'ai mangé ce repas</button>` : html`
        <small class="s-kick">Repas</small><h2 class="s-mid">${menu.length ? "Tous les repas prévus sont validés." : "Pas de menu prévu."}</h2>
        <${Gauge} v=${c.kcal} max=${g.kcal} label="Calories du jour" unit="kcal"/>
        <button class="s-cta ghost" onClick=${e => { e.stopPropagation(); go("nutrition"); }}>Ajouter un aliment</button>` },
      { k: "sport", tone: "t-train", body: T.kind === "muscu" ? html`
        <small class="s-kick">Séance${sched.training ? " · " + sched.training : ""}</small>
        <h1 class="s-big">${B.DAY_TYPES[type].label}</h1>
        <p class="s-p">${ex.length} exercices · environ ${B.sessionTarget()} min</p>
        <ul class="s-list">${ex.slice(0, 4).map(e => html`<li key=${e.id}>${e.name}<span>${e.sets} × ${e.rmin === e.rmax ? e.rmin : e.rmin + "–" + e.rmax}</span></li>`)}${ex.length > 4 ? html`<li>+ ${ex.length - 4} autres</li>` : null}</ul>
        <button class="s-cta" onClick=${e => { e.stopPropagation(); openWorkout(type); }}><${Icon} n="play" s=${18}/> Commencer la séance</button>` : html`
        <small class="s-kick">Sport</small><h1 class="s-big">${T.label}</h1>
        <p class="s-p">${T.kind === "foot" ? "Football" + (sched.foot ? " à " + sched.foot : "") + " : note ta séance après le match." : T.kind === "cardio" ? (core.plan && core.plan.cardio ? core.plan.cardio.txt : "Cardio modéré 30–40 min si tu es récupéré.") : "Récupération : marche, mobilité, et un bon sommeil."}</p>
        <button class="s-cta ghost" onClick=${e => { e.stopPropagation(); go("training", "foot"); }}>Saisir une activité</button>` },
      { k: "bilan", tone: "t-sum", body: html`
        <small class="s-kick">Ton bilan en direct</small><h2 class="s-mid">${c.kcal >= g.kcal * 0.9 ? "Objectif presque atteint." : "Il te reste " + fr(Math.max(0, g.kcal - c.kcal)) + " kcal."}</h2>
        <${Gauge} v=${c.kcal} max=${g.kcal} label="Calories" unit="kcal"/>
        <${Gauge} v=${c.p} max=${g.p} label="Protéines" unit="g"/>
        <${Gauge} v=${day.water || 0} max=${g.water} label="Eau" unit="ml"/>
        <div class="s-row"><button class="s-cta" onClick=${e => { e.stopPropagation(); S.setDay(date, d => { d.water = (d.water || 0) + 250; }); }}>+ 250 ml d'eau</button></div>` },
      ...(checks ? [{ k: "taches", tone: "t-task", body: html`
        <small class="s-kick">Tes petites tâches · ${done}/${checks.def.length}</small>
        <h2 class="s-mid">${done === checks.def.length ? "Tout est fait. Journée bouclée !" : "Coche ce que tu as fait aujourd'hui."}</h2>
        <div class="s-checks">${checks.def.map(([k, l]) => html`<button key=${k} class=${"s-chk" + (checks.isOn(k) ? " on" : "")} onClick=${e => { e.stopPropagation(); checks.toggle(k); }}><i>${checks.isOn(k) ? html`<${Icon} n="check" s=${16} w=${3}/>` : null}</i>${l}</button>`)}</div>
        <p class="s-hint">Les repas, l'eau et la séance se cochent tout seuls quand tu les valides.</p>` }] : []),
      { k: "soir", tone: "t-night", body: html`
        <small class="s-kick">Ce soir</small><h1 class="s-big">Au lit vers ${bedRec}.</h1>
        <p class="s-p">Pour dormir ${B.hm(need)} avant ton réveil de ${wake}. Écrans coupés 30 min avant.</p>
        ${checks ? html`<p class="s-p">Ta journée : <b>${done}/${checks.def.length}</b> tâches faites${done === checks.def.length ? ". Bravo, lâche rien !" : "."}</p>` : null}
        <button class="s-cta ghost" onClick=${e => { e.stopPropagation(); go("settings"); }}>Mes rappels</button>` }
    ];
    const first = () => { if (h < 10) return 0; if (T.kind === "muscu" && sched.training && B.toMin(sched.training) - 120 <= h * 60 && h * 60 <= B.toMin(sched.training) + 60) return 2; if (h >= 21) return slides.length - 1; return nextMid ? 1 : 3; };
    const [i, setI] = useState(first);
    const [key, setKey] = useState(date);
    if (key !== date) { setKey(date); setI(first()); }
    const sx = useRef(null);
    const n = slides.length, s = slides[Math.min(i, n - 1)];
    const move = d => setI(x => Math.max(0, Math.min(n - 1, x + d)));
    useEffect(() => { const k = e => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
    const tap = e => { if (e.target.closest("button,input,label,select")) return; const r = e.currentTarget.getBoundingClientRect(); move(e.clientX - r.left < r.width * 0.33 ? -1 : 1); };

    return html`<section class=${"stories " + s.tone} onClick=${tap}
        onTouchStart=${e => { sx.current = e.target.closest("input,select") ? null : e.touches[0].clientX; }} onTouchEnd=${e => { if (sx.current == null) return; const dx = e.changedTouches[0].clientX - sx.current; sx.current = null; if (Math.abs(dx) > 50) { e.preventDefault(); move(dx < 0 ? 1 : -1); } }}
        aria-roledescription="carrousel" aria-label="Ta journée, écran par écran">
      <div class="s-bars">${slides.map((x, j) => html`<button key=${x.k} aria-label=${"Écran " + (j + 1)} class=${j <= i ? "on" : ""} onClick=${e => { e.stopPropagation(); setI(j); }}></button>`)}</div>
      <div class="s-body" key=${s.k}>${s.body}</div>
      <div class="s-foot"><button class="s-nav" aria-label="Écran précédent" disabled=${i === 0} onClick=${e => { e.stopPropagation(); move(-1); }}>‹</button>
        <span>Ma journée · ${i + 1}/${n}</span>
        ${i < n - 1 ? html`<button class="s-nav next" onClick=${e => { e.stopPropagation(); move(1); }}>Suivant ›</button>` : html`<span class="s-end">Détails plus bas ↓</span>`}</div>
      ${tuto ? html`<div class="s-tuto" onClick=${closeTuto}><div><b>Ta journée, écran par écran</b>
        <p>Chaque écran = une chose à faire aujourd'hui : ta nuit, tes repas, ta séance, ton eau, tes petites tâches.</p>
        <p>Glisse vers la gauche ou touche <b>Suivant</b> pour avancer. Réponds directement sur l'écran.</p>
        <p>Demain matin, une nouvelle journée recommence ici.</p><button class="s-cta">Compris</button></div></div>` : null}
    </section>`;
  }

  window.SC5 = { Stories };
})();
