/* Questionnaire d'inscription : profil, objectif, séances, santé, mode de vie, alimentation, sommeil.
   À la fin : programme et objectifs nutritionnels proposés, que la personne valide (ou modifie) avant de commencer. */
(function () {
  const { useState, useMemo, useRef, useLayoutEffect, useEffect } = React;
  const { html, Icon, NumField, TextField, TimeField, Select, Seg, Check, Stat, Note } = window.UI;
  const B = window.BP, S = window.BPStore, P = window.BPPlan;

  const WDS = [[1, "Lun"], [2, "Mar"], [3, "Mer"], [4, "Jeu"], [5, "Ven"], [6, "Sam"], [0, "Dim"]];
  const WDL = { 0: "Dimanche", 1: "Lundi", 2: "Mardi", 3: "Mercredi", 4: "Jeudi", 5: "Vendredi", 6: "Samedi" };
  const EQ = { salle: "Salle de sport", hal: "Haltères à la maison", pdc: "Poids du corps" };
  const LV = { debutant: "Débutant", intermediaire: "Intermédiaire", avance: "Avancé" };
  const SPORTS = [["", "Aucun"], ["football", "Football"], ["course", "Course à pied"], ["combat", "Sport de combat"], ["natation", "Natation"], ["collectif", "Basket / hand / volley"], ["velo", "Vélo"], ["autre", "Autre"]];
  // Zones de douleur : du haut vers le bas. « Ailleurs » ouvre une case pour écrire où.
  const INJ = [["nuque", "Nuque / cou"], ["epaule", "Épaule"], ["hautdos", "Haut du dos"], ["dos", "Bas du dos"], ["coude", "Coude"], ["poignet", "Poignet"], ["main", "Main / doigts"],
    ["hanche", "Hanche"], ["cuisse", "Cuisse / ischios"], ["genou", "Genou"], ["mollet", "Mollet / tendon d'Achille"], ["cheville", "Cheville"], ["pied", "Pied / voûte plantaire"], ["autre", "Ailleurs"]];
  const ALL = [["lactose", "Lactose"], ["gluten", "Gluten"], ["noix", "Fruits à coque"], ["arachide", "Arachide"], ["oeuf", "Œufs"], ["poisson", "Poisson / fruits de mer"]];
  const STORES = [["Lidl", "🛒"], ["Aldi", "🛒"], ["Leclerc", "🛒"], ["Carrefour", "🛒"], ["Auchan", "🛒"], ["Super U", "🛒"], ["Intermarché", "🛒"], ["Biocoop", "🌿"], ["Autre", "🏪"]];
  const PARQ = [["coeur", "Un médecin t'a déjà parlé d'un problème cardiaque ou d'hypertension"], ["poitrine", "Tu as déjà eu une douleur dans la poitrine pendant un effort"], ["malaise", "Tu as déjà fait un malaise ou eu des vertiges importants"], ["traitement", "Tu prends un traitement médical régulier"], ["grossesse", "Tu es enceinte ou tu as accouché il y a moins de 6 mois"]];

  const blank = () => ({ name: "", consent: false, sex: "", age: null, height: null, weight: null, waist: null, fat: null,
    goal: "", nutriOnly: false, targetWeight: null, start: P.nextMonday(), level: "", days: [], sessionMin: 60, equip: "",
    parq: [], injuries: [], injuryNote: "", job: "", sport: "", sportName: "", sportDays: [],
    diet: "halal", budget: "", store: "", allergies: [], dislikes: "", dislikedFoods: [], mealsPerDay: 4, build: "", bed: "23:00", wake: "07:00", trainStart: "", trainEnd: "" });

  const fromCore = core => { const p = core.profile || {}; const b = blank(); const o = Object.assign(b, p.answers || {}); if (!p.answers) { o.sex = p.sex || ""; o.age = p.age || null; o.height = p.height || null; } o.consent = false; return o; };

  const STEPS = ["Bienvenue", "Ton corps", "Ton objectif", "Tes séances", "Ta santé", "Ton quotidien", "Ton alimentation", "Ton sommeil", "Ton programme"];

  function Chips({ items, value, onChange, disabled }) {
    return html`<div class="ob-chips">${items.map(([k, l]) => { const on = value.includes(k), dis = disabled && disabled.includes(k);
      return html`<button type="button" key=${k} disabled=${dis} class=${"ob-chip" + (on ? " on" : "")} aria-pressed=${on} onClick=${() => onChange(on ? value.filter(x => x !== k) : value.concat([k]))}>${l}</button>`; })}</div>`;
  }
  function Cards({ items, value, onChange }) {
    return html`<div class="ob-cards">${items.map(([k, l, sub]) => html`<button type="button" key=${k} class=${"ob-card" + (value === k ? " on" : "")} aria-pressed=${value === k} onClick=${() => onChange(k)}><b>${l}</b>${sub ? html`<small>${sub}</small>` : null}</button>`)}</div>`;
  }

  // Grandes réponses à toucher : un appui = réponse + question suivante
  function Big({ items, value, onPick, small }) {
    return html`<div class=${"ob-big" + (small ? " sm" : "")}>${items.map(([k, e, l, sub]) => html`<button type="button" key=${k} class=${"ob-bg" + (value === k ? " on" : "")} aria-pressed=${value === k} onClick=${() => onPick(k)}>
      <em aria-hidden="true">${e}</em><span><b>${l}</b>${sub ? html`<small>${sub}</small>` : null}</span></button>`)}</div>`;
  }
  // Molette : on fait glisser la règle avec le doigt
  function Wheel({ id, value, def, min, max, step, unit, major, onChange }) {
    const ref = useRef(null), [w, setW] = useState(320), PX = 12, n = Math.round((max - min) / step), M = major || 10;
    const dec = step < 1 ? 1 : 0, v = value == null ? def : value;
    const clamp = x => Math.min(max, Math.max(min, +x.toFixed(dec)));
    useLayoutEffect(() => { const el = ref.current; if (!el) return; setW(el.clientWidth); el.scrollLeft = Math.round((v - min) / step) * PX; if (value == null) onChange(def); }, []);
    const onScroll = e => { const nv = clamp(min + Math.round(e.target.scrollLeft / PX) * step); if (nv !== value) onChange(nv); };
    const go = nv => { nv = clamp(nv); onChange(nv); ref.current && ref.current.scrollTo({ left: Math.round((nv - min) / step) * PX, behavior: "smooth" }); };
    const labels = useMemo(() => { const out = []; for (let k = 0; k <= n; k += M) out.push(html`<span key=${k} style=${{ left: k * PX + "px" }}>${B.r0(min + k * step)}</span>`); return out; }, [min, n, M, step]);
    return html`<div class="ob-wh">
      <div class="ob-whv"><button type="button" class="ib" aria-label="Moins" onClick=${() => go(v - step)}>−</button>
        <output id=${id} aria-live="polite"><b>${String(v).replace(".", ",")}</b> ${unit}</output>
        <button type="button" class="ib" aria-label="Plus" onClick=${() => go(v + step)}>+</button></div>
      <div class="ob-whs" ref=${ref} onScroll=${onScroll} role="slider" aria-label=${unit} aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${v} tabIndex="0"
        onKeyDown=${e => { if (e.key === "ArrowRight") go(v + step); if (e.key === "ArrowLeft") go(v - step); }}>
        <div class="ob-wht" style=${{ width: n * PX + "px", margin: "0 " + w / 2 + "px", "--px": PX + "px", "--maj": M * PX + "px" }}>${labels}</div>
      </div><i class="ob-whn" aria-hidden="true"></i>
      <p class="muted small ob-c">← fais glisser →</p></div>`;
  }

  // Bilan visuel de départ : uniquement si la personne l'accepte, sans chiffres ni avis sur le potentiel
  function PhotoBilan({ pics, goal, ai, setAi }) {
    const [sampler, setSampler] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
    useEffect(() => { let live = true; const g = window.SC5 && window.SC5.getSampler; if (g) g().then(x => live && setSampler(() => x)); return () => { live = false; }; }, []);
    const POS = [["front", "Face"], ["side", "Profil"], ["back", "Dos"]].filter(([p]) => pics[p]);
    const go = async () => {
      setBusy(true); setErr("");
      try {
        const imgs = []; for (const [p] of POS) imgs.push(await window.SC5.shrink(await (await fetch(pics[p])).blob(), 900, 0.8));
        const g = (P.GOALS || {})[goal];
        const v = await sampler.json("Tu es un coach sportif bienveillant. Voici les photos de départ d'une personne qui commence un programme (" + POS.map(([, l], k) => "image " + (k + 1) + " : " + l).join(", ") + "). Objectif : " + ((g && g.label) || "progresser") + ".\n" +
          "Réponds uniquement avec un objet JSON : {\"resume\": \"une phrase\", \"points\": [\"2 à 3 observations courtes\"], \"posture\": \"une phrase ou vide\", \"conseil\": \"une priorité concrète pour le premier mois\"}.\n" +
          "Règles strictes : décris seulement ce qui est visible (silhouette, posture, équilibre haut/bas du corps). Aucun chiffre (ni masse grasse, ni poids, ni âge), aucun avis sur le potentiel génétique, aucun diagnostic médical, aucun jugement sur l'apparence. Tutoie, en français, ton encourageant et honnête.", { images: imgs, modelTier: "default" });
        const txt = x => String(x || "").slice(0, 240);
        const r = { resume: txt(v && v.resume), points: (v && Array.isArray(v.points) ? v.points : []).slice(0, 3).map(txt), posture: txt(v && v.posture), conseil: txt(v && v.conseil) };
        if (!r.resume) throw new Error("Pas de réponse exploitable, réessaie.");
        setAi(r);
      } catch (e) { setErr(e && e.code === "not_granted" ? "Analyse refusée." : e && e.code === "rate_limited" ? "Trop de demandes pour l'instant : réessaie dans un moment." : (e && e.message) || "L'analyse n'a pas marché."); }
      setBusy(false);
    };
    return html`<div class="card inset"><h4>Ton bilan photo</h4>
      <div class="ob-ph">${POS.map(([p, l]) => html`<label key=${p} class="on"><img src=${pics[p]} alt=${"Photo " + l}/><small>${l}</small></label>`)}</div>
      ${ai ? html`<div class="bc-ai"><b>${ai.resume}</b><ul>${ai.points.map((x, k) => html`<li key=${k}>${x}</li>`)}${ai.posture ? html`<li>${ai.posture}</li>` : null}</ul>${ai.conseil ? html`<p><b>👉 </b>${ai.conseil}</p>` : null}</div>`
        : sampler ? html`<p class="muted small">Tu veux un avis du coach sur ta posture et ta silhouette ? Tes photos sont envoyées à Claude seulement pour cette réponse. Pas de chiffres, pas d'avis sur ton potentiel, pas de diagnostic.</p>
          <button class="btn ghost wide" disabled=${busy} onClick=${go}>${busy ? "Le coach regarde tes photos…" : "✨ Oui, avoir l'avis du coach"}</button>`
        : html`<p class="muted small">Tes photos sont gardées comme point de départ dans Progrès.</p>`}
      <p class="muted small">Tes calories et ton programme sont calculés avec ta taille, ton poids, ton activité et ton objectif, pas avec les photos.</p>
      ${err ? html`<p class="err">${err}</p>` : null}</div>`;
  }

  // Analyse du profil et adaptations (récapitulatif + Paramètres)
  function PlanInsight({ plan }) {
    if (!plan || !plan.analysis) return null;
    const A = plan.analysis;
    return html`<div class="card inset"><h4>Ce que l'app a analysé</h4>
      <div class="grid g3 tight"><${Stat} k="IMC" v=${String(A.bmi).replace(".", ",")} u=${" · " + A.cat}/>${A.whtr ? html`<${Stat} k="Tour de taille / taille" v=${String(A.whtr).replace(".", ",")}/>` : null}<${Stat} k="Durée estimée" v=${plan.weeks} u=" semaines"/></div>
      <p class="muted small">Durée : ${plan.weeksWhy}. L'IMC ne distingue pas muscle et gras : c'est un repère, pas un diagnostic.</p>
      ${plan.adapt && plan.adapt.length ? html`<h5>Adapté à toi</h5><ul class="bul">${plan.adapt.map((t, k) => html`<li key=${k}>${t}</li>`)}</ul>` : null}
      ${plan.phases ? html`<h5>Les étapes</h5><ul class="bul">${plan.phases.map((ph, k) => html`<li key=${k}><b>Semaine${ph.to > ph.from ? "s " + ph.from + " à " + ph.to : " " + ph.from}</b> : ${ph.txt}</li>`)}</ul>` : null}
      ${plan.cardio ? html`<p class="small"><b>Cardio :</b> ${plan.cardio.txt}</p>` : null}
    </div>`;
  }

  function Onboarding({ redo, onClose }) {
    const core = S.st.core;
    const legacy = B.isLegacy(core) && !!redo;
    const [a, setA] = useState(() => redo ? fromCore(core) : blank());
    const [i, setI] = useState(0);
    const [keep, setKeep] = useState(legacy);
    const [edit, setEdit] = useState(null);
    const [ok, setOk] = useState(false);
    const [busy, setBusy] = useState(false);
    const [pics, setPics] = useState({}), [picErr, setPicErr] = useState(""), [picAi, setPicAi] = useState(null);
    const addPic = async (p, f) => { setPicErr(""); try { const url = await window.SC3.resize(f); setPics(o => Object.assign({}, o, { [p]: url })); setPicAi(null); } catch (e) { setPicErr(e.message || String(e)); } };
    const set = (k, v) => setA(o => Object.assign({}, o, { [k]: v }));

    const nutri = a.nutriOnly;
    const adv = () => setTimeout(() => { setI(x => x + 1); window.scrollTo(0, 0); }, 230);
    const pick = (k, v, also) => { setA(o => Object.assign({}, o, { [k]: v }, also || {})); adv(); };
    const sportLabel = a.sport === "autre" ? (a.sportName || "ton sport") : a.sport ? SPORTS.find(x => x[0] === a.sport)[1].toLowerCase() : "";
    const bmi = a.weight && a.height ? a.weight / Math.pow(a.height / 100, 2) : 0;

    const Q = [
      { k: "hello", t: "Bienvenue dans CORIACE", btn: "C'est parti",
        need: () => a.consent ? null : "Coche la case d'accord pour continuer.",
        body: () => html`<p class="ob-lead">Quelques questions rapides, 2 minutes. Ensuite l'app te dit chaque jour quoi manger et quoi faire. Rien de plus.</p>
          <${TextField} id="ob-name" label="Ton prénom" value=${a.name} onChange=${v => set("name", v)}/>
          <${Check} on=${a.consent} onClick=${() => set("consent", !a.consent)} label="J'accepte que mes réponses (dont des informations de santé) soient enregistrées" sub="Elles restent dans ton espace privé. Personne d'autre ne les voit. L'app ne remplace pas l'avis d'un médecin ou d'un kiné."/>` },
      { k: "sex", t: "Toi", need: () => !a.sex ? "Dis-moi si tu es un homme ou une femme." : a.age >= 14 && a.age <= 90 ? null : "Entre 14 et 90 ans.",
        body: () => html`<${Big} small value=${a.sex} onPick=${v => set("sex", v)} items=${[["H", "👨", "Un homme"], ["F", "👩", "Une femme"]]}/>
          <h5>Ton âge</h5><${Wheel} id="ob-age" value=${a.age} def=${25} min=${14} max=${90} step=${1} unit="ans" onChange=${v => set("age", v)}/>
          <p class="muted small">Sert uniquement au calcul de tes besoins.</p>` },
      { k: "height", t: "Ta taille et ton poids", need: () => !(a.height >= 120 && a.height <= 230) ? "Taille entre 120 et 230 cm." : a.weight >= 35 && a.weight <= 250 ? null : "Poids entre 35 et 250 kg.",
        body: () => html`<${Wheel} id="ob-h" value=${a.height} def=${a.sex === "F" ? 163 : 175} min=${120} max=${230} step=${1} unit="cm" onChange=${v => set("height", v)}/>
          <${Wheel} id="ob-w" value=${a.weight} def=${a.sex === "F" ? 62 : 75} min=${35} max=${250} step=${0.1} major=${10} unit="kg" onChange=${v => set("weight", v)}/>
          <p class="muted small ob-c">Pas de stress : c'est juste ton point de départ.</p>` },
      { k: "photos", t: "Tes photos de départ", btn: Object.keys(pics).length ? "Continuer" : "Passer pour l'instant", need: () => null,
        body: () => html`<p class="muted ob-c">Face, profil, dos : dans 4 semaines tu verras la différence. Facultatif.</p>
          <div class="ob-ph">${[["front", "Face"], ["side", "Profil"], ["back", "Dos"]].map(([p, l]) => html`<label key=${p} class=${pics[p] ? "on" : ""}>
            ${pics[p] ? html`<img src=${pics[p]} alt=${"Photo " + l}/>` : html`<span>＋</span>`}<small>${l}</small>
            <input type="file" accept="image/*" hidden onChange=${e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) addPic(p, f); }}/></label>`)}</div>
          ${picErr ? html`<p class="err">${picErr}</p>` : null}
          <p class="muted small ob-c">🔒 Elles restent sur ton téléphone. Rien n'est envoyé sans ton accord. Astuce : même lumière, même endroit, à jeun le matin.</p>` },
      { k: "goal", t: "Ton objectif ?", auto: a.goal !== "seche",
        need: () => !a.goal ? "Choisis un objectif." : a.goal === "seche" && bmi && bmi < 21 ? "Sèche agressive déconseillée à ton poids actuel : choisis une sèche progressive." : a.goal === "seche" && !a.secheOk ? "Confirme la case de sécurité, ou choisis une sèche progressive." : null,
        body: () => html`<${Big} value=${a.goal} onPick=${v => v === "seche" ? set("goal", v) : pick("goal", v)} items=${[["perte", "🔥", "Perdre du gras", "À rythme modéré, en gardant le muscle"], ["prise", "💪", "Prendre du muscle", "Léger surplus calorique"], ["recompo", "⚡", "Les deux", "Perdre du gras et prendre du muscle"], ["forme", "🙂", "Être en forme", "Manger mieux, bouger, poids stable"], ["reequilibrage", "🥗", "Manger mieux", "Perte de poids douce"], ["perf", "🏆", "Performance", "Force et puissance pour ton sport"], ["seche", "⏱️", "Sèche rapide", "Déficit fort, 6 à 8 semaines max"]]}/>
          ${a.goal === "seche" ? html`<${Note} kind="warn">Sèche rapide : déficit important, à limiter à 6–8 semaines. Possible fatigue, faim, baisse de performance. Déconseillée si tu as un faible poids, un antécédent de troubles du comportement alimentaire, un problème de santé, ou si tu es enceinte / allaitante.<//>
            <${Check} on=${a.secheOk} onClick=${() => set("secheOk", !a.secheOk)} label="Je confirme n'être dans aucun de ces cas"/>` : null}` },
      { k: "where", t: "Tu t'entraînes où ?", auto: true, need: () => a.nutriOnly || a.equip ? null : "Choisis une réponse.",
        body: () => html`<${Big} value=${a.nutriOnly ? "none" : a.equip} onPick=${v => v === "none" ? pick("nutriOnly", true, { days: [] }) : pick("equip", v, { nutriOnly: false })} items=${[["salle", "🏋️", "En salle"], ["hal", "🏠", "À la maison, avec haltères"], ["pdc", "🤸", "À la maison, sans matériel"], ["none", "🍽️", "Pas de sport pour l'instant", "Juste l'alimentation, l'eau et la marche"]]}/>` },
      !nutri && { k: "days", t: "Ton entraînement", need: () => !a.level ? "Choisis ton niveau." : !a.days.length ? "Choisis au moins un jour." : a.days.length > 6 ? "6 séances maximum : garde un jour de repos." : null,
        body: () => html`<${Seg} value=${a.level} onChange=${v => set("level", v)} options=${[["debutant", "🌱 Je débute"], ["intermediaire", "📈 J'ai les bases"], ["avance", "🦾 Confirmé"]]}/>
          <h5>Quels jours ?</h5><${Chips} items=${WDS} value=${a.days} onChange=${v => set("days", v)}/>
          <p class="ob-lead">${a.days.length ? a.days.length + " séance" + (a.days.length > 1 ? "s" : "") + " par semaine" : "Touche les jours"}</p>
          <h5>Combien de temps par séance ?</h5>
          <${Seg} value=${a.sessionMin} onChange=${v => set("sessionMin", v)} options=${[[30, "30 min"], [45, "45 min"], [60, "1 h"], [75, "1 h 15"]]}/>` },
      { k: "sport", t: "Ta semaine", btn: "Continuer", need: () => !a.job ? "Dis-moi comment se passe ta journée." : a.sport && !a.sportDays.length ? "Choisis les jours de ton sport." : null,
        body: () => html`<h5>Dans ta journée, tu es plutôt…</h5>
          <${Seg} value=${a.job} onChange=${v => set("job", v)} options=${[["assis", "🪑 Assis"], ["debout", "🧍 Debout"], ["physique", "🦺 Très actif"]]}/>
          <h5>Un autre sport chaque semaine ?</h5>
          <${Big} small value=${a.sport} onPick=${v => setA(o => Object.assign({}, o, { sport: v }, v ? {} : { sportDays: [] }))} items=${SPORTS.map(([k, l]) => [k, { "": "✋", football: "⚽", course: "🏃", combat: "🥊", natation: "🏊", collectif: "🏀", velo: "🚴", autre: "➕" }[k], k ? l : "Non, aucun"])}/>
          ${a.sport ? html`${a.sport === "autre" ? html`<${TextField} id="ob-sn" label="Quel sport ?" value=${a.sportName} onChange=${v => set("sportName", v)}/>` : null}
            <h5>Quels jours pour ${a.sport === "autre" ? "ton sport" : "le " + sportLabel} ?</h5>
            <${Chips} items=${WDS} value=${a.sportDays} onChange=${v => set("sportDays", v)} disabled=${a.days}/>` : null}` },
      { k: "health", t: "Côté santé, quelque chose à signaler ?", btn: a.parq.length || a.injuries.length ? "Continuer" : "Rien de tout ça", need: () => null,
        body: () => html`${PARQ.filter(([k]) => k !== "grossesse" || a.sex === "F").map(([k, l]) => html`<${Check} key=${k} on=${a.parq.includes(k)} onClick=${() => set("parq", a.parq.includes(k) ? a.parq.filter(x => x !== k) : a.parq.concat([k]))} label=${l}/>`)}
          ${a.parq.length ? html`<${Note} kind="warn">Demande l'avis de ton médecin avant de commencer un programme sportif.<//>` : null}
          <h5>Une douleur ou une blessure ?</h5>
          <${Chips} items=${INJ} value=${a.injuries} onChange=${v => set("injuries", v)}/>
          ${a.injuries.length ? html`<${TextField} id="ob-inj" label=${a.injuries.includes("autre") ? "Où as-tu mal ? (ex. : poignet gauche, hernie, épaule droite…)" : "Précise (côté, consignes du kiné…)"} value=${a.injuryNote} onChange=${v => set("injuryNote", v)}/>` : null}` },
      { k: "diet", t: "Ton alimentation", btn: "Continuer", need: () => null,
        body: () => html`<${Big} small value=${a.diet} onPick=${v => set("diet", v)} items=${[["halal", "🌙", "Halal"], ["sanporc", "🚫", "Sans porc"], ["aucun", "🍖", "De tout"], ["vege", "🥦", "Végétarien"]]}/>
          <h5>Allergies ou aliments à éviter ?</h5><${Chips} items=${ALL} value=${a.allergies} onChange=${v => set("allergies", v)}/>
          <h5>Les fruits et légumes que tu n'aimes pas</h5><p class="muted small">Touche ceux que tu ne manges pas : tes menus les remplacent.</p>
          <${window.UI.FoodDislikes} value=${a.dislikedFoods} onChange=${v => set("dislikedFoods", v)}/>
          <${TextField} id="ob-dis" label="Autre chose que tu n'aimes pas (facultatif)" value=${a.dislikes} onChange=${v => set("dislikes", v)}/>` },
      { k: "budget", t: "Tes courses", btn: "Voir mon programme", need: () => null,
        body: () => html`<h5>Budget par semaine (pour 1 personne)</h5>
          <${Seg} value=${a.budget} onChange=${v => set("budget", v)} options=${[["b30", "< 30 €"], ["b50", "30–50 €"], ["b80", "50–80 €"], ["b80p", "80 € +"]]}/>
          <p class="muted small">Avec un petit budget, l'app évite les ingrédients les plus chers (saumon, bœuf, amandes…).</p>
          <p class="muted small">Avec un budget plus large, elle te conseille des produits de meilleure qualité : bio, Label Rouge, lait cru…</p>
          <h5>Tu fais tes courses où ?</h5>
          <${Big} small value=${a.store} onPick=${v => set("store", v)} items=${STORES.map(([k, e]) => [k, e, k])}/>
          <p class="muted small">Tes horaires (lever, coucher, séance) se règlent plus tard, depuis l'appli.</p>` },
      { k: "recap", t: "", btn: busy ? "Enregistrement…" : "Créer mon programme", need: () => !ok ? "Valide les objectifs proposés (ou modifie-les)." : null, body: () => RECAP() }
    ].filter(Boolean);
    const idx = Math.min(i, Q.length - 1), q = Q[idx], isRecap = q.k === "recap";
    const err = q.need();

    const prof = useMemo(() => Object.assign({}, a, { sportDays: a.sport ? a.sportDays : [] }, a.nutriOnly ? { days: [], level: a.level || "debutant", equip: a.equip || "pdc" } : {}), [a]);
    const nut = useMemo(() => isRecap ? P.nutrition(prof) : null, [isRecap, prof]);
    const prog = useMemo(() => isRecap ? P.program(prof, nut) : null, [isRecap, prof, nut]);
    const goals = edit || nut;

    const finish = async () => {
      if (err || busy) return; setBusy(true);
      const g = Object.assign({}, goals); delete g._why;
      const scale = Math.max(0.6, Math.min(1.6, Math.round(g.kcal / P.menuKcalAvg() * 20) / 20));
      const today = B.today();
      S.setCore(c => {
        c.profile = Object.assign({}, c.profile, { onboarded: true, name: a.name.trim(), sex: a.sex, age: a.age, height: a.height, weight: a.weight, start: a.start,
          goal: a.goal, level: a.level, equip: a.equip, injuries: a.injuries, sport: a.sport, diet: a.diet, budget: a.budget, store: a.store, allergies: a.allergies, dislikedFoods: a.dislikedFoods || [], dislikes: a.dislikes || "", answers: Object.assign({}, a, { consent: true }), answeredAt: today });
        if (!(legacy && keep)) { c.plan = prog; c.express = {}; c.typeOverride = {}; }
        c.goals = Object.assign({}, c.goals, g);
        c.goalsHistory = (c.goalsHistory || []).concat([{ date: today, goals: g, note: "Objectifs proposés par le questionnaire et validés" + (edit ? " (modifiés)" : "") }]);
        c.menuScale = scale;
        c.menuPlan = P.adaptMenu((c.menuPlan && c.menuPlan.length ? c.menuPlan : B.DAYS.map(d => d.m)).map(d => d.slice()), { diet: a.diet, budget: a.budget });
        c.schedule = c.schedule || {};
        Object.keys(B.DAY_TYPES).forEach(t => { c.schedule[t] = Object.assign({ wake: a.wake, bed: a.bed }, c.schedule[t] || {});
          if (B.DAY_TYPES[t].kind === "muscu" && B.toMin(a.trainStart) != null) c.schedule[t] = Object.assign({}, c.schedule[t], { training: a.trainStart, trainingEnd: B.toMin(a.trainEnd) != null ? a.trainEnd : undefined }); });
        if (!redo) c.supp = Object.assign({}, c.supp, { preName: "" });
      });
      if (!redo) S.setMeasures(() => ({ list: [{ id: B.uid(), date: today, weight: a.weight, fat: a.fat, waist: a.waist, muscle: null, water: null, bmi: Math.round(a.weight / Math.pow(a.height / 100, 2) * 10) / 10, note: "Mesure de départ (questionnaire d'inscription)", photos: {} }] }));
      else if (a.weight) S.setMeasures(m => { if (!m.list.some(x => x.date === today)) m.list.push({ id: B.uid(), date: today, weight: a.weight, fat: a.fat, waist: a.waist, note: "Questionnaire mis à jour", photos: {} }); });
      const refs = {}; Object.entries(pics).forEach(([p, url]) => { const id = "ph" + B.uid(); if (S.savePhoto(id, url)) refs[p] = id; });
      if (Object.keys(refs).length) S.setMeasures(m => { let x = m.list.find(y => y.date === today); if (!x) { x = { id: B.uid(), date: today, photos: {} }; m.list.push(x); } x.photos = Object.assign({}, x.photos, refs); if (picAi) x.ai = Object.assign({ date: today, compare: null }, picAi); });
      await S.flush(); setBusy(false); onClose && onClose();
    };

    function RECAP() { return html`<div class="ob-recap"><h2 class="ob-t">${a.name ? a.name + ", voici" : "Voici"} ton programme</h2>
        <p class="muted">${P.GOALS[a.goal].label} · ${a.nutriOnly ? "alimentation seule, sans musculation pour l'instant" : LV[a.level] + " · " + EQ[a.equip] + " · " + a.days.length + " séance" + (a.days.length > 1 ? "s" : "") + " de " + a.sessionMin + " min"} · début le ${B.fmtLong(a.start)}</p>
        ${legacy ? html`<${Check} on=${keep} onClick=${() => setKeep(!keep)} label="Garder mon programme de musculation actuel" sub="Seuls tes objectifs nutritionnels et ton profil seront mis à jour."/>` : null}
        ${!(legacy && keep) ? html`<${PlanInsight} plan=${prog}/>` : null}
        ${!(legacy && keep) ? html`<div class="card inset"><h4>Ta semaine type</h4>
          <div class="ob-week">${[1, 2, 3, 4, 5, 6, 0].map(d => { const t = prog.week[d], T = B.DAY_TYPES[t]; return html`<div key=${d} class=${"ob-day k-" + T.kind}><small>${WDL[d].slice(0, 3)}</small><b>${t === "sport" ? (a.sport === "autre" ? a.sportName || "Sport" : SPORTS.find(s => s[0] === a.sport)[1]) : T.label}</b></div>`; })}</div>
          ${Object.entries(prog.sessions).map(([t, list]) => html`<details key=${t} class="hist"><summary><b>${B.DAY_TYPES[t].long}</b> · ${list.length} exercices</summary>
            <ul class="bul">${list.map(x => html`<li key=${x.id}>${x.name || B.EX[x.id].name} — ${x.sets} × ${x.rmin === x.rmax ? x.rmin : x.rmin + "–" + x.rmax}${B.EX[x.id].unit === "sec" ? " s" : ""}${B.EX[x.id].perArm ? " /côté" : ""}, repos ${x.rest} s</li>`)}</ul></details>`)}
        </div>` : null}
        ${Object.keys(pics).length ? html`<${PhotoBilan} pics=${pics} goal=${a.goal} ai=${picAi} setAi=${setPicAi}/>` : null}
        <div class="card inset"><h4>Tes objectifs nutritionnels proposés</h4>
          <p class="muted small">Métabolisme de base ${nut._why.bmr} kcal × activité ${String(nut._why.pal).replace(".", ",")} = dépense estimée ${nut._why.tdee} kcal/jour, ${nut._why.adj >= 0 ? "+" : ""}${nut._why.adj} kcal pour ton objectif. Protéines calculées sur ${String(nut._why.refW).replace(".", ",")} kg.</p>
          ${edit ? html`<div class="grid g3 tight">
            ${[["kcal", "Calories", "kcal"], ["p", "Protéines", "g"], ["g", "Glucides", "g"], ["l", "Lipides", "g"], ["f", "Fibres", "g"], ["water", "Eau", "ml"], ["steps", "Pas", "/jour"], ["targetMin", "Poids visé min", "kg"], ["targetMax", "Poids visé max", "kg"]].map(([k, l, u]) => html`<${NumField} key=${k} id=${"ob-g-" + k} label=${l} unit=${u} value=${edit[k]} onChange=${v => v != null && setEdit(Object.assign({}, edit, { [k]: v }))}/>`)}
          </div>` : html`<div class="grid g3 tight">
            <${Stat} k="Calories" v=${B.r0(goals.kcal)} u=" kcal"/><${Stat} k="Protéines" v=${goals.p} u=" g"/><${Stat} k="Glucides" v=${goals.g} u=" g"/>
            <${Stat} k="Lipides" v=${goals.l} u=" g"/><${Stat} k="Fibres" v=${goals.f} u=" g"/><${Stat} k="Eau" v=${B.r1(goals.water / 1000)} u=" L"/>
            <${Stat} k="Pas" v=${B.r0(goals.steps)}/><${Stat} k="Poids en fin de programme" v=${B.r1(goals.targetMin) + "–" + B.r1(goals.targetMax)} u=" kg"/><${Stat} k="Sommeil conseillé" v=${B.hm(nut.sleepNeed * 60)}/>
          </div>`}
          <div class="row gap wrap">${edit ? html`<button class="btn ghost sm" onClick=${() => { setEdit(null); setOk(false); }}>Revenir aux valeurs proposées</button>` : html`<button class="btn ghost sm" onClick=${() => { setEdit(Object.assign({}, nut)); setOk(false); }}>Modifier ces objectifs</button>`}</div>
          <p class="muted small">Les menus sur 14 jours seront ajustés à ${B.r0(goals.kcal)} kcal (quantités multipliées par ${String(Math.max(0.6, Math.min(1.6, Math.round(goals.kcal / P.menuKcalAvg() * 20) / 20))).replace(".", ",")}).</p>
          <${Check} on=${ok} onClick=${() => setOk(!ok)} label="Je valide ces objectifs" sub="Ils ne seront jamais modifiés sans ton accord. Tu pourras les changer dans Paramètres."/>
        </div>
      </div>`; }

    const showBtn = !q.auto || isRecap;
    return html`<div class="ob ob2">
      <header class="ob-h">${idx > 0 ? html`<button class="ib" aria-label="Retour" onClick=${() => setI(idx - 1)}><${Icon} n="left"/></button>` : redo ? html`<button class="ib" aria-label="Fermer" onClick=${onClose}><${Icon} n="x"/></button>` : html`<span class="ib"></span>`}
        <div class="ob-prog"><div class="bar"><i style=${{ width: ((idx + 1) / Q.length * 100) + "%" }}></i></div></div><span class="ib"></span></header>
      <div class="ob-b"><div class="ob-step" key=${q.k}>
        ${q.t ? html`${idx > 0 && !isRecap ? html`<small class="ob-n">Question ${idx} sur ${Q.length - 2}</small>` : null}<h2 class="ob-t">${q.t}</h2>` : null}
        ${q.body()}
      </div></div>
      ${showBtn ? html`<footer class="ob-f">${err && idx > 0 ? html`<small class="muted">${err}</small>` : null}
        <button class="btn wide" disabled=${!!err || busy} onClick=${() => isRecap ? finish() : (setI(idx + 1), window.scrollTo(0, 0))}>${q.btn || "Suivant"}</button></footer>` : null}
    </div>`;
  }

  window.SC4 = { Onboarding, PlanInsight, Wheel };
})();
