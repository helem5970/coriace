/* Programme et nutrition personnalisés à partir du questionnaire d'inscription.
   Les valeurs calculées sont des PROPOSITIONS : la personne les valide (ou les modifie) avant qu'elles deviennent ses objectifs. */
(function () {
  const B = window.BP;
  const EX = B.EX;
  const r5 = v => Math.round(v / 5) * 5;
  const r1 = v => Math.round(v * 10) / 10;

  // ---------- Nutrition ----------
  const menuKcalAvg = () => {
    const tot = B.DAYS.map(d => d.m.reduce((a, mid) => a + B.itemsMacro(B.MEALS[mid].items, null).kcal, 0));
    return tot.reduce((a, b) => a + b, 0) / tot.length;
  };
  const GOALS = {
    reequilibrage: { label: "Rééquilibrage alimentaire", adj: -0.05, cap: -200, prot: 1.6 },
    perte: { label: "Perdre du gras (sèche progressive)", adj: -0.2, cap: -600, prot: 2.0 },
    seche: { label: "Sèche agressive", adj: -0.27, cap: -850, prot: 2.3 },
    recompo: { label: "Perdre du gras et prendre du muscle", adj: -0.1, cap: -350, prot: 2.0 },
    prise: { label: "Prendre du muscle", adj: 0.08, cap: 350, prot: 1.8 },
    forme: { label: "Bien manger et faire du sport", adj: 0, cap: 0, prot: 1.6 },
    perf: { label: "Performance sportive", adj: 0.03, cap: 200, prot: 1.8 }
  };
  const JOB = { assis: 1.3, debout: 1.45, physique: 1.6 };

  function nutrition(p) {
    const w = +p.weight, h = +p.height / 100, age = +p.age;
    const bmr = 10 * w + 6.25 * p.height - 5 * age + (p.sex === "F" ? -161 : 5);
    const muscu = (p.days || []).length, sport = (p.sportDays || []).length;
    const pal = Math.min(2.1, (JOB[p.job] || 1.35) + 0.045 * muscu * ((+p.sessionMin || 60) / 60) + 0.06 * sport);
    const tdee = bmr * pal;
    const G = GOALS[p.goal] || GOALS.forme;
    const bmi = w / (h * h);
    let adj = tdee * G.adj; if (G.adj < 0) { adj = Math.max(adj, G.cap); if (bmi < 22) adj = Math.max(adj, -tdee * 0.1); if (bmi < 18.5) adj = 0; } else adj = Math.min(adj, G.cap);
    if (p.goal === "prise" && p.level === "debutant") adj = Math.min(tdee * 0.1, 400);
    let kcal = Math.max(p.goal === "seche" ? Math.max(p.sex === "F" ? 1400 : 1700, bmr * 1.05) : (p.sex === "F" ? 1400 : 1600), r5(tdee + adj));
    const refW = Math.min(w, 27 * h * h);
    const prot = r5(G.prot * refW);
    const lip = r5(Math.max(0.8 * refW, kcal * 0.25 / 9));
    const glu = Math.max(100, r5((kcal - prot * 4 - lip * 9) / 4));
    kcal = r5(prot * 4 + lip * 9 + glu * 4);
    const fib = Math.max(25, Math.round(kcal / 1000 * 14));
    const water = Math.max(1500, Math.round(w * 35 / 250) * 250);
    let tMin, tMax;
    if (p.goal === "seche") { tMin = Math.max(20.5 * h * h, w * 0.9); tMax = Math.max(tMin + 1, w * 0.93); }
    else if (p.goal === "reequilibrage") { tMin = Math.max(20 * h * h, w * 0.96); tMax = Math.max(tMin + 1, w * 0.99); }
    else if (p.goal === "perte") { tMin = Math.max(20 * h * h, w * 0.92); tMax = Math.max(tMin + 1, w * 0.95); }
    else if (p.goal === "recompo") { tMin = w - 2; tMax = w; }
    else if (p.goal === "prise") { tMin = w * 1.015; tMax = w * 1.04; }
    else { tMin = w - 1; tMax = w + 1; }
    if (+p.targetWeight > 0) { const t = +p.targetWeight; tMin = t - 1; tMax = t + 1; }
    const sleepNeed = Math.min(9, 7.5 + (muscu >= 5 || p.goal === "seche" ? 0.5 : 0) + (sport ? 0.25 : 0) + (age < 20 ? 0.5 : 0));
    return {
      sleepNeed, kcal, p: prot, g: glu, l: lip, f: fib, water, steps: p.job === "assis" || p.goal === "perte" ? 10000 : 8000,
      sleepMin: 7, sleepMax: 9, targetMin: r1(tMin), targetMax: r1(tMax),
      _why: { bmr: Math.round(bmr), pal: r1(pal * 10) / 10, tdee: Math.round(tdee), adj: Math.round(adj), bmi: r1(bmi), refW: r1(refW) }
    };
  }


  // ---------- Analyse du profil (corps, IMC, niveau) ----------
  // Sert à choisir la durée, les variantes d'exercices et le type de cardio. Aucune photo n'est utilisée.
  function analyze(p) {
    const w = +p.weight, hM = +p.height / 100, bmi = w / (hM * hM);
    const cat = bmi < 18.5 ? "maigreur" : bmi < 25 ? "normal" : bmi < 30 ? "surpoids" : bmi < 35 ? "obésité modérée" : "obésité sévère";
    const whtr = +p.waist > 0 ? +p.waist / +p.height : null;
    const heavy = bmi >= 30 || w >= 110;        // articulations à ménager : pas de sauts, appuis soutenus
    const veryHeavy = bmi >= 35 || w >= 130;
    const novice = p.level === "debutant";
    const lowImpact = heavy || (p.injuries || []).includes("genou");
    return { bmi: r1(bmi), cat, whtr: whtr ? Math.round(whtr * 100) / 100 : null, heavy, veryHeavy, novice, lowImpact, build: p.build || "" };
  }
  // Durée estimée du programme (semaines) selon l'objectif et l'écart avec le poids visé
  function duration(p, nut) {
    const w = +p.weight, tgt = nut ? (nut.targetMin + nut.targetMax) / 2 : w, gap = Math.max(0, w - tgt);
    const cl = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
    let wk, why;
    if (p.goal === "seche") { wk = cl(gap / (w * 0.009), 6, 8); why = "sèche agressive limitée à 8 semaines maximum, puis retour au maintien"; }
    else if (p.goal === "perte") { wk = cl(gap / (w * 0.006) + 2, 8, 24); why = "perte d'environ 0,5 à 0,7 % du poids par semaine jusqu'au poids visé"; }
    else if (p.goal === "reequilibrage") { wk = cl(gap / (w * 0.004) + 2, 12, 24); why = "rythme doux (≈ 0,4 % du poids par semaine) pour installer les habitudes"; }
    else if (p.goal === "recompo") { wk = p.level === "debutant" ? 16 : 12; why = "la recomposition demande du temps : changements visibles en 3 à 4 mois"; }
    else if (p.goal === "prise") { wk = p.level === "avance" ? 12 : 16; why = "prise de muscle lente pour limiter le gras"; }
    else if (p.goal === "perf") { wk = 10; why = "cycle de force de 10 semaines, à refaire avant ta saison"; }
    else { wk = 12; why = "12 semaines pour installer les habitudes, puis on refait le point"; }
    return { weeks: wk, why };
  }
  // Étapes du programme (affichées dans le récapitulatif et dans Paramètres)
  function phases(p, A, weeks) {
    if (!(p.days || []).length) {
      const h = Math.min(4, weeks);
      return [{ from: 1, to: Math.min(2, weeks), txt: "Observer : note tes repas tels qu'ils sont, sans rien changer de force, et bois ton eau" },
        { from: Math.min(2, weeks) + 1, to: h, txt: "Installer : 3 vrais repas par jour, des protéines et des légumes à chaque repas, en-cas notés" }]
        .concat(weeks > h ? [{ from: h + 1, to: weeks, txt: "Tenir : suivre les menus et les calories proposés, marcher chaque jour, se peser 2 à 3 fois par semaine" }] : [])
        .filter(x => x.from <= x.to);
    }
    const out = [], learn = A.novice || A.heavy ? 2 : 1;
    out.push({ from: 1, to: learn, txt: "Apprentissage : charges légères, technique propre, 2–3 répétitions en réserve" });
    const deload = p.level === "avance" ? 5 : 6;
    let s = learn + 1;
    while (s <= weeks) {
      const e = Math.min(weeks, s + deload - 2);
      out.push({ from: s, to: e, txt: "Progression : +1 répétition ou +2,5 % de charge dès que le haut de la fourchette est atteint" });
      if (e + 1 <= weeks) out.push({ from: e + 1, to: e + 1, txt: "Semaine allégée : une série de moins par exercice pour récupérer" });
      s = e + 2;
    }
    return out;
  }

  // ---------- Programme ----------
  // Emplacements → exercices possibles, du préféré au moins préféré
  const SLOTS = {
    chest: ["incline_bb", "chest_press", "db_press", "incline_db", "pushup"],
    chest2: ["cable_fly", "incline_db", "chest_press", "db_press", "pushup"],
    press: ["ohp_db", "pike_pushup"],
    lateral: ["lat_bench", "lat_uni"],
    rear: ["rear_fly", "face_pull", "superman"],
    vpull: ["lat_pull", "pullup", "uni_pull", "db_row"],
    hpull: ["tbar_row", "db_row", "uni_pull", "superman"],
    triceps: ["rope_ext", "dips_machine", "oh_uni", "bench_dips"],
    triceps2: ["oh_uni", "rope_ext", "bench_dips"],
    biceps: ["alt_curl", "hammer_seated", "spider_curl"],
    biceps2: ["hammer_seated", "spider_curl", "alt_curl"],
    traps: ["shrug"],
    squat: ["leg_press", "goblet_squat", "squat_bb", "bw_squat"],
    squat2: ["goblet_squat", "lunges", "leg_press", "bw_squat"],
    hinge: ["rdl", "hip_thrust", "glute_bridge"],
    glute: ["hip_thrust", "glute_bridge"],
    lunge: ["lunges", "goblet_squat", "bw_squat"],
    hamcurl: ["leg_curl", "rdl", "glute_bridge"],
    calves: ["calf", "calf_bw"],
    abs: ["cable_crunch", "plank", "dead_bug"],
    abs2: ["plank", "dead_bug"]
  };
  const TEMPLATES = {
    full_a: ["squat", "chest", "hpull", "press", "biceps", "abs2", "calves"],
    full_b: ["hinge", "vpull", "chest2", "lunge", "lateral", "triceps", "abs"],
    full_c: ["squat2", "chest", "vpull", "glute", "rear", "biceps2", "triceps2"],
    upper_a: ["chest", "hpull", "press", "vpull", "lateral", "triceps", "biceps"],
    upper_b: ["vpull", "chest2", "hpull", "lateral", "rear", "biceps2", "triceps2"],
    lower_a: ["squat", "hinge", "hamcurl", "calves", "abs", "glute"],
    lower_b: ["glute", "squat2", "hamcurl", "calves", "abs2", "lunge"],
    push: ["chest", "chest2", "press", "lateral", "triceps", "triceps2"],
    pull: ["vpull", "hpull", "rear", "traps", "biceps", "biceps2"],
    legs: ["squat", "hinge", "glute", "hamcurl", "calves", "abs", "abs2"]
  };
  const SPLITS = (n, level) => n <= 1 ? ["full_a"] : n === 2 ? ["full_a", "full_b"] : n === 3 ? (level === "debutant" ? ["full_a", "full_b", "full_c"] : ["push", "pull", "legs"])
    : n === 4 ? ["upper_a", "lower_a", "upper_b", "lower_b"] : n === 5 ? ["push", "pull", "legs", "upper_a", "lower_a"] : ["push", "pull", "legs", "push", "pull", "legs"];
  const MAXEX = { 30: 4, 45: 5, 60: 6, 75: 7, 90: 7 };

  function allowed(e, p) {
    if (!e || !e.equip.includes(p.equip)) return false;
    const inj = p.injuries || [];
    if (inj.includes("genou") && ["squat_bb", "lunges"].includes(e.id)) return false;
    if (inj.includes("epaule") && e.shoulder) return false;
    if (inj.includes("dos") && (e.back || e.id === "squat_bb")) return false;
    if (inj.includes("coude") && ["bench_dips", "dips_machine", "oh_uni", "spider_curl"].includes(e.id)) return false;
    const A = p._A || {};
    if (A.novice && e.id === "squat_bb") return false;                       // squat barre : après la phase d'apprentissage
    if (A.heavy && ["bench_dips", "pike_pushup", "lunges"].includes(e.id)) return false; // trop de charge sur poignets / épaules / genoux
    if (A.veryHeavy && e.id === "pullup") return false;
    return true;
  }
  function pick(slot, p, used) {
    const hard = p._A && p._A.novice ? ["incline_bb", "tbar_row"] : []; // débutant : machine / haltères avant la barre
    const c = (SLOTS[slot] || []).map(id => EX[id]).filter(e => allowed(e, p)).sort((x, y) => hard.includes(x.id) - hard.includes(y.id));
    return c.find(e => !used.has(e.id)) || null;
  }
  function params(e, p) {
    const comp = !e.iso, lvl = p.level || "intermediaire", goal = p.goal || "forme";
    let sets = lvl === "debutant" ? (comp ? 3 : 2) : lvl === "avance" ? (comp ? 4 : 3) : 3;
    if (!comp && lvl === "intermediaire") sets = 2;
    let rmin, rmax, rest;
    if (e.unit === "sec") { rmin = rmax = lvl === "debutant" ? 30 : 45; rest = 30; }
    else if (goal === "perf" && comp) { rmin = 5; rmax = 8; rest = 150; }
    else if (goal === "forme") { rmin = comp ? 10 : 12; rmax = 15; rest = comp ? 75 : 45; }
    else if (goal === "perte" || goal === "seche") { rmin = comp ? 8 : 12; rmax = comp ? 12 : 15; rest = comp ? 75 : 45; }
    else { rmin = comp ? 8 : 10; rmax = comp ? 12 : 15; rest = comp ? 90 : 60; }
    if (p.equip === "pdc" && e.unit !== "sec" && !e.equip.includes("hal")) { rmin = e.rmin; rmax = e.rmax; rest = Math.min(Math.max(rest, e.rest), 120); }
    const rir = lvl === "debutant" || (e.knee && (p.injuries || []).includes("genou")) ? "RIR 2–3" : "RIR 1–2";
    const o = { id: e.id, sets, rmin, rmax, rest, rir, restTxt: rest >= 120 ? "2 à 3 min" : undefined };
    return Object.assign(o, variant(e, p, o));
  }
  // Variante adaptée au niveau et au poids (remplace le nom et la consigne de charge pour cette personne)
  function variant(e, p, o) {
    const A = p._A || {}, easy = A.novice || A.heavy;
    switch (e.id) {
      case "pushup":
        if (A.veryHeavy) return { name: "Pompes contre un mur", rmin: 10, rmax: 15, load: "Debout face au mur, mains à hauteur d'épaules. Recule les pieds pour durcir." };
        if (easy) return { name: "Pompes inclinées (mains sur une table ou un banc)", rmin: 8, rmax: 12, load: "Plus l'appui est haut, plus c'est facile. Baisse l'appui quand tu fais 12 répétitions propres." };
        if (p.level === "avance") return { name: "Pompes pieds surélevés", load: "Pieds sur un banc ou une chaise, gainage serré." };
        return {};
      case "pullup":
        if (easy) return { name: "Tractions assistées ou négatives", rmin: 3, rmax: 6, rest: 120, load: "Élastique d'assistance, ou saute en haut et redescends lentement en 3 à 5 s." };
        return {};
      case "bw_squat":
        if (A.veryHeavy) return { name: "Assis-debout sur une chaise", rmin: 8, rmax: 12, load: "Assieds-toi lentement sur une chaise stable puis relève-toi sans t'aider des mains (avec les mains au début si besoin)." };
        if (easy) return { name: "Squat sur une chaise (s'asseoir sans s'écraser)", load: "Touche la chaise avec les fesses puis remonte : amplitude sûre pour apprendre." };
        return {};
      case "goblet_squat":
        if (A.heavy) return { name: "Squat gobelet jusqu'au banc", load: "Haltère léger contre la poitrine, descends jusqu'à effleurer un banc." };
        return {};
      case "plank":
        if (easy) return { name: "Gainage sur les genoux", rmin: 20, rmax: 20, load: "Avant-bras et genoux au sol, corps aligné des épaules aux genoux. Passe sur les pieds quand 30 s deviennent faciles." };
        if (p.level === "avance") return { rmin: 60, rmax: 60 };
        return {};
      case "glute_bridge":
        if (p.level === "avance" && p.equip === "pdc") return { name: "Pont fessier sur une jambe", load: "Une jambe tendue en l'air, pousse sur le talon au sol." };
        return {};
      case "leg_press":
        if (A.heavy) return { load: "Charge modérée, pieds hauts sur la plateforme, descends jusqu'à 90° sans décoller le bas du dos." };
        return {};
      default: return {};
    }
  }
  // Cardio adapté : sans impact si poids élevé ou genou douloureux
  function cardio(p, A) {
    if (A.veryHeavy) return { txt: "Marche à plat, vélo d'appartement ou aquagym 20–30 min, intensité où tu peux parler", min: 25 };
    if (A.lowImpact) return { txt: "Marche inclinée, vélo ou elliptique 30–40 min (pas de course ni de sauts)", min: 35 };
    if (p.goal === "seche" || p.goal === "perte") return { txt: "Marche inclinée, elliptique ou footing léger 30–45 min", min: 40 };
    return { txt: "Marche inclinée ou elliptique 30–40 min si tu es bien récupéré", min: 35 };
  }
  const WD_ORDER = [1, 2, 3, 4, 5, 6, 0];
  function program(p, nut) {
    const A = analyze(p); p = Object.assign({}, p, { _A: A });
    nut = nut || nutrition(p);
    const dur = duration(p, nut);
    const days = WD_ORDER.filter(d => (p.days || []).includes(d));
    const split = days.length ? SPLITS(days.length, p.level) : [];
    const week = {}, sessions = {};
    const max = MAXEX[p.sessionMin] || 6;
    days.forEach((d, i) => { week[d] = split[i]; });
    Array.from(new Set(split)).forEach(t => {
      const used = new Set(), list = [];
      TEMPLATES[t].forEach(slot => { if (list.length >= max) return; const e = pick(slot, p, used); if (e) { used.add(e.id); list.push(params(e, p)); } });
      sessions[t] = list;
    });
    const sportType = p.sport === "football" ? "foot" : "sport";
    WD_ORDER.forEach(d => {
      if (week[d]) return;
      if ((p.sportDays || []).includes(d)) week[d] = sportType;
      else week[d] = "recup";
    });
    // Repos complet : au moins un jour sans rien (dimanche de préférence)
    { const free = [0, 6, 3, 4].find(d => week[d] === "recup"); if (free != null) week[free] = "rest"; }
    if (days.length && (p.goal === "perte" || p.goal === "recompo" || p.goal === "seche")) { const c = [6, 3, 4, 2, 5, 0].find(d => week[d] === "recup"); if (c != null) week[c] = "cardio"; }
    // Débutant ou poids élevé : une série de moins sur les exercices d'isolation les 2 premières semaines est gérée par la phase d'apprentissage
    const adapt = [];
    if (A.novice) adapt.push("Niveau débutant : exercices guidés (machines, haltères), 2–3 répétitions en réserve, pas de squat à la barre au début.");
    if (A.heavy) adapt.push("IMC " + String(A.bmi).replace(".", ",") + " : variantes qui ménagent poignets, épaules et genoux (pompes inclinées, squat sur chaise, pas de dips ni de fentes), cardio sans impact.");
    else if (A.lowImpact) adapt.push("Genou : cardio sans impact et exercices de jambes à amplitude contrôlée.");
    if (p.level === "avance") adapt.push("Niveau avancé : 4 séries sur les exercices de base, 3 sur l'isolation" + (p.equip === "salle" ? "." : ", variantes plus difficiles au poids du corps."));
    if (p.level === "intermediaire") adapt.push("Niveau intermédiaire : 3 séries sur les exercices de base, 2 sur l'isolation, 1–2 répétitions en réserve.");
    if (A.cat === "maigreur") adapt.push("IMC bas : pas de déficit calorique, priorité à la prise de force.");
    if (A.whtr && A.whtr >= 0.5) adapt.push("Tour de taille / taille = " + String(A.whtr).replace(".", ",") + " (≥ 0,5) : perdre du gras au niveau du ventre est conseillé en priorité.");
    if (A.build === "fine" && (p.goal === "prise" || p.goal === "perf")) adapt.push("Silhouette fine : priorité aux exercices de base lourds et à des repas réguliers pour atteindre tes calories.");
    if (A.build === "ronde" && !A.heavy) adapt.push("Silhouette plutôt ronde : on ajoute des pas et du cardio doux plutôt que de couper fort les calories.");
    if (p.equip === "pdc") adapt.push("Sans matériel : chaque exercice a une version plus facile et plus difficile pour progresser.");
    if (!days.length) { adapt.length = 0; adapt.push("Sans musculation pour l'instant : le programme porte sur tes repas, ton eau, ton sommeil et la marche (" + B.r0(nut.steps || 8000) + " pas par jour visés). Tu pourras ajouter des séances quand tu veux.");
      if (A.whtr && A.whtr >= 0.5) adapt.push("Tour de taille / taille = " + String(A.whtr).replace(".", ",") + " (≥ 0,5) : perdre du gras au niveau du ventre est conseillé en priorité."); }
    return { week, sessions, split, sportName: p.sportName || "", weeks: dur.weeks, weeksWhy: dur.why, phases: phases(p, A, dur.weeks), cardio: cardio(p, A), analysis: A, adapt };
  }

  // Lundi suivant (ou aujourd'hui si on est lundi)
  const nextMonday = () => { const t = B.today(); const d = B.parse(t).getDay(); return d === 1 ? t : B.addDays(t, (8 - d) % 7 || 7); };


  // Menus adaptés : végétarien (sans viande ni poisson) et petit budget (sans les ingrédients les plus chers).
  // Pas de prix inventés : on évite simplement des aliments connus pour être chers.
  const PRICEY = ["saumon", "boeuf5", "cabillaud", "amandes", "noix", "avocat", "rouges", "whey"];
  const MEATY = id => { const f = window.BP_DATA.FOODS[id]; return !!f && (f.cat === "Viandes" || f.cat === "Poissons"); };
  const mealOk = (mid, prof) => { const m = window.BP_DATA.MEALS[mid]; if (!m) return true; prof = prof || {};
    if (prof.diet === "vege" && m.items.some(([id]) => MEATY(id))) return false;
    if ((prof.budget === "b30" || prof.budget === "b50") && m.items.some(([id]) => PRICEY.includes(id))) return false;
    return true; };
  const mealKcal = mid => window.BP_DATA.MEALS[mid].items.reduce((a, [id, g]) => a + window.BP_DATA.FOODS[id].kcal * g / 100, 0);
  const adaptMenu = (plan, prof) => { const M = window.BP_DATA.MEALS; let turn = 0;
    return plan.map(day => day.map(mid => { if (!M[mid] || mealOk(mid, prof)) return mid;
      let c = Object.keys(M).filter(id => M[id].kind === M[mid].kind && mealOk(id, prof));
      if (!c.length && prof.diet === "vege") c = Object.keys(M).filter(id => M[id].kind === M[mid].kind && mealOk(id, { diet: "vege" }));
      if (!c.length) return mid;
      const k = mealKcal(mid); c.sort((a, b) => Math.abs(mealKcal(a) - k) - Math.abs(mealKcal(b) - k));
      return c[(turn++) % Math.min(3, c.length)]; })); };
  window.BPPlan = { mealOk, adaptMenu, nutrition, program, analyze, duration, menuKcalAvg, GOALS, nextMonday, TEMPLATES, SLOTS };
})();
