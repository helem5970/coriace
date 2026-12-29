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
    reequilibrage: { label: "Rééquilibrage alimentaire", adj: -0.12, cap: -400, prot: 1.8, wk: 14 },
    perte: { label: "Perdre du gras (sèche progressive)", adj: -0.22, cap: -700, prot: 2.0, wk: 16 },
    seche: { label: "Sèche agressive", adj: -0.27, cap: -850, prot: 2.3, wk: 8 },
    recompo: { label: "Perdre du gras et prendre du muscle", adj: -0.15, cap: -450, prot: 2.0, wk: 16 },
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
    // Poids visé cohérent avec le déficit réel : ≈ 7 700 kcal par kg de gras, sur la durée du programme,
    // avec 15 % de marge (le corps s'adapte un peu). Jamais sous un IMC de 20.
    const realAdj = kcal - r5(tdee), kgWk = Math.max(0, -realAdj * 7 / 7700);
    const lossGoal = ["seche", "reequilibrage", "perte", "recompo"].includes(p.goal);
    if (lossGoal) {
      const wkN = G.wk || 16, mid = Math.max(20 * h * h + 0.75, w - kgWk * wkN * 0.85);
      tMin = r1(mid - 0.75); tMax = r1(Math.min(w - 0.5, mid + 0.75)); if (tMax <= tMin) tMax = tMin + 1;
    }
    else if (p.goal === "prise") { tMin = w * 1.015; tMax = w * 1.04; }
    else { tMin = w - 1; tMax = w + 1; }
    if (+p.targetWeight > 0) { const t = +p.targetWeight; tMin = t - 1; tMax = t + 1; }
    const sleepNeed = Math.min(9, 7.5 + (muscu >= 5 || p.goal === "seche" ? 0.5 : 0) + (sport ? 0.25 : 0) + (age < 20 ? 0.5 : 0));
    return {
      sleepNeed, kcal, p: prot, g: glu, l: lip, f: fib, water, steps: p.job === "assis" || p.goal === "perte" ? 10000 : 8000,
      sleepMin: 7, sleepMax: 9, targetMin: r1(tMin), targetMax: r1(tMax),
      _why: { bmr: Math.round(bmr), pal: r1(pal * 10) / 10, tdee: Math.round(tdee), adj: Math.round(adj), bmi: r1(bmi), refW: r1(refW), kgWk: Math.round(kgWk * 100) / 100 }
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
    const lowImpact = heavy || (p.injuries || []).some(z => ["genou", "hanche", "mollet", "cheville", "pied"].includes(z));
    return { bmi: r1(bmi), cat, whtr: whtr ? Math.round(whtr * 100) / 100 : null, heavy, veryHeavy, novice, lowImpact, build: p.build || "" };
  }
  // Durée estimée du programme (semaines) selon l'objectif et l'écart avec le poids visé
  function duration(p, nut) {
    const w = +p.weight, tgt = nut ? (nut.targetMin + nut.targetMax) / 2 : w, gap = Math.max(0, w - tgt);
    const cl = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
    let wk, why;
    if (p.goal === "seche") { wk = cl(gap / (w * 0.009), 6, 8); why = "sèche agressive limitée à 8 semaines maximum, puis retour au maintien"; }
    else if (["perte", "reequilibrage", "recompo"].includes(p.goal)) {
      const k = nut && nut._why && nut._why.kgWk ? nut._why.kgWk * 0.85 : w * 0.004;
      wk = cl(gap / k, 8, 24);
      const pace = String(Math.round(k * 10) / 10).replace(".", ",");
      why = p.goal === "recompo" ? "environ " + pace + " kg par semaine en moyenne, en gardant (et en gagnant) du muscle grâce à la muscu"
        : "environ " + pace + " kg par semaine en moyenne : un rythme qui se tient, sans perdre de muscle"; }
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
      out.push({ from: s, to: e, txt: "Progression : +1 répétition par séance, puis +2,5 kg (+5 kg au-delà de 60 kg) quand toutes les séries atteignent le haut de la fourchette" });
      if (e + 1 <= weeks) out.push({ from: e + 1, to: e + 1, txt: "Semaine allégée : une série de moins par exercice pour récupérer" });
      s = e + 2;
    }
    return out;
  }

  // ---------- Programme ----------
  // Emplacements → exercices possibles, du préféré au moins préféré
  // Emplacements : la 1re option autorisée (matériel, douleurs, niveau) est retenue
  const SLOTS = {
    chest: ["bench_bb", "chest_press", "db_press", "pushup"],
    incline: ["incline_db", "incline_bb", "decline_pu", "chest_press", "pushup"],
    chestiso: ["pec_deck", "cable_fly", "decline_pu", "pushup"],
    press: ["ohp_db", "machine_ohp", "pike_pushup"],
    lateral: ["lat_bench", "lat_uni"],
    rear: ["face_pull", "rear_fly", "superman"],
    vpull: ["lat_pull", "pullup", "uni_pull", "inv_row"],
    vpull2: ["uni_pull", "straight_pd", "pullup", "lat_pull", "inv_row"],
    hpull: ["seated_row", "tbar_row", "db_row", "inv_row"],
    hpull2: ["db_row", "tbar_row", "seated_row", "inv_row", "superman"],
    triceps: ["rope_ext", "dips_machine", "diamond_pu", "bench_dips"],
    triceps2: ["oh_uni", "rope_ext", "diamond_pu", "bench_dips"],
    biceps: ["alt_curl", "hammer_seated", "spider_curl"],
    biceps2: ["hammer_seated", "spider_curl", "alt_curl"],
    traps: ["shrug"],
    squat: ["squat_bb", "leg_press", "goblet_squat", "bw_squat"],
    squat2: ["leg_press", "goblet_squat", "split_squat", "bw_squat"],
    hinge: ["rdl", "hip_thrust", "sl_rdl", "glute_bridge"],
    single: ["split_squat", "sl_rdl", "step_up", "cossack", "lunges"],
    glute: ["hip_thrust", "glute_bridge"],
    lunge: ["split_squat", "lunges", "step_up", "bw_squat"],
    quadiso: ["leg_ext", "step_up", "split_squat"],
    hamcurl: ["leg_curl", "rdl", "glute_bridge"],
    calves: ["calf", "calf_bw"],
    abs: ["core_hollow", "leg_raise", "dead_bug", "plank", "cable_crunch"],
    abs2: ["core_side", "plank", "dead_bug", "leg_raise"]
  };
  // Séances : emplacements par ordre de priorité (le temps disponible coupe la fin de liste)
  // Bloc force des séances athlétiques : mouvements de base, travail sur une jambe, peu d'isolation
  const TEMPLATES = {
    full_a: ["squat", "chest", "hpull", "single", "press", "biceps", "triceps", "abs2"],
    full_b: ["hinge", "vpull", "incline", "lunge", "rear", "triceps", "biceps", "abs"],
    full_c: ["squat2", "chest", "hpull2", "single", "lateral", "biceps2", "triceps2", "abs2"],
    upper_a: ["chest", "hpull", "press", "vpull", "triceps", "biceps", "lateral"],
    upper_b: ["vpull", "incline", "hpull2", "rear", "biceps2", "triceps2", "lateral"],
    lower_a: ["squat", "hinge", "single", "hamcurl", "abs"],
    lower_b: ["hinge", "squat2", "single", "glute", "abs2"],
    push: ["chest", "incline", "press", "lateral", "triceps", "triceps2"],
    pull: ["vpull", "hpull", "hpull2", "rear", "biceps", "biceps2"],
    legs: ["squat", "hinge", "single", "hamcurl", "abs"],
    push_b: ["incline", "press", "chest", "lateral", "triceps2", "triceps"],
    pull_b: ["hpull", "vpull2", "vpull", "rear", "biceps2", "biceps"],
    legs_b: ["hinge", "squat2", "single", "glute", "abs2"]
  };

  const SPLITS = (n, level) => n <= 1 ? ["full_a"] : n === 2 ? ["full_a", "full_b"] : n === 3 ? (level === "avance" ? ["upper_a", "lower_a", "full_c"] : ["full_a", "full_b", "full_c"])
    : n === 4 ? ["upper_a", "lower_a", "upper_b", "lower_b"] : n === 5 ? ["push", "pull", "legs", "upper_a", "lower_b"] : ["push", "pull", "legs", "push_b", "pull_b", "legs_b"];
  // Durée d'une série ≈ 45 s d'effort (ou la durée du gainage) + le repos ; 8 min d'échauffement
  // Même calcul de durée que l'écran de séance (échauffement, séries, repos, transitions)
  const estMin = list => B.estDuration(list.map(x => Object.assign({}, EX[x.id], x)), e => e.sets);

  function allowed(e, p) {
    if (!e || !e.equip.includes(p.equip)) return false;
    const inj = p.injuries || [];
    if (inj.includes("genou") && ["squat_bb", "lunges", "split_squat", "step_up", "leg_ext"].includes(e.id)) return false;
    if (inj.includes("epaule") && e.shoulder) return false;
    if (inj.includes("dos") && (e.back || ["squat_bb", "bench_bb", "leg_raise"].includes(e.id))) return false;
    if (inj.includes("coude") && ["bench_dips", "dips_machine", "oh_uni", "spider_curl"].includes(e.id)) return false;
    // Autres zones : on retire les exercices qui chargent directement la zone douloureuse
    const NO = { nuque: ["shrug", "ohp_db", "machine_ohp", "pike_pushup", "oh_uni"], hautdos: ["shrug", "tbar_row", "pullup", "inv_row"], poignet: ["bench_dips", "pushup", "diamond_pu", "pike_pushup", "spider_curl", "plank", "bench_bb"],
      main: ["bench_dips", "pushup", "diamond_pu", "pike_pushup", "pullup", "inv_row"], hanche: ["squat_bb", "lunges", "split_squat", "step_up", "hip_thrust", "goblet_squat"], cuisse: ["rdl", "leg_curl", "lunges", "split_squat"],
      mollet: ["calf", "calf_bw", "lunges", "split_squat", "step_up"], cheville: ["calf", "calf_bw", "lunges", "split_squat", "step_up", "squat_bb"], pied: ["calf", "calf_bw", "lunges", "split_squat", "step_up"] };
    if (inj.some(z => (NO[z] || []).includes(e.id))) return false;
    const A = p._A || {};
    // Athlétique : pas de sauts ni d'appuis rapides si genou, hanche, cheville, pied, mollet ou poids élevé
    if (e.impact && A.lowImpact) return false;
    const ATHNO = { poignet: ["pow_plyopu", "pow_incpu", "agi_climber", "agi_bear", "agi_burpee", "mob_tspine"], main: ["pow_plyopu", "pow_incpu", "agi_climber", "agi_bear", "agi_burpee", "agi_farmer", "pow_slam"],
      epaule: ["pow_plyopu", "pow_slam", "pow_mbthrow", "mob_shoulder", "agi_burpee"], dos: ["pow_slam", "pow_swing", "sl_rdl", "agi_burpee"], hanche: ["cossack", "mob_9090", "mob_squat"], genou: ["cossack", "mob_squat"], coude: ["pow_plyopu", "pow_mbthrow"] };
    if (inj.some(z => (ATHNO[z] || []).includes(e.id))) return false;
    if (A.veryHeavy && ["pow_plyopu", "pow_swing", "pow_slam", "agi_bear", "agi_climber", "core_hollow", "cossack", "sl_rdl", "mob_squat"].includes(e.id)) return false;
    if (A.novice && ["squat_bb", "bench_bb"].includes(e.id)) return false;                       // squat barre : après la phase d'apprentissage
    if (A.heavy && ["bench_dips", "pike_pushup", "lunges", "split_squat", "decline_pu"].includes(e.id)) return false; // trop de charge sur poignets / épaules / genoux
    if (A.veryHeavy && ["pullup", "step_up", "leg_raise"].includes(e.id)) return false;
    return true;
  }
  // Machines guidées : en dernier recours (on apprend d'abord à maîtriser son corps)
  const MACHINE = new Set(["chest_press", "pec_deck", "machine_ohp", "leg_press", "leg_ext", "leg_curl", "lat_pull", "seated_row", "dips_machine", "cable_fly", "rope_ext", "straight_pd", "uni_pull", "cable_crunch", "calf"]);
  function pick(slot, p, used) {
    const hard = p._A && p._A.novice ? ["incline_bb", "tbar_row", "pullup"] : []; // débutant : machine / haltères avant la barre
    const novice = p._A && p._A.novice;
    const rank = e => (MACHINE.has(e.id) ? (novice ? 20 : 10) : novice && !e.equip.includes("pdc") ? 10 : 0) + (hard.includes(e.id) ? 1 : 0);
    const c = (SLOTS[slot] || []).map(id => EX[id]).filter(e => allowed(e, p)).sort((x, y) => rank(x) - rank(y));
    return c.find(e => !used.has(e.id)) || null;
  }
  // Séries, répétitions et repos selon le niveau, l'objectif et la place dans la séance (rank 0–1 = exercices principaux)
  function params(e, p, rank) {
    const comp = !e.iso, lvl = p.level || "intermediaire", goal = p.goal || "forme", main = comp && rank < 2;
    let sets = lvl === "debutant" ? (comp ? 3 : 2) : lvl === "avance" ? (comp ? 4 : 3) : (main ? 4 : 3);
    if (lvl === "intermediaire" && !comp) sets = 3;
    let rmin, rmax, rest;
    if (e.unit === "sec") { rmin = rmax = lvl === "debutant" ? 30 : lvl === "avance" ? 60 : 45; rest = 45; sets = Math.min(sets, 3); }
    else if (goal === "perf" && comp) { rmin = main ? 4 : 6; rmax = main ? 6 : 8; rest = main ? 180 : 120; }
    else if (goal === "prise" || goal === "recompo") { rmin = main ? 6 : comp ? 8 : 10; rmax = main ? 10 : comp ? 12 : 15; rest = main ? 120 : comp ? 90 : 60; }
    else if (goal === "perte" || goal === "seche") { rmin = main ? 6 : comp ? 8 : 12; rmax = main ? 10 : comp ? 12 : 15; rest = main ? 120 : comp ? 75 : 45; }
    else { rmin = main ? 8 : comp ? 10 : 12; rmax = main ? 12 : 15; rest = main ? 90 : comp ? 75 : 45; }
    if (lvl === "debutant" && e.unit !== "sec") { rmin = Math.max(rmin, 10); rmax = Math.max(rmax, 15); rest = Math.min(rest, 90); }
    if (p.equip === "pdc" && e.unit !== "sec" && !e.equip.includes("hal")) { rmin = Math.max(rmin, e.rmin); rmax = Math.max(rmax, e.rmax, rmin + 2); rest = Math.min(Math.max(rest, 60), 120); }
    else if (p.equip !== "salle" && e.unit !== "sec" && e.equip.includes("pdc") && !e.equip.includes("salle")) { rmin = Math.max(rmin, e.rmin); rmax = Math.max(rmax, e.rmax); }
    const rir = lvl === "debutant" || (e.knee && (p.injuries || []).includes("genou")) ? "RIR 2–3" : main ? "RIR 1–2" : "RIR 1";
    if ((+p.sessionMin || 60) <= 45) { sets = Math.min(sets, 3); rest = Math.min(rest, 90); }
    const o = { id: e.id, sets, rmin, rmax, rest, rir, restTxt: rest >= 180 ? "3 min" : rest >= 120 ? "2 min" : undefined };
    if (main && rank === 0 && lvl !== "debutant") o.warm = "2 séries d'échauffement légères avant (10 puis 5 répétitions)";
    return Object.assign(o, variant(e, p, o));
  }
  const ARM = { biceps: "bi", biceps2: "bi", triceps: "tri", triceps2: "tri" };
  // Remplit une séance dans le temps disponible : exercices par priorité, puis séries en plus si la séance est courte
  function buildSession(t, p, forceMin) {
    const fm = forceMin || +p.sessionMin || 60;
    const arm = new Map(), used = new Set(), list = [], budget = fm * 1.05;
    const sm = fm, min = sm <= 25 ? 3 : sm <= 40 ? 4 : p.level === "debutant" ? 4 : 5;
    for (const slot of TEMPLATES[t]) {
      const e = pick(slot, p, used); if (!e) continue;
      const x = params(e, p, list.filter(y => !EX[y.id].iso).length);
      if (list.length >= min - 1 && estMin(list.concat([x])) > budget) {
        // Bras prévus mais séance pleine : 2 séries de biceps / triceps, prises sur les séries en trop des autres exercices
        const kind = ARM[slot];
        if (kind && !list.some(y => arm.get(y) === kind)) {
          x.sets = 2;
          for (let k = 0; k < 4 && estMin(list.concat([x])) > budget; k++) { const c = list.slice(1).filter(y => y.sets > 3).sort((a, b) => b.sets - a.sets)[0]; if (!c) break; c.sets--; }
          if (estMin(list.concat([x])) <= budget * 1.03) { arm.set(x, kind); used.add(e.id); list.push(x); }
        }
        continue;
      }
      if (ARM[slot]) arm.set(x, ARM[slot]);
      used.add(e.id); list.push(x);
    }
    // Séance trop courte (peu de matériel) : une série de plus sur les exercices de base, sans dépasser 5
    const cap = p.level === "avance" ? 5 : 4, goalMin = Math.min(budget, 72) * 0.8;
    for (let k = 0; k < 6 && estMin(list) < goalMin; k++) { const base = list.filter(y => !EX[y.id].iso && EX[y.id].unit !== "sec"), c = base.find(x => x.sets < cap && x.sets <= Math.min(...base.map(y => y.sets))); if (!c) break; c.sets++; }
    return list;
  }
  // Séance athlétique : mobilité → explosivité → force → agilité → retour au calme
  const ATH_POOL = {
    mob: { lower: ["mob_ankle", "mob_9090", "mob_squat", "mob_wgs"], upper: ["mob_tspine", "mob_shoulder", "mob_wgs"], full: ["mob_wgs", "mob_ankle", "mob_tspine", "mob_9090", "mob_shoulder", "mob_squat"] },
    pow: { lower: ["pow_broad", "pow_squatjump", "pow_splitjump", "pow_swing", "pow_bridge"], upper: ["pow_plyopu", "pow_mbthrow", "pow_slam", "pow_incpu"], full: ["pow_broad", "pow_plyopu", "pow_swing", "pow_squatjump", "pow_mbthrow", "pow_bridge", "pow_incpu"] },
    agi: { lower: ["agi_shuffle", "agi_skater", "agi_farmer", "agi_climber", "agi_bear"], upper: ["agi_bear", "agi_farmer", "agi_climber"], full: ["agi_shuffle", "agi_bear", "agi_farmer", "agi_skater", "agi_climber", "agi_burpee"] },
    calm: { lower: ["calm_hipflex", "calm_ham"], upper: ["calm_hipflex"], full: ["calm_ham", "calm_hipflex"] }
  };
  const zoneOf = t => /^(lower|legs)/.test(t) ? "lower" : /^(upper|push|pull)/.test(t) ? "upper" : "full";
  function athItem(e, p, blk) {
    const A = p._A || {}, easy = A.novice || A.heavy;
    let sets = e.sets;
    if (blk === "pow" && easy) sets = 2;
    if (blk === "agi") sets = ["perte", "seche", "recompo", "reequilibrage"].includes(p.goal) ? 3 : 2;
    const o = { id: e.id, sets, rmin: e.rmin, rmax: e.rmax, rest: e.rest, rir: e.rir, blk };
    if (blk === "pow" && easy && e.id === "pow_broad") o.load = "Saut modéré pour apprendre la réception, puis plus loin quand c'est stable.";
    if (blk === "agi" && A.novice && e.unit === "sec") { o.rmin = o.rmax = Math.max(15, e.rmin - 10); }
    return o;
  }
  function athBlocks(t, p, k) {
    const z = zoneOf(t), sm = +p.sessionMin || 60, A = p._A || {};
    const easy = A.novice || A.heavy;
    const take = (blk, n) => { const pool = ATH_POOL[blk][z].map(id => easy && id === "pow_plyopu" ? "pow_incpu" : id).map(id => EX[id]).filter(e => e && allowed(e, p)); const out = [];
      for (let i = 0; i < pool.length && out.length < n; i++) out.push(pool[(i + k) % pool.length]);
      return Array.from(new Set(out)).map(e => athItem(e, p, blk)); };
    const mob = take("mob", sm <= 30 ? 1 : 2), pow = take("pow", sm >= 75 ? 2 : 1), agi = sm <= 30 ? [] : take("agi", sm >= 75 ? 2 : 1);
    const calm = take("calm", 1).concat(sm >= 60 && EX.calm_breath ? [athItem(EX.calm_breath, p, "calm")] : []);
    if (A.veryHeavy) pow.forEach(x => { x.sets = 2; });
    return { mob, pow, agi, calm };
  }
  // Variante adaptée au niveau et au poids (remplace le nom et la consigne de charge pour cette personne)
  function variant(e, p, o) {
    const A = p._A || {}, easy = A.novice || A.heavy;
    switch (e.id) {
      case "pushup":
        if (A.veryHeavy) return { name: "Pompes contre un mur", photo: "none", rmin: 10, rmax: 15, load: "Debout face au mur, mains à hauteur d'épaules. Recule les pieds pour durcir." };
        if (easy) return { name: "Pompes inclinées (mains sur une table ou un banc)", photo: "pushup_incline", rmin: 8, rmax: 12, load: "Plus l'appui est haut, plus c'est facile. Baisse l'appui quand tu fais 12 répétitions propres." };
        if (p.level === "avance") return { name: "Pompes lestées (sac à dos chargé)", load: "Sac à dos avec des livres ou des bouteilles, gainage serré." };
        return {};
      case "diamond_pu":
        if (A.heavy) return { name: "Pompes serrées inclinées (mains sur un banc)", photo: "pushup_incline", rmin: 8, rmax: 12, load: "Mains rapprochées sur un banc ou une table stable, coudes le long du corps." };
        return {};
      case "inv_row":
        if (A.heavy) return { name: "Rowing inversé corps presque vertical", rmin: 8, rmax: 12, load: "Barre haute ou table haute et solide, pieds proches : plus tu es vertical, plus c'est facile." };
        return {};
      case "lat_bench": case "lat_uni": case "rear_fly": case "alt_curl":
        if (p.equip === "pdc") return { name: { lat_bench: "Élévations latérales", lat_uni: "Élévations latérales", rear_fly: "Oiseau penché", alt_curl: "Curl biceps" }[e.id] + " (bouteilles d'eau ou sac chargé)", rmin: 12, rmax: 20, load: "Sans haltères : deux bouteilles d'eau de 1,5 L ou un sac à dos chargé. Mouvement lent et contrôlé." };
        return {};
      case "pullup":
        if (easy) return { name: "Tractions assistées ou négatives", photo: "pullup_band", rmin: 3, rmax: 6, rest: 120, load: "Élastique d'assistance, ou saute en haut et redescends lentement en 3 à 5 s." };
        return {};
      case "bw_squat":
        if (A.veryHeavy) return { name: "Assis-debout sur une chaise", photo: "none", rmin: 8, rmax: 12, load: "Assieds-toi lentement sur une chaise stable puis relève-toi sans t'aider des mains (avec les mains au début si besoin)." };
        if (easy) return { name: "Squat sur une chaise (s'asseoir sans s'écraser)", load: "Touche la chaise avec les fesses puis remonte : amplitude sûre pour apprendre." };
        return {};
      case "goblet_squat":
        if (A.heavy) return { name: "Squat gobelet jusqu'au banc", photo: "goblet_bench", load: "Haltère léger contre la poitrine, descends jusqu'à effleurer un banc." };
        return {};
      case "plank":
        if (easy) return { name: "Gainage sur les genoux", photo: "none", rmin: 20, rmax: 20, load: "Avant-bras et genoux au sol, corps aligné des épaules aux genoux. Passe sur les pieds quand 30 s deviennent faciles." };
        if (p.level === "avance") return { rmin: 60, rmax: 60 };
        return {};
      case "glute_bridge":
        if (p.level === "avance" && p.equip === "pdc") return { name: "Pont fessier sur une jambe", photo: "bridge_single", load: "Une jambe tendue en l'air, pousse sur le talon au sol." };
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
    days.forEach((d, i) => { week[d] = split[i]; });
    Array.from(new Set(split)).forEach((t, k) => {
      const ab = athBlocks(t, p, k), around = ab.mob.concat(ab.pow, ab.agi, ab.calm);
      const force = buildSession(t, p, Math.max(20, (+p.sessionMin || 60) - estMin(around)));
      sessions[t] = ab.mob.concat(ab.pow, force, ab.agi, ab.calm);
    });
    // Volume par muscle et par semaine : au-delà du plafond, on retire des séries (isolation d'abord, jamais sous 2)
    { const MG = { pecs: ["pecs", "pecs_up"], dos: ["lats", "rhomb"], epaules: ["fdelts", "ldelts", "rdelts"], quads: ["quads"], ischios: ["hams"], fessiers: ["glutes"] };
      const capW = { debutant: 16, intermediaire: 20, avance: 24 }[p.level] || 20;
      const times = t => split.filter(x => x === t).length;
      Object.entries(MG).forEach(([g, ms]) => {
        const hit = x => !x.blk && EX[x.id].prim.some(m => ms.includes(m));
        const vol = () => Object.entries(sessions).reduce((a, [t, l]) => a + l.filter(hit).reduce((b, x) => b + x.sets * times(t), 0), 0);
        for (let k = 0; k < 40 && vol() > capW + (g === "ischios" ? -4 : g === "fessiers" ? 6 : 0); k++) {
          const all = []; Object.entries(sessions).forEach(([t, l]) => l.forEach((x, i) => { if (hit(x) && x.sets > 2 && !x.warm) all.push({ x, w: (EX[x.id].iso ? 0 : 10) + i * -1 }); }));
          if (!all.length) break; all.sort((a, b) => a.w - b.w); all[0].x.sets--;
        }
      });
    }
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
    if (days.length) adapt.push("Séances athlétiques : mobilité, explosivité, force, agilité puis retour au calme. Le but : un corps sec, fort, souple et rapide, pas un corps de bodybuilder.");
    if (A.novice) adapt.push("Niveau débutant : poids du corps d'abord (pompes, rowing inversé, squats, fentes) pour apprendre à maîtriser ton corps, puis haltères. Pas de machines guidées au début, 2–3 répétitions en réserve.");
    if (A.heavy) adapt.push("IMC " + String(A.bmi).replace(".", ",") + " : variantes qui ménagent poignets, épaules et genoux (pompes inclinées, squat sur chaise, pas de dips ni de fentes), cardio sans impact.");
    else if (A.lowImpact) adapt.push("Douleur aux jambes : cardio sans impact (vélo, elliptique, marche) et exercices de jambes à amplitude contrôlée.");
    if (A.lowImpact) adapt.push("Explosivité sans sauts (swing, lancers, pont fessier explosif) pour ménager tes articulations.");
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
  window.BPPlan = { mealOk, adaptMenu, nutrition, program, analyze, duration, menuKcalAvg, GOALS, nextMonday, TEMPLATES, SLOTS, estMin };
})();
