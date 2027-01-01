/* Écrans : sommeil, compléments, progression & bilans, paramètres & données */
(function () {
  const { useState, useEffect, useMemo, useRef } = React;
  const { Fold, html, Icon, Ring, Bar, MacroRow, LineChart, BarChart, NumField, TextField, TimeField, Select, Scale, Seg, Check, Sheet, Confirm, Stat, Empty, Note } = window.UI;
  const B = window.BP, V = window.BPV, S = window.BPStore;
  const rangeDays = (end, n) => Array.from({ length: n }, (_, i) => B.addDays(end, i - n + 1));

  // ---------- Sommeil ----------
  function SleepDetail({ st, date }) {
    const { core, days } = st;
    const day = days[date] || B.emptyDay(date);
    const sl = day.sleep || {};
    const set = (k, v) => S.setDay(date, d => { d.sleep = Object.assign({}, d.sleep, { [k]: v }); });
    const dur = B.sleepDur(sl);
    const score = B.recoveryScore(sl);
    const adv = B.recoveryAdvice(score, sl);
    const [n, setN] = useState(7);
    const g = core.goals;
    const data = rangeDays(date, n).map(d => { const v = days[d] && B.sleepDur(days[d].sleep); return { x: B.fmtDM(d).slice(0, 2), v: v != null ? v / 60 : null, color: v != null && v < g.sleepMin * 60 ? "var(--orange)" : "var(--acc)" }; });
    const vals = data.filter(x => x.v != null).map(x => x.v);
    const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    return html`<div class="screen">
      <h2>Sommeil & récupération</h2>
      <div class="grid g2">
        <div class="card"><h4>Nuit du ${B.fmtShort(B.addDays(date, -1))} au ${B.fmtShort(date)}</h4>
          <div class="grid g2 tight">
            <${TimeField} id="sl-b" label="Heure du coucher" value=${sl.bed} onChange=${v => set("bed", v)}/>
            <${TimeField} id="sl-a" label="Endormissement estimé" value=${sl.asleep} onChange=${v => set("asleep", v)}/>
            <${TimeField} id="sl-w" label="Heure du réveil" value=${sl.wake} onChange=${v => set("wake", v)}/>
            <${NumField} id="sl-n" label="Réveils nocturnes" value=${sl.wakeups} min=${0} max=${30} onChange=${v => set("wakeups", v)}/>
            <${NumField} id="sl-m" label="Temps éveillé la nuit" unit="min" value=${sl.awakeMin} min=${0} max=${600} onChange=${v => set("awakeMin", v)}/>
          </div>
          <div class="kcal-est"><b>Durée de sommeil : ${B.hm(dur)}</b><small>Calcul depuis l'endormissement (ou le coucher) jusqu'au réveil, passage de minuit compris, moins le temps éveillé.</small></div>
          <${Scale} label="Qualité du sommeil" value=${sl.quality ?? null} onChange=${v => set("quality", v)} lowTxt="Très mauvaise" highTxt="Excellente"/>
          <${Scale} label="Fatigue au réveil" value=${sl.fatigue ?? null} onChange=${v => set("fatigue", v)} lowTxt="Aucune" highTxt="Extrême"/>
          <${Scale} label="Douleurs musculaires" value=${sl.soreness ?? null} onChange=${v => set("soreness", v)} lowTxt="Aucune" highTxt="Fortes"/>
          <${Scale} label="Motivation" value=${sl.motivation ?? null} onChange=${v => set("motivation", v)}/>
          <${Scale} label="Niveau d'énergie" value=${sl.energy ?? null} onChange=${v => set("energy", v)}/>
        </div>
        <div class="stackc">
          <div class=${"card adv " + adv.level}><h4>Recommandation du jour</h4>
            <div class="row gap center"><${Ring} value=${score || 0} max=${10} size=${96} stroke=${9} color=${adv.level === "bad" ? "var(--red)" : adv.level === "mid" ? "var(--orange)" : "var(--acc)"}><b>${score != null ? B.r1(score) : "—"}</b><small>/10</small><//>
              <p>${adv.text}</p></div>
            ${adv.level === "bad" ? html`<div class="row gap wrap"><button class="btn sm" onClick=${() => S.setCore(c => { const t = B.dayType(date, c); if (B.DAY_TYPES[t].kind === "muscu") c.express[t] = true; })}>Activer la version express</button><button class="btn ghost sm" onClick=${() => S.setCore(c => { c.typeOverride[date] = "repos"; })}>Transformer en jour de repos</button></div>` : null}
          </div>
          <div class="card"><div class="row between"><h4>Durée de sommeil</h4><${Seg} value=${n} onChange=${setN} options=${[[7, "7 j"], [14, "14 j"]]}/></div>
            <${BarChart} data=${data} band=${[g.sleepMin, g.sleepMax]} yfmt=${v => B.r1(v) + " h"} empty="Aucune nuit renseignée."/>
            <p class="muted small">Moyenne : ${avg != null ? B.r1(avg) + " h" : "—"} · objectif ${g.sleepMin}–${g.sleepMax} h (bande verte).</p>
          </div>
        </div>
      </div></div>`;
  }

  // ---------- Compléments ----------
  function SuppDetail({ st, date }) {
    const { core, days } = st;
    const day = days[date] || B.emptyDay(date);
    const sp = core.supp;
    const setSp = (k, v) => S.setCore(c => { c.supp[k] = v; });
    const caf = B.caffeineTotal(day, core), cre = B.creatineTotal(day, core);
    const type = B.dayType(date, core);
    const sched = core.schedule[type] || {};
    const [pre, setPre] = useState({ time: "", qty: 1, train: sched.training || "", bed: sched.bed || "", effects: [], note: "" });
    const [cf, setCf] = useState({ name: "", mg: null, time: "" });
    const cutoff = core.settings.caffeineCutoff;
    const gapH = (a, b) => { const x = B.toMin(a), y = B.toMin(b); if (x == null || y == null) return null; let d = y - x; if (d <= 0) d += 1440; return d / 60; };
    const preGap = gapH(pre.time, pre.bed);
    const EFF = ["Picotements", "Énergie / focus", "Nervosité", "Cœur rapide", "Troubles digestifs", "Sommeil perturbé", "Aucun effet notable"];
    const allPre = Object.keys(days).sort().flatMap(d => (days[d].pre || []).map(p => Object.assign({ d }, p))).reverse().slice(0, 12);
    return html`<div class="screen">
      <h2>Compléments alimentaires</h2>
      <${Note}>Aucun complément n'est obligatoire. Les dosages viennent uniquement de l'étiquette réelle de ton produit : rien n'est pré-rempli.<//>
      <div class="grid g3">
        <div class="card"><h4>Caféine du jour</h4>
          <${Ring} value=${caf.mg} max=${core.settings.caffeineLimit} size=${110} color=${caf.mg > core.settings.caffeineLimit ? "var(--red)" : caf.mg > 300 ? "var(--orange)" : "var(--acc)"}><b>${B.r0(caf.mg)}</b><small>mg / ${core.settings.caffeineLimit}</small><//>
          ${caf.unknown ? html`<p class="chip warn">${caf.unknown} prise(s) sans dosage connu : total sous-estimé</p>` : null}
          <p class="muted small">400 mg/jour est une limite générale pour un adulte en bonne santé, pas un objectif.</p>
        </div>
        <div class="card"><h4>Créatine du jour</h4>
          <${Ring} value=${cre.g} max=${core.settings.creatineMax} size=${110}><b>${B.r1(cre.g)}</b><small>g · repère 3–5</small><//>
          ${cre.g > core.settings.creatineMax ? html`<p class="chip warn">Au-delà de 5 g : double prise inutile (pré-workout + créatine).</p>` : null}
          ${cre.unknown ? html`<p class="chip warn">Dosage à renseigner pour ${cre.unknown} prise(s)</p>` : null}
          <${Check} on=${!!(day.creatine && day.creatine.taken)} onClick=${() => S.setDay(date, d => { d.creatine = Object.assign({}, d.creatine, { taken: !(d.creatine && d.creatine.taken) }); })} label="Créatine prise aujourd'hui" sub=${sp.creaProduct || "Produit à renseigner"}/>
          ${(day.pre || []).length && B.num(sp.preCreatine) ? html`<p class="muted small">Ton pré-workout apporte déjà ${B.r1(B.num(sp.preCreatine) * (day.pre || []).reduce((a, p) => a + (B.num(p.qty) || 1), 0))} g : ajuste la créatine seule pour rester entre 3 et 5 g.</p>` : null}
        </div>
        <div class="card"><h4>Protéines</h4><p>Skyr, boissons protéinées et whey (facultative) se saisissent dans le journal alimentaire : elles sont comptées dans les calories et les macros.</p>
          <p class="muted small">La whey des menus est une valeur générique : saisis l'étiquette de ta poudre dans Nutrition › Aliments.</p></div>
      </div>
      <div class="grid g2">
        <div class="card"><h4>Pré-workout — étiquette</h4>
          <${TextField} id="pw-n" label="Produit" value=${sp.preName} onChange=${v => setSp("preName", v)}/>
          <${TextField} id="pw-dl" label="Définition d'une dose (ex. 1 scoop = … g)" value=${sp.preDoseLabel} onChange=${v => setSp("preDoseLabel", v)}/>
          <div class="grid g3 tight">
            <${NumField} id="pw-c" label="Caféine / dose" unit="mg" value=${sp.preCaffeine} min=${0} max=${600} onChange=${v => setSp("preCaffeine", v)} placeholder="étiquette"/>
            <${NumField} id="pw-cr" label="Créatine / dose" unit="g" value=${sp.preCreatine} min=${0} max=${20} onChange=${v => setSp("preCreatine", v)} placeholder="étiquette"/>
            <${NumField} id="pw-b" label="Bêta-alanine / dose" unit="g" value=${sp.preBeta} min=${0} max=${10} onChange=${v => setSp("preBeta", v)} placeholder="étiquette"/>
          </div>
          <${Select} id="pw-s" label="Sensibilité à la caféine" value=${sp.sensitivity} onChange=${v => setSp("sensitivity", v)} options=${[["normale", "Normale"], ["élevée", "Élevée (prise à 17 h → sommeil perturbé jusqu'à ~1 h)"], ["très élevée", "Très élevée"]]}/>
          <${NumField} id="pw-cut" label="Délai minimal entre caféine et coucher" unit="h" value=${core.settings.caffeineCutoff} min=${4} max=${14} onChange=${v => v && S.setCore(c => { c.settings.caffeineCutoff = v; })}/>
          <p class="muted small">Historique perso : prise à 10 h mieux tolérée pour le sommeil ; picotements compatibles avec la bêta-alanine (effet connu et en principe bénin).</p>
          <h4 style=${{ marginTop: 14 }}>Créatine seule</h4>
          <div class="grid g2 tight"><${TextField} id="cr-p" label="Produit utilisé" value=${sp.creaProduct} onChange=${v => setSp("creaProduct", v)}/><${NumField} id="cr-d" label="Dose habituelle" unit="g" value=${sp.creaDose} min=${0} max=${20} onChange=${v => setSp("creaDose", v)}/></div>
        </div>
        <div class="card"><h4>Noter une prise de pré-workout — ${B.fmtShort(date)}</h4>
          <div class="grid g2 tight">
            <${TimeField} id="pp-t" label="Heure de prise" value=${pre.time} onChange=${v => setPre(Object.assign({}, pre, { time: v }))}/>
            <${NumField} id="pp-q" label="Quantité" unit="dose(s)" value=${pre.qty} min=${0.25} max=${3} onChange=${v => setPre(Object.assign({}, pre, { qty: v }))}/>
            <${TimeField} id="pp-tr" label="Heure de l'entraînement" value=${pre.train} onChange=${v => setPre(Object.assign({}, pre, { train: v }))}/>
            <${TimeField} id="pp-b" label="Coucher prévu" value=${pre.bed} onChange=${v => setPre(Object.assign({}, pre, { bed: v }))}/>
          </div>
          ${preGap != null && preGap < cutoff ? html`<${Note} kind="bad">Prise ${B.r1(preGap)} h avant le coucher (moins de ${cutoff} h) : risque élevé de sommeil perturbé, comme lors de ta prise à 17 h. Préfère une prise le matin, une demi-dose ou pas de stimulant.<//>` : preGap != null ? html`<${Note}>${B.r1(preGap)} h avant le coucher : délai compatible avec ton réglage (${cutoff} h).<//>` : null}
          ${B.DAY_TYPES[type].kind === "foot" ? html`<${Note} kind="warn">Jour de football en soirée : aucun pré-workout stimulant n'est recommandé par l'app.<//>` : null}
          ${B.num(sp.preCaffeine) != null && caf.mg + B.num(sp.preCaffeine) * (pre.qty || 1) > core.settings.caffeineLimit ? html`<${Note} kind="bad">Cette prise ferait dépasser ${core.settings.caffeineLimit} mg de caféine aujourd'hui.<//>` : null}
          <div class="chips row wrap gap">${EFF.map(e => html`<button key=${e} class=${"pill btnp" + (pre.effects.includes(e) ? " on" : "")} onClick=${() => setPre(Object.assign({}, pre, { effects: pre.effects.includes(e) ? pre.effects.filter(x => x !== e) : pre.effects.concat(e) }))}>${e}</button>`)}</div>
          <${TextField} id="pp-n" label="Notes" value=${pre.note} onChange=${v => setPre(Object.assign({}, pre, { note: v }))}/>
          <button class="btn wide" disabled=${!pre.time} onClick=${() => { S.setDay(date, d => { d.pre = (d.pre || []).concat([Object.assign({ id: B.uid() }, pre)]); }); setPre(Object.assign({}, pre, { time: "", effects: [], note: "" })); }}>Enregistrer la prise</button>
          ${allPre.length ? html`<h5>Dernières prises</h5><ul class="list">${allPre.map(p => html`<li key=${p.id}><span>${B.fmtShort(p.d)} · ${p.time} · ${p.qty} dose(s)${p.bed ? " · coucher " + p.bed : ""}${p.effects && p.effects.length ? " · " + p.effects.join(", ") : ""}</span><button class="ib" aria-label="Supprimer" onClick=${() => S.setDay(p.d, d => { d.pre = d.pre.filter(x => x.id !== p.id); })}><${Icon} n="trash" s=${15}/></button></li>`)}</ul>` : null}
        </div>
      </div>
      <div class="card"><h4>Autres sources de caféine — ${B.fmtShort(date)}</h4>
        <div class="row wrap gap">${core.caffeinePresets.map((p, i) => html`<button key=${i} class="btn ghost sm" onClick=${() => setCf({ name: p.name, mg: p.mg, time: cf.time })}>${p.name}${p.mg != null ? " · " + p.mg + " mg" : ""}</button>`)}</div>
        <div class="grid g3 tight">
          <${TextField} id="cf-n" label="Boisson" value=${cf.name} onChange=${v => setCf(Object.assign({}, cf, { name: v }))}/>
          <${NumField} id="cf-mg" label="Caféine" unit="mg" value=${cf.mg} min=${0} max=${500} onChange=${v => setCf(Object.assign({}, cf, { mg: v }))} placeholder="selon l'étiquette"/>
          <${TimeField} id="cf-t" label="Heure" value=${cf.time} onChange=${v => setCf(Object.assign({}, cf, { time: v }))}/>
        </div>
        <p class="muted small">Red Bull 250 ml : 80 mg (indiqué sur la canette). Café : très variable selon la préparation — renseigne ta valeur si tu la connais, sinon la prise est signalée comme « dosage inconnu ».</p>
        <button class="btn" disabled=${!cf.name} onClick=${() => { S.setDay(date, d => { d.caffeine = (d.caffeine || []).concat([{ id: B.uid(), name: cf.name, mg: cf.mg, time: cf.time }]); }); setCf({ name: "", mg: null, time: "" }); }}>Ajouter</button>
        ${(day.caffeine || []).length || (day.pre || []).length ? html`<ul class="list">
          ${(day.pre || []).map(p => html`<li key=${p.id}><span>${p.time} · Pré-workout ${p.qty} dose(s)</span><b>${B.num(sp.preCaffeine) != null ? B.r0(B.num(sp.preCaffeine) * (p.qty || 1)) + " mg" : "dosage inconnu"}</b></li>`)}
          ${day.caffeine.map((c, i) => html`<li key=${c.id}><span>${c.time || "—"} · ${c.name}</span><b>${c.mg != null ? c.mg + " mg" : "dosage inconnu"} <button class="ib" aria-label="Supprimer" onClick=${() => S.setDay(date, d => { d.caffeine.splice(i, 1); })}><${Icon} n="trash" s=${14}/></button></b></li>`)}
        </ul>` : null}
      </div>
    </div>`;
  }

  // ---------- Sommeil ultra simple : 1 appui pour la nuit, 1 emoji pour le ressenti ----------
  function Sleep({ st, date }) {
    const { core, days } = st;
    const [detail, setDetail] = useState(false);
    const [ed, setEd] = useState(null);
    if (detail) return html`<div><button class="s-link np-back" onClick=${() => setDetail(false)}>‹ Mon sommeil</button><${SleepDetail} st=${st} date=${date}/></div>`;
    const day = days[date] || B.emptyDay(date), sl = day.sleep || {};
    const sched = core.schedule[B.dayType(date, core)] || {};
    const usual = { bed: sched.bed || "23:00", wake: sched.wake || "07:00" };
    const dur = B.sleepDur(sl), g = core.goals;
    const adv = B.recoveryAdvice(B.recoveryScore(sl), sl);
    const save = v => { S.setDay(date, d => { d.sleep = Object.assign({}, d.sleep, v); }); setEd(null); };
    const week = rangeDays(date, 7).map(d => { const v = days[d] && B.sleepDur(days[d].sleep); return { d, v }; });
    const vals = week.filter(x => x.v != null).map(x => x.v), avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    // Icônes « batterie » : plus elle est pleine, plus tu es en forme
    const Batt = ({ n }) => html`<svg class=${"batt b" + n} viewBox="0 0 40 24" width="40" height="24" aria-hidden="true"><rect x="1.5" y="3" width="33" height="18" rx="4.5" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="35.5" y="8.5" width="3.2" height="7" rx="1.4" fill="currentColor"/>
      ${Array.from({ length: n }, (_, k) => html`<rect key=${k} x=${5 + k * 7.4} y="6.5" width="5.6" height="11" rx="1.6" fill="currentColor"/>`)}${n === 0 ? html`<path d="M15 8l6 8M21 8l-6 8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>` : null}</svg>`;
    const FEEL = [[2, 0, "Épuisé"], [5, 2, "Moyen"], [7, 3, "Bien"], [9, 4, "En forme"]];
    return html`<div class="screen np">
      <h2 class="np-h">Ton sommeil</h2>
      <div class="sl-card">
        ${dur != null && !ed ? html`<small>Cette nuit</small><b class="sl-big">${B.hm(dur)}</b><p class="muted">${sl.bed || "—"} → ${sl.wake || "—"} · <button class="s-link" onClick=${() => setEd({ bed: sl.bed || usual.bed, wake: sl.wake || usual.wake })}>modifier</button></p>
            <p class="sl-q">Comment tu te sens ?</p>
            <div class="sl-feel">${FEEL.map(([v, e, l]) => html`<button key=${v} class=${+sl.quality === v ? "on" : ""} onClick=${() => save({ quality: v, energy: v })} aria-label=${l}><span><${Batt} n=${e}/></span><small>${l}</small></button>`)}</div>`
        : html`<small>Cette nuit</small><p class="sl-q">Tu as dormi de</p>
            <div class="grid g2 tight"><${TimeField} id="sl-sb" label="Couché à" value=${(ed || usual).bed} onChange=${v => setEd(Object.assign({}, ed || usual, { bed: v }))}/><${TimeField} id="sl-sw" label="Levé à" value=${(ed || usual).wake} onChange=${v => setEd(Object.assign({}, ed || usual, { wake: v }))}/></div>
            <button class="btn wide" onClick=${() => save(ed || usual)}><${Icon} n="check" s=${18} w=${3}/> C'est ça</button>`}
      </div>
      ${adv.level !== "na" ? html`<p class="td-tip"><b>${"Le mot " + B.coachOf(core)}</b>${adv.text}</p>` : null}
      <div class="sl-card"><small>Ta semaine · moyenne ${avg != null ? B.hm(avg) : "—"} · objectif ${g.sleepMin}–${g.sleepMax} h</small>
        <div class="sl-bars">${week.map(x => html`<div key=${x.d}><i style=${{ height: x.v != null ? Math.min(100, x.v / 60 / 10 * 100) + "%" : "4%", background: x.v == null ? "rgba(255,255,255,.15)" : x.v < g.sleepMin * 60 ? "#FFB020" : "var(--grad)" }}></i><small data-wd=${x.d}>${B.fmtLong(x.d).split(" ")[0].slice(0, 1).toUpperCase()}</small></div>`)}</div></div>
      <button class="s-link" onClick=${() => setDetail(true)}>Plus de détails (réveils, fatigue, courbatures…)</button>
    </div>`;
  }

  // ---------- Compléments ultra simples : ta liste, une case par jour ----------
  const SUPP_PRESETS = ["Créatine", "Whey", "Vitamine D", "Oméga-3", "Magnésium", "Multivitamines", "Pré-workout"];
  function Supplements({ st, date, embedded }) {
    const { core, days } = st;
    const [detail, setDetail] = useState(false);
    const [other, setOther] = useState("");
    if (detail) return html`<div><button class="s-link np-back" onClick=${() => setDetail(false)}>‹ Mes compléments</button><${SuppDetail} st=${st} date=${date}/></div>`;
    const day = days[date] || B.emptyDay(date);
    const list = core.suppList || [];
    const taken = id => id === "creatine" ? !!(day.creatine && day.creatine.taken) : !!(day.supps && day.supps[id]);
    const toggle = id => S.setDay(date, d => { if (id === "creatine") d.creatine = Object.assign({}, d.creatine, { taken: !(d.creatine && d.creatine.taken) }); else { d.supps = Object.assign({}, d.supps); d.supps[id] = !d.supps[id]; } });
    const add = name => { name = name.trim(); if (!name) return; S.setCore(c => { const l = (c.suppList || []).slice(); const id = /cr[ée]atine/i.test(name) ? "creatine" : B.uid(); if (!l.some(x => x.id === id || x.name.toLowerCase() === name.toLowerCase())) l.push({ id, name }); c.suppList = l; }); setOther(""); };
    const del = id => S.setCore(c => { c.suppList = (c.suppList || []).filter(x => x.id !== id); });
    const n = list.filter(x => taken(x.id)).length;
    return html`<div class="screen np">
      ${embedded ? null : html`<h2 class="np-h">Tes compléments</h2>`}
      <p class="muted np-sub">Aucun n'est obligatoire. Coche ce que tu as pris aujourd'hui${list.length ? " · " + n + "/" + list.length : ""}.</p>
      ${list.map(x => html`<div key=${x.id} class=${"td-row" + (taken(x.id) ? " ok" : "")}>
        <button class="td-ck" aria-label=${x.name + (taken(x.id) ? " : pris" : " : marquer comme pris")} onClick=${() => toggle(x.id)}>${taken(x.id) ? html`<${Icon} n="check" s=${18} w=${3}/>` : null}</button>
        <button class="td-t" onClick=${() => toggle(x.id)}><b>${x.name}</b><small>${taken(x.id) ? "Pris aujourd'hui" : "Pas encore"}</small></button>
        <button class="ib" aria-label=${"Retirer " + x.name} onClick=${() => del(x.id)}><${Icon} n="x" s=${16}/></button></div>`)}
      <div class="sl-card"><small>${list.length ? "Ajouter un complément" : "Tu en prends ? Touche pour l'ajouter"}</small>
        <div class="td-more">${SUPP_PRESETS.filter(p => !list.some(x => x.name === p)).map(p => html`<button key=${p} class="td-pill" onClick=${() => add(p)}>+ ${p}</button>`)}</div>
        <div class="row gap"><input class="inp grow" placeholder="Autre (ex. zinc)" aria-label="Autre complément" value=${other} onInput=${e => setOther(e.target.value)}/><button class="btn sm" disabled=${!other.trim()} onClick=${() => add(other)}>Ajouter</button></div></div>
      <button class="s-link" onClick=${() => setDetail(true)}>Plus de détails (caféine, dosages, pré-workout…)</button>
    </div>`;
  }

  // ---------- Progression ----------
  const FIELDS = [["weight", "Poids", "kg", 40, 200], ["fat", "Masse grasse", "%", 3, 60], ["muscle", "Masse musculaire", "kg", 10, 80], ["water", "Eau corporelle", "%", 30, 75], ["waist", "Tour de taille", "cm", 50, 160], ["chest", "Tour de poitrine", "cm", 60, 160], ["arm", "Tour de bras", "cm", 20, 60], ["thigh", "Tour de cuisse", "cm", 30, 90], ["hips", "Tour de hanches", "cm", 60, 160]];
  // Même lecture robuste que les photos de repas (HEIC, rotation…), puis en data URL
  const resize = async file => { const b = await window.SC5.shrink(file, 720, 0.8); if (b === file && file.size > 1.5e6) throw new Error("Photo trop lourde pour ce téléphone : envoie une capture d'écran de la photo."); return await new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = () => rej(new Error("Ton téléphone n'a pas pu ouvrir cette photo (format HEIC ?). Choisis « Le plus compatible » dans les réglages de l'appareil photo, ou envoie une capture d'écran.")); fr.onload = () => res(fr.result); fr.readAsDataURL(b); }); };
  const photoSrc = ref => !ref ? null : ref.startsWith("asset:") ? "/_blob/" + ref.slice(6) : S.photos[ref] || null;

  function ProgressDetail({ st, date, sub, setSub }) {
    const { measures, core, days } = st;
    const s = sub || "semaine";
    return html`<div class="screen">
      <div class="row between wrap"><h2>Progression</h2><${Seg} value=${s === "simple" ? "semaine" : s} onChange=${setSub} options=${[["semaine", "Semaine"], ["mesures", "Mesures"], ["courbes", "Courbes"], ["photos", "Photos"], ["sommeil", "Sommeil"], ["bilans", "Bilans"]]}/></div>
      ${s === "semaine" ? html`<${Week} st=${st} date=${date}/>` : null}
      ${s === "mesures" ? html`<${Measures} st=${st} date=${date}/>` : null}
      ${s === "courbes" ? html`<${Curves} st=${st}/>` : null}
      ${s === "photos" ? html`<${Photos} st=${st} date=${date}/>` : null}
      ${s === "bilans" ? html`<${Reviews} st=${st}/>` : null}
      ${s === "sommeil" ? html`<${Sleep} st=${st} date=${date}/>` : null}
    </div>`;
  }

  // ---------- Bilan photo : la balance se lit toute seule, les photos ont un mot du coach ----------
  const savePose = async (core, date, p, file) => {
    const url = await resize(file); let refId;
    if (core.settings.photosCloud) {
      const assets = window.claude && await window.claude.use("assets"); if (!assets) throw new Error("Stockage de photos dans ton espace Claude indisponible ici.");
      const bin = atob(url.split(",")[1]); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      refId = "asset:" + (await assets.upload(new Blob([arr], { type: "image/jpeg" }))).id;
    } else { refId = "ph" + B.uid(); if (!S.savePhoto(refId, url)) throw new Error("Mémoire locale pleine : supprime d'anciennes photos."); }
    S.setMeasures(m => { let x = m.list.find(y => y.date === date); if (!x) { x = { id: B.uid(), date, photos: {} }; m.list.push(x); } x.photos = Object.assign({}, x.photos, { [p]: refId }); });
  };
  const SCAN = [["weight", "Poids", "kg", 30, 250], ["bmi", "IMC", "", 10, 60], ["fat", "Masse grasse", "%", 3, 60], ["muscle", "Masse musculaire", "kg", 10, 100], ["water", "Eau corporelle", "%", 30, 80], ["visceral", "Graisse viscérale", "", 1, 30], ["bone", "Masse osseuse", "kg", 1, 6], ["bmr", "Métabolisme de base", "kcal", 800, 4000]];
  function BodyCheck({ st, date }) {
    const { core, measures } = st;
    const [sampler, setSampler] = useState(null), [busy, setBusy] = useState(""), [err, setErr] = useState(""), [scan, setScan] = useState(null), [ask, setAsk] = useState(false);
    const inp = useRef(null);
    useEffect(() => { let live = true; const g = window.SC5 && window.SC5.getSampler; if (g) g().then(x => live && setSampler(() => x)); return () => { live = false; }; }, []);
    const today = measures.list.find(m => m.date === date) || {}, ph = today.photos || {};
    const POSES = [["front", "Face"], ["side", "Profil"], ["back", "Dos"]];
    const fail = e => setErr(e && e.code === "rate_limited" ? "Trop de demandes pour l'instant : réessaie dans un moment." : e && e.code === "not_granted" ? "Analyse refusée." : (e && e.message) || "L'analyse n'a pas marché, réessaie.");
    const readScan = async ev => {
      const f = ev.target.files && ev.target.files[0]; ev.target.value = ""; if (!f || !sampler) return;
      setBusy("scan"); setErr(""); setScan(null);
      try {
        const img = await window.SC5.shrink(f, 1600, 0.85);
        const v = await sampler.json("Voici la photo d'un bilan de composition corporelle (écran ou ticket d'une balance d'impédancemétrie, par exemple en salle de sport). Lis les valeurs affichées.\n" +
          "Réponds uniquement avec un objet JSON : {" + SCAN.map(([k, l, u]) => "\"" + k + "\": nombre ou null (" + l + (u ? ", en " + u : "") + ")").join(", ") + "}.\n" +
          "Règles : recopie exactement les nombres écrits, n'en calcule ni n'en devine aucun ; mets null pour une valeur absente ou illisible. Si ce n'est pas un bilan de ce type, mets tout à null.", { images: [img], modelTier: "default" });
        const out = {}; SCAN.forEach(([k, , , lo, hi]) => { const n = v && typeof v[k] === "number" ? v[k] : null; if (n != null && isFinite(n) && n >= lo && n <= hi) out[k] = Math.round(n * 10) / 10; });
        if (!Object.keys(out).length) throw new Error("Je n'ai lu aucune valeur. Reprends la photo bien en face, nette, avec tous les chiffres.");
        setScan(out);
      } catch (e) { fail(e); }
      setBusy("");
    };
    const saveScan = () => { S.setMeasures(m => { let x = m.list.find(y => y.date === date); if (!x) { x = { id: B.uid(), date, photos: {} }; m.list.push(x); } Object.assign(x, scan, { note: x.note || "Bilan balance (photo)" }); }); setScan(null); };
    const upload = async (p, f) => { setErr(""); setBusy(p); try { await savePose(core, date, p, f); } catch (e) { setErr(e.message || String(e)); } setBusy(""); };
    const blobOf = async ref => { const src = photoSrc(ref); const r = await fetch(src); return window.SC5.shrink(await r.blob(), 900, 0.8); };
    const analyse = async () => {
      setAsk(false); setBusy("ai"); setErr("");
      try {
        const before = measures.list.filter(m => m.date < date && m.photos && POSES.some(([p]) => m.photos[p])).sort((a, b) => a.date < b.date ? -1 : 1)[0];
        const imgs = [], desc = [];
        if (before) for (const [p, l] of POSES) if (before.photos[p]) { imgs.push(await blobOf(before.photos[p])); desc.push("Image " + imgs.length + " : " + l + ", le " + B.fmtShort(before.date)); }
        for (const [p, l] of POSES) if (ph[p]) { imgs.push(await blobOf(ph[p])); desc.push("Image " + imgs.length + " : " + l + ", aujourd'hui"); }
        const g = (window.BPPlan.GOALS || {})[(core.profile || {}).goal]; 
        const v = await sampler.json("Tu es un coach sportif bienveillant. Voici des photos de suivi physique d'une personne qui s'entraîne. " + desc.join(". ") + ".\n" +
          "Objectif de la personne : " + ((g && g.label) || "progresser") + ".\n" +
          "Réponds uniquement avec un objet JSON : {\"resume\": \"une phrase\", \"points\": [\"2 à 4 observations courtes\"], \"posture\": \"une phrase ou vide\", \"conseil\": \"une action concrète pour les 2 prochaines semaines\"}.\n" +
          "Règles strictes : décris seulement ce qui est visible" + (before ? " et les changements entre les deux dates" : "") + " (silhouette, définition, posture). Ne donne aucun chiffre (ni masse grasse, ni poids, ni âge), aucun avis sur le potentiel génétique, aucun diagnostic médical, aucun jugement sur l'apparence ou l'attirance. " +
          "Si la lumière ou le cadrage diffèrent trop pour comparer, dis-le. Tutoie, en français, ton encourageant et honnête.", { images: imgs, modelTier: "default" });
        const txt = x => String(x || "").slice(0, 240);
        const ai = { date, resume: txt(v && v.resume), points: (v && Array.isArray(v.points) ? v.points : []).slice(0, 4).map(txt), posture: txt(v && v.posture), conseil: txt(v && v.conseil), compare: before ? before.date : null };
        if (!ai.resume) throw new Error("Pas de réponse exploitable, réessaie.");
        S.setMeasures(m => { let x = m.list.find(y => y.date === date); if (x) x.ai = ai; });
      } catch (e) { fail(e); }
      setBusy("");
    };
    const lastAi = measures.list.filter(m => m.ai).sort((a, b) => a.date < b.date ? 1 : -1)[0];
    const nPh = POSES.filter(([p]) => ph[p]).length;
    return html`<div class="sl-card"><small>📸 Ton bilan</small>
      ${sampler ? html`<button class="btn wide" disabled=${!!busy} onClick=${() => inp.current && inp.current.click()}>${busy === "scan" ? "Lecture du bilan…" : "📄 Photo de mon bilan balance"}</button>
        <input ref=${inp} type="file" accept="image/*" hidden onChange=${readScan}/>
        <p class="muted small">L'écran ou le ticket de la balance de ta salle : Claude lit les chiffres, tu valides, tes progrès se remplissent.</p>` : html`<p class="muted small">La lecture automatique du bilan et l'analyse des photos marchent dans la version Claude de l'appli.</p>`}
      ${scan ? html`<div class="bc-scan"><b>J'ai lu :</b>${SCAN.filter(([k]) => scan[k] != null).map(([k, l, u]) => html`<div key=${k} class="row between"><span>${l}</span><b>${String(scan[k]).replace(".", ",")} ${u}</b></div>`)}
        <p class="muted small">Vérifie avec ta photo avant d'enregistrer.</p>
        <div class="row gap"><button class="btn grow" onClick=${saveScan}>C'est juste, enregistrer</button><button class="btn ghost" onClick=${() => setScan(null)}>Annuler</button></div></div>` : null}
      <div class="bc-ph">${POSES.map(([p, l]) => { const src = ph[p] && photoSrc(ph[p]); return html`<label key=${p} class=${"bc-slot" + (src ? " on" : "")}>
        ${src ? html`<img src=${src} alt=${"Photo " + l}/>` : html`<span>${busy === p ? "…" : "＋"}</span>`}<small>${l}</small>
        <input type="file" accept="image/*" hidden onChange=${e => e.target.files[0] && upload(p, e.target.files[0])}/></label>`; })}</div>
      <p class="muted small">Tes photos restent sur ton téléphone. Elles ne partent nulle part sans ton accord.</p>
      ${sampler && nPh ? (ask ? html`<div class="bc-ask"><p><b>Envoyer tes ${nPh} photo${nPh > 1 ? "s" : ""} à Claude pour cette analyse ?</b> Elles servent seulement à cette réponse. Pas de chiffres inventés, pas d'avis sur ton potentiel, pas de diagnostic médical.</p>
          <div class="row gap"><button class="btn grow" onClick=${analyse}>Oui, analyser</button><button class="btn ghost" onClick=${() => setAsk(false)}>Non</button></div></div>`
        : html`<button class="btn ghost wide" disabled=${!!busy} onClick=${() => setAsk(true)}>${busy === "ai" ? "Claude regarde tes photos…" : "✨ Avis " + B.coachOf(core) + " sur mes photos"}</button>`) : null}
      ${lastAi && lastAi.ai ? html`<div class="bc-ai"><small>${"Le mot " + B.coachOf(core)} · ${B.fmtShort(lastAi.ai.date)}${lastAi.ai.compare ? " (comparé au " + B.fmtShort(lastAi.ai.compare) + ")" : ""}</small><b>${lastAi.ai.resume}</b>
        <ul>${lastAi.ai.points.map((x, i) => html`<li key=${i}>${x}</li>`)}${lastAi.ai.posture ? html`<li>${lastAi.ai.posture}</li>` : null}</ul>${lastAi.ai.conseil ? html`<p><b>👉 </b>${lastAi.ai.conseil}</p>` : null}</div>` : null}
      ${err ? html`<p class="err">${err}</p>` : null}
    </div>`;
  }

  // ---------- Mon style : 5 fonds en dégradé ----------
  const SKINS = [["nuit", "Noir", ["#050506", "#16181F", "#3A3F4C"], "#F5C451"], ["light", "Light", ["#FFFFFF", "#E8ECF3", "#CDD6E6"], "#3346FF"],
    ["ocean", "Starlight Blue", ["#061A52", "#1546B8", "#4FA8FF"], "#BCD9FF"], ["aurore", "Nova Peak", ["#25074A", "#6A1FB8", "#C04BFF"], "#E8C2FF"],
    ["rouge", "Cosmic Red", ["#3A0410", "#A3112A", "#FF4A36"], "#FFC6BC"], ["perle", "Galactic Pearl", ["#2C2350", "#7B68B8", "#E8D9FF"], "#FFFFFF"],
    ["foret", "Forêt", ["#06583A", "#0F8F5C", "#46D695"], "#AEEACB"]];
  function StylePick({ st }) {
    const cur0 = (st.core.settings && st.core.settings.skin) || "nuit", cur = SKINS.some(x => x[0] === cur0) ? cur0 : "nuit";
    return html`<div class="sk-list">${SKINS.map(([k, l, g, a]) => html`<button key=${k} class=${"sk-li" + (cur === k ? " on" : "")} aria-pressed=${cur === k} onClick=${() => S.setCore(c => { c.settings.skin = k; })}>
        <i class="sk-dot" style=${{ background: "linear-gradient(135deg," + g[2] + "," + g[1] + " 55%," + g[0] + ")", boxShadow: "0 0 0 2px " + a + ", 0 0 12px " + a }}></i>
        <span>${l}${k === "nuit" ? html`<small> · par défaut</small>` : null}</span>${cur === k ? html`<b class="sk-ok">✓</b>` : null}</button>`)}</div>`;
  }
  function Style({ st }) {
    const cur0 = (st.core.settings && st.core.settings.skin) || "nuit", cur = SKINS.some(x => x[0] === cur0) ? cur0 : "nuit";
    return html`<div class="screen np">
      <h2 class="np-h">Mon style</h2><p class="muted np-sub">Choisis ton fond. Ça change toute l'appli, tout de suite.</p>
      <div class="sk-grid">${SKINS.map(([k, l, g, a]) => html`<button key=${k} class=${"sk" + (cur === k ? " on" : "")} aria-pressed=${cur === k} onClick=${() => S.setCore(c => { c.settings.skin = k; })}
          style=${{ background: "linear-gradient(170deg," + g[0] + " 0%," + g[1] + " 58%," + g[2] + " 100%)" }}>
        <span class="sk-btn" style=${{ background: "linear-gradient(120deg,#fff," + a + ")", color: g[0] }}>Go</span><span class="sk-ring" style=${{ borderColor: a }}></span>
        <b>${l}</b>${k === "nuit" ? html`<small class="sk-def">Par défaut</small>` : null}${cur === k ? html`<i>✓</i>` : null}</button>`)}</div>
    </div>`;
  }

  // ---------- Progrès ludique : rang, badges, poids à la molette, ta semaine ----------
  const RANKS = [[0, "Recrue", "I"], [7, "Solide", "II"], [21, "Coriace", "III"], [42, "Inarrêtable", "IV"], [70, "Légende", "V"]];
  function Progress({ st, date, sub, setSub }) {
    const [kg, setKg] = useState(null), [weigh, setWeigh] = useState(false);
    if (sub && sub !== "simple") return html`<div><button class="s-link np-back" onClick=${() => setSub("simple")}>‹ Mes progrès</button><${ProgressDetail} st=${st} date=${date} sub=${sub} setSub=${setSub}/></div>`;
    const { core, days, measures } = st;
    const active = d => { const x = days[d]; return !!x && ((x.food || []).some(i => i.validated) || (x.workouts || []).length > 0 || (x.checks && x.checks.sport === true)); };
    const allActive = Object.keys(days).filter(active).sort();
    const nAct = allActive.length;
    const sk = B.streakInfo(days, date), streak = sk.n;
    let best = 0, run = 0, prev = null; allActive.forEach(d => { run = prev && B.addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; });
    const ri = RANKS.reduce((a, r, i) => nAct >= r[0] ? i : a, 0), rk = RANKS[ri], nx = RANKS[ri + 1];
    const nWo = Object.values(days).reduce((a, x) => a + (x.workouts || []).length, 0);
    const ws = measures.list.filter(m => m.weight != null).sort((a, b) => a.date < b.date ? -1 : 1);
    const w0 = ws[0], w1 = ws[ws.length - 1], dw = w0 && w1 && w1 !== w0 ? Math.round((w1.weight - w0.weight) * 10) / 10 : null;
    const goal = (core.profile && core.profile.goal) || "";
    const losing = ["perte", "seche", "recompo", "reequilibrage"].includes(goal);
    const week = rangeDays(date, 7);
    const wAct = week.filter(active).length, wWo = week.reduce((a, d) => a + ((days[d] && days[d].workouts) || []).length, 0);
    const kc = week.map(d => days[d] && (days[d].food || []).some(i => i.validated) ? B.consumed(days[d]).kcal : null).filter(v => v != null);
    const avgK = kc.length ? Math.round(kc.reduce((a, b) => a + b, 0) / kc.length) : null;
    const BADGES = [["🍽️", "Premier repas validé", nAct >= 1], ["🔥", "3 jours d'affilée", best >= 3], ["📅", "Une semaine sans lâcher", best >= 7], ["🏋️", "Première séance", nWo >= 1],
      ["💪", "10 séances", nWo >= 10], ["⚖️", losing ? "1 kg en moins" : "Première pesée", losing ? dw != null && dw <= -1 : ws.length >= 1], ["🏆", "30 jours actifs", nAct >= 30], ["👑", "Légende", nAct >= 70]];
    const fr1 = v => String(v).replace(".", ",");
    const saveKg = () => { const v = kg; if (!(v >= 30 && v <= 300)) return; S.setMeasures(m => { const x = m.list.find(y => y.date === date); if (x) x.weight = v; else m.list.push({ id: B.uid(), date, weight: v, note: "Pesée" }); }); setWeigh(false); };
    const Wheel = window.SC4.Wheel;
    return html`<div class="screen np">
      <h2 class="np-h">Tes progrès</h2>
      <div class="pg-rank"><div class="pg-badge">${rk[2]}</div><div class="grow"><small>Ton rang</small><b>${rk[1]}</b>
        <div class="bar"><i style=${{ width: (nx ? (nAct - rk[0]) / (nx[0] - rk[0]) * 100 : 100) + "%" }}></i></div>
        <small>${nx ? (nx[0] - nAct) + " jour" + (nx[0] - nAct > 1 ? "s" : "") + " actif" + (nx[0] - nAct > 1 ? "s" : "") + " avant « " + nx[1] + " »" : "Rang maximum. Respect."}</small></div></div>
      <div class="pg-3"><div><b>🔥 ${streak}</b><small>jours d'affilée${sk.usedThisWeek ? " · 🛡️" : ""}</small></div><div><b>${nAct}</b><small>jours actifs</small></div><div><b>${nWo}</b><small>séances</small></div></div>
      <div class="sl-card"><small>Ta semaine</small>
        <div class="pg-dots">${week.map(d => html`<div key=${d} class=${active(d) ? "on" : ""}><i>${active(d) ? "✓" : ""}</i><small data-wd=${d}>${B.fmtLong(d).split(" ")[0].slice(0, 1).toUpperCase()}</small></div>`)}</div>
        <p class="muted small">${wAct}/7 jours actifs · ${wWo} séance${wWo > 1 ? "s" : ""}${avgK != null ? " · " + avgK.toLocaleString("fr-FR") + " kcal/jour en moyenne (objectif " + Math.round(core.goals.kcal).toLocaleString("fr-FR") + ")" : ""}</p></div>
      <div class="sl-card"><small>Ton poids</small>
        ${weigh ? html`<${Wheel} id="pg-w" value=${kg} def=${w1 ? w1.weight : 75} min=${30} max=${250} step=${0.1} major=${10} unit="kg" onChange=${setKg}/>
            <div class="row gap"><button class="btn grow" onClick=${saveKg}>Enregistrer</button><button class="btn ghost" onClick=${() => setWeigh(false)}>Annuler</button></div>`
          : html`<div class="row between center"><b class="sl-big">${w1 ? fr1(w1.weight) : "—"}<small class="pg-u"> kg</small></b>
            ${dw != null ? html`<span class=${"pg-dw" + ((losing ? dw < 0 : dw > 0) ? " good" : "")}>${dw > 0 ? "+" : ""}${fr1(dw)} kg<small>depuis le ${B.fmtShort(w0.date)}</small></span>` : null}</div>
            ${ws.length > 1 ? html`<${LineChart} h=${110} xs=${ws.slice(-12).map(m => B.fmtDM(m.date))} series=${[{ pts: ws.slice(-12).map((m, i) => [i, m.weight]), color: "var(--hi, #9FD0FF)" }]}/>` : null}
            <button class="btn ghost wide" onClick=${() => { setKg(null); setWeigh(true); }}>⚖️ Noter mon poids</button>`}
      </div>
      <${BodyCheck} st=${st} date=${date}/>
      <div class="sl-card"><small>Tes badges · ${BADGES.filter(b => b[2]).length}/${BADGES.length}</small>
        <div class="pg-badges">${BADGES.map(([e, l, ok]) => html`<div key=${l} class=${ok ? "on" : ""}><span>${ok ? e : "🔒"}</span><small>${l}</small></div>`)}</div></div>
      <button class="s-link" onClick=${() => setSub("semaine")}>Plus de détails (mensurations, courbes, photos, bilans…)</button>
    </div>`;
  }

  function Measures({ st, date }) {
    const { measures } = st;
    const [f, setF] = useState({ date });
    const [edit, setEdit] = useState(null);
    const list = measures.list.slice().sort((a, b) => a.date < b.date ? 1 : -1);
    const save = () => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date || "")) return;
      S.setMeasures(m => { if (edit) { const i = m.list.findIndex(x => x.id === edit); m.list[i] = Object.assign({}, m.list[i], f); } else m.list.push(Object.assign({ id: B.uid(), photos: {} }, f)); });
      setF({ date }); setEdit(null);
    };
    const has = FIELDS.some(([k]) => f[k] != null);
    return html`<div class="grid g2">
      <div class="card"><h4>${edit ? "Modifier la mesure" : "Nouvelle mesure"}</h4>
        <${TextField} id="ms-d" type="date" label="Date" value=${f.date} onChange=${v => setF(Object.assign({}, f, { date: v }))}/>
        <div class="grid g3 tight">${FIELDS.map(([k, l, u, mi, ma]) => html`<${NumField} key=${k + (edit || "")} id=${"ms-" + k} label=${l} unit=${u} value=${f[k]} min=${mi} max=${ma} onChange=${v => setF(Object.assign({}, f, { [k]: v }))}/>`)}</div>
        <${TextField} id="ms-n" label="Conditions de mesure (à jeun, après sport…)" value=${f.note} onChange=${v => setF(Object.assign({}, f, { note: v }))}/>
        <div class="row gap end">${edit ? html`<button class="btn ghost" onClick=${() => { setEdit(null); setF({ date }); }}>Annuler</button>` : null}<button class="btn" disabled=${!has} onClick=${save}>Enregistrer</button></div>
        <p class="muted small">Pèse-toi dans les mêmes conditions (au réveil, à jeun, après les toilettes). Les valeurs de balance à impédance (masse grasse, muscle, eau) sont approximatives et varient avec l'hydratation et le moment de la mesure. L'« âge biologique » affiché n'est pas un diagnostic médical.</p>
      </div>
      <div class="card"><h4>Historique des mesures</h4>
        ${list.map(m => html`<details key=${m.id} class="hist"><summary><b>${B.fmtShort(m.date)}</b> · ${m.weight != null ? B.r1(m.weight) + " kg" : "—"}${m.fat != null ? " · " + B.r1(m.fat) + " % MG" : ""}${m.waist != null ? " · taille " + B.r1(m.waist) + " cm" : ""}</summary>
          <ul class="list">${FIELDS.filter(([k]) => m[k] != null).map(([k, l, u]) => html`<li key=${k}><span>${l}</span><b>${B.r1(m[k])} ${u}</b></li>`)}
            ${m.weight != null && m.fat != null ? html`<li><span>Masse grasse estimée</span><b>${B.r1(m.weight * m.fat / 100)} kg</b></li><li><span>Masse maigre estimée</span><b>${B.r1(m.weight * (1 - m.fat / 100))} kg</b></li>` : null}
            ${m.bmi != null ? html`<li><span>IMC (balance)</span><b>${B.r1(m.bmi)}</b></li>` : null}
            ${m.bioAge != null ? html`<li><span>Âge biologique affiché (non médical)</span><b>${m.bioAge} ans</b></li>` : null}</ul>
          ${m.note ? html`<p class="muted small">${m.note}</p>` : null}
          <div class="row gap"><button class="btn ghost sm" onClick=${() => { setEdit(m.id); setF(Object.assign({}, m)); }}>Modifier</button><button class="btn ghost sm" onClick=${() => S.setMeasures(x => { x.list = x.list.filter(y => y.id !== m.id); })}><${Icon} n="trash" s=${14}/> Supprimer</button></div>
        </details>`)}
      </div></div>`;
  }

  function Curves({ st }) {
    const { measures, days, core } = st;
    const ms = measures.list.slice().sort((a, b) => a.date < b.date ? -1 : 1);
    const w = ms.filter(m => m.weight != null);
    const avg7 = w.map(m => { const win = w.filter(x => B.diffDays(x.date, m.date) >= 0 && B.diffDays(x.date, m.date) < 7); return win.reduce((a, b) => a + b.weight, 0) / win.length; });
    const waist = ms.filter(m => m.waist != null);
    const fatKg = ms.filter(m => m.weight != null && m.fat != null);
    const exOpts = B.EXERCISES.filter(e => e.unit !== "sec").map(e => [e.id, e.name, B.history(days, e.id).length]);
    const done = exOpts.filter(o => o[2] > 0).sort((a, b) => b[2] - a[2]);
    const [ex, setEx] = useState(done.length ? done[0][0] : "incline_bb");
    const h = B.history(days, ex);
    const end = B.today() < B.START ? B.addDays(B.START, 13) : B.today();
    const d28 = rangeDays(end, 28);
    const sleep = d28.map(d => { const v = days[d] && B.sleepDur(days[d].sleep); return { x: B.fmtDM(d).slice(0, 2), v: v != null ? v / 60 : null, color: "var(--acc)" }; });
    const def = d28.map(d => { const dd = days[d]; if (!dd) return { x: B.fmtDM(d).slice(0, 2), v: null }; const e = B.energy(dd, core, measures); return { x: B.fmtDM(d).slice(0, 2), v: e.incomplete.length ? null : e.deficit, color: B.deficitColor(e.deficit) }; });
    const comp = def.filter(x => x.v != null);
    const sum7 = comp.slice(-7).reduce((a, b) => a + b.v, 0), sum14 = comp.slice(-14).reduce((a, b) => a + b.v, 0);
    return html`<div class="grid g2">
      <${KneeCard} st=${st}/>
      <div class="card"><h4>Poids et moyenne sur 7 jours</h4><${LineChart} xs=${w.map(m => B.fmtDM(m.date))} band=${[core.goals.targetMin, core.goals.targetMax]} series=${[{ pts: w.map((m, i) => [i, m.weight]), color: "rgba(47,128,255,.55)", label: "Pesées", w: 1.5 }, { pts: avg7.map((v, i) => [i, v]), color: "var(--acc)", label: "Moyenne 7 jours", dots: false, w: 3 }]}/><p class="muted small">Bande verte : poids cible ${B.r1(core.goals.targetMin)}–${B.r1(core.goals.targetMax)} kg.</p></div>
      <div class="card"><h4>Tour de taille</h4><${LineChart} xs=${waist.map(m => B.fmtDM(m.date))} series=${[{ pts: waist.map((m, i) => [i, m.waist]), color: "#00d1ff" }]} yfmt=${v => B.r1(v) + " cm"} empty="Aucun tour de taille saisi : ajoute-le dans Mesures."/></div>
      <div class="card"><h4>Masse grasse estimée</h4><${LineChart} xs=${fatKg.map(m => B.fmtDM(m.date))} series=${[{ pts: fatKg.map((m, i) => [i, m.weight * m.fat / 100]), color: "#ffb347" }]} yfmt=${v => B.r1(v) + " kg"}/><p class="muted small">Poids × % de masse grasse de la balance : tendance seulement.</p></div>
      <div class="card"><div class="row between wrap gap"><h4>Performances</h4><${Select} id="cv-ex" value=${ex} onChange=${setEx} options=${done.map(o => [o[0], o[1] + " (" + o[2] + ")"]).concat(exOpts.filter(o => !o[2]).map(o => [o[0], o[1]]))}/></div>
        <${LineChart} xs=${h.map(x => B.fmtDM(x.date))} series=${[{ pts: h.map((x, i) => [i, B.bestOf(x.sets).v || null]), color: "var(--acc)" }]} yfmt=${v => B.r0(v) + " kg"} empty="Aucune séance enregistrée pour cet exercice."/><p class="muted small">1RM estimé (Epley) de la meilleure série.</p></div>
      <div class="card"><h4>Sommeil — 28 jours</h4><${BarChart} data=${sleep} band=${[core.goals.sleepMin, core.goals.sleepMax]} yfmt=${v => B.r1(v) + " h"}/></div>
      <div class="card"><h4>Déficit calorique estimé — 28 jours</h4><${BarChart} data=${def} zero yfmt=${v => B.r0(v)}/>
        <div class="grid g4 tight"><${Stat} k="Moyenne 7 j" v=${comp.length ? B.r0(sum7 / Math.min(7, comp.length)) : "—"} u=" kcal"/><${Stat} k="Cumul 7 j" v=${comp.length ? B.r0(sum7) : "—"} u=" kcal"/><${Stat} k="Moyenne 14 j" v=${comp.length ? B.r0(sum14 / Math.min(14, comp.length)) : "—"} u=" kcal"/><${Stat} k="Cumul 14 j" v=${comp.length ? B.r0(sum14) : "—"} u=" kcal"/></div>
        <p class="muted small">Seuls les jours complets (repas validés, pas ou montre renseignés) sont comptés : ${comp.length} jour(s) sur les 28. Vert : déficit modéré · orange : déficit important · gris : maintien · bleu : surplus — un surplus ponctuel est normal.</p></div>
    </div>`;
  }

  // Douleur au genou séance après séance (notée pendant les séances guidées)
  function KneeCard({ st }) {
    const { days, core } = st;
    if (!B.kneeCare(core)) return null;
    const ses = [];
    Object.keys(days).sort().forEach(d => (days[d].workouts || []).forEach(w => {
      const all = Object.entries(w.pain || {}).flatMap(([id, l]) => (l || []).map(p => ({ id, v: p.knee }))).filter(p => p.v != null);
      if (all.length) { const mx = all.reduce((m, p) => p.v > m.v ? p : m, all[0]); ses.push({ d, v: mx.v, id: mx.id }); }
    }));
    const last = ses.slice(-3);
    const rising = last.length === 3 && last[0].v < last[1].v && last[1].v < last[2].v;
    const high = ses.length && ses[ses.length - 1].v >= 4;
    const byEx = {}; ses.forEach(s => { (byEx[s.id] = byEx[s.id] || []).push(s.v); });
    return html`<div class="card"><h4>Genou — douleur par séance</h4>
      <${LineChart} xs=${ses.map(s => B.fmtDM(s.d))} series=${[{ pts: ses.map((s, i) => [i, s.v]), color: "#ff5c7a" }]} yfmt=${v => B.r0(v) + "/10"} empty="Note ta douleur au genou pendant les séances (curseur sous les exercices de jambes) pour voir la courbe."/>
      ${rising || high ? html`<${Note} kind="bad">${rising ? "La douleur augmente depuis 3 séances." : "Douleur forte à la dernière séance."} Allège les exercices concernés (amplitude, charge) et parles-en à ton kinésithérapeute si ça continue.<//>`
        : ses.length >= 3 ? html`<p class="muted small">Pas de hausse sur les 3 dernières séances.</p>` : null}
      ${Object.keys(byEx).length ? html`<p class="muted small">Pire moment par exercice : ${Object.entries(byEx).map(([id, v]) => B.EX[id].name + " " + Math.max(...v) + "/10").join(" · ")}</p>` : null}
    </div>`;
  }

  // Bilan de la semaine (lundi → dimanche) + proposition de décharge
  function Week({ st, date }) {
    const { days, core, measures } = st;
    const [off, setOff] = useState(0);
    const d0 = B.parse(date); const mon = B.addDays(date, -((d0.getDay() + 6) % 7) - 7 * off);
    const week = Array.from({ length: 7 }, (_, i) => B.addDays(mon, i)), prev = week.map(d => B.addDays(d, -7));
    const planned = week.filter(d => B.DAY_TYPES[B.dayType(d, core)].kind === "muscu").length;
    const wos = week.flatMap(d => (days[d] && days[d].workouts || []).map(w => Object.assign({ d }, w)));
    const prs = wos.flatMap(w => w.prs || []);
    const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
    const nut = ds => ds.map(d => days[d]).filter(x => x && (x.food || []).some(i => i.validated)).map(x => B.consumed(x));
    const n = nut(week), kcal = avg(n.map(x => x.kcal)), prot = avg(n.map(x => x.p));
    const sl = avg(week.map(d => days[d] && B.sleepDur(days[d].sleep)).filter(v => v != null));
    const wAvg = ds => avg(measures.list.filter(m => ds.includes(m.date) && m.weight != null).map(m => m.weight));
    const w1 = wAvg(week), w0 = wAvg(prev);
    const water = avg(week.map(d => days[d] && days[d].water).filter(v => v));
    const g = core.goals;
    const tips = [];
    if (planned && wos.length < planned) tips.push("Vise tes " + planned + " séances : bloque l'heure dans ton agenda.");
    if (prot != null && g.protein && prot < g.protein * 0.9) tips.push("Protéines sous l'objectif (" + B.r0(prot) + " / " + g.protein + " g) : ajoute une source à la collation.");
    if (sl != null && g.sleepMin && sl / 60 < g.sleepMin) tips.push("Sommeil court en moyenne : couche-toi 30 min plus tôt.");
    if (!tips.length && wos.length) tips.push("Semaine solide : garde le même rythme et essaie +1 répétition sur tes exercices de base.");
    const dl = off === 0 ? B.deloadCheck(days, date) : null;
    const inDeload = core.deload && date >= core.deload.from && date <= core.deload.to;
    const fmtW = v => v == null ? "—" : B.r1(v);
    return html`<div class="grid g2">
      <div class="card"><div class="row between"><button class="ib" onClick=${() => setOff(off + 1)} aria-label="Semaine précédente"><${Icon} n="left"/></button>
        <h4>Semaine du ${B.fmtShort(week[0])} au ${B.fmtShort(week[6])}</h4>
        <button class="ib" disabled=${off === 0} onClick=${() => setOff(Math.max(0, off - 1))} aria-label="Semaine suivante"><${Icon} n="right"/></button></div>
        <div class="grid g4 tight">
          <${Stat} k="Séances" v=${wos.length + (planned ? " / " + planned : "")} u=""/>
          <${Stat} k="Records" v=${prs.length} u=""/>
          <${Stat} k="Kcal / jour" v=${kcal != null ? B.r0(kcal) : "—"} u=""/>
          <${Stat} k="Protéines / jour" v=${prot != null ? B.r0(prot) : "—"} u=${prot != null ? " g" : ""}/>
          <${Stat} k="Sommeil moyen" v=${sl != null ? B.r1(sl / 60) : "—"} u=${sl != null ? " h" : ""}/>
          <${Stat} k="Poids moyen" v=${fmtW(w1)} u=${w1 != null ? " kg" : ""}/>
          <${Stat} k="vs semaine d'avant" v=${w1 != null && w0 != null ? (w1 - w0 > 0 ? "+" : "") + B.r1(w1 - w0) : "—"} u=${w0 != null ? " kg" : ""}/>
          <${Stat} k="Eau / jour" v=${water != null ? B.r0(water) : "—"} u=${water != null ? " ml" : ""}/>
        </div>
        <p class="muted small">Calculé uniquement à partir de ce que tu as noté (${n.length} jour(s) de repas validés, ${measures.list.filter(m => week.includes(m.date) && m.weight != null).length} pesée(s)).</p>
      </div>
      <div class="card"><h4>Records de la semaine</h4>${prs.length ? html`<ul class="bul">${prs.map((p, i) => html`<li key=${i}><b>${p.name}</b> : ${p.w != null && p.w !== "" ? B.r1(p.w) + " kg × " : ""}${p.reps}</li>`)}</ul>` : html`<p class="muted">Aucun record cette semaine.</p>`}</div>
      <div class="card"><h4>Pour la semaine prochaine</h4><ul class="bul">${tips.map(t => html`<li key=${t}>${t}</li>`)}</ul>${!tips.length ? html`<p class="muted">Note tes séances et tes repas pour avoir des conseils.</p>` : null}</div>
      ${inDeload ? html`<div class="card"><h4>Semaine de décharge en cours</h4><p class="muted">Jusqu'au ${B.fmtShort(core.deload.to)} : environ 40 % de séries en moins, garde 3 répétitions en réserve.</p>
        <button class="btn ghost sm" onClick=${() => S.setCore(c => { delete c.deload; })}>Arrêter la décharge</button></div>`
        : dl ? html`<div class="card"><h4>Proposition : semaine de décharge</h4><p class="muted">Je te propose une semaine plus légère parce que ${dl.join(", ")}. Mêmes exercices, environ 40 % de séries en moins, 3 répétitions en réserve. Ça aide les tendons et les articulations à récupérer, et la force repart ensuite.</p>
        <div class="row gap wrap"><button class="btn" onClick=${() => S.setCore(c => { c.deload = { from: date, to: B.addDays(date, 6) }; })}>Je valide : 7 jours légers</button></div>
        <p class="muted small">Rien ne change tant que tu ne valides pas.</p></div>` : null}
    </div>`;
  }

  const FAQ = [
    ["J'ai raté ma séance, je fais quoi ?", "Rien de grave. Si tu as un créneau un autre jour, va sur l'écran Séance de l'accueil et touche « Séance improvisée » : tu peux refaire la séance ratée ou en créer une sur mesure. Sinon, reprends simplement ton programme le jour suivant, sans essayer de tout rattraper."],
    ["Je n'ai que 30 minutes.", "Prends la « Version express » au démarrage de la séance, ou crée une séance improvisée de 30 min : l'appli garde les exercices de base et retire de l'isolation."],
    ["La machine est prise.", "Pendant la séance, sous l'exercice : « Machine prise ? Remplacer cet exo ». Tu as le même nombre de séries sur le même muscle."],
    ["Je mange au resto ou chez quelqu'un.", "Sur l'écran du repas : « J'ai mangé autre chose ». Prends ton plat en photo (analyse dans la version Claude) ou note une estimation à la main. Une estimation vaut mieux que rien, et un repas ne casse pas une semaine."],
    ["J'ai grignoté entre les repas.", "Bouton « + En-cas » en haut de l'accueil : un appui sur la banane, les amandes, le skyr… et c'est compté."],
    ["Je suis fatigué ou j'ai mal dormi.", "Note ta nuit le matin : si la récup est faible, l'appli te le dit. Fais la version express en gardant 3 répétitions en réserve, ou repose-toi. Une séance légère vaut mieux qu'une séance ratée."],
    ["J'ai mal au genou pendant un exercice.", "Note la douleur avec le curseur sous l'exercice. À 4/10 ou plus, ou si elle monte, arrête cet exercice ou remplace-le. Suis la courbe dans Progression › Courbes, et consulte si ça persiste."],
    ["Je ne perds pas de poids.", "Regarde la moyenne sur 7 jours (Progression), pas la pesée du jour : l'eau fait varier le poids de 1 à 2 kg. Si la moyenne ne bouge pas pendant 2 à 3 semaines alors que tes repas sont bien notés, demande au coach (version Claude) ou revois tes objectifs. C'est toi qui les valides."],
    ["Quand me peser ?", "Le matin, après les toilettes, avant de manger, dans les mêmes conditions. 2 à 3 fois par semaine suffisent : la tendance compte, pas un chiffre."],
    ["Comment avoir la dernière version de l'appli ?", "Ferme complètement l'appli et rouvre-la avec du réseau : elle se met à jour toute seule."],
    ["Où sont mes données ?", "Sur ton téléphone, et sur ton compte CORIACE si tu es connecté (ou dans ton espace Claude avec la version Claude). Personne d'autre ne les voit. Fais « Sauvegarder (fichier) » de temps en temps."],
    ["Je veux changer mes objectifs ou mon programme.", "Plus › Paramètres : refais le questionnaire. L'appli te propose de nouveaux objectifs, et rien ne change tant que tu ne les valides pas."]
  ];

  function Photos({ st, date }) {
    const { measures, core } = st;
    const [pose, setPose] = useState("front");
    const [err, setErr] = useState(null);
    const [busy, setBusy] = useState(false);
    const withPh = measures.list.filter(m => m.photos && Object.keys(m.photos).length).sort((a, b) => a.date < b.date ? -1 : 1);
    const dates = withPh.filter(m => m.photos[pose]).map(m => m.date);
    const [A, setA] = useState(null), [Bd, setBd] = useState(null), [cut, setCut] = useState(50);
    const [mode, setMode] = useState("side");
    const a = A || dates[0], b = Bd || dates[dates.length - 1];
    const ref = d => { const m = measures.list.find(x => x.date === d && x.photos && x.photos[pose]); return m ? photoSrc(m.photos[pose]) : null; };
    const POSES = [["front", "Face"], ["side", "Profil"], ["back", "Dos"]];
    const [old, setOld] = useState(null); // { file, date } : photo d'une autre date (avant)
    const upload = async (p, file, onDate) => {
      const date0 = onDate || date;
      setErr(null); setBusy(true);
      try {
        const url = await resize(file);
        let refId;
        if (core.settings.photosCloud) {
          const assets = window.claude && await window.claude.use("assets");
          if (!assets) throw new Error("Stockage de photos dans ton espace Claude indisponible ici.");
          const bin = atob(url.split(",")[1]); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          const r = await assets.upload(new Blob([arr], { type: "image/jpeg" }));
          refId = "asset:" + r.id;
        } else {
          refId = "ph" + B.uid();
          if (!S.savePhoto(refId, url)) throw new Error("Mémoire locale pleine : supprime d'anciennes photos ou active le stockage dans ton espace Claude.");
        }
        S.setMeasures(m => { let x = m.list.find(y => y.date === date0); if (!x) { x = { id: B.uid(), date: date0, photos: {} }; m.list.push(x); } x.photos = Object.assign({}, x.photos, { [p]: refId }); });
        if (date0 >= B.today()) S.setCore(c => { const ev = (c.photoNext && c.photoNext.every) || 28; c.photoNext = { every: ev, last: date0, date: B.addDays(date0, ev) }; });
      } catch (e) { setErr(e.message || String(e)); }
      setBusy(false);
    };
    return html`<div class="grid g2">
      <div class="card"><h4>Photos du ${B.fmtShort(date)}</h4>
        <${Note}>Tes photos restent privées. Par défaut elles sont gardées uniquement sur cet appareil. Elles ne sont envoyées nulle part sans ton accord ; l'app ne les analyse pas et ne déduit rien de ton potentiel.<//>
        <${Check} on=${core.settings.photosCloud} onClick=${() => S.setCore(c => { c.settings.photosCloud = !c.settings.photosCloud; })} label="Synchroniser les nouvelles photos dans mon espace Claude privé" sub="Accord explicite : les photos seront stockées avec cet artefact (visibles par toi et par toute personne à qui tu donnerais un accès d'édition)."/>
        <div class="grid g3 tight">${POSES.map(([p, l]) => { const m = measures.list.find(x => x.date === date); const src = m && m.photos && photoSrc(m.photos[p]); return html`<div key=${p} class="phslot">
          ${src ? html`<img src=${src} alt=${"Photo " + l}/>` : html`<div class="phempty"><${Icon} n="camera" s=${26}/></div>`}
          <label class="btn ghost sm"><input type="file" accept="image/*" hidden onChange=${e => e.target.files[0] && upload(p, e.target.files[0])}/>${src ? "Remplacer" : l}</label>
          ${src ? html`<button class="link" onClick=${() => { const r = m.photos[p]; if (r && !r.startsWith("asset:")) S.delPhoto(r); S.setMeasures(x => { const y = x.list.find(z => z.id === m.id); delete y.photos[p]; }); }}>Supprimer</button>` : null}
        </div>`; })}</div>
        ${busy ? html`<p class="muted">Traitement…</p>` : null}${err ? html`<p class="err">${err}</p>` : null}
      </div>
      ${(() => { const pn = B.photoNext(st); if (!pn) return null; const dd = B.diffDays(B.today(), pn.date);
        const setEv = ev => S.setCore(c => { const last = (c.photoNext && c.photoNext.last) || pn.last; c.photoNext = { every: ev, last, date: B.addDays(last, ev) }; });
        return html`<div class="card ph-next"><h4>Prochaines photos</h4>
          <p class="ph-next-d"><b>${B.fmtLong(pn.date)}</b> · ${dd > 1 ? "dans " + dd + " jours" : dd === 1 ? "demain" : dd === 0 ? "aujourd'hui" : "en retard de " + (-dd) + " jour" + (dd < -1 ? "s" : "")}</p>
          <p class="muted small">Tu auras un rappel sur l'accueil 2 jours avant. Pour bien voir ton évolution, refais les 3 photos dans les mêmes conditions.</p>
          <div class="row between wrap gap"><span class="small">Tous les</span><${Seg} value=${String(pn.every)} onChange=${v => setEv(+v)} options=${[["14", "2 sem."], ["21", "3 sem."], ["28", "4 sem."], ["42", "6 sem."]]}/></div>
          <ul class="bul small"><li>Le matin, à jeun, après les toilettes.</li><li>Même endroit, même lumière (face à une fenêtre), même tenue.</li><li>Téléphone à hauteur de poitrine, à 2 m, bras le long du corps.</li></ul>
        </div>`; })()}
      <div class="card"><div class="row between wrap gap"><h4>Avant / après</h4><${Seg} value=${pose} onChange=${p => { setPose(p); setA(null); setBd(null); }} options=${POSES}/></div>
        ${(() => { const l = POSES.find(x => x[0] === pose)[1];
          const pickOld = f => { if (!f) return; const d = B.ymd ? B.ymd(new Date(f.lastModified)) : new Date(f.lastModified - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10); setOld({ file: f, date: d < date ? d : B.addDays(date, -1) }); };
          return old ? html`<div class="ph-old"><p class="small">Photo « ${l} » : choisis la date où elle a été prise.</p>
              <label class="field"><span>Date de la photo</span><input class="inp" type="date" max=${B.addDays(date, -1)} value=${old.date} onChange=${e => e.target.value && setOld(Object.assign({}, old, { date: e.target.value }))}/></label>
              <div class="row gap"><button class="btn" onClick=${async () => { const o = old; setOld(null); await upload(pose, o.file, o.date); setA(o.date); }}>Ajouter</button><button class="btn ghost" onClick=${() => setOld(null)}>Annuler</button></div></div>`
            : html`<label class="btn ghost sm ph-add"><input type="file" accept="image/*" hidden onChange=${e => { pickOld(e.target.files[0]); e.target.value = ""; }}/>+ Ajouter une ancienne photo « ${l} »</label>`; })()}
        ${dates.length < 2 ? html`<${Empty}>Ajoute une photo « ${POSES.find(x => x[0] === pose)[1]} » d'une autre date (bouton ci-dessus) pour voir ton avant / après.<//>` : html`
          <div class="grid g2 tight"><${Select} id="ph-a" label="Avant" value=${a} onChange=${setA} options=${dates.map(d => [d, B.fmtShort(d)])}/><${Select} id="ph-b" label="Après" value=${b} onChange=${setBd} options=${dates.map(d => [d, B.fmtShort(d)])}/></div>
          <div class="row between wrap gap"><small class="muted">${B.fmtShort(a)} → ${B.fmtShort(b)} · ${Math.abs(B.diffDays(a, b))} jours d'écart</small><${Seg} value=${mode} onChange=${setMode} options=${[["slide", "Curseur"], ["side", "Côte à côte"]]}/></div>
          ${mode === "side" ? html`<div class="cmp-side"><figure><img src=${ref(a)} alt="Avant"/><figcaption>Avant · ${B.fmtShort(a)}</figcaption></figure><figure><img src=${ref(b)} alt="Après"/><figcaption>Après · ${B.fmtShort(b)}</figcaption></figure></div>`
          : html`<div class="cmp"><img src=${ref(a)} alt="Avant"/><div class="cmp-b" style=${{ clipPath: `inset(0 0 0 ${cut}%)` }}><img src=${ref(b)} alt="Après"/></div><i style=${{ left: cut + "%" }}></i></div>
          <input type="range" min="0" max="100" value=${cut} onInput=${e => setCut(+e.target.value)} aria-label="Curseur avant/après" class="range"/>`}
          ${(() => { const wA = (measures.list.filter(m => m.date <= a && m.weight != null).sort((x, y) => x.date < y.date ? 1 : -1)[0] || {}).weight, wB = (measures.list.filter(m => m.date <= b && m.weight != null).sort((x, y) => x.date < y.date ? 1 : -1)[0] || {}).weight;
            const tA = (measures.list.filter(m => m.date <= a && m.waist != null).sort((x, y) => x.date < y.date ? 1 : -1)[0] || {}).waist, tB = (measures.list.filter(m => m.date <= b && m.waist != null).sort((x, y) => x.date < y.date ? 1 : -1)[0] || {}).waist;
            const f = (x, y, u) => x != null && y != null ? B.r1(x) + " → " + B.r1(y) + " " + u + " (" + (y - x > 0 ? "+" : "") + B.r1(y - x) + ")" : null;
            const l = [f(wA, wB, "kg") && "Poids : " + f(wA, wB, "kg"), f(tA, tB, "cm") && "Tour de taille : " + f(tA, tB, "cm")].filter(Boolean);
            return l.length ? html`<p class="small ph-delta">${l.join(" · ")}</p>` : null; })()}`}
      </div></div>`;
  }

  // ---------- Bilans tous les 14 jours ----------
  const analyze = (st, n) => {
    const { core, days, measures } = st;
    const start = B.addDays(B.START, (n - 1) * 14), end = B.addDays(start, 13), today = B.today();
    const ds = Array.from({ length: 14 }, (_, i) => B.addDays(start, i));
    const elapsed = ds.filter(d => d <= today);
    const msIn = (a, b) => measures.list.filter(m => m.date >= a && m.date <= b);
    const avgW = l => { const x = l.filter(m => m.weight != null); return x.length ? x.reduce((a, b) => a + b.weight, 0) / x.length : null; };
    const prev = msIn(B.addDays(start, -7), B.addDays(start, -1)).concat(n === 1 ? measures.list.filter(m => m.date < B.START && m.date >= B.addDays(B.START, -10)) : []);
    const w1 = avgW(prev.length ? prev : msIn(start, B.addDays(start, 6))), w2 = avgW(msIn(B.addDays(start, 7), end));
    const span = prev.length ? 2 : 1;
    const rate = w1 != null && w2 != null ? (w2 - w1) / span : null; // kg/semaine (négatif = perte)
    const wsIn = msIn(B.addDays(start, -7), end).filter(m => m.waist != null).sort((a, b) => a.date < b.date ? -1 : 1);
    const waistD = wsIn.length >= 2 ? wsIn[wsIn.length - 1].waist - wsIn[0].waist : null;
    const logged = elapsed.filter(d => days[d] && days[d].food.some(x => x.validated));
    const kc = logged.map(d => B.consumed(days[d]));
    const avgK = kc.length ? kc.reduce((a, b) => a + b.kcal, 0) / kc.length : null;
    const avgP = kc.length ? kc.reduce((a, b) => a + b.p, 0) / kc.length : null;
    const adh = kc.length ? kc.filter(x => Math.abs(x.kcal - core.goals.kcal) <= core.goals.kcal * 0.1).length / kc.length : null;
    const defs = elapsed.map(d => days[d] ? B.energy(days[d], core, measures) : null).filter(e => e && !e.incomplete.length);
    const avgDef = defs.length ? defs.reduce((a, b) => a + b.deficit, 0) / defs.length : null;
    let up = 0, down = 0;
    B.EXERCISES.forEach(e => {
      const h = B.history(days, e.id);
      const cur = h.filter(x => x.date >= start && x.date <= end).reduce((m, x) => Math.max(m, B.bestOf(x.sets).v), 0);
      const pv = h.filter(x => x.date < start).reduce((m, x) => Math.max(m, B.bestOf(x.sets).v), 0);
      if (cur && pv) { if (cur > pv * 1.01) up++; else if (cur < pv * 0.97) down++; }
    });
    const foot = elapsed.filter(d => days[d] && days[d].football);
    const footFat = foot.map(d => B.num(days[d].football.fatigue)).filter(v => v != null);
    const sl = elapsed.map(d => days[d] && B.sleepDur(days[d].sleep)).filter(v => v != null);
    const fat = elapsed.map(d => days[d] && days[d].sleep && B.num(days[d].sleep.fatigue)).filter(v => v != null);
    const muscuPlanned = elapsed.filter(d => B.DAY_TYPES[B.dayType(d, core)].kind === "muscu").length;
    const muscuDone = elapsed.filter(d => days[d] && (days[d].workouts || []).length).length;
    const avg = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null;
    const r = { n, start, end, done: today > end, elapsed: elapsed.length, rate, waistD, logged: logged.length, avgK, avgP, adh, avgDef, defDays: defs.length, up, down, foot: foot.length, footFat: avg(footFat), sleep: avg(sl), fatigue: avg(fat), muscuPlanned, muscuDone, w1, w2 };
    // Règles
    const reliable = logged.length >= 10 && rate != null;
    const loss = rate != null ? -rate : null;
    let rec, action = null;
    if (!elapsed.length) rec = "Période pas encore commencée.";
    else if (rate == null) rec = "Pas assez de pesées pour mesurer l'évolution : pèse-toi au moins 2 à 3 fois par semaine dans les mêmes conditions.";
    else if ((loss > 0.5) || (r.fatigue != null && r.fatigue >= 7) || (down > up && down >= 2)) {
      rec = (loss > 0.5 ? "Perte plus rapide que prévu (" + B.r1(loss) + " kg/sem.)" : r.fatigue >= 7 ? "Fatigue élevée" : "Performances en baisse") + " : je propose d'augmenter légèrement les apports (+100 à +150 kcal, surtout en glucides) ou de réduire la charge d'entraînement (version express).";
      action = { kcal: +125, g: +31, label: "+125 kcal (+31 g de glucides)" };
    } else if (loss >= 0.17 && loss <= 0.5) rec = "Progression satisfaisante (" + B.r1(loss) + " kg/sem., objectif 0,17–0,33) : conserve le programme.";
    else if (waistD != null && waistD <= -0.5) rec = "Poids stable mais tour de taille en baisse (" + B.r1(waistD) + " cm) : recomposition probable, on ne réduit pas les calories.";
    else if (reliable) { rec = "Aucune évolution malgré un suivi fiable : je propose un ajustement modéré de −125 kcal (−31 g de glucides)."; action = { kcal: -125, g: -31, label: "−125 kcal (−31 g de glucides)" }; }
    else rec = "Évolution faible mais suivi incomplet (" + logged.length + " jours de repas validés sur " + elapsed.length + ") : améliore le suivi avant de modifier les apports.";
    r.rec = rec; r.action = action; r.reliable = reliable;
    return r;
  };

  function Reviews({ st }) {
    const { core } = st;
    const cur = B.clamp(Math.ceil(B.progDay(B.today()) / 14), 1, 6);
    const [n, setN] = useState(cur);
    const [conf, setConf] = useState(null);
    const r = analyze(st, n);
    const saved = core.reviews[n];
    const yes = v => v == null ? "—" : v;
    return html`<div>
      <${Seg} value=${n} onChange=${setN} options=${[1, 2, 3, 4, 5, 6].map(i => [i, "Bilan " + i])}/>
      <div class="card"><div class="row between wrap gap"><div><h4>Bilan ${n} · ${B.fmtShort(r.start)} → ${B.fmtShort(r.end)}</h4><p class="muted small">${r.done ? "Période terminée" : r.elapsed ? "En cours : " + r.elapsed + " jour(s) écoulé(s) sur 14 — analyse provisoire" : "À venir"}</p></div>
        ${saved ? html`<span class="pill acc">${saved.decision}</span>` : null}</div>
        <div class="grid g4 tight">
          <${Stat} k="Évolution du poids" v=${r.rate != null ? (r.rate > 0 ? "+" : "") + B.r1(r.rate) : "—"} u=" kg/sem." sub="objectif −0,17 à −0,33"/>
          <${Stat} k="Tour de taille" v=${r.waistD != null ? (r.waistD > 0 ? "+" : "") + B.r1(r.waistD) : "—"} u=" cm"/>
          <${Stat} k="Calories moyennes" v=${r.avgK != null ? B.r0(r.avgK) : "—"} u=" kcal" sub=${r.adh != null ? Math.round(r.adh * 100) + " % des jours à ±10 % de l'objectif" : ""}/>
          <${Stat} k="Protéines moyennes" v=${r.avgP != null ? B.r0(r.avgP) : "—"} u=${" / " + core.goals.p + " g"}/>
          <${Stat} k="Déficit estimé moyen" v=${r.avgDef != null ? B.r0(r.avgDef) : "—"} u=" kcal" sub=${r.defDays + " jour(s) complets"}/>
          <${Stat} k="Performances muscu" v=${r.up + " ↑ · " + r.down + " ↓"} sub="exercices en progrès / en baisse"/>
          <${Stat} k="Football" v=${r.foot} u=" séance(s)" sub=${r.footFat != null ? "fatigue moy. " + B.r1(r.footFat) + "/10" : ""}/>
          <${Stat} k="Sommeil moyen" v=${r.sleep != null ? B.hm(r.sleep) : "—"} sub=${r.fatigue != null ? "fatigue au réveil " + B.r1(r.fatigue) + "/10" : ""}/>
          <${Stat} k="Régularité" v=${r.muscuDone + " / " + r.muscuPlanned} sub="séances de musculation réalisées"/>
          <${Stat} k="Suivi alimentaire" v=${r.logged + " / " + r.elapsed} sub="jours avec repas validés"/>
        </div>
        <div class=${"note " + (r.action ? "warn" : "info")}><${Icon} n="info" s=${16}/><div><b>Recommandation</b><br/>${r.rec}</div></div>
        ${r.elapsed ? html`<div class="row gap wrap end">
          <button class="btn ghost" onClick=${() => S.setCore(c => { c.reviews[n] = { decision: "Programme conservé", ts: Date.now() }; })}>Conserver le programme</button>
          ${r.action ? html`<button class="btn" onClick=${() => setConf(r.action)}>Appliquer ${r.action.label}</button>` : null}
        </div>` : null}
        <p class="muted small">Aucun objectif n'est modifié sans ta validation. Un déficit estimé ne correspond pas à une quantité certaine de graisse perdue, et la perte localisée (ventre, hanches) ne peut pas être garantie.</p>
      </div>
      ${core.goalsHistory.length ? html`<div class="card"><h4>Ajustements validés</h4><ul class="list">${core.goalsHistory.map((h, i) => html`<li key=${i}><span>${new Date(h.ts).toLocaleDateString("fr-FR")} · bilan ${h.n}</span><b>${h.from} → ${h.to} kcal</b></li>`)}</ul></div>` : null}
      ${conf ? html`<${Confirm} title="Valider l'ajustement" text=${"Nouveaux objectifs : " + (core.goals.kcal + conf.kcal) + " kcal et " + (core.goals.g + conf.g) + " g de glucides (protéines et lipides inchangés). Tu pourras revenir en arrière dans Paramètres."} onOk=${() => S.setCore(c => { c.goalsHistory.push({ ts: Date.now(), n, from: c.goals.kcal, to: c.goals.kcal + conf.kcal }); c.goals.kcal += conf.kcal; c.goals.g += conf.g; c.reviews[n] = { decision: "Ajustement " + conf.label, ts: Date.now() }; })} onClose=${() => setConf(null)}/>` : null}
    </div>`;
  }

  // ---------- Paramètres & données ----------

  // Mon poids visé : aperçu de la date d'arrivée, choix du rythme, puis validation (rien ne change sans « Valider »)
  function TargetWeight({ st }) {
    const { core, measures, days } = st;
    const g = core.goals, p = core.profile || {};
    const w = B.weightAt(measures, B.today());
    const cur = Math.round((g.targetMin + g.targetMax) / 2 * 2) / 2;
    const [t, setT] = useState(cur);
    const [pace, setPace] = useState("keep");
    const [ask, setAsk] = useState(false);
    const [done, setDone] = useState(null);
    const fr = n => Math.round(n || 0).toLocaleString("fr-FR"), f1 = n => String(Math.round(n * 10) / 10).replace(".", ",");
    // Dépense moyenne estimée sur 14 jours (même calcul que l'appli)
    // Dépense estimée : même calcul que le questionnaire (sinon : métabolisme × facteur d'activité des réglages)
    const maint = (() => { try { if (p.answers && window.BPPlan) { const n = window.BPPlan.nutrition(Object.assign({}, p.answers, { weight: w })); if (n && n._why && n._why.tdee) return n._why.tdee; } } catch (er) { }
      const st2 = core.settings || {}; return B.bmr(w, core) * (st2.energyMethod === "factor" ? (+st2.pal || 1.55) : (+st2.baseFactor || 1.25) + 0.25); })();
    const h = (+p.height || 175) / 100, minW = Math.ceil(18.5 * h * h * 2) / 2;
    const floor = Math.max(p.sex === "F" ? 1400 : 1600, Math.round(B.bmr(w, core)));
    const kcalFor = k => k === "keep" ? g.kcal : Math.round(Math.max(floor, Math.min(maint - 100, g.kcal + (k === "fast" ? -150 : 150))) / 5) * 5;
    const kcal = kcalFor(pace);
    const kgWk = Math.max(0, (maint - kcal) * 7 / 7700) * 0.85;
    const gap = Math.round((w - t) * 10) / 10;
    const weeks = gap > 0 && kgWk > 0.05 ? Math.ceil(gap / kgWk) : null;
    const end = weeks ? B.addDays(B.today(), weeks * 7) : null;
    const tooFast = gap > 0 && kgWk > w * 0.01;
    const blocked = t < minW ? "En dessous de " + f1(minW) + " kg, tu passerais sous un poids de forme minimal (IMC 18,5) : je ne peux pas te le proposer." : gap <= 0 ? "Ce poids est au-dessus ou égal à ton poids actuel (" + f1(w) + " kg). Pour prendre du poids, refais le questionnaire avec l'objectif « Prendre du muscle »." : !weeks ? "Avec tes calories actuelles, tu es à peu près à l'équilibre : choisis « Un peu plus vite » pour avancer." : null;
    const apply = () => {
      const today = B.today(), dk = kcal - g.kcal;
      S.setCore(c => {
        const ng = Object.assign({}, c.goals, { targetMin: Math.round((t - 0.5) * 10) / 10, targetMax: Math.round((t + 0.5) * 10) / 10 });
        if (dk) { ng.kcal = kcal; ng.g = Math.max(50, Math.round(c.goals.g + dk / 4)); }
        c.goals = ng;
        const wkTotal = Math.max(4, Math.min(52, Math.ceil((B.parse(end) - B.parse(B.start())) / (7 * 864e5))));
        if (c.plan) c.plan.weeks = wkTotal; else c.planWeeks = wkTotal;
        c.goalsHistory = (c.goalsHistory || []).concat([{ date: today, goals: Object.assign({}, ng), note: "Poids visé " + f1(t) + " kg validé dans Paramètres" + (dk ? " (" + (dk > 0 ? "+" : "") + dk + " kcal/jour)" : "") }]);
      });
      setAsk(false); setDone("C'est validé : objectif " + f1(t) + " kg, arrivée prévue vers le " + B.fmtLong(end) + (dk ? ", " + fr(kcal) + " kcal par jour" : "") + ". Ton programme et ta durée sont ajustés.");
    };
    return html`<${Fold} t="Mon poids visé">
      <p class="muted small">Aujourd'hui : <b>${f1(w)} kg</b> · objectif actuel ${f1(g.targetMin)}–${f1(g.targetMax)} kg · ${fr(g.kcal)} kcal par jour.</p>
      <${NumField} id="tw-t" label="Poids que je veux atteindre" unit="kg" value=${t} min=${40} max=${200} onChange=${v => { if (v) { setT(v); setDone(null); } }}/>
      <${Seg} value=${pace} onChange=${v => { setPace(v); setDone(null); }} options=${[["soft", "Plus doux"], ["keep", "Mon rythme"], ["fast", "Un peu plus vite"]]}/>
      ${blocked ? html`<p class="muted">${blocked}</p>` : html`<div class="card inset tw-prev">
        <p><b>${f1(gap)} kg</b> à perdre · environ <b>${f1(kgWk)} kg par semaine</b> avec <b>${fr(kcal)} kcal</b> par jour${kcal !== g.kcal ? html` <small class="muted">(${kcal > g.kcal ? "+" : ""}${kcal - g.kcal} kcal)</small>` : null}.</p>
        <p>Arrivée prévue vers le <b>${B.fmtLong(end)}</b> (${weeks} semaine${weeks > 1 ? "s" : ""}).</p>
        ${tooFast ? html`<p class="muted small">C'est rapide : au-delà de 1 % du poids par semaine, on perd plus facilement du muscle. « Mon rythme » est plus sûr.</p>` : html`<p class="muted small">C'est une estimation : le poids bouge chaque jour avec l'eau et le sel. On regarde la moyenne de la semaine.</p>`}
        <button class="btn wide" onClick=${() => setAsk(true)}>Valider et ajuster mon programme</button></div>`}
      ${done ? html`<${Note} kind="ok">${done}<//>` : null}
      ${ask ? html`<${Confirm} title="Ajuster mon programme ?" text=${"Nouvel objectif : " + f1(t) + " kg vers le " + B.fmtLong(end) + ". " + (kcal !== g.kcal ? "Calories : " + fr(g.kcal) + " → " + fr(kcal) + " kcal par jour (les glucides s'ajustent, protéines et lipides ne bougent pas). " : "Tes calories ne changent pas. ") + "Ton programme se termine maintenant vers le " + B.fmtLong(end) + ". Ton historique est conservé."} ok="Valider" onOk=${apply} onClose=${() => setAsk(false)}/>` : null}
    <//>`;
  }

  function Settings({ st, status }) {
    const { core } = st;
    const g = core.goals, s = core.settings, p = core.profile;
    const setG = (k, v) => v != null && S.setCore(c => { c.goals[k] = v; });
    const setS = (k, v) => S.setCore(c => { c.settings[k] = v; });
    const [msg, setMsg] = useState(null);
    const [txt, setTxt] = useState(null);
    const [confirm, setConfirm] = useState(null);
    const [imp, setImp] = useState("");
    const w = B.weightAt(st.measures, B.today());
    const bmr = B.bmr(w, core);
    const download = async (filename, data, mime) => {
      try {
        const dl = window.claude && await window.claude.use("downloads");
        if (dl) { await dl.save({ filename, data: new Blob([data], { type: mime }) }); setMsg("Fichier « " + filename + " » proposé au téléchargement."); return; }
      } catch (e) { setMsg("Téléchargement refusé ou indisponible : copie le contenu ci-dessous."); setTxt({ filename, data }); return; }
      try { const u = URL.createObjectURL(new Blob([data], { type: mime })); const a = document.createElement("a"); a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); setMsg("Fichier « " + filename + " » téléchargé."); return; } catch (e) { }
      setTxt({ filename, data });
    };
    const csv = () => {
      const esc = v => v == null ? "" : /[";\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v).replace(".", ",");
      const m = [["date", "poids_kg", "masse_grasse_pct", "masse_musculaire_kg", "eau_pct", "taille_cm", "poitrine_cm", "bras_cm", "cuisse_cm", "hanches_cm", "note"]].concat(st.measures.list.slice().sort((a, b) => a.date < b.date ? -1 : 1).map(x => [x.date, x.weight, x.fat, x.muscle, x.water, x.waist, x.chest, x.arm, x.thigh, x.hips, x.note]));
      const sRows = [["date", "seance", "duree_min", "exercice", "serie", "charge_kg", "repetitions", "rir"]];
      Object.keys(st.days).sort().forEach(d => (st.days[d].workouts || []).forEach(wo => Object.keys(wo.ex || {}).forEach(id => (wo.ex[id] || []).filter(x => x.done).forEach((x, i) => sRows.push([d, B.DAY_TYPES[wo.type].label, wo.durationMin, B.EX[id] ? B.EX[id].name : id, i + 1, x.w, x.reps, x.rir])))));
      return { m: m.map(r => r.map(esc).join(";")).join("\n"), s: sRows.map(r => r.map(esc).join(";")).join("\n") };
    };
    const cloudTxt = { pending: "connexion…", on: "active", cache: "copie en cache (non confirmée)", off: "indisponible dans cette vue", error: "erreur : " + status.error }[status.cloud];
    return html`<div class="screen">
      <h2 class="np-h">Paramètres</h2>
      <${Fold} t="Mon style"><p class="muted small">Choisis ton style : toute l'appli change tout de suite.</p><${StylePick} st=${st}/><//>
      <${Fold} t="Mes horaires"><p class="muted small">Servent à placer ta journée sur l'accueil.</p>
        ${(() => { const any = B.schedFor(core, (B.myDayTypes(core).types.find(t => B.DAY_TYPES[t].kind === "muscu")) || "push"); const setAll = (k, v) => S.setCore(c => { c.schedule = Object.assign({}, c.schedule || {}); const all = Object.keys(c.schedule).concat(B.myDayTypes(c).types).concat(Object.values(c.weekSet || {})).filter((t, i, a) => B.DAY_TYPES[t] && a.indexOf(t) === i); all.forEach(t => { if (k !== "training" || (B.DAY_TYPES[t] && B.DAY_TYPES[t].kind === "muscu")) c.schedule[t] = Object.assign({}, c.schedule[t], { [k]: v }); }); });
          const tr = any;
          return html`<div class="picks"><${window.UI.TimeWheel} id="set-wake" label="Lever" value=${any.wake || ""} onChange=${v => setAll("wake", v)}/><${window.UI.TimeWheel} id="set-bed" label="Coucher" dflt="23:00" value=${any.bed || ""} onChange=${v => setAll("bed", v)}/><${window.UI.TimeWheel} id="set-tr" label="Séance" value=${tr.training || ""} onChange=${v => setAll("training", v)}/></div>`; })()}<//>
      <${Fold} t="Ce que je n'aime pas"><p class="muted small">Touche les fruits et légumes que tu ne manges pas. Tes menus et ta liste de courses les remplacent par un autre de la même famille.</p>
        <${window.UI.FoodDislikes} value=${core.profile.dislikedFoods} onChange=${v => S.setCore(c => { c.profile = Object.assign({}, c.profile, { dislikedFoods: v }); })}/><//>
      <${Fold} t="Ma semaine">
          ${(() => { const base = d => (core.plan && core.plan.week ? core.plan.week[d] : null) || B.TYPE_BY_WD[d];
            const ws = core.weekSet || {}, cur = d => ws[d] || base(d);
            const types = []; [1, 2, 3, 4, 5, 6, 0].forEach(d => { const t = base(d); if (t && !types.includes(t)) types.push(t); });
            const kind = types.map(t => B.DAY_TYPES[t] && B.DAY_TYPES[t].kind);
            if (!kind.includes("foot") && (B.isLegacy(core) || (core.profile.answers && core.profile.answers.sport))) types.push(B.isLegacy(core) ? "foot" : "sport");
            if (!kind.includes("rest")) types.push(B.isLegacy(core) ? "repos" : "rest");
            const opts = types.filter(t => B.DAY_TYPES[t]).map(t => [t, B.DAY_TYPES[t].label]);
            const set = (d, t) => S.setCore(c => { const w = Object.assign({}, c.weekSet || {}); if (t === base(d)) delete w[d]; else w[d] = t; c.weekSet = w; });
            return html`<div class="wk-set"><p class="muted small">Touche un jour pour changer ce que tu y fais (foot, séance, repos…). Tes menus et tes rappels suivent.</p>
              <div class="picks">${[1, 2, 3, 4, 5, 6, 0].map(d => html`<${window.UI.WheelPick} key=${d} label=${B.WD[d].charAt(0).toUpperCase() + B.WD[d].slice(1)} value=${cur(d)} opts=${opts} onPick=${t => set(d, t)}/>`)}</div>
              ${Object.keys(ws).length ? html`<button class="link small" onClick=${() => S.setCore(c => { delete c.weekSet; })}>Remettre ma semaine d'origine</button>` : null}</div>`; })()}
        <//>
      <${Fold} t="Mes compléments"><${Supplements} st=${st} date=${B.today()} embedded=${true}/><//>
      <${Fold} t="Séance"><${Check} on=${!!s.rir} onClick=${() => setS("rir", !s.rir)} label="Noter le RIR à chaque série" sub="Répétitions gardées en réserve. Pour les confirmés ; sinon l'appli s'en passe."/>
          <${Check} on=${s.beep} onClick=${() => setS("beep", !s.beep)} label="Signal sonore à la fin du repos"/><//>
      <div class="grid g2">
        ${window.SBAuth && window.SBAuth.enabled && window.SBAuth.uid() ? html`<${Fold} t="Mon compte"><p class="muted small">Connecté avec <b>${window.SBAuth.email()}</b>. Tes données sont enregistrées sur ton compte : reconnecte-toi sur n'importe quel téléphone pour les retrouver.</p>
        <button class="btn ghost" onClick=${() => window.SCAuth.logout()}>Se déconnecter</button><//>` : null}
      <${Fold} t="Sauvegarde de mes données">
          <ul class="list">
            ${window.claude ? html`<li><span>Espace privé Claude (multi-appareils)</span><b class=${status.cloud === "on" ? "acc" : status.cloud === "error" ? "err" : ""}>${cloudTxt}</b></li>` : null}
            <li><span>Copie sur cet appareil</span><b class=${status.local ? "acc" : "err"}>${status.local ? "active" : "indisponible"}</b></li>
            <li><span>Dernière écriture</span><b>${status.lastCloud ? new Date(status.lastCloud).toLocaleTimeString("fr-FR") + " (cloud)" : status.lastLocal ? new Date(status.lastLocal).toLocaleTimeString("fr-FR") + " (appareil)" : "—"}</b></li>
          </ul>
          ${status.cloud !== "on" && !status.local ? html`<${Note} kind="bad">Aucun stockage persistant n'est disponible : tes saisies seront perdues à la fermeture. Exporte régulièrement en JSON.<//>` : status.cloud !== "on" ? html`<${Note} kind="warn">Tes données sont enregistrées automatiquement sur ce téléphone à chaque modification, nulle part ailleurs.${!(window.matchMedia && matchMedia("(display-mode: standalone)").matches) && !navigator.standalone ? " Ajoute Coriace à ton écran d'accueil (Partager › « Sur l'écran d'accueil ») : ouverte dans Safari, l'appli peut voir ses données effacées si tu ne l'ouvres pas pendant 7 jours." : ""} Touche « Sauvegarder (fichier) » de temps en temps et garde le fichier (Fichiers, iCloud, mail…) : il te permet de tout récupérer si tu changes de téléphone.<//>` : html`<${Note}>Chaque modification est enregistrée automatiquement dans ton espace privé (dossier personnel, invisible des autres personnes) et sur cet appareil.<//>`}
          <div class="row wrap gap">
            <button class="btn" onClick=${async () => { try { const r = await S.backup(); setMsg("Point de restauration créé" + (r.cloud ? (S.backend === "supabase" ? " sur ton compte et" : " dans ton espace Claude et") : "") + " sur cet appareil."); } catch (e) { setMsg("Échec de la sauvegarde : " + (e.code || e.message)); } }}>Sauvegarde manuelle</button>
            <button class="btn ghost" onClick=${async () => { try { const b = await S.lastBackup(); if (!b) { setMsg("Aucun point de restauration trouvé."); return; } setConfirm({ title: "Restaurer la sauvegarde", text: "Restaurer la sauvegarde du " + new Date(b.ts).toLocaleString("fr-FR") + " (" + b.where + ") ? Les données actuelles seront remplacées.", ok: () => S.replaceAll(b.data).then(() => setMsg("Données restaurées.")) }); } catch (e) { setMsg("Lecture impossible : " + (e.code || e.message)); } }}>Restaurer</button>
            <button class="btn ghost" onClick=${() => { download("coriace-" + B.today() + ".json", JSON.stringify(S.full(), null, 1), "application/json"); S.setCore(c => { c.lastBackup = B.today(); }); }}>Sauvegarder (fichier)</button>
            <button class="btn ghost" onClick=${() => download("coriace-mesures-" + B.today() + ".csv", csv().m, "text/csv")}>CSV mesures</button>
            <button class="btn ghost" onClick=${() => download("coriace-seances-" + B.today() + ".csv", csv().s, "text/csv")}>CSV séances</button>
          </div>
          <details class="hist"><summary>Restaurer depuis un fichier de sauvegarde</summary>
            <label class="btn ghost sm"><input type="file" accept="application/json,.json" hidden onChange=${e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => setImp(t)); }}/>Choisir un fichier</label>
            <textarea id="imp-txt" class="ta" rows="4" placeholder="…ou colle le contenu JSON ici" value=${imp} onInput=${e => setImp(e.target.value)}></textarea>
            <button class="btn sm" disabled=${!imp} onClick=${() => { try { const d = JSON.parse(imp); setConfirm({ title: "Importer", text: "Remplacer toutes tes données par celles du fichier ?", ok: () => S.replaceAll(d).then(() => { setMsg("Import réussi."); setImp(""); }) }); } catch (e) { setMsg("JSON invalide : " + e.message); } }}>Importer</button>
          </details>
          <button class="btn danger sm" onClick=${() => setConfirm({ title: "Réinitialiser", text: "Toutes tes saisies (repas, séances, mesures, sommeil, réglages) seront effacées, ici et dans ton espace Claude. Pense à exporter avant.", typed: "EFFACER", danger: true, ok: () => S.resetAll().then(() => setMsg("Données réinitialisées.")) })}>Réinitialiser toutes les données</button>
          ${msg ? html`<p class="chip">${msg}</p>` : null}
          ${txt ? html`<div class="card inset"><div class="row between"><b>${txt.filename}</b><button class="btn sm" onClick=${() => navigator.clipboard.writeText(txt.data).then(() => setMsg("Copié dans le presse-papiers."), () => setMsg("Copie refusée : sélectionne le texte à la main."))}>Copier</button></div><textarea class="ta" rows="6" readonly value=${txt.data}></textarea></div>` : null}
        <//>
        <${Fold} t="Questions fréquentes" cls="faq">
          ${FAQ.map(([q, a]) => html`<details key=${q} class="hist"><summary><b>${q}</b></summary><p class="muted">${a}</p></details>`)}
        <//>
        <${Fold} t="Bien démarrer"><p class="muted small">Le guide en 6 étapes pour utiliser l'app au quotidien.</p>
          <button class="btn" onClick=${() => window.BPTuto && window.BPTuto("guide")}>Guide rapide</button>
          <p class="muted small">Sur iPhone : ouvre le lien dans Safari, puis Partager › « Sur l'écran d'accueil ».</p><//>
        <${Fold} t="Mon programme">
          ${B.isLegacy(core) ? html`<p class="muted small">Programme d'origine (Push / Pull / Legs + football).</p>` : html`<p class="muted small">${[1, 2, 3, 4, 5, 6, 0].map(d => B.WD[d].slice(0, 3) + " " + B.DAY_TYPES[(core.weekSet && core.weekSet[d]) || core.plan.week[d]].label).join(" · ")}</p>`}
          ${!B.isLegacy(core) && core.plan.analysis ? html`<details class="hist"><summary><b>Analyse et étapes de mon programme</b> · ${core.plan.weeks} semaines</summary><${window.SC4.PlanInsight} plan=${core.plan}/></details>` : null}
          <button class="btn ghost" onClick=${() => window.BPRedo && window.BPRedo()}>Refaire le questionnaire</button>
          <p class="muted small">Nouveau poids, nouvel objectif, plus ou moins de séances, autre matériel : le programme et les objectifs sont recalculés, puis tu les valides. Ton historique est conservé.</p>
        <//>
        <${window.BPRem.Reminders} core=${core} download=${download}/>
        ${["prise", "perf", "forme"].includes(core.profile && core.profile.goal) ? null : html`<${TargetWeight} st=${st}/>`}
        <${Fold} t="Objectifs quotidiens">
          <div class="grid g3 tight">
            <${NumField} id="g-k" label="Calories" unit="kcal" value=${g.kcal} min=${1200} max=${5000} onChange=${v => setG("kcal", v)}/>
            <${NumField} id="g-p" label="Protéines" unit="g" value=${g.p} min=${50} max=${350} onChange=${v => setG("p", v)}/>
            <${NumField} id="g-g" label="Glucides" unit="g" value=${g.g} min=${50} max=${700} onChange=${v => setG("g", v)}/>
            <${NumField} id="g-l" label="Lipides" unit="g" value=${g.l} min=${30} max=${200} onChange=${v => setG("l", v)}/>
            <${NumField} id="g-f" label="Fibres" unit="g" value=${g.f} min=${10} max=${80} onChange=${v => setG("f", v)}/>
            <${NumField} id="g-w" label="Eau" unit="ml" value=${g.water} min=${1000} max=${6000} onChange=${v => setG("water", v)}/>
            <${NumField} id="g-s" label="Pas" value=${g.steps} min=${1000} max=${40000} onChange=${v => setG("steps", v)}/>
          </div>
          <p class="muted small">Macros actuelles = ${B.r0(g.p * 4 + g.g * 4 + g.l * 9)} kcal (P×4 + G×4 + L×9) pour un objectif de ${g.kcal} kcal : petite différence d'arrondi acceptée.</p>
          <h4>Profil</h4>
          <div class="grid g3 tight">
            <${NumField} id="p-a" label="Âge" unit="ans" value=${p.age} min=${14} max=${90} onChange=${v => v && S.setCore(c => { c.profile.age = v; })}/>
            <${NumField} id="p-h" label="Taille" unit="cm" value=${p.height} min=${120} max=${230} onChange=${v => v && S.setCore(c => { c.profile.height = v; })}/>
            <${Select} id="p-s" label="Sexe" value=${p.sex} onChange=${v => S.setCore(c => { c.profile.sex = v; })} options=${[["H", "Homme"], ["F", "Femme"]]}/>
          </div>
          <p class="muted small">Poids utilisé : dernière mesure (${B.r1(w)} kg). ${B.isLegacy(core) ? "" : [{ halal: "Halal", sanporc: "Sans porc", vege: "Végétarien", aucun: "" }[p.diet] || "", (p.injuries || []).length ? "À ménager : " + p.injuries.join(", ") : "", p.answers && p.answers.dislikes ? "N'aime pas : " + p.answers.dislikes : ""].filter(Boolean).join(" · ")}</p>
        <//>
      </div>
      ${confirm ? html`<${Confirm} title=${confirm.title} text=${confirm.text} typed=${confirm.typed} danger=${confirm.danger} onOk=${confirm.ok} onClose=${() => setConfirm(null)}/>` : null}
    </div>`;
  }

  window.SC3 = { Sleep, Supplements, Progress, Settings, analyze, Style, SKINS, resize };
})();
