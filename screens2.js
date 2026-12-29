/* Écrans : nutrition & journal, liste de courses, calendrier & planning */
(function () {
  const { useState, useMemo, useEffect, useRef } = React;
  const { html, Icon, Ring, Bar, MacroRow, LineChart, BarChart, NumField, TextField, TimeField, Select, Scale, Seg, Check, Sheet, Confirm, Stat, Empty, Note } = window.UI;
  const B = window.BP, V = window.BPV, S = window.BPStore;
  const P = window.BPPlan;
  const SLOTS = [["pdj", "Petit-déjeuner"], ["dej", "Déjeuner"], ["col", "Collation"], ["din", "Dîner"], ["col2", "Collation du soir"], ["encas", "En-cas"]];
  const SLOTN = Object.fromEntries(SLOTS);
  const KIND_TO_SLOT = { pdj: "pdj", dej: "dej", col: "col", din: "din", col2: "col2", perso: "col" };
  const qtyTxt = (f, g) => {
    let s = B.r0(g) + " g";
    if (f && ["lait"].includes(f.id)) s = B.r0(g) + " ml";
    if (f && f.unit) { const n = g / f.unit[0]; if (n >= 0.5) s += " (≈ " + (Math.round(n * 2) / 2).toLocaleString("fr-FR") + " " + f.unit[1] + (n >= 1.5 && !/s$/.test(f.unit[1]) && !f.unit[1].includes(" ") ? "s" : "") + ")"; }
    return s;
  };
  const stateTxt = (f, g) => f.state === "cru" && f.yield && f.yield !== 1 ? "poids cru · ≈ " + B.r0(g * f.yield) + " g cuit" : f.state === "cru" ? "poids cru" : f.state === "cuit" ? "poids cuit/égoutté" : "poids tel que vendu";
  const M4 = ({ m }) => html`<span class="m4"><b>${B.r0(m.kcal)} kcal</b> · P ${B.r0(m.p)} · G ${B.r0(m.g)} · L ${B.r0(m.l)} · F ${B.r0(m.f)}</span>`;

  // ---------- Fiche recette ----------
  function RecipeSheet({ mid, core, onClose, onLog }) {
    const m = B.getMeal(mid, core); if (!m) return null;
    const tot = B.itemsMacro(m.items, core);
    return html`<${Sheet} title=${m.name} onClose=${onClose} wide>
      <div class="recipe-top"><${V.Plate} items=${m.items} size=${170} seed=${mid.length + m.items.length}/>
        <div><p class="muted small">Illustration générée à partir des ingrédients (pas une photo).</p>
          ${m.prep ? html`<p><${Icon} n="clock" s=${16}/> ${m.prep} min de préparation</p>` : null}
          <${M4} m=${tot}/>
          ${onLog ? html`<button class="btn sm" style=${{ marginTop: 10 }} onClick=${onLog}>Ajouter au journal</button>` : null}</div></div>
      <h5>Ingrédients (1 personne)</h5>
      <table class="tbl"><thead><tr><th>Ingrédient</th><th>Quantité</th><th>État</th><th>kcal</th></tr></thead><tbody>
        ${m.items.map(([id, g], i) => { const f = B.food(id, core); const mm = B.macroOf(f, g); return html`<tr key=${i}><td>${f.name}</td><td>${qtyTxt(f, g)}</td><td>${stateTxt(f, g)}</td><td>${B.r0(mm.kcal)}</td></tr>`; })}
      </tbody></table>
      <div class="grid g5 tight"><${Stat} k="Calories" v=${B.r0(tot.kcal)}/><${Stat} k="Protéines" v=${B.r0(tot.p)} u=" g"/><${Stat} k="Glucides" v=${B.r0(tot.g)} u=" g"/><${Stat} k="Lipides" v=${B.r0(tot.l)} u=" g"/><${Stat} k="Fibres" v=${B.r0(tot.f)} u=" g"/></div>
      ${m.steps && m.steps.length ? html`<h5>Recette</h5><ol class="bul">${m.steps.map((s, i) => html`<li key=${i}>${s}</li>`)}</ol>` : null}
      ${m.alt ? html`<h5>Alternatives possibles</h5><p>${m.alt}</p>` : null}
      <p class="muted small">Macros calculées à partir de valeurs génériques pour 100 g ; remplace-les par tes étiquettes dans Nutrition › Aliments pour un calcul exact. Halal : choisis des viandes certifiées.</p>
    <//>`;
  }

  // ---------- Ajout d'aliment ----------
  function AddFood({ core, date, slot, onClose }) {
    const [q, setQ] = useState(""); const [sel, setSel] = useState(null); const [g, setG] = useState(100); const [val, setVal] = useState(true); const [sl, setSl] = useState(slot || "pdj");
    const foods = B.allFoods(core);
    const recs = Object.entries(core.recipes);
    const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const list = Object.values(foods).filter(f => !q || norm(f.name).includes(norm(q))).sort((a, b) => (core.favorites.includes(b.id) - core.favorites.includes(a.id)) || a.name.localeCompare(b.name));
    const add = () => {
      if (!sel || !(g > 0)) return;
      S.setDay(date, d => {
        if (sel.recipe) { const r = core.recipes[sel.id]; r.items.forEach(([id, gg]) => { const f = B.food(id, core); d.food.push({ id: B.uid(), foodId: id, name: f.name, grams: gg * g / 100, per100: { kcal: f.kcal, p: f.p, g: f.g, l: f.l, f: f.f || 0 }, meal: sl, validated: val, src: r.name }); }); }
        else d.food.push({ id: B.uid(), foodId: sel.id, name: sel.name, grams: g, per100: { kcal: sel.kcal, p: sel.p, g: sel.g, l: sel.l, f: sel.f || 0 }, meal: sl, validated: val });
      });
      onClose();
    };
    return html`<${Sheet} title="Ajouter un aliment" onClose=${onClose}>
      <${TextField} id="af-q" label="Rechercher" value=${q} onChange=${setQ} placeholder="poulet, riz, skyr…"/>
      ${recs.length ? html`<div class="chips row wrap gap">${recs.map(([id, r]) => html`<button key=${id} class=${"pill btnp" + (sel && sel.id === id ? " on" : "")} onClick=${() => { setSel({ id, recipe: true, name: r.name }); setG(100); }}>Recette : ${r.name}</button>`)}</div>` : null}
      <div class="flist">${list.map(f => html`<button key=${f.id} class=${"fitem" + (sel && sel.id === f.id ? " on" : "")} onClick=${() => { setSel(f); if (f.unit) setG(f.unit[0]); }}>
        <span>${core.favorites.includes(f.id) ? html`<${Icon} n="star" s=${14} c="var(--acc)"/> ` : null}${f.name}${core.foods[f.id] ? html` <em>étiquette</em>` : null}</span><small>${f.kcal} kcal · P ${f.p} · G ${f.g} · L ${f.l} /100 g</small></button>`)}</div>
      ${sel ? html`<div class="card inset">
        <b>${sel.name}</b>
        <div class="grid g2 tight">
          <${NumField} id="af-g" label=${sel.recipe ? "Portion de la recette" : "Poids"} unit=${sel.recipe ? "%" : "g"} value=${g} min=${1} max=${3000} onChange=${v => setG(v || 0)}/>
          <${Select} id="af-s" label="Repas" value=${sl} onChange=${setSl} options=${SLOTS}/>
        </div>
        ${!sel.recipe ? html`<${M4} m=${B.macroOf(sel, g || 0)}/>` : null}
        <${Check} on=${val} onClick=${() => setVal(!val)} label="Consommé (compté dans les totaux)" sub="Décoche pour l'enregistrer comme prévu, sans le comptabiliser."/>
        <button class="btn wide" onClick=${add} disabled=${!(g > 0)}>Ajouter</button></div>` : null}
    <//>`;
  }

  // ---------- Édition d'aliment / étiquette ----------
  function FoodEditor({ core, id, onClose }) {
    const base = id ? B.food(id, core) : { name: "", cat: "Épicerie", kcal: null, p: null, g: null, l: null, f: null, state: "prêt" };
    const [f, setF] = useState(Object.assign({}, base));
    const [mode, setMode] = useState("100");
    const [portion, setPortion] = useState(null);
    const set = (k, v) => setF(Object.assign({}, f, { [k]: v }));
    const ok = f.name && [f.kcal, f.p, f.g, f.l].every(v => v != null) && (mode === "100" || portion > 0);
    const save = () => {
      const k = mode === "100" ? 1 : 100 / portion;
      const out = { name: f.name, cat: f.cat, kcal: f.kcal * k, p: f.p * k, g: f.g * k, l: f.l * k, f: (f.f || 0) * k, state: f.state || "prêt", yield: base.yield || 1, unit: base.unit || null, label: true, generic: false };
      S.setCore(c => { c.foods[id || "u" + B.uid()] = out; });
      onClose();
    };
    return html`<${Sheet} title=${id ? "Valeurs de l'étiquette — " + base.name : "Nouvel aliment"} onClose=${onClose}>
      <${TextField} id="fe-n" label="Nom (marque, produit)" value=${f.name} onChange=${v => set("name", v)}/>
      <div class="grid g2 tight">
        <${Select} id="fe-c" label="Rayon" value=${f.cat} onChange=${v => set("cat", v)} options=${B.CATS.map(c => [c, c])}/>
        <${Select} id="fe-st" label="Poids indiqué" value=${f.state} onChange=${v => set("state", v)} options=${[["cru", "Cru"], ["cuit", "Cuit"], ["prêt", "Tel que vendu"], ["poudre", "Poudre"]]}/>
      </div>
      <${Seg} value=${mode} onChange=${setMode} options=${[["100", "Pour 100 g"], ["portion", "Par portion"]]}/>
      ${mode === "portion" ? html`<${NumField} id="fe-pt" label="Poids d'une portion" unit="g" value=${portion} min=${1} max=${2000} onChange=${setPortion}/>` : null}
      <div class="grid g3 tight">
        <${NumField} id="fe-k" label="Énergie" unit="kcal" value=${f.kcal} min=${0} max=${900} onChange=${v => set("kcal", v)}/>
        <${NumField} id="fe-p" label="Protéines" unit="g" value=${f.p} min=${0} max=${100} onChange=${v => set("p", v)}/>
        <${NumField} id="fe-g" label="Glucides" unit="g" value=${f.g} min=${0} max=${100} onChange=${v => set("g", v)}/>
        <${NumField} id="fe-l" label="Lipides" unit="g" value=${f.l} min=${0} max=${100} onChange=${v => set("l", v)}/>
        <${NumField} id="fe-f" label="Fibres" unit="g" value=${f.f} min=${0} max=${100} onChange=${v => set("f", v)}/>
      </div>
      <div class="row end gap">
        ${id && core.foods[id] && B.FOODS[id] ? html`<button class="btn ghost" onClick=${() => { S.setCore(c => { delete c.foods[id]; }); onClose(); }}>Revenir aux valeurs génériques</button>` : null}
        ${id && core.foods[id] && !B.FOODS[id] ? html`<button class="btn ghost" onClick=${() => { S.setCore(c => { delete c.foods[id]; c.favorites = c.favorites.filter(x => x !== id); }); onClose(); }}>Supprimer</button>` : null}
        <button class="btn" disabled=${!ok} onClick=${save}>Enregistrer</button></div>
      <p class="muted small">Les aliments déjà enregistrés dans le journal gardent les valeurs du moment où tu les as ajoutés ; les menus et la liste de courses utilisent les nouvelles valeurs.</p>
    <//>`;
  }

  // ---------- Création de recette ----------
  function RecipeEditor({ core, init, onClose }) {
    const [name, setName] = useState(init ? init.name : "");
    const [items, setItems] = useState(init ? init.items : []);
    const [fid, setFid] = useState("poulet"); const [g, setG] = useState(100);
    const foods = Object.values(B.allFoods(core)).sort((a, b) => a.name.localeCompare(b.name));
    const tot = B.itemsMacro(items, core);
    return html`<${Sheet} title=${init && init.id ? "Modifier la recette" : "Nouvelle recette"} onClose=${onClose}>
      <${TextField} id="re-n" label="Nom de la recette" value=${name} onChange=${setName}/>
      <div class="grid g3 tight">
        <${Select} id="re-f" label="Aliment" value=${fid} onChange=${setFid} options=${foods.map(f => [f.id, f.name])}/>
        <${NumField} id="re-g" label="Poids" unit="g" value=${g} min=${1} max=${3000} onChange=${setG}/>
        <button class="btn" style=${{ alignSelf: "end" }} onClick=${() => g > 0 && setItems(items.concat([[fid, g]]))}><${Icon} n="plus" s=${16}/> Ajouter</button>
      </div>
      ${items.length ? html`<ul class="list">${items.map(([id, gg], i) => html`<li key=${i}><span>${B.food(id, core).name} · ${B.r0(gg)} g</span><button class="ib" aria-label="Retirer" onClick=${() => setItems(items.filter((_, j) => j !== i))}><${Icon} n="trash" s=${16}/></button></li>`)}</ul><${M4} m=${tot}/>` : html`<${Empty}>Ajoute des ingrédients.<//>`}
      <div class="row end gap"><button class="btn" disabled=${!name || !items.length} onClick=${() => { S.setCore(c => { c.recipes[(init && init.id) || "r" + B.uid()] = { name, items }; }); onClose(); }}>Enregistrer la recette</button></div>
    <//>`;
  }

  // ---------- Nutrition ----------
  // Programme nutrition simplifié : les plats de la semaine, leurs ingrédients, la liste de courses
  function NutriPlan({ st, date, setSub, go }) {
    const { core, days } = st;
    const [off, setOff] = useState(0);
    const [open, setOpen] = useState(null);
    const [swap, setSwap] = useState(null);
    const [sheet, setSheet] = useState(null);
    const d = B.addDays(date, off), mi = B.menuIndex(d), menu = core.menuPlan[mi] || [];
    const day = days[d] || B.emptyDay(d);
    const prof = core.profile || {};
    const tot = B.sumM(menu.map(mid => B.mealMacro(mid, core)));
    const ate = slot => (day.food || []).some(x => x.validated && x.meal === slot);
    const eatenOf = slot => (day.food || []).filter(x => x.validated && x.meal === slot);
    const fr = n => Math.round(n || 0).toLocaleString("fr-FR");
    const logMeal = mid => S.setDay(d, dd => { const m = B.getMeal(mid, core), slot = KIND_TO_SLOT[m.kind] || "col";
      m.items.forEach(([id, gg]) => { const f = B.food(id, core); dd.food.push({ id: B.uid(), foodId: id, name: f.name, grams: gg, per100: { kcal: f.kcal, p: f.p, g: f.g, l: f.l, f: f.f || 0 }, meal: slot, validated: true, src: m.name }); }); });
    const alts = (mid) => { const m = B.getMeal(mid, core); const ref = B.mealMacro(mid, core);
      return Object.keys(B.MEALS).filter(id => id !== mid && B.MEALS[id].kind === m.kind && P.mealOk(id, prof)).map(id => ({ id, m: B.getMeal(id, core), mm: B.mealMacro(id, core) }))
        .filter(a => a.m && a.m.items.length).sort((a, b) => Math.abs(a.mm.kcal - ref.kcal) - Math.abs(b.mm.kcal - ref.kcal)).slice(0, 4); };
    const shopN = Object.keys(B.shoppingFor(core, mi < 7 ? 1 : 2)).filter(id => id !== "cafe").length;
    const budget = { b30: "moins de 30 €", b50: "30 à 50 €", b80: "50 à 80 €", b80p: "plus de 80 €" }[prof.budget];
    return html`<div class="screen np">
      <h2 class="np-h">Ton programme nutrition</h2>
      <p class="muted np-sub">${fr(core.goals.kcal)} kcal par jour${prof.diet === "vege" ? " · végétarien" : prof.diet === "halal" ? " · halal" : ""}${budget ? " · budget " + budget : ""}</p>
      <div class="np-days">${Array.from({ length: 7 }, (_, k) => { const x = B.addDays(date, k); return html`<button key=${k} class=${k === off ? "on" : ""} onClick=${() => { setOff(k); setOpen(null); }}>
        <small>${k === 0 ? "Auj." : B.fmtLong(x).split(" ")[0].slice(0, 3)}</small><b>${B.parse(x).getDate()}</b></button>`; })}</div>
      <div class="np-tot"><span><b>${fr(tot.kcal)}</b> kcal</span><span><b>${fr(tot.p)}</b> g protéines</span><span><b>${fr(tot.g)}</b> g glucides</span><span><b>${fr(tot.l)}</b> g lipides</span></div>
      ${menu.map((mid, idx) => { const m = B.getMeal(mid, core); if (!m) return null; const slot = KIND_TO_SLOT[m.kind] || "col"; const isOpen = open === idx;
        const ea = eatenOf(slot), other = ea.length > 0 && !ea.every(x => x.src === m.name), ph = other && (ea.find(x => x.photo) || {}).photo;
        const mm = other ? ea.reduce((a, x) => { const q = B.logMacro(x); a.kcal += q.kcal || 0; a.p += q.p || 0; return a; }, { kcal: 0, p: 0 }) : B.mealMacro(mid, core);
        const shown = other ? ((ea.find(x => x.dish) || {}).dish || ea.map(x => x.name).slice(0, 3).join(", ")) : m.name;
        return html`<div key=${idx + mid} class=${"np-meal" + (isOpen ? " open" : "") + (ate(slot) ? " ok" : "")}>
          <button class="np-top" onClick=${() => { setOpen(isOpen ? null : idx); setSwap(null); }} aria-expanded=${isOpen}>
            <span class="np-img">${ph && window.BPEaten ? html`<${window.BPEaten.PhotoMini} id=${ph}/>` : html`<${V.Plate} items=${other ? [] : m.items} size=${58} seed=${idx + mid.length}/>`}</span>
            <span class="np-t"><small>${SLOTN[slot]}${ate(slot) ? " · mangé ✓" : ""}</small><b>${shown}</b><i>${fr(mm.kcal)} kcal · ${fr(mm.p)} g prot.${other ? " · à la place de « " + m.name + " »" : m.prep ? " · " + m.prep + " min" : ""}</i></span>
            <${Icon} n=${isOpen ? "up" : "down"} s=${18}/></button>
          ${isOpen ? html`<div class="np-body">
            ${other && window.BPEaten ? html`<${window.BPEaten.Eaten} list=${ea}/><p class="muted small">Prévu au menu : ${m.name}</p>` : html`<ul class="td-ing">${m.items.map(([id, gg]) => { const f = B.food(id, core); return html`<li key=${id}><span>${f ? f.name : id}</span><b>${fr(gg)} g</b></li>`; })}</ul>`}
            ${!other && m.steps && m.steps.length ? html`<ol class="np-steps">${m.steps.map((t, k) => html`<li key=${k}>${t}</li>`)}</ol>` : null}
            <div class="np-acts">
              ${off === 0 && !ate(slot) ? html`<button class="btn sm" onClick=${() => logMeal(mid)}><${Icon} n="check" s=${15} w=${3}/> Je l'ai mangé</button>` : null}
              <button class="btn ghost sm" onClick=${() => setSwap(swap === idx ? null : idx)}>🔁 Changer de plat</button></div>
            ${swap === idx ? html`<div class="np-swap">${alts(mid).map(a => html`<button key=${a.id} class="td-alt" onClick=${() => { S.setCore(c => { c.menuPlan = c.menuPlan.map(x => x.slice()); c.menuPlan[mi][idx] = a.id; }); setSwap(null); }}>
              <span><b>${a.m.name}</b><small>${fr(a.mm.kcal)} kcal · ${fr(a.mm.p)} g prot.</small></span><i>Choisir</i></button>`)}
              <p class="muted small">Le plat change pour ce jour du menu (il revient tous les 14 jours).</p></div>` : null}
          </div>` : null}
        </div>`; })}
      <button class="np-shop" onClick=${() => go && go("shopping")}><span>🛒</span><span><b>Ma liste de courses</b><small>${shopN} produits pour la semaine${prof.store && prof.store !== "Autre" ? " · " + prof.store : ""}</small></span><${Icon} n="right" s=${18}/></button>
      <div class="np-links"><button class="s-link" onClick=${() => setSub("journal")}>Journal détaillé</button><button class="s-link" onClick=${() => setSub("foods")}>Aliments</button><button class="s-link" onClick=${() => setSub("recipes")}>Mes recettes</button><button class="s-link" onClick=${() => setSub("menus")}>Menus 14 jours</button></div>
      ${sheet}
    </div>`;
  }

  function Nutrition({ st, date, sub, setSub, go }) {
    if (!sub || sub === "plan") return html`<${NutriPlan} st=${st} date=${date} setSub=${setSub} go=${go}/>`;
    const { core, days } = st;
    const day = days[date] || B.emptyDay(date);
    const [sheet, setSheet] = useState(null);
    const g = core.goals;
    const c = B.consumed(day);
    const planned = B.sumM((day.food || []).filter(i => !i.validated).map(B.logMacro));
    const mi = B.menuIndex(date);
    const menu = core.menuPlan[mi];
    const ev = B.eveningPlan(core, day, date);
    const logMeal = (mid, validated) => S.setDay(date, d => {
      const m = B.mealFor(mid, core, ev); const slot = KIND_TO_SLOT[m.kind] || "col";
      m.items.forEach(([id, gg]) => { const f = B.food(id, core); d.food.push({ id: B.uid(), foodId: id, name: f.name, grams: gg, per100: { kcal: f.kcal, p: f.p, g: f.g, l: f.l, f: f.f || 0 }, meal: slot, validated, src: m.name }); });
    });
    const s = sub || "journal";
    return html`<div class="screen">
      <button class="s-link np-back" onClick=${() => setSub("plan")}>‹ Mon programme nutrition</button>
      <div class="row between wrap"><h2>Nutrition</h2><${Seg} value=${s} onChange=${setSub} options=${[["journal", "Journal"], ["menus", "Menus 14 j"], ["foods", "Aliments"], ["recipes", "Recettes"]]}/></div>
      ${s === "journal" ? html`
        <div class="grid g2">
          <div class="card">
            <h4>${B.fmtLong(date)} — consommé</h4>
            <div class="rings4">
              ${[["Calories", c.kcal, g.kcal, "kcal", "var(--acc)"], ["Protéines", c.p, g.p, "g", "var(--acc)"], ["Glucides", c.g, g.g, "g", "#00d1ff"], ["Lipides", c.l, g.l, "g", "#ffb347"]].map(([l, v, goal, u, col]) => html`<div key=${l} class="r4">
                <${Ring} value=${v} max=${goal} size=${86} stroke=${8} color=${col} over="var(--blue)"><b>${B.r0(v)}</b><small>${u}</small><//><span>${l}</span><small>${goal ? Math.round(v / goal * 100) : 0} % · reste ${B.r0(Math.max(0, goal - v))}</small></div>`)}
            </div>
            <${MacroRow} label="Fibres" v=${c.f} goal=${g.f} color="#c38bff"/>
            ${planned.kcal > 0 ? html`<p class="muted small">Prévu mais pas encore validé : ${B.r0(planned.kcal)} kcal (non comptabilisé).</p>` : null}
          </div>
          <div class="card">
            <h4>Menu prévu · jour ${mi + 1}/14${B.isLegacy(core) ? " (" + B.DAY_TYPES[B.DAYS[mi].t].label + ")" : ""}</h4>
            ${menu.map((mid, i) => { const m = B.mealFor(mid, core, ev); if (!m) return null; const mm = B.mealForMacro(mid, core, ev); const adj = ev[mid]; const slot = KIND_TO_SLOT[m.kind]; const inSlot = (day.food || []).filter(x => x.validated && x.meal === slot); const logged = inSlot.length > 0, same = inSlot.some(x => x.src === m.name); return html`<div key=${i} class="meal">
              <button class="meal-img" onClick=${() => setSheet({ t: "recipe", mid })} aria-label=${"Voir la recette " + m.name}><${V.Plate} items=${m.items} size=${64} seed=${i + mid.length}/></button>
              <div class="grow"><small>${SLOTN[slot]}</small><b>${m.name}</b><${M4} m=${mm}/>${adj && !logged ? html`<small class="adj">${adj.skip ? "À sauter ce soir : calories du jour atteintes" : "Ajusté : " + B.r0(adj.kcal) + " kcal au lieu de " + B.r0(adj.orig)}</small>` : null}</div>
              <div class="meal-a">${logged ? html`<span class="pill acc">${same ? "Ajouté" : "Remplacé"}</span>` : html`<button class="btn sm" onClick=${() => logMeal(mid, true)}>Valider</button><button class="btn ghost sm" onClick=${() => logMeal(mid, false)} title="Ajoute comme prévu pour ajuster les portions">Prévu</button>`}</div>
            </div>`; })}
          </div>
        </div>
        ${SLOTS.map(([k, label]) => { const items = (day.food || []).map((x, i) => [x, i]).filter(([x]) => x.meal === k); const mm = B.sumM(items.filter(([x]) => x.validated).map(([x]) => B.logMacro(x))); return html`<div key=${k} class="card">
          <div class="row between wrap gap"><h4>${label}</h4><span class="muted">${B.r0(mm.kcal)} kcal validées</span></div>
          ${items.length ? items.map(([x, i]) => html`<div key=${x.id} class=${"logrow" + (x.validated ? "" : " planned")}>
            <button class=${"vchk" + (x.validated ? " on" : "")} aria-label=${x.validated ? "Marquer comme non consommé" : "Valider"} onClick=${() => S.setDay(date, d => { d.food[i].validated = !d.food[i].validated; })}>${x.validated ? html`<${Icon} n="check" s=${14} w=${3}/>` : null}</button>
            <div class="grow"><b>${x.name}</b><small>${x.validated ? "" : "prévu · "}${B.r0(B.logMacro(x).kcal)} kcal · P ${B.r1(B.logMacro(x).p)} · G ${B.r1(B.logMacro(x).g)} · L ${B.r1(B.logMacro(x).l)}</small></div>
            <div class="gin"><input inputmode="decimal" aria-label=${"Poids de " + x.name} defaultValue=${Math.round(x.grams * 10) / 10} onChange=${e => { const v = B.num(e.target.value); if (v != null && v >= 0 && v <= 5000) S.setDay(date, d => { d.food[i].grams = v; }); }}/><em>g</em></div>
            <button class="ib" aria-label="Supprimer" onClick=${() => S.setDay(date, d => { d.food.splice(i, 1); })}><${Icon} n="trash" s=${16}/></button>
          </div>`) : html`<p class="muted small">Rien pour l'instant.</p>`}
          <div class="row wrap gap">
            <button class="btn ghost sm" onClick=${() => setSheet({ t: "add", slot: k })}><${Icon} n="plus" s=${14}/> Aliment</button>
            ${items.length ? html`<button class="btn ghost sm" onClick=${() => S.setDay(date, d => { d.food.forEach(x => { if (x.meal === k) x.validated = true; }); })}>Tout valider</button>
              <button class="btn ghost sm" onClick=${() => setSheet({ t: "dup", slot: k })}><${Icon} n="copy" s=${14}/> Dupliquer</button>
              <button class="btn ghost sm" onClick=${() => setSheet({ t: "recipe-new", init: { name: label + " du " + B.fmtShort(date), items: items.map(([x]) => [x.foodId, x.grams]).filter(([id]) => B.food(id, core)) } })}>Enregistrer comme recette</button>` : null}
          </div></div>`; })}
        <div class="card total">
          <h4>Total de la journée (aliments validés)</h4>
          <div class="grid g5 tight"><${Stat} k="Calories" v=${B.r0(c.kcal)} u=${" / " + g.kcal}/><${Stat} k="Protéines" v=${B.r0(c.p)} u=${" / " + g.p + " g"}/><${Stat} k="Glucides" v=${B.r0(c.g)} u=${" / " + g.g + " g"}/><${Stat} k="Lipides" v=${B.r0(c.l)} u=${" / " + g.l + " g"}/><${Stat} k="Fibres" v=${B.r0(c.f)} u=${" / " + g.f + " g"}/></div>
          <p class="muted small">Les 2 500 kcal sont un point de départ, pas un déficit garanti : le bilan des 14 jours dira s'il faut ajuster.</p>
        </div>
        <${window.SC1.WaterCard} day=${day} date=${date} goal=${g.water}/>
      ` : null}
      ${s === "menus" ? html`<${Menus} core=${core} onRecipe=${mid => setSheet({ t: "recipe", mid })}/>` : null}
      ${s === "foods" ? html`<${Foods} core=${core} onEdit=${id => setSheet({ t: "food", id })}/>` : null}
      ${s === "recipes" ? html`<div class="card"><div class="row between"><h4>Mes recettes</h4><button class="btn sm" onClick=${() => setSheet({ t: "recipe-new" })}><${Icon} n="plus" s=${14}/> Nouvelle</button></div>
        ${Object.keys(core.recipes).length ? Object.entries(core.recipes).map(([id, r]) => html`<div key=${id} class="meal">
          <div class="meal-img"><${V.Plate} items=${r.items} size=${60} seed=${id.length}/></div>
          <div class="grow"><b>${r.name}</b><${M4} m=${B.itemsMacro(r.items, core)}/></div>
          <div class="meal-a"><button class=${"ib" + (core.favorites.includes(id) ? " fav" : "")} aria-label="Favori" onClick=${() => S.setCore(c => { c.favorites = c.favorites.includes(id) ? c.favorites.filter(x => x !== id) : c.favorites.concat(id); })}><${Icon} n="star" s=${16}/></button>
            <button class="btn ghost sm" onClick=${() => setSheet({ t: "recipe-new", init: Object.assign({ id }, r) })}>Modifier</button>
            <button class="ib" aria-label="Supprimer" onClick=${() => S.setCore(c => { delete c.recipes[id]; c.menuPlan = c.menuPlan.map(d => d.filter(m => m !== id)); })}><${Icon} n="trash" s=${16}/></button></div></div>`) : html`<${Empty}>Crée une recette ou enregistre un repas du journal comme recette.<//>`}
      </div>` : null}
      ${sheet && sheet.t === "recipe" ? html`<${RecipeSheet} mid=${sheet.mid} core=${core} onClose=${() => setSheet(null)} onLog=${() => { logMeal(sheet.mid, true); setSheet(null); }}/>` : null}
      ${sheet && sheet.t === "add" ? html`<${AddFood} core=${core} date=${date} slot=${sheet.slot} onClose=${() => setSheet(null)}/>` : null}
      ${sheet && sheet.t === "food" ? html`<${FoodEditor} core=${core} id=${sheet.id} onClose=${() => setSheet(null)}/>` : null}
      ${sheet && sheet.t === "recipe-new" ? html`<${RecipeEditor} core=${core} init=${sheet.init} onClose=${() => setSheet(null)}/>` : null}
      ${sheet && sheet.t === "dup" ? html`<${DupSheet} date=${date} slot=${sheet.slot} day=${day} onClose=${() => setSheet(null)}/>` : null}
    </div>`;
  }

  function DupSheet({ date, slot, day, onClose }) {
    const [to, setTo] = useState(B.addDays(date, 1)); const [ts, setTs] = useState(slot);
    return html`<${Sheet} title=${"Dupliquer : " + SLOTN[slot]} onClose=${onClose}>
      <${TextField} id="dup-d" type="date" label="Vers la date" value=${to} onChange=${setTo}/>
      <${Select} id="dup-s" label="Repas" value=${ts} onChange=${setTs} options=${SLOTS}/>
      <p class="muted small">Les aliments sont copiés comme « prévus » : valide-les une fois consommés.</p>
      <button class="btn wide" disabled=${!/^\d{4}-\d{2}-\d{2}$/.test(to)} onClick=${() => { const items = day.food.filter(x => x.meal === slot); S.setDay(to, d => { items.forEach(x => d.food.push(Object.assign({}, x, { id: B.uid(), meal: ts, validated: false }))); }); onClose(); }}>Dupliquer</button>
    <//>`;
  }

  function Menus({ core, onRecipe }) {
    const [d, setD] = useState(0); const [swap, setSwap] = useState(null);
    const menu = core.menuPlan[d];
    const tot = B.sumM(menu.map(mid => B.mealMacro(mid, core)));
    const g = core.goals;
    const kindOf = mid => (B.getMeal(mid, core) || {}).kind;
    return html`<div>
      <div class="daypick">${core.menuPlan.map((_, i) => html`<button key=${i} class=${"dp" + (i === d ? " on" : "")} onClick=${() => setD(i)}><small>J${i + 1}</small><b>${B.WD[(i + 1) % 7].slice(0, 3)}</b><span class=${"tag t-" + B.DAYS[i].t}>${B.DAY_TYPES[B.DAYS[i].t].label.split(" ")[0]}</span></button>`)}</div>
      <div class="card">
        <div class="row between wrap gap"><h4>Jour ${d + 1}${B.isLegacy(core) ? " — " + B.DAY_TYPES[B.DAYS[d].t].long : ""}</h4><button class="btn ghost sm" onClick=${() => S.setCore(c => { c.menuPlan[d] = B.DAYS[d].m.slice(); })}>Menu d'origine</button></div>
        <div class="grid g5 tight">
          ${[["kcal", "Calories", ""], ["p", "Protéines", " g"], ["g", "Glucides", " g"], ["l", "Lipides", " g"], ["f", "Fibres", " g"]].map(([k, l, u]) => html`<div key=${k}><${Stat} k=${l} v=${B.r0(tot[k])} u=${u} sub=${"objectif " + g[k === "kcal" ? "kcal" : k] + u}/><${Bar} value=${tot[k]} max=${g[k === "kcal" ? "kcal" : k]} h=${5}/></div>`)}
        </div>
        ${B.DAYS[d].t === "foot" ? html`<${Note}>Jour de football : collation glucidique digeste 60–90 min avant et repas de récupération après — glucides un peu plus élevés.<//>` : B.DAYS[d].t === "recup" || B.DAYS[d].t === "repos" ? html`<${Note}>Jour de récupération : mêmes protéines, glucides répartis sur les repas.<//>` : null}
      </div>
      <div class="grid g2">${menu.map((mid, i) => { const m = B.getMeal(mid, core); if (!m) return null; const mm = B.mealMacro(mid, core); return html`<div key=${i} class="card mealcard">
        <button class="mc-img" onClick=${() => onRecipe(mid)} aria-label=${"Recette " + m.name}><${V.Plate} items=${m.items} size=${120} seed=${i + d * 7}/></button>
        <div class="grow"><small class="kick">${SLOTN[KIND_TO_SLOT[m.kind]] || "Recette perso"}${m.prep ? " · " + m.prep + " min" : ""}</small><h4>${m.name}</h4><${M4} m=${mm}/>
          <p class="muted small">${m.items.map(([id, gg]) => B.food(id, core).name.split(" (")[0] + " " + B.r0(gg) + " g").join(" · ")}</p>
          <div class="row gap wrap"><button class="btn ghost sm" onClick=${() => onRecipe(mid)}>Recette</button><button class="btn ghost sm" onClick=${() => setSwap({ i, kind: m.kind })}>Changer</button>
            ${m.kind === "col2" || m.kind === "perso" ? html`<button class="btn ghost sm" onClick=${() => S.setCore(c => { c.menuPlan[d].splice(i, 1); })}>Retirer</button>` : null}</div></div></div>`; })}
        ${!menu.some(mid => kindOf(mid) === "col2") ? html`<button class="card choice" onClick=${() => setSwap({ i: menu.length, kind: "col2" })}><b>+ Collation du soir</b><span>Si tu as encore faim ou un gros entraînement</span></button>` : null}
      </div>
      ${swap ? html`<${Sheet} title="Choisir un plat" onClose=${() => setSwap(null)}>
        ${Object.entries(B.MEALS).filter(([, m]) => m.kind === swap.kind).concat(Object.entries(core.recipes).map(([id, r]) => [id, Object.assign({ kind: "perso" }, r)])).map(([id, m]) => html`<button key=${id} class="fitem" onClick=${() => { S.setCore(c => { c.menuPlan[d][swap.i] = id; }); setSwap(null); }}><span>${m.name}</span><small>${B.r0(B.mealMacro(id, core).kcal)} kcal · P ${B.r0(B.mealMacro(id, core).p)} g</small></button>`)}
      <//>` : null}
    </div>`;
  }

  function Foods({ core, onEdit }) {
    const [q, setQ] = useState("");
    const list = Object.values(B.allFoods(core)).filter(f => !q || f.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.cat.localeCompare(b.cat) || a.name.localeCompare(b.name));
    return html`<div class="card">
      <div class="row between wrap gap"><h4>Aliments (valeurs pour 100 g)</h4><button class="btn sm" onClick=${() => onEdit(null)}><${Icon} n="plus" s=${14}/> Depuis une étiquette</button></div>
      <${TextField} id="fd-q" label="Rechercher" value=${q} onChange=${setQ}/>
      <p class="muted small">Valeurs génériques (ordre de grandeur des tables de composition) : touche un aliment pour saisir les valeurs exactes de ton emballage.</p>
      <div class="tblw"><table class="tbl"><thead><tr><th></th><th>Aliment</th><th>kcal</th><th>P</th><th>G</th><th>L</th><th>F</th></tr></thead><tbody>
        ${list.map(f => html`<tr key=${f.id}><td><button class=${"ib" + (core.favorites.includes(f.id) ? " fav" : "")} aria-label="Favori" onClick=${() => S.setCore(c => { c.favorites = c.favorites.includes(f.id) ? c.favorites.filter(x => x !== f.id) : c.favorites.concat(f.id); })}><${Icon} n="star" s=${15}/></button></td>
          <td><button class="link left" onClick=${() => onEdit(f.id)}>${f.name}</button>${core.foods[f.id] ? html` <em class="tagm">étiquette</em>` : null}<br/><small class="muted">${f.cat} · ${f.state}</small></td><td>${B.r0(f.kcal)}</td><td>${B.r1(f.p)}</td><td>${B.r1(f.g)}</td><td>${B.r1(f.l)}</td><td>${B.r1(f.f)}</td></tr>`)}
      </tbody></table></div></div>`;
  }

  // ---------- Ticket de caisse (version Claude) ----------
  function Receipt({ items, onApply }) {
    const [sampler, setSampler] = useState(null), [stt, setStt] = useState("idle"), [res, setRes] = useState(null), [err, setErr] = useState(""), [off, setOff] = useState({});
    const inp = useRef(null);
    const [aiDone, setAiDone] = useState(false);
    useEffect(() => { let live = true; const g = window.SC5 && window.SC5.getSampler; if (g) g().then(s => { if (!live) return; setSampler(() => s); setAiDone(true); }); return () => { live = false; }; }, []);
    if (!sampler) return aiDone && window.claude && window.claude.use ? html`<div class="card"><h4>Scanner mon ticket de caisse</h4><p class="muted small">${window.SC5.AI_WHY()}</p></div>` : null;
    const ids = new Set(items.map(x => x.id));
    const onFile = async ev => {
      const f = ev.target.files && ev.target.files[0]; ev.target.value = ""; if (!f) return;
      setStt("busy"); setErr(""); setRes(null); setOff({});
      try {
        const img = await window.SC5.shrink(f, 1600, 0.85);
        const prompt = "Voici la photo d'un ticket de caisse de supermarché. Lis chaque ligne d'article.\n" +
          "Voici la liste de courses de l'utilisateur (identifiant : produit) :\n" + items.map(x => x.id + " : " + x.f.name).join("\n") +
          "\nRéponds uniquement avec un objet JSON de cette forme : {\"magasin\": \"nom ou vide\", \"total\": 42.5, \"lignes\": [{\"texte\": \"ligne telle qu'écrite\", \"prix\": 1.99, \"id\": \"identifiant de la liste ou null\"}]}\n" +
          "Règles : recopie les prix exactement comme sur le ticket (en euros, nombre), n'invente aucune ligne ni aucun prix ; mets \"prix\": null si tu ne lis pas le prix. " +
          "Mets un id seulement si l'article correspond clairement à ce produit de la liste (ex. « FILET POULET » → poulet), sinon null. Ignore les lignes de total, TVA, carte de fidélité et moyens de paiement. " +
          "Si la photo n'est pas un ticket de caisse lisible, renvoie \"lignes\": [].";
        const v = await sampler.json(prompt, { images: [img], modelTier: "default" });
        const lignes = (v && Array.isArray(v.lignes) ? v.lignes : []).map(l => ({ texte: String(l.texte || "").slice(0, 60), prix: typeof l.prix === "number" && isFinite(l.prix) ? Math.round(l.prix * 100) / 100 : null, id: ids.has(l.id) ? l.id : null }));
        setRes({ magasin: String(v && v.magasin || ""), total: typeof (v && v.total) === "number" ? v.total : null, lignes }); setStt("res");
      } catch (e) { setErr(e && e.code === "rate_limited" ? "Trop de demandes pour l'instant : réessaie dans un moment." : e && e.code === "not_granted" ? "Lecture refusée : tu peux cocher tes produits à la main." : "La lecture du ticket n'a pas marché. Réessaie avec une photo bien à plat et nette."); setStt("idle"); }
    };
    const eur = v => v.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
    const match = res ? items.filter(x => res.lignes.some(l => l.id === x.id)).map(x => { const ls = res.lignes.filter(l => l.id === x.id); const pr = ls.filter(l => l.prix != null); return { x, ls, prix: pr.length ? Math.round(pr.reduce((a, l) => a + l.prix, 0) * 100) / 100 : null }; }) : [];
    const other = res ? res.lignes.filter(l => !l.id) : [];
    const chosen = match.filter(m => !off[m.x.id]);
    return html`<div class="card">
      <div class="row between wrap gap"><div><h4>Scanner mon ticket de caisse</h4><p class="muted small">Prends ton ticket en photo : Claude le lit, coche les produits de ta liste et note les prix que tu as vraiment payés. Tu vérifies avant que ce soit enregistré. La photo est envoyée à Claude pour la lecture, elle n'est pas gardée.</p></div>
        <button class="btn" disabled=${stt === "busy"} onClick=${() => inp.current && inp.current.click()}><${Icon} n="cart" s=${16}/> ${stt === "busy" ? "Lecture du ticket…" : "Scanner un ticket"}</button></div>
      <input ref=${inp} type="file" accept="image/*" capture="environment" hidden onChange=${onFile}/>
      ${err ? html`<p class="err small">${err}</p>` : null}
      ${stt === "res" ? html`<div class="rcpt">
        <p class="muted small">${res.magasin ? res.magasin + " · " : ""}${res.lignes.length} ligne${res.lignes.length > 1 ? "s" : ""} lue${res.lignes.length > 1 ? "s" : ""}${res.total != null ? " · total du ticket " + eur(res.total) : ""}</p>
        ${!res.lignes.length ? html`<p>Aucun article lu. Reprends la photo bien à plat, avec tout le ticket et assez de lumière.</p>` : null}
        ${match.length ? html`<h5>Dans ta liste (${match.length})</h5>${match.map(m => html`<label key=${m.x.id} class="rc-row"><input type="checkbox" checked=${!off[m.x.id]} onChange=${() => setOff(Object.assign({}, off, { [m.x.id]: !off[m.x.id] }))}/>
          <span class="grow"><b>${m.x.f.name}</b><small>${m.ls.map(l => l.texte).join(" + ")}</small></span><b>${m.prix != null ? eur(m.prix) : "prix non lu"}</b></label>`)}` : null}
        ${other.length ? html`<details class="hist"><summary>Pas dans ta liste (${other.length})</summary><ul class="bul">${other.map((l, i) => html`<li key=${i}>${l.texte}${l.prix != null ? " — " + eur(l.prix) : ""}</li>`)}</ul></details>` : null}
        <div class="row gap wrap">${chosen.length ? html`<button class="btn" onClick=${() => { onApply(chosen.map(m => ({ id: m.x.id, prix: m.prix }))); setStt("idle"); setRes(null); }}>Cocher ${chosen.length} produit${chosen.length > 1 ? "s" : ""} et noter les prix</button>` : null}
          <button class="btn ghost" onClick=${() => { setStt("idle"); setRes(null); }}>Annuler</button></div>
        <p class="muted small">Vérifie les lignes : la lecture d'un ticket froissé ou abrégé peut se tromper.</p></div>` : null}
    </div>`;
  }

  // ---------- Liste de courses ----------
  // Courses simples : la liste de la semaine, une case par produit, un lien vers le vrai prix
  function Shopping({ st }) {
    const { core } = st;
    const [detail, setDetail] = useState(false);
    const [w, setW] = useState(1);
    if (detail) return html`<div><button class="s-link np-back" onClick=${() => setDetail(false)}>‹ Mes courses</button><${ShoppingDetail} st=${st}/></div>`;
    const tot = B.shoppingFor(core, w), key = "w" + w, sh = core.shopping[key] || {};
    const prof = core.profile || {}, store = prof.store && prof.store !== "Autre" ? prof.store : "";
    const byCat = {};
    Object.entries(tot).forEach(([id, g]) => { const f = B.food(id, core); if (!f || id === "cafe") return; (byCat[f.cat] = byCat[f.cat] || []).push({ id, f, g }); });
    const all = Object.values(byCat).flat(), done = all.filter(x => sh[x.id] && sh[x.id].done).length;
    const upd = id => S.setCore(c => { c.shopping[key] = c.shopping[key] || {}; c.shopping[key][id] = Object.assign({}, c.shopping[key][id], { done: !(c.shopping[key][id] && c.shopping[key][id].done) }); });
    const qty = (f, g) => { if (f.unit) { const n = Math.ceil(g / f.unit[0]); return n + " " + f.unit[1] + (n > 1 && !/s$/.test(f.unit[1]) ? "s" : ""); } if (f.id === "lait") return (Math.ceil(g / 100) / 10).toLocaleString("fr-FR") + " L"; return g >= 1000 ? (Math.ceil(g / 100) / 10).toLocaleString("fr-FR") + " kg" : Math.ceil(g / 10) * 10 + " g"; };
    const EM = { "Viandes": "🍗", "Poissons": "🐟", "Œufs": "🥚", "Produits laitiers": "🥛", "Féculents": "🍚", "Fruits": "🍎", "Légumes": "🥦", "Matières grasses": "🫒", "Épicerie": "🥫", "Boissons": "🧃" };
    const budget = { b30: "moins de 30 €", b50: "30 à 50 €", b80: "50 à 80 €", b80p: "plus de 80 €" }[prof.budget];
    return html`<div class="screen np">
      <h2 class="np-h">Tes courses</h2>
      <p class="muted np-sub">${store ? "Chez " + store + " · " : ""}pour ${core.portions || 1} personne${(core.portions || 1) > 1 ? "s" : ""}${budget ? " · budget " + budget : ""}</p>
      <div class="np-days sh-w">${[[1, "Cette semaine"], [2, "Semaine suivante"]].map(([k, l]) => html`<button key=${k} class=${w === k ? "on" : ""} onClick=${() => setW(k)}><b>${l}</b></button>`)}</div>
      <div class="pg-rank sh-prog"><div class="grow"><small>Dans ton panier</small><b>${done} / ${all.length}</b><div class="bar"><i style=${{ width: (all.length ? done / all.length * 100 : 0) + "%" }}></i></div></div><span class="sh-cart">🛒</span></div>
      ${(() => { const t = B.qualityTier(core); const L = ["Liste d'ingrédients courte, sans additifs (les fameux E…)", "Pain au levain plutôt que pain de mie industriel",
        t === 0 ? "Bio en priorité pour les œufs et les fruits et légumes mangés avec la peau" : "Bio dès que possible, surtout les fruits, légumes, œufs et produits laitiers",
        t === 2 ? "Laitages au lait cru, viande et poisson de petits producteurs" : "Viande et poisson : regarde l'origine et le label, pas seulement le prix"];
        if (B.cheeseOk(core)) L.push("Fromage : choisis-le au lait cru (Comté, Beaufort, Tomme…), en petite quantité");
        return html`<div class="sl-card sh-tips"><small>✦ Bien choisir</small>${L.map((x, i) => html`<p key=${i}>${x}</p>`)}</div>`; })()}
      ${B.CATS.filter(c => byCat[c]).map(cat => html`<div key=${cat} class="sl-card"><small>${EM[cat] || ""} ${cat}</small>
        ${byCat[cat].sort((a, b) => a.f.name.localeCompare(b.f.name)).map(({ id, f, g }) => { const on = !!(sh[id] && sh[id].done); return html`<div key=${id} class=${"sh-row" + (on ? " ok" : "")}>
          <button class="td-ck" aria-label=${f.name + (on ? " : dans le panier" : " : à acheter")} onClick=${() => upd(id)}>${on ? html`<${Icon} n="check" s=${16} w=${3}/>` : null}</button>
          <button class="td-t" onClick=${() => upd(id)}><b>${f.name.replace(/\s*\(.*\)/, "")}</b><small>${qty(f, g)}</small>${B.quality(id, core) ? html`<em class="sh-q">✦ ${B.quality(id, core)}</em>` : null}</button>
          ${store ? html`<a class="shop-price" href=${"https://www.google.com/search?q=" + encodeURIComponent("prix " + f.name.replace(/\s*\(.*\)/, "") + " " + store)} target="_blank" rel="noopener" aria-label=${"Voir le prix de " + f.name + " chez " + store}>prix ↗</a>` : null}</div>`; })}
      </div>`)}
      ${B.qualityTier(core) === 2 && all.some(x => x.id === "lait" || x.id === "fblanc") ? html`<p class="muted small sh-note">Lait cru : déconseillé aux femmes enceintes, aux enfants de moins de 5 ans et aux personnes fragiles. Dans ce cas, prends du lait bio pasteurisé.</p>` : null}
      ${done ? html`<button class="s-link" onClick=${() => S.setCore(c => { c.shopping[key] = {}; })}>Tout décocher</button>` : null}
      <button class="s-link" onClick=${() => setDetail(true)}>Plus de détails (prix en rayon, ticket de caisse…)</button>
    </div>`;
  }

  function ShoppingDetail({ st }) {
    const { core } = st;
    const [w, setW] = useState(1);
    const tot = B.shoppingFor(core, w);
    const key = "w" + w; const sh = core.shopping[key] || {};
    const byCat = {};
    Object.entries(tot).forEach(([id, g]) => { const f = B.food(id, core); if (!f || id === "cafe") return; (byCat[f.cat] = byCat[f.cat] || []).push({ id, f, g }); });
    const paid = Object.values(sh).reduce((a, x) => a + (B.num(x.price) || 0), 0);
    const ref = core.prices || {};
    const store = core.profile && core.profile.store && core.profile.store !== "Autre" ? core.profile.store : "";
    const est = (id, g) => { const r = ref[id]; if (!r || !(r.price > 0) || !(r.pack > 0)) return null; return Math.ceil(g / r.pack - 0.05) * r.price; };
    const allItems = Object.values(byCat).flat(); const withP = allItems.filter(x => est(x.id, x.g) != null);
    const estTot = withP.reduce((a, x) => a + est(x.id, x.g), 0);
    const setRef = (id, k, v) => S.setCore(c => { c.prices = Object.assign({}, c.prices || {}); c.prices[id] = Object.assign({ store: "Lidl" }, c.prices[id], { [k]: v }); });
    const eur = v => v.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
    const n = Object.values(byCat).flat().length, done = Object.values(byCat).flat().filter(x => sh[x.id] && sh[x.id].done).length;
    const upd = (id, k, v) => S.setCore(c => { c.shopping[key] = c.shopping[key] || {}; c.shopping[key][id] = Object.assign({}, c.shopping[key][id], { [k]: v }); });
    const fmtQ = (f, g) => { if (f.id === "lait") return (g / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " L"; if (f.id === "huile") return B.r0(g / 0.92) + " ml"; const s = g >= 1000 ? (g / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " kg" : B.r0(g) + " g"; return f.unit && f.unit[1] !== "c. à soupe" ? s + " · ≈ " + Math.ceil(g / f.unit[0]) + " " + f.unit[1] + (Math.ceil(g / f.unit[0]) > 1 && !f.unit[1].includes(" ") ? "s" : "") : s; };
    return html`<div class="screen">
      <div class="row between wrap"><h2>Liste de courses</h2><${Seg} value=${w} onChange=${setW} options=${[[1, "Semaine 1"], [2, "Semaine 2"]]}/></div>
      <div class="card row between wrap gap">
        <div><b>${done}/${n} produits achetés</b><p class="muted small">Quantités calculées à partir des menus sélectionnés (jours ${w === 1 ? "1 à 7" : "8 à 14"}), pour ${core.portions} personne${core.portions > 1 ? "s" : ""}, en poids cru ou tel que vendu. Produits simples disponibles chez Aldi, Lidl et en supermarché.</p></div>
        <div class="row gap"><${Stat} k="Courses estimées" v=${withP.length ? eur(estTot) : "—"} sub=${withP.length + "/" + allItems.length + " produits avec prix"}/><${Stat} k="Total payé" v=${paid ? paid.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"} u=${paid ? " €" : ""}/>
          <button class="btn ghost sm" onClick=${() => S.setCore(c => { c.shopping[key] = {}; })}>Tout décocher</button></div>
      </div>
      <${Receipt} items=${allItems} onApply=${list => S.setCore(c => { c.shopping[key] = Object.assign({}, c.shopping[key]); list.forEach(({ id, prix }) => { c.shopping[key][id] = Object.assign({}, c.shopping[key][id], { done: true }, prix != null ? { price: prix } : {}); }); })}/>
      ${B.CATS.filter(c => byCat[c]).map(cat => html`<div key=${cat} class="card"><h4>${cat}</h4>
        ${byCat[cat].sort((a, b) => a.f.name.localeCompare(b.f.name)).map(({ id, f, g }) => { const it = sh[id] || {}; return html`<div key=${id} class=${"shop" + (it.done ? " done" : "")}>
          <button class=${"vchk" + (it.done ? " on" : "")} aria-label=${"Acheté : " + f.name} onClick=${() => upd(id, "done", !it.done)}>${it.done ? html`<${Icon} n="check" s=${14} w=${3}/>` : null}</button>
          <div class="grow"><b>${f.name}</b>${B.quality(id, core) ? html`<em class="sh-q">✦ ${B.quality(id, core)}</em>` : null}${store ? html`<a class="shop-price" href=${"https://www.google.com/search?q=" + encodeURIComponent("prix " + f.name.replace(/\s*\(.*\)/, "") + " " + store)} target="_blank" rel="noopener">Prix chez ${store} ↗</a>` : null}<small>${fmtQ(f, g)}${est(id, g) != null ? " · ≈ " + eur(est(id, g)) + " (" + Math.ceil(g / ref[id].pack - 0.05) + " × " + (ref[id].store || "") + ")" : ""}</small>
            <details class="pref"><summary>${ref[id] && ref[id].price ? "Prix " + (ref[id].store || "") + " : " + eur(ref[id].price) + " / " + ref[id].pack + (f.unit ? " " + f.unit[1] : " g") : "Ajouter le prix en rayon"}</summary>
              <div class="row gap wrap">
                <div class="gin"><input inputmode="decimal" aria-label=${"Prix du paquet " + f.name} placeholder="prix" defaultValue=${ref[id] && ref[id].price != null ? ref[id].price : ""} onChange=${e => setRef(id, "price", B.num(e.target.value))}/><em>€</em></div>
                <div class="gin"><input inputmode="decimal" aria-label=${"Contenance " + f.name} placeholder="contenance" defaultValue=${ref[id] && ref[id].pack != null ? (f.unit ? ref[id].pack / f.unit[0] : ref[id].pack) : ""} onChange=${e => { const v = B.num(e.target.value); setRef(id, "pack", v == null ? null : f.unit ? v * f.unit[0] : v); }}/><em>${f.unit ? f.unit[1] + "(s)" : "g"}</em></div>
                <select aria-label=${"Magasin " + f.name} value=${(ref[id] && ref[id].store) || "Lidl"} onChange=${e => setRef(id, "store", e.target.value)}><option>Lidl</option><option>Aldi</option><option>Autre</option></select>
              </div></details></div>
          <div class="gin price"><input key=${"p" + (it.price == null ? "" : it.price)} inputmode="decimal" aria-label=${"Prix payé " + f.name} placeholder="prix" defaultValue=${it.price == null ? "" : it.price} onChange=${e => upd(id, "price", B.num(e.target.value))}/><em>€</em></div>
        </div>`; })}</div>`)}
      <p class="muted small">Aucun prix n'est inventé : note une fois le prix d'un produit (ex. 4,29 € le paquet de 1 000 g chez Lidl), l'app calcule ensuite le nombre de paquets et le coût de chaque semaine. Les prix changent selon le magasin et la période. Ajoute café/thé selon tes habitudes (rayon Boissons).</p>
    </div>`;
  }

  // ---------- Calendrier & planning ----------
  function Calendar({ st, date, setDate, go, sub, setSub }) {
    const { core, days } = st;
    const [open, setOpen] = useState(null);
    const today = B.today();
    const cells = Array.from({ length: B.total() }, (_, i) => B.addDays(B.START, i));
    const status = d => { const dd = days[d]; if (!dd) return 0; let s = 0; if ((dd.workouts || []).length || dd.football || (dd.cardio && B.num(dd.cardio.minutes))) s++; if (dd.food.some(x => x.validated)) s++; return s; };
    const s = sub || "cal";
    return html`<div class="screen">
      <div class="row between wrap"><h2>Calendrier</h2><${Seg} value=${s} onChange=${setSub} options=${[["cal", B.total() + " jours"], ["plan", "Planning du jour"]]}/></div>
      ${s === "cal" ? html`<div class="card">
        <div class="cal-h">${["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map(d => html`<span key=${d}>${d}</span>`)}</div>
        ${Array.from({ length: 12 }, (_, w) => html`<div key=${w} class="cal-w"><small>S${w + 1}${(w + 1) % 2 === 0 ? " · bilan" : ""}</small><div class="cal-r">${cells.slice(w * 7, w * 7 + 7).map(d => { const t = B.dayType(d, core); const stt = status(d); return html`<button key=${d} class=${"cal-c t-" + t + (d === today ? " today" : "") + (d === date ? " sel" : "") + (d < today ? " past" : "")} onClick=${() => setOpen(d)} aria-label=${B.fmtLong(d) + " — " + B.DAY_TYPES[t].label}>
          <b>${B.parse(d).getDate()}</b><small>${B.DAY_TYPES[t].label.split(" ")[0]}</small>${stt ? html`<i class=${"st s" + stt}></i>` : null}</button>`; })}</div></div>`)}
        <div class="legend">${Object.entries(B.DAY_TYPES).filter(([k, v]) => !v.hidden).map(([k, v]) => html`<span key=${k}><i class=${"t-" + k}></i>${v.label}</span>`)}<span><i class="dotok"></i>Séance / repas saisis</span></div>
      </div>` : html`<${Planning} st=${st} date=${date}/>`}
      ${open ? html`<${Sheet} title=${B.fmtLong(open)} onClose=${() => setOpen(null)}>
        <p><span class=${"tag t-" + B.dayType(open, core)}>${B.DAY_TYPES[B.dayType(open, core)].label}</span> Jour ${B.progDay(open)}/${B.total()} · semaine ${B.weekOf(open)} · menu J${B.menuIndex(open) + 1}</p>
        <p class="muted">${B.DAY_TYPES[B.dayType(open, core)].long}</p>
        ${days[open] ? html`<ul class="list">
          <li><span>Calories validées</span><b>${B.r0(B.consumed(days[open]).kcal)} kcal</b></li>
          <li><span>Séances</span><b>${(days[open].workouts || []).length + (days[open].football ? " + football" : "")}</b></li>
          <li><span>Eau</span><b>${B.r0(days[open].water)} ml</b></li>
          <li><span>Sommeil</span><b>${B.hm(B.sleepDur(days[open].sleep))}</b></li></ul>` : html`<p class="muted">Rien de saisi pour ce jour.</p>`}
        ${(() => { const ov = (core.typeOverride || {})[open], wd = B.parse(open).getDay(), { base, types } = B.myDayTypes(core);
          const cur = B.dayType(open, core), setOne = t => S.setCore(c => { c.typeOverride = Object.assign({}, c.typeOverride || {}); const normal = (c.weekSet && c.weekSet[wd]) || base(wd); if (t === normal) delete c.typeOverride[open]; else c.typeOverride[open] = t; });
          const setAll = t => S.setCore(c => { const w = Object.assign({}, c.weekSet || {}); if (t === base(wd)) delete w[wd]; else w[wd] = t; c.weekSet = w; if (c.typeOverride) delete c.typeOverride[open]; });
          return html`<div class="cal-edit"><b>Ce jour-là, je fais :</b><div class="pick-r">${types.map(t => html`<button key=${t} class=${"ob-chip" + (cur === t ? " on" : "")} onClick=${() => setOne(t)}>${B.DAY_TYPES[t].label}</button>`)}</div>
            ${ov ? html`<button class="link small" onClick=${() => setAll(cur)}>Faire pareil tous les ${B.WD[wd]}s</button>` : html`<small class="muted">Pour changer tous les ${B.WD[wd]}s : Paramètres › Ma semaine.</small>`}</div>`; })()}
        <div class="row gap wrap end"><button class="btn" onClick=${() => { setDate(open); setOpen(null); go("dashboard"); }}>Ouvrir ce jour</button><button class="btn ghost" onClick=${() => { setDate(open); setOpen(null); go("nutrition"); }}>Menu du jour</button></div>
      <//>` : null}
    </div>`;
  }

  const PLAN_ITEMS = [["wake", "Réveil"], ["breakfast", "Petit-déjeuner"], ["lunch", "Déjeuner"], ["snack", "Collation"], ["pre", "Pré-workout (facultatif)"], ["training", "Musculation / cardio"], ["foot", "Football"], ["dinner", "Dîner"], ["creatine", "Créatine (facultatif)"], ["bed", "Coucher"]];
  function Planning({ st, date }) {
    const { core } = st;
    // Heures affichées : les tiennes, sinon calculées depuis ton lever, ta séance et ton coucher
    const type = B.dayType(date, core), mt = B.mealTimes(core, type);
    const s = Object.assign({ breakfast: B.fromMin(mt.pdj), lunch: B.fromMin(mt.dej), snack: B.fromMin(mt.col), dinner: B.fromMin(mt.din), wake: B.fromMin(mt.wake), bed: B.fromMin(mt.bed) }, B.schedFor(core, type));
    const set = (k, v) => S.setCore(c => { c.schedule = Object.assign({}, c.schedule); c.schedule[type] = Object.assign({}, c.schedule[type], { [k]: v }); });
    const tips = [];
    const tr = B.toMin(s.training), ft = B.toMin(s.foot), fe = B.toMin(s.footEnd), bed = B.toMin(s.bed);
    if (ft != null) {
      tips.push(["Dernier repas complet et digeste", "vers " + B.fromMin(ft - 180) + " (≈ 3 h avant)"]);
      tips.push(["Collation glucidique (banane, dattes, galettes)", B.fromMin(ft - 90) + "–" + B.fromMin(ft - 60)]);
      tips.push(["Hydratation", "500 ml dans les 2 h avant, puis par petites gorgées pendant"]);
      tips.push(["Repas de récupération", "dans l'heure après la fin" + (fe != null ? " (vers " + B.fromMin(fe + 45) + ")" : "")]);
      tips.push(["Pré-workout stimulant", "non recommandé avant le football du soir"]);
    }
    if (tr != null) {
      tips.push(["Repas avant la musculation", B.fromMin(tr - 180) + "–" + B.fromMin(tr - 90)]);
      tips.push(["Repas ou collation après la séance", "dans les 2 h (vers " + B.fromMin(tr + 60) + ")"]);
      if (bed != null) { const gap = ((bed - (tr - 30)) + 1440) % 1440 / 60; tips.push(["Pré-workout éventuel", gap >= core.settings.caffeineCutoff ? "possible vers " + B.fromMin(tr - 30) + " (≈ " + B.r1(gap) + " h avant le coucher)" : "déconseillé : moins de " + core.settings.caffeineCutoff + " h avant le coucher"]); }
    }
    if (bed != null) tips.push(["Dernière caféine (café, Red Bull, pré-workout)", "avant " + B.fromMin(bed - core.settings.caffeineCutoff * 60)]);
    const timeline = PLAN_ITEMS.map(([k, l]) => ({ k, l, t: s[k] })).filter(x => x.t).sort((a, b) => B.toMin(a.t) - B.toMin(b.t));
    return html`<div class="grid g2">
      <div class="card"><h4>Horaires — ${B.DAY_TYPES[type].label} (${B.WD[B.parse(date).getDay()]})</h4>
        <p class="muted small">Modèle réutilisé chaque ${B.WD[B.parse(date).getDay()]}. Laisse vide ce qui n'est pas confirmé : rien n'est imposé.</p>
        <div class="picks">${PLAN_ITEMS.map(([k, l]) => html`<${window.UI.TimeWheel} key=${k} id=${"pl-" + k} label=${l} value=${s[k]} onChange=${v => set(k, v)}/>`)}
          ${s.foot ? html`<${window.UI.TimeWheel} id="pl-fe" label="Fin du football" value=${s.footEnd} onChange=${v => set("footEnd", v)}/>` : null}</div>
      </div>
      <div class="card"><h4>Ma journée type</h4>
        ${timeline.length ? html`<ol class="tl">${timeline.map(x => html`<li key=${x.k}><b>${x.t}</b><span>${x.l}</span></li>`)}</ol>` : html`<${Empty}>Renseigne au moins un horaire pour voir ta journée.<//>`}
        <h4 style=${{ marginTop: 16 }}>Ajustements selon l'entraînement</h4>
        ${tips.length ? html`<ul class="list">${tips.map(([a, b], i) => html`<li key=${i}><span>${a}</span><b>${b}</b></li>`)}</ul>` : html`<p class="muted small">Indique l'heure de la musculation, du football et du coucher pour placer les repas autour.</p>`}
        <p class="muted small">Hydratation : un verre au réveil puis régulièrement ; davantage les jours de sport.</p>
      </div></div>`;
  }

  window.SC2 = { Nutrition, Shopping, Calendar, Planning, RecipeSheet, SLOTS };
})();
