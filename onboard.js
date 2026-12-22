/* Questionnaire d'inscription : profil, objectif, séances, santé, mode de vie, alimentation, sommeil.
   À la fin : programme et objectifs nutritionnels proposés, que la personne valide (ou modifie) avant de commencer. */
(function () {
  const { useState, useMemo } = React;
  const { html, Icon, NumField, TextField, TimeField, Select, Seg, Check, Stat, Note } = window.UI;
  const B = window.BP, S = window.BPStore, P = window.BPPlan;

  const WDS = [[1, "Lun"], [2, "Mar"], [3, "Mer"], [4, "Jeu"], [5, "Ven"], [6, "Sam"], [0, "Dim"]];
  const WDL = { 0: "Dimanche", 1: "Lundi", 2: "Mardi", 3: "Mercredi", 4: "Jeudi", 5: "Vendredi", 6: "Samedi" };
  const EQ = { salle: "Salle de sport", hal: "Haltères à la maison", pdc: "Poids du corps" };
  const LV = { debutant: "Débutant", intermediaire: "Intermédiaire", avance: "Avancé" };
  const SPORTS = [["", "Aucun"], ["football", "Football"], ["course", "Course à pied"], ["combat", "Sport de combat"], ["natation", "Natation"], ["collectif", "Basket / hand / volley"], ["velo", "Vélo"], ["autre", "Autre"]];
  const INJ = [["genou", "Genou"], ["epaule", "Épaule"], ["dos", "Bas du dos"], ["coude", "Coude / poignet"]];
  const ALL = [["lactose", "Lactose"], ["gluten", "Gluten"], ["noix", "Fruits à coque"], ["arachide", "Arachide"], ["oeuf", "Œufs"], ["poisson", "Poisson / fruits de mer"]];
  const PARQ = [["coeur", "Un médecin t'a déjà parlé d'un problème cardiaque ou d'hypertension"], ["poitrine", "Tu as déjà eu une douleur dans la poitrine pendant un effort"], ["malaise", "Tu as déjà fait un malaise ou eu des vertiges importants"], ["traitement", "Tu prends un traitement médical régulier"], ["grossesse", "Tu es enceinte ou tu as accouché il y a moins de 6 mois"]];

  const blank = () => ({ name: "", consent: false, sex: "", age: null, height: null, weight: null, waist: null, fat: null,
    goal: "", nutriOnly: false, targetWeight: null, start: P.nextMonday(), level: "", days: [], sessionMin: 60, equip: "",
    parq: [], injuries: [], injuryNote: "", job: "", sport: "", sportName: "", sportDays: [],
    diet: "halal", allergies: [], dislikes: "", mealsPerDay: 4, build: "", bed: "23:00", wake: "07:00", trainStart: "", trainEnd: "" });

  const fromCore = core => { const p = core.profile || {}; const b = blank(); const o = Object.assign(b, p.answers || {}); if (!p.answers) { o.sex = p.sex || ""; o.age = p.age || null; o.height = p.height || null; } o.consent = false; return o; };

  const STEPS = ["Bienvenue", "Ton corps", "Ton objectif", "Tes séances", "Ta santé", "Ton quotidien", "Ton alimentation", "Ton sommeil", "Ton programme"];

  function Chips({ items, value, onChange, disabled }) {
    return html`<div class="ob-chips">${items.map(([k, l]) => { const on = value.includes(k), dis = disabled && disabled.includes(k);
      return html`<button type="button" key=${k} disabled=${dis} class=${"ob-chip" + (on ? " on" : "")} aria-pressed=${on} onClick=${() => onChange(on ? value.filter(x => x !== k) : value.concat([k]))}>${l}</button>`; })}</div>`;
  }
  function Cards({ items, value, onChange }) {
    return html`<div class="ob-cards">${items.map(([k, l, sub]) => html`<button type="button" key=${k} class=${"ob-card" + (value === k ? " on" : "")} aria-pressed=${value === k} onClick=${() => onChange(k)}><b>${l}</b>${sub ? html`<small>${sub}</small>` : null}</button>`)}</div>`;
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
    const set = (k, v) => setA(o => Object.assign({}, o, { [k]: v }));

    const need = [
      () => a.consent ? null : "Coche la case d'accord pour continuer.",
      () => !a.sex ? "Indique ton sexe (sert au calcul des besoins)." : !(a.age >= 14 && a.age <= 90) ? "Âge entre 14 et 90 ans." : !(a.height >= 120 && a.height <= 230) ? "Taille en cm (120 à 230)." : !(a.weight >= 35 && a.weight <= 250) ? "Poids en kg (35 à 250)." : null,
      () => !a.goal ? "Choisis un objectif." : a.goal === "seche" && !a.secheOk ? "Confirme la case de sécurité, ou choisis une sèche progressive." : a.goal === "seche" && a.weight && a.height && a.weight / Math.pow(a.height / 100, 2) < 21 ? "Sèche agressive déconseillée à ton poids actuel : choisis une sèche progressive." : !a.start ? "Choisis une date de début." : null,
      () => a.nutriOnly ? null : !a.level ? "Indique ton niveau." : !a.days.length ? "Choisis au moins un jour de musculation." : a.days.length > 6 ? "6 séances maximum : garde au moins un jour de repos." : !a.equip ? "Indique ton matériel." : null,
      () => null,
      () => !a.job ? "Indique ton activité au travail." : a.sport && !a.sportDays.length ? "Indique les jours de ton sport (ou choisis « Aucun »)." : null,
      () => null,
      () => null,
      () => !ok ? "Valide les objectifs proposés (ou modifie-les)." : null
    ];
    const err = need[i]();

    const prof = useMemo(() => Object.assign({}, a, { sportDays: a.sport ? a.sportDays : [] }, a.nutriOnly ? { days: [], level: a.level || "debutant", equip: a.equip || "pdc" } : {}), [a]);
    const nut = useMemo(() => i === 8 ? P.nutrition(prof) : null, [i, prof]);
    const prog = useMemo(() => i === 8 ? P.program(prof, nut) : null, [i, prof, nut]);
    const goals = edit || nut;

    const finish = async () => {
      if (err || busy) return; setBusy(true);
      const g = Object.assign({}, goals); delete g._why;
      const scale = Math.max(0.6, Math.min(1.6, Math.round(g.kcal / P.menuKcalAvg() * 20) / 20));
      const today = B.today();
      S.setCore(c => {
        c.profile = Object.assign({}, c.profile, { onboarded: true, name: a.name.trim(), sex: a.sex, age: a.age, height: a.height, weight: a.weight, start: a.start,
          goal: a.goal, level: a.level, equip: a.equip, injuries: a.injuries, sport: a.sport, diet: a.diet, allergies: a.allergies, answers: Object.assign({}, a, { consent: true }), answeredAt: today });
        if (!(legacy && keep)) { c.plan = prog; c.express = {}; c.typeOverride = {}; }
        c.goals = Object.assign({}, c.goals, g);
        c.goalsHistory = (c.goalsHistory || []).concat([{ date: today, goals: g, note: "Objectifs proposés par le questionnaire et validés" + (edit ? " (modifiés)" : "") }]);
        c.menuScale = scale;
        c.schedule = c.schedule || {};
        Object.keys(B.DAY_TYPES).forEach(t => { c.schedule[t] = Object.assign({ wake: a.wake, bed: a.bed }, c.schedule[t] || {});
          if (B.DAY_TYPES[t].kind === "muscu" && B.toMin(a.trainStart) != null) c.schedule[t] = Object.assign({}, c.schedule[t], { training: a.trainStart, trainingEnd: B.toMin(a.trainEnd) != null ? a.trainEnd : undefined }); });
        if (!redo) c.supp = Object.assign({}, c.supp, { preName: "" });
      });
      if (!redo) S.setMeasures(() => ({ list: [{ id: B.uid(), date: today, weight: a.weight, fat: a.fat, waist: a.waist, muscle: null, water: null, bmi: Math.round(a.weight / Math.pow(a.height / 100, 2) * 10) / 10, note: "Mesure de départ (questionnaire d'inscription)", photos: {} }] }));
      else if (a.weight) S.setMeasures(m => { if (!m.list.some(x => x.date === today)) m.list.push({ id: B.uid(), date: today, weight: a.weight, fat: a.fat, waist: a.waist, note: "Questionnaire mis à jour", photos: {} }); });
      await S.flush(); setBusy(false); onClose && onClose();
    };

    const body = [
      html`<div class="ob-step">
        <h2>Bienvenue dans CORIACE</h2>
        <p>Réponds à quelques questions (3 minutes) : l'app construit ton programme de musculation sur la durée adaptée à ton objectif et tes objectifs de calories, protéines, glucides et lipides, adaptés à ton corps, ton objectif et ton nombre de séances.</p>
        <${TextField} id="ob-name" label="Ton prénom (facultatif)" value=${a.name} onChange=${v => set("name", v)}/>
        <${Check} on=${a.consent} onClick=${() => set("consent", !a.consent)} label="J'accepte que mes réponses (dont des informations de santé) soient enregistrées" sub="Elles sont stockées dans ton espace privé lié à ton compte, pour faire fonctionner l'app. Personne d'autre ne les voit. L'app ne remplace pas l'avis d'un médecin ou d'un kiné."/>
      </div>`,
      html`<div class="ob-step"><h2>Ton corps</h2>
        <${Seg} value=${a.sex} onChange=${v => set("sex", v)} options=${[["H", "Homme"], ["F", "Femme"]]}/>
        <div class="grid g3 tight">
          <${NumField} id="ob-age" label="Âge" value=${a.age} onChange=${v => set("age", v)} min=${14} max=${90} unit="ans"/>
          <${NumField} id="ob-h" label="Taille" value=${a.height} onChange=${v => set("height", v)} min=${120} max=${230} unit="cm"/>
          <${NumField} id="ob-w" label="Poids actuel" value=${a.weight} onChange=${v => set("weight", v)} min=${35} max=${250} unit="kg"/>
        </div>
        <h5>Ta silhouette aujourd'hui (facultatif)</h5>
        <${Seg} value=${a.build} onChange=${v => set("build", v)} options=${[["fine", "Plutôt fine"], ["moyenne", "Moyenne"], ["muscle", "Musclée"], ["ronde", "Plutôt ronde"]]}/>
        <p class="muted small">Facultatif, si tu les connais :</p>
        <div class="grid g2 tight">
          <${NumField} id="ob-waist" label="Tour de taille" value=${a.waist} onChange=${v => set("waist", v)} min=${40} max=${200} unit="cm"/>
          <${NumField} id="ob-fat" label="Masse grasse" value=${a.fat} onChange=${v => set("fat", v)} min=${3} max=${60} unit="%"/>
        </div>
      </div>`,
      html`<div class="ob-step"><h2>Ton objectif</h2>
        <${Cards} value=${a.goal} onChange=${v => set("goal", v)} items=${[["reequilibrage", "Rééquilibrage alimentaire", "Manger mieux et plus régulier, perte de poids douce"], ["forme", "Bien manger et faire du sport", "Santé, énergie, poids stable"], ["perte", "Sèche progressive", "Perdre du gras à rythme modéré, muscle préservé"], ["seche", "Sèche agressive", "Déficit fort sur une période courte, très encadré"], ["recompo", "Perdre du gras et prendre du muscle", "Léger déficit, beaucoup de protéines"], ["prise", "Prendre du muscle", "Léger surplus calorique"], ["perf", "Performance sportive", "Force et puissance pour ton sport"]]}/>
        ${a.goal === "seche" ? html`<${Note} kind="warn">Sèche agressive : déficit important, beaucoup de protéines. À limiter à 6–8 semaines, puis revenir vers le maintien. Possible fatigue, faim, baisse de performance. Déconseillée si tu as un faible poids, un antécédent de troubles du comportement alimentaire, un problème de santé, ou si tu es enceinte / allaitante.<//>
          <${Check} on=${a.secheOk} onClick=${() => set("secheOk", !a.secheOk)} label="Je confirme n'être dans aucun de ces cas" sub="Sinon, choisis « Sèche progressive »."/>` : null}
        <div class="grid g2 tight">
          <${NumField} id="ob-tw" label="Poids visé (facultatif)" value=${a.targetWeight} onChange=${v => set("targetWeight", v)} min=${35} max=${250} unit="kg"/>
          <${TextField} id="ob-start" type="date" label="Début du programme" value=${a.start} onChange=${v => set("start", v)}/>
        </div>
      </div>`,
      html`<div class="ob-step"><h2>Tes séances de musculation</h2>
        <${Check} on=${a.nutriOnly} onClick=${() => setA(o => Object.assign({}, o, { nutriOnly: !o.nutriOnly, days: [] }))} label="Pas de sport pour l'instant" sub="Juste l'alimentation : menus, calories, eau et marche. Tu pourras ajouter la musculation plus tard en refaisant le questionnaire (Plus › Paramètres)."/>
        ${a.nutriOnly ? null : html`<h5>Ton niveau</h5>
        <${Cards} value=${a.level} onChange=${v => set("level", v)} items=${[["debutant", "Débutant", "Moins de 6 mois de musculation régulière"], ["intermediaire", "Intermédiaire", "6 mois à 2 ans"], ["avance", "Avancé", "Plus de 2 ans, techniques maîtrisées"]]}/>
        <h5>Quels jours tu peux t'entraîner ? (${a.days.length} séance${a.days.length > 1 ? "s" : ""} par semaine)</h5>
        <${Chips} items=${WDS} value=${a.days} onChange=${v => set("days", v)}/>
        <h5>Durée d'une séance</h5>
        <${Seg} value=${a.sessionMin} onChange=${v => set("sessionMin", v)} options=${[[30, "30 min"], [45, "45 min"], [60, "1 h"], [75, "1 h 15"]]}/>
        <h5>Ton matériel</h5>
        <${Cards} value=${a.equip} onChange=${v => set("equip", v)} items=${[["salle", "Salle de sport", "Machines, poulies, barres, haltères"], ["hal", "Haltères à la maison", "Haltères réglables + un banc ou une chaise"], ["pdc", "Poids du corps", "Sans matériel (une barre de traction aide)"]]}/>`}
      </div>`,
      html`<div class="ob-step"><h2>Ta santé</h2>
        <p class="muted">Coche ce qui te concerne :</p>
        ${PARQ.filter(([k]) => k !== "grossesse" || a.sex === "F").map(([k, l]) => html`<${Check} key=${k} on=${a.parq.includes(k)} onClick=${() => set("parq", a.parq.includes(k) ? a.parq.filter(x => x !== k) : a.parq.concat([k]))} label=${l}/>`)}
        ${a.parq.length ? html`<${Note} kind="warn">Demande l'avis de ton médecin avant de commencer un programme sportif. Tu peux finir l'inscription, mais commence seulement avec son accord.<//>` : null}
        <h5>Douleurs ou blessures actuelles</h5>
        <${Chips} items=${INJ} value=${a.injuries} onChange=${v => set("injuries", v)}/>
        ${a.injuries.length ? html`<${TextField} id="ob-inj" label="Précise (côté, diagnostic, consignes du kiné…)" value=${a.injuryNote} onChange=${v => set("injuryNote", v)}/>
          <p class="muted small">Le programme évite les exercices les plus à risque pour ces zones. Suis en priorité les consignes de ton médecin ou de ton kiné.</p>` : null}
      </div>`,
      html`<div class="ob-step"><h2>Ton quotidien</h2>
        <h5>Au travail, tu es plutôt…</h5>
        <${Cards} value=${a.job} onChange=${v => set("job", v)} items=${[["assis", "Assis", "Bureau, voiture, études"], ["debout", "Debout", "Vente, enseignement, soins"], ["physique", "Physique", "Chantier, manutention, livraison"]]}/>
        <${Select} id="ob-sport" label="Un autre sport chaque semaine ?" value=${a.sport} onChange=${v => set("sport", v)} options=${SPORTS}/>
        ${a.sport ? html`${a.sport === "autre" ? html`<${TextField} id="ob-sn" label="Lequel ?" value=${a.sportName} onChange=${v => set("sportName", v)}/>` : null}
          <h5>Quels jours ?</h5><${Chips} items=${WDS} value=${a.sportDays} onChange=${v => set("sportDays", v)} disabled=${a.days}/>
          <p class="muted small">Les jours de musculation sont grisés.</p>` : null}
      </div>`,
      html`<div class="ob-step"><h2>Ton alimentation</h2>
        <${Select} id="ob-diet" label="Régime" value=${a.diet} onChange=${v => set("diet", v)} options=${[["halal", "Halal"], ["sanporc", "Sans porc"], ["aucun", "Aucune restriction"], ["vege", "Végétarien"]]}/>
        ${a.diet === "vege" ? html`<${Note} kind="warn">Les menus fournis contiennent de la viande ou du poisson. Tu pourras remplacer chaque repas par tes recettes dans Nutrition › Menus.<//>` : html`<p class="muted small">Les menus fournis sont halal (sans porc ni alcool).</p>`}
        <h5>Allergies ou intolérances</h5>
        <${Chips} items=${ALL} value=${a.allergies} onChange=${v => set("allergies", v)}/>
        ${a.allergies.length ? html`<p class="muted small">Vérifie les ingrédients de chaque menu et échange ceux qui ne conviennent pas (Nutrition › Menus).</p>` : null}
        <${TextField} id="ob-dis" label="Aliments que tu n'aimes pas (facultatif)" value=${a.dislikes} onChange=${v => set("dislikes", v)}/>
        <h5>Repas par jour</h5>
        <${Seg} value=${a.mealsPerDay} onChange=${v => set("mealsPerDay", v)} options=${[[3, "3"], [4, "4 (avec collation)"], [5, "5"]]}/>
      </div>`,
      html`<div class="ob-step"><h2>Ton sommeil et tes horaires</h2>
        <div class="grid g2 tight"><${TimeField} id="ob-bed" label="Heure de coucher habituelle" value=${a.bed} onChange=${v => set("bed", v)}/><${TimeField} id="ob-wake" label="Heure de réveil" value=${a.wake} onChange=${v => set("wake", v)}/></div>
        <div class="grid g2 tight"><${TimeField} id="ob-ts" label="Début de tes séances (facultatif)" value=${a.trainStart} onChange=${v => set("trainStart", v)}/><${TimeField} id="ob-te" label="Fin de tes séances" value=${a.trainEnd} onChange=${v => set("trainEnd", v)}/></div>
        <p class="muted small">Ton accueil range ta journée selon ces heures : si tu t'entraînes le matin, la séance apparaît juste après ton réveil et ton petit-déjeuner. Tu pourras les changer depuis l'accueil.</p>
        <p class="muted small">Sert à placer tes rappels et à suivre ta récupération. Conseil général : 7 à 9 h par nuit ; plus tu t'entraînes, plus tu vises le haut de la fourchette.</p>
      </div>`,
      i === 8 ? html`<div class="ob-step"><h2>${a.name ? a.name + ", voici" : "Voici"} ton programme</h2>
        <p class="muted">${P.GOALS[a.goal].label} · ${a.nutriOnly ? "alimentation seule, sans musculation pour l'instant" : LV[a.level] + " · " + EQ[a.equip] + " · " + a.days.length + " séance" + (a.days.length > 1 ? "s" : "") + " de " + a.sessionMin + " min"} · début le ${B.fmtLong(a.start)}</p>
        ${legacy ? html`<${Check} on=${keep} onClick=${() => setKeep(!keep)} label="Garder mon programme de musculation actuel" sub="Seuls tes objectifs nutritionnels et ton profil seront mis à jour."/>` : null}
        ${!(legacy && keep) ? html`<${PlanInsight} plan=${prog}/>` : null}
        ${!(legacy && keep) ? html`<div class="card inset"><h4>Ta semaine type</h4>
          <div class="ob-week">${[1, 2, 3, 4, 5, 6, 0].map(d => { const t = prog.week[d], T = B.DAY_TYPES[t]; return html`<div key=${d} class=${"ob-day k-" + T.kind}><small>${WDL[d].slice(0, 3)}</small><b>${t === "sport" ? (a.sport === "autre" ? a.sportName || "Sport" : SPORTS.find(s => s[0] === a.sport)[1]) : T.label}</b></div>`; })}</div>
          ${Object.entries(prog.sessions).map(([t, list]) => html`<details key=${t} class="hist"><summary><b>${B.DAY_TYPES[t].long}</b> · ${list.length} exercices</summary>
            <ul class="bul">${list.map(x => html`<li key=${x.id}>${x.name || B.EX[x.id].name} — ${x.sets} × ${x.rmin === x.rmax ? x.rmin : x.rmin + "–" + x.rmax}${B.EX[x.id].unit === "sec" ? " s" : ""}${B.EX[x.id].perArm ? " /côté" : ""}, repos ${x.rest} s</li>`)}</ul></details>`)}
        </div>` : null}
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
      </div>` : null
    ][i];

    return html`<div class="ob">
      <header class="ob-h">${i > 0 ? html`<button class="ib" aria-label="Retour" onClick=${() => setI(i - 1)}><${Icon} n="left"/></button>` : redo ? html`<button class="ib" aria-label="Fermer" onClick=${onClose}><${Icon} n="x"/></button>` : html`<span class="ib"></span>`}
        <div class="ob-prog"><small>${STEPS[i]} · ${i + 1}/${STEPS.length}</small><div class="bar"><i style=${{ width: ((i + 1) / STEPS.length * 100) + "%" }}></i></div></div><span class="ib"></span></header>
      <div class="ob-b">${body}</div>
      <footer class="ob-f">${err && i > 0 ? html`<small class="muted">${err}</small>` : null}
        <button class="btn wide" disabled=${!!err || busy} onClick=${() => i < STEPS.length - 1 ? (setI(i + 1), window.scrollTo(0, 0)) : finish()}>${i === 0 ? "Commencer" : i < STEPS.length - 1 ? "Continuer" : busy ? "Enregistrement…" : "Créer mon programme"}</button></footer>
    </div>`;
  }

  window.SC4 = { Onboarding, PlanInsight };
})();
