/* CORIACE — logique : dates, stockage, calculs (énergie, nutrition, sommeil, progression) */
(function () {
  const { FOODS, MEALS, DAYS, EXERCISES, DAY_TYPES, LEGACY_PLAN } = window.BP_DATA;

  // ---------- Dates (toujours en heure locale) ----------
  const pad = n => String(n).padStart(2, "0");
  const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const today = () => ymd(new Date());
  const START0 = "2026-12-21";
  // Profil actif (chaque personne a ses propres données) ; l'ancien profil sans plan généré garde le programme d'origine
  const curCore = () => (window.BPStore && window.BPStore.st && window.BPStore.st.core) || null;
  const start = () => { const c = curCore(); return (c && c.profile && /^\d{4}-\d{2}-\d{2}$/.test(c.profile.start || "") && c.profile.start) || START0; };
  // Durée du programme : estimée pour chaque personne (semaines), 12 semaines pour le profil d'origine
  const weeks = () => { const c = curCore(); const w = c && ((c.plan && +c.plan.weeks) || +c.planWeeks); return w >= 4 && w <= 52 ? w : 12; };
  const total = () => weeks() * 7;
  const isLegacy = core => { core = core || curCore(); return !(core && core.plan); };
  const WD = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const MO = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const fmtLong = s => { const d = parse(s); return WD[d.getDay()] + " " + d.getDate() + " " + MO[d.getMonth()] + " " + d.getFullYear(); };
  const MOS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const fmtShort = s => { const d = parse(s); return d.getDate() + " " + MOS[d.getMonth()]; };
  const fmtDM = s => { const d = parse(s); return pad(d.getDate()) + "/" + pad(d.getMonth() + 1); };
  const progDay = s => diffDays(start(), s) + 1; // 1..84
  const weekOf = s => Math.floor((progDay(s) - 1) / 7) + 1;
  // Type de journée selon le jour de la semaine
  // Programme perso : foot le mercredi et le dimanche (changé à la demande de l'utilisateur le 01/01/2027), récupération le vendredi
  const TYPE_BY_WD = { 1: "push", 2: "pull", 3: "foot", 4: "legs", 5: "recup", 6: "renfo", 0: "foot" };
  const dayType = (s, core) => { core = core || curCore(); return (core && core.typeOverride && core.typeOverride[s]) || (core && core.weekSet && core.weekSet[parse(s).getDay()]) || (core && core.plan && core.plan.week ? core.plan.week[parse(s).getDay()] : null) || TYPE_BY_WD[parse(s).getDay()]; };
  // Menu du jour : suit le type de journée (un jour de foot reçoit un menu « foot » avec collation d'avant-match et repas de récup)
  const menuIndex = s => { const base = ((progDay(s) - 1) % 14 + 14) % 14; const c = curCore(); if (!c || c.plan || !DAYS[base]) return base;
    const t = dayType(s, c); if (DAYS[base].t === t) return base; const w0 = base - base % 7;
    for (let k = 0; k < 7; k++) { const i = w0 + k; if (DAYS[i] && DAYS[i].t === t) return i; } return base; };
  const toMin = t => { if (!t || !/^\d{1,2}:\d{2}$/.test(t)) return null; const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const fromMin = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ":" + pad(m % 60); };
  const hm = min => { if (min == null || isNaN(min)) return "—"; const h = Math.floor(min / 60), m = Math.round(min % 60); return h + " h " + pad(m); };

  // ---------- Nombres ----------
  const num = v => { if (v === "" || v == null) return null; const n = Number(String(v).replace(",", ".")); return isFinite(n) ? n : null; };
  const r0 = v => (v == null || isNaN(v) ? "—" : Math.round(v).toLocaleString("fr-FR"));
  const r1 = v => (v == null || isNaN(v) ? "—" : (Math.round(v * 10) / 10).toLocaleString("fr-FR"));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- État par défaut ----------
  const defaultCore = () => ({
    v: 1,
    profile: { start: START0 },
    goals: { kcal: 2500, p: 160, g: 310, l: 70, f: 30, water: 2250, steps: 10000, sleepMin: 7, sleepMax: 9, targetMin: null, targetMax: null },
    goalsHistory: [],
    settings: { energyMethod: "base", baseFactor: 1.2, pal: 1.55, stepsBaseline: 2500, caffeineLimit: 400, caffeineCutoff: 8, creatineMin: 3, creatineMax: 5, photosCloud: false, beep: true },
    schedule: {}, // { push: { wake, breakfast, lunch, snack, pre, training, dinner, bed }, ... } — vide par défaut
    foods: {}, // aliments personnels ou valeurs d'étiquette { id: {name, cat, kcal, p, g, l, f, ...} }
    recipes: {}, // recettes personnelles { id: {name, items:[[foodId, g]]} }
    favorites: [],
    menuPlan: DAYS.map(d => d.m.slice()),
    portions: 1,
    shopping: { w1: {}, w2: {} },
    supp: { preName: "", preCaffeine: null, preCreatine: null, preBeta: null, preDoseLabel: "", creaProduct: "", creaDose: null, sensitivity: "élevée" },
    caffeinePresets: [
      { name: "Café (tasse)", mg: null },
      { name: "Red Bull 250 ml", mg: 80 },
      { name: "Café au lait", mg: null }
    ],
    reviews: {},
    express: {},
    typeOverride: {},
    lastWeights: {}
  });
  const seedMeasures = () => ({
    list: []
  });
  const emptyDay = date => ({ date, food: [], water: 0, steps: null, sleep: {}, checks: {}, workouts: [], football: null, cardio: null, watchKcal: null, pre: [], caffeine: [], creatine: { taken: false, g: null }, pain: {}, notes: "" });

  // ---------- Aliments ----------
  const food = (id, core) => (core && core.foods[id]) ? Object.assign({}, FOODS[id] || {}, core.foods[id], { id }) : FOODS[id];
  const allFoods = core => { const out = Object.assign({}, FOODS); for (const k in core.foods) out[k] = food(k, core); return out; };
  const macroOf = (f, g) => ({ kcal: f.kcal * g / 100, p: f.p * g / 100, g: f.g * g / 100, l: f.l * g / 100, f: (f.f || 0) * g / 100 });
  const sumM = arr => arr.reduce((a, b) => ({ kcal: a.kcal + b.kcal, p: a.p + b.p, g: a.g + b.g, l: a.l + b.l, f: a.f + b.f }), { kcal: 0, p: 0, g: 0, l: 0, f: 0 });
  const itemsMacro = (items, core) => sumM(items.map(([id, g]) => { const f = food(id, core); return f ? macroOf(f, g) : macroOf({ kcal: 0, p: 0, g: 0, l: 0, f: 0 }, 0); }));
  const scaleItems = (items, k) => items.map(([id, g]) => { if (!k || k === 1) return [id, g]; const f = FOODS[id]; let v = g * k;
    if (f && f.unit) v = Math.max(1, Math.round(v / f.unit[0])) * f.unit[0]; else v = Math.max(5, Math.round(v / 5) * 5); return [id, v]; });
  const mealMacro = (mid, core) => { const m = getMeal(mid, core); return m ? itemsMacro(m.items, core) : sumM([]); };
  // Fruits et légumes que la personne n'aime pas : remplacés dans ses menus par un autre de la même famille
  const DIS_FRUITS = ["pomme", "banane", "kiwi", "orange", "rouges", "dattes", "avocat", "citron"], DIS_VEG = ["brocoli", "hverts", "carotte", "poivron", "concombre", "tomate", "epinards", "oignon"];
  const DROP = { oignon: 1, citron: 1 };
  const disOf = core => (core && core.profile && core.profile.dislikedFoods) || [];
  const subFor = (id, dis) => { if (id === "avocat") return dis.includes("amandes") ? null : "amandes"; if (DROP[id]) return null;
    const L = DIS_FRUITS.includes(id) ? DIS_FRUITS.filter(x => !DROP[x] && x !== "avocat") : DIS_VEG.filter(x => !DROP[x]); return L.find(x => x !== id && !dis.includes(x) && FOODS[x]) || null; };
  const swapMeal = (m, core) => { const dis = disOf(core); if (!m || !dis.length || !m.items || !m.items.some(([id]) => dis.includes(id))) return m;
    const sw = []; let name = m.name; const items = [];
    m.items.forEach(([id, g]) => { if (!dis.includes(id)) { items.push([id, g]); return; } const to = subFor(id, dis); sw.push([id, to]);
      if (!to) return; const f1 = FOODS[id], f2 = FOODS[to]; const g2 = DIS_FRUITS.includes(id) || id === "avocat" ? Math.round(g * f1.kcal / f2.kcal / 5) * 5 || g : g;
      const ex = items.find(x => x[0] === to); if (ex) ex[1] += g2; else items.push([to, g2]);
      const n1 = f1.name.replace(/\s*\(.*\)|\s+surgelés/g, "").toLowerCase(), n2 = f2.name.replace(/\s*\(.*\)|\s+surgelés/g, "").toLowerCase(); name = name.replace(new RegExp(n1, "i"), n2); });
    return Object.assign({}, m, { items, name, swapped: sw }); };
  const getMeal = (mid, core) => swapMeal(getMeal0(mid, core), core || curCore());
  const getMeal0 = (mid, core) => MEALS[mid] ? (core && core.menuScale && core.menuScale !== 1 ? Object.assign({}, MEALS[mid], { items: scaleItems(MEALS[mid].items, core.menuScale) }) : MEALS[mid]) : (core && core.recipes[mid] && Object.assign({ kind: "perso", prep: null, steps: [], alt: "" }, core.recipes[mid]));
  const logMacro = item => macroOf(item.per100, item.grams);
  // ---------- Soirée ajustée : dîner + collation du soir recalculés selon les calories qui restent ----------
  // Uniquement à la baisse, chaque jour. Les autres repas encore prévus sont réservés à leur valeur normale.
  // Les aliments riches en protéines baissent moins que le reste ; la collation du soir saute en premier ; le dîner ne descend jamais sous 60 %.
  const K_SLOT = { pdj: "pdj", dej: "dej", col: "col", din: "din", col2: "col2", perso: "col" };
  const isProt = id => { const f = FOODS[id]; return !!f && f.kcal > 0 && f.p * 4 / f.kcal >= 0.35; };
  const shrink = (items, ratio, core) => {
    const kc = it => itemsMacro([it], core).kcal;
    const isVeg = id => { const f = FOODS[id]; return !!f && f.kcal < 45; };          // légumes : portion gardée (peu de calories, ils calent)
    const grp = id => isVeg(id) ? "v" : isProt(id) ? "p" : "o";
    const sumG = k => items.filter(([id]) => grp(id) === k).reduce((a, it) => a + kc(it), 0);
    const V = sumG("v"), P = sumG("p"), O = sumG("o");
    const target = (V + P + O) * ratio, kp = Math.min(1, ratio + (1 - ratio) * 0.7);
    let ko = O > 0 ? (target - V - P * kp) / O : 1; if (ko < 0.3) ko = 0.3; if (ko > 1) ko = 1;
    const kpF = O > 0 ? kp : Math.max(0.3, (target - V) / (P || 1));
    return items.map(it => { const gr = grp(it[0]); return gr === "v" ? it : scaleItems([it], gr === "p" ? Math.min(1, kpF) : ko)[0]; });
  };
  const eveningPlan = (core, day, date) => {
    const out = {}; const goal = core && core.goals && +core.goals.kcal; if (!goal || !core.menuPlan) return out;
    const menu = core.menuPlan[menuIndex(date || (day && day.date) || today())] || [];
    const food = (day && day.food) || []; const done = new Set(food.filter(i => i.validated).map(i => i.meal));
    const skipped = Object.keys((day && day.mealSkip) || {}); skipped.forEach(k => done.add(k));   // repas sautés : rien à réserver
    const list = menu.map(mid => { const m = getMeal(mid, core); return m && { mid, m, slot: K_SLOT[m.kind] || "col", kcal: itemsMacro(m.items, core).kcal }; }).filter(x => x && !done.has(x.slot));
    const eve = list.filter(x => x.slot === "din" || x.slot === "col2"); if (!eve.length) return out;
    const reserved = list.filter(x => x.slot !== "din" && x.slot !== "col2").reduce((a, x) => a + x.kcal, 0);
    const left = Math.round(goal - consumed(day).kcal - reserved), need = eve.reduce((a, x) => a + x.kcal, 0);
    if (need <= left) {                                                  // ça rentre
      // Repas sauté dans la journée : le dîner peut grossir un peu (max +30 %) pour rattraper une partie du manque
      const dinX = eve.find(x => x.slot === "din"); if (!dinX || !skipped.some(k => k !== "din" && k !== "col2")) return out;
      const up = Math.min(1.3, 1 + (left - need) / dinX.kcal); if (up < 1.08) return out;
      const items = scaleItems(dinX.m.items, up); out[dinX.mid] = { items, left, orig: dinX.kcal, kcal: itemsMacro(items, core).kcal, up: true }; return out; }
    let keep = eve.slice();
    const snack = keep.find(x => x.slot === "col2"), din = keep.find(x => x.slot === "din");
    if (snack && din && Math.max(0, left) < need * 0.6) { keep = keep.filter(x => x !== snack); out[snack.mid] = { skip: true, left, orig: snack.kcal }; }
    const kt = keep.reduce((a, x) => a + x.kcal, 0);
    let ratio = kt > 0 ? Math.max(0, left) / kt : 1; const floor = ratio < 0.6; if (ratio < 0.6) ratio = 0.6; if (ratio > 1) ratio = 1;
    keep.forEach(x => { if (ratio >= 0.99) return; const items = shrink(x.m.items, ratio, core); out[x.mid] = { items, left, orig: x.kcal, kcal: itemsMacro(items, core).kcal, floor }; });
    return out;
  };
  // Repas tel qu'il faut le servir ce jour-là (ajusté si besoin)
  const mealFor = (mid, core, plan) => { const m = getMeal(mid, core); const a = plan && plan[mid]; if (!m || !a || a.skip || !a.items) return m; return Object.assign({}, m, { items: a.items, adjusted: a }); };
  const mealForMacro = (mid, core, plan) => { const m = mealFor(mid, core, plan); return m ? itemsMacro(m.items, core) : sumM([]); };
  const consumed = day => sumM((day && day.food || []).filter(i => i.validated).map(logMacro));

  // ---------- Énergie ----------
  // Poids de référence : dernière mesure à la date ou avant
  const weightAt = (measures, date) => {
    const l = measures.list.filter(m => m.weight != null && m.date <= date).sort((a, b) => a.date < b.date ? -1 : 1);
    const c = curCore(); return l.length ? l[l.length - 1].weight : (measures.list.find(m => m.weight != null) || {}).weight || (c && c.profile && c.profile.weight) || 75;
  };
  const bmr = (w, core) => { const p = core.profile; return 10 * w + 6.25 * p.height - 5 * p.age + (p.sex === "F" ? -161 : 5); };
  const metKcal = (met, w, min) => met * 3.5 * w / 200 * min; // dépense brute
  const metActive = (met, w, min) => Math.max(0, met - 1) * 3.5 * w / 200 * min; // au-dessus du repos
  // MET indicatifs (Compendium of Physical Activities, valeurs arrondies) — fourchettes
  const MET = {
    muscu: { low: 3.5, high: 6.0, label: "Musculation (3,5 modérée → 6 intense)" },
    foot: {
      gardien: { leger: [3.5, 4.5], modere: [4.5, 5.5], intense: [5.5, 7] },
      champ: { leger: [6, 7], modere: [7, 8], intense: [9, 10.5] }
    },
    cardio: { marche: [4.5, 6.5], elliptique: [4.5, 6], velo: [5, 7] },
    walkRecup: [3, 3.5]
  };
  const footMET = fb => {
    if (!fb) return null;
    const pos = fb.position === "Gardien" ? "gardien" : "champ";
    const r = MET.foot[pos][fb.intensity || "modere"];
    if (fb.position === "Mixte (gardien + champ)") { const a = MET.foot.gardien[fb.intensity || "modere"], b = MET.foot.champ[fb.intensity || "modere"]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    return r;
  };
  const durationOf = (s, e) => { const a = toMin(s), b = toMin(e); if (a == null || b == null) return null; let d = b - a; if (d <= 0) d += 1440; return d; };
  // Activités du jour : renvoie [{label, low, high}] calories actives (MET-1)
  const activities = (day, w) => {
    const out = [];
    (day.workouts || []).forEach(wo => { if (wo.durationMin) out.push({ label: "Séance " + (DAY_TYPES[wo.type] ? DAY_TYPES[wo.type].label : ""), low: metActive(MET.muscu.low, w, wo.durationMin), high: metActive(MET.muscu.high, w, wo.durationMin) }); });
    const fb = day.football; if (fb) { const d = num(fb.duration) || durationOf(fb.start, fb.end); const m = footMET(fb); if (d && m) out.push({ label: "Football (" + (fb.position || "poste ?") + ")", low: metActive(m[0], w, d), high: metActive(m[1], w, d) }); }
    const c = day.cardio; if (c && num(c.minutes)) { const m = MET.cardio[c.type] || MET.cardio.marche; out.push({ label: "Cardio", low: metActive(m[0], w, num(c.minutes)), high: metActive(m[1], w, num(c.minutes)) }); }
    return out;
  };
  // Dépense totale : méthode cohérente unique
  const energy = (day, core, measures) => {
    const w = weightAt(measures, day.date), B = bmr(w, core), s = core.settings;
    const acts = activities(day, w);
    let tdee, low, high, parts = [], method = s.energyMethod, incomplete = [];
    if (method === "factor") {
      tdee = B * s.pal; low = tdee * 0.9; high = tdee * 1.1;
      parts = [{ label: "Métabolisme de base × facteur " + String(s.pal).replace(".", ","), v: tdee }];
    } else {
      const base = B * s.baseFactor; parts.push({ label: "Base hors sport (MB × " + String(s.baseFactor).replace(".", ",") + ")", v: base });
      const watch = num(day.watchKcal);
      if (watch != null) {
        parts.push({ label: "Calories actives (montre) — remplacent pas + activités", v: watch });
        tdee = base + watch; low = tdee * 0.93; high = tdee * 1.07;
      } else {
        const st = num(day.steps);
        let stepK = 0; if (st == null) incomplete.push("pas non renseignés"); else { stepK = Math.max(0, st - s.stepsBaseline) * w * 0.0005; parts.push({ label: "Pas au-delà de " + s.stepsBaseline.toLocaleString("fr-FR"), v: stepK }); }
        const aL = acts.reduce((a, b) => a + b.low, 0), aH = acts.reduce((a, b) => a + b.high, 0);
        acts.forEach(a => parts.push({ label: a.label + " (actif, MET − 1)", v: (a.low + a.high) / 2, range: [a.low, a.high] }));
        tdee = base + stepK + (aL + aH) / 2; low = (base + stepK) * 0.92 + aL; high = (base + stepK) * 1.08 + aH;
      }
    }
    const c = consumed(day);
    const hasFood = (day.food || []).some(i => i.validated);
    if (!hasFood) incomplete.push("aucun aliment validé");
    return { w, bmr: B, tdee, low, high, parts, acts, consumed: c, deficit: tdee - c.kcal, incomplete, method };
  };
  const deficitColor = d => d == null ? "var(--gray)" : d > 550 ? "var(--orange)" : d >= 150 ? "var(--ok)" : d >= -150 ? "var(--gray)" : "var(--blue)";
  const deficitLabel = d => d == null ? "—" : d > 550 ? "Déficit important à surveiller" : d >= 150 ? "Déficit modéré" : d >= -150 ? "Maintien estimé" : "Surplus estimé";

  // ---------- Sommeil ----------
  const sleepDur = sl => {
    if (!sl) return null;
    const start = toMin(sl.asleep) != null ? toMin(sl.asleep) : toMin(sl.bed);
    const end = toMin(sl.wake);
    if (start == null || end == null) return null;
    let d = end - start; if (d <= 0) d += 1440;
    const awake = num(sl.awakeMin) || 0;
    return Math.max(0, d - awake);
  };
  const recoveryScore = sl => {
    if (!sl) return null;
    const dur = sleepDur(sl);
    const vals = [];
    if (dur != null) vals.push(clamp((dur / 60 - 5) / 3, 0, 1) * 10);
    ["quality", "energy", "motivation"].forEach(k => { if (num(sl[k]) != null) vals.push(num(sl[k])); });
    ["fatigue", "soreness"].forEach(k => { if (num(sl[k]) != null) vals.push(10 - num(sl[k])); });
    if (!vals.length) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  };
  const recoveryAdvice = (score, sl) => {
    if (score == null) return { level: "na", text: "Renseigne ta nuit et ton ressenti pour obtenir une recommandation." };
    const fat = num(sl && sl.fatigue), sore = num(sl && sl.soreness);
    if (score < 4 || (fat != null && fat >= 8))
      return { level: "bad", text: "Récupération faible : réduis le volume aujourd'hui (−1 série par exercice, RIR 3) ou prends un jour de repos. Priorité au sommeil, à l'hydratation et aux glucides." };
    if (score < 6 || (sore != null && sore >= 7))
      return { level: "mid", text: "Récupération moyenne : séance possible mais sans aller à l'échec (RIR 2–3). Version express conseillée si tu manques d'énergie." };
    return { level: "good", text: "Bonne récupération : programme normal, RIR 1–2 sur le haut du corps." };
  };

  // ---------- Caféine / créatine ----------
  const caffeineTotal = (day, core) => {
    let mg = 0, unknown = 0;
    (day.pre || []).forEach(p => { const c = num(core.supp.preCaffeine); if (c == null) unknown++; else mg += c * (num(p.qty) || 1); });
    (day.caffeine || []).forEach(c => { const v = num(c.mg); if (v == null) unknown++; else mg += v; });
    return { mg, unknown };
  };
  const creatineTotal = (day, core) => {
    let g = 0, unknown = 0;
    (day.pre || []).forEach(p => { const c = num(core.supp.preCreatine); if (c == null) unknown++; else g += c * (num(p.qty) || 1); });
    if (day.creatine && day.creatine.taken) { const v = num(day.creatine.g) != null ? num(day.creatine.g) : num(core.supp.creaDose); if (v == null) unknown++; else g += v; }
    return { g, unknown };
  };

  // ---------- Musculation ----------
  const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
  const exFor = type => { const c = curCore(); const ses = type === "impro" ? (c && c.impro && c.impro.list) || [] : c && c.plan && c.plan.sessions ? c.plan.sessions[type] : LEGACY_PLAN && LEGACY_PLAN[type];
    if (ses) { const ids = ses.map(x => x.id); return ses.filter(x => EX[x.id]).map(x => { const e = Object.assign({}, EX[x.id], x, { day: type }); if (e.superset && !ids.includes(e.superset)) delete e.superset; return e; }); }
    return EXERCISES.filter(e => e.day === type); };
  const kneeCare = core => { core = core || curCore(); return isLegacy(core) || !!(core.profile && (core.profile.injuries || []).includes("genou")); };
  const estDuration = (list, setsOf) => {
    // 5 min échauffement + travail (≈40 s/série, ×2 si par bras) + repos + 1 min de transition/exercice + séries de montée en charge (2 min/polyarticulaire)
    let s = 300;
    list.forEach(e => {
      const n = setsOf(e); const work = e.unit === "sec" ? e.rmax : 40;
      s += n * (work * (e.perArm ? 2 : 1)) + Math.max(0, n - 1) * e.rest + e.rest * 0.5 + 60 + (e.iso ? 0 : 120);
    });
    return s / 60;
  };
  const sessionTarget = () => { const c = curCore(); return isLegacy(c) ? 60 : +(c.profile.answers && c.profile.answers.sessionMin) || 60; };
  const expressCap = () => isLegacy() ? 45 : Math.max(25, sessionTarget() - 15);
  const planSets = (type, express) => {
    const list = exFor(type);
    const sets = Object.fromEntries(list.map(e => [e.id, e.sets]));
    const c0 = curCore(), td = today();
    if (c0 && c0.deload && td >= c0.deload.from && td <= c0.deload.to) list.forEach(e => { sets[e.id] = Math.max(1, Math.round(sets[e.id] * 0.6)); });
    if (express) {
      let guard = 0;
      while (estDuration(list, e => sets[e.id]) > expressCap() && guard++ < 60) {
        let cand = list.filter(e => e.iso && sets[e.id] > 1).sort((a, b) => sets[b.id] - sets[a.id]);
        if (!cand.length) cand = list.filter((e, i) => !e.iso && i > 0 && sets[e.id] > 2).sort((a, b) => sets[b.id] - sets[a.id]);
        if (!cand.length) break; sets[cand[0].id]--;
      }
    }
    return { list, sets, minutes: estDuration(list, e => sets[e.id]) };
  };
  // ---------- Séance improvisée sur mesure ----------
  // Construite à partir du niveau, du matériel, du genou, des muscles travaillés les 2 derniers jours, de la récup et du temps dispo.
  // Les charges ne sont jamais inventées : la séance guidée propose la charge à partir de l'historique de chaque exercice.
  const IMPRO_FOCUS = {
    haut: { label: "Haut du corps", slots: ["Pectoraux", "Dos", "Épaules", "Dos", "Pectoraux", "Biceps", "Triceps"] },
    bas: { label: "Bas du corps + abdos", slots: ["Jambes", "Jambes", "Jambes", "Jambes", "Abdominaux", "Abdominaux"] },
    full: { label: "Corps complet", slots: ["Jambes", "Pectoraux", "Dos", "Épaules", "Jambes", "Abdominaux", "Biceps"] },
    bras: { label: "Bras + épaules", slots: ["Épaules", "Biceps", "Triceps", "Épaules", "Biceps", "Triceps"] }
  };
  const groupRest = (days, date) => { // jours depuis le dernier travail de chaque groupe musculaire
    const out = {}; const d0 = parse(date);
    Object.keys(days).filter(k => k <= date).forEach(k => (days[k].workouts || []).forEach(w => Object.keys(w.ex || {}).forEach(id => {
      if (!EX[id] || !(w.ex[id] || []).some(s => s.done)) return; const g = EX[id].group, n = Math.round((d0 - parse(k)) / 864e5);
      if (out[g] == null || n < out[g]) out[g] = n; })));
    return out;
  };
  const buildImpro = (days, date, opt) => {
    const c = curCore(); const legacy = isLegacy(c); const p = (c && c.profile) || {};
    const level = p.level || "intermediaire", equip = legacy ? "salle" : p.equip || "salle", knee = kneeCare(c);
    const rest = groupRest(days, date), recent = g => rest[g] != null && rest[g] <= 1;
    let focus = opt.focus;
    if (focus === "auto") { // le bloc le plus reposé
      const sc = f => IMPRO_FOCUS[f].slots.reduce((s, g) => s + Math.min(rest[g] == null ? 7 : rest[g], 7), 0) / IMPRO_FOCUS[f].slots.length;
      focus = ["haut", "bas", "full"].sort((a, b) => sc(b) - sc(a))[0];
    }
    const minutes = opt.minutes || sessionTarget();
    const sl = (days[date] && days[date].sleep) || null; const adv = recoveryAdvice(recoveryScore(sl), sl);
    const has = id => history(days, id).length > 0;
    const used = new Set(); const list = []; const notes = [];
    IMPRO_FOCUS[focus].slots.forEach((g, i) => {
      const cand = EXERCISES.filter(e => e.group === g && !used.has(e.id) && e.equip.includes(equip) && !(knee && e.knee))
        .sort((a, b) => (i < 3 ? (a.iso - b.iso) : 0) || (has(b.id) - has(a.id)));
      const e = cand[0]; if (!e) return; used.add(e.id);
      let sets = e.iso ? (level === "avance" ? 3 : level === "debutant" ? 2 : 3) : (level === "avance" ? 4 : 3);
      if (adv.level === "bad" || recent(g)) sets = Math.max(2, sets - 1);
      list.push({ id: e.id, sets, rir: adv.level === "bad" ? "RIR 3" : e.rir });
    });
    const est = () => estDuration(list.map(x => Object.assign({}, EX[x.id], x)), e => e.sets);
    while (list.length > 3 && est() > minutes) list.pop();
    const tired = IMPRO_FOCUS[focus].slots.filter((g, i, a) => a.indexOf(g) === i && recent(g));
    if (tired.length) notes.push("Déjà travaillé hier ou aujourd'hui : " + tired.join(", ") + ". Une série de moins et 2–3 répétitions en réserve sur ces muscles.");
    if (knee && IMPRO_FOCUS[focus].slots.includes("Jambes")) notes.push("Exercices qui chargent fort le genou laissés de côté.");
    if (adv.level === "bad") notes.push("Récupération faible : une série de moins par exercice, RIR 3.");
    if (!list.some(x => has(x.id))) notes.push("Nouveaux exercices pour toi : commence léger et note ta charge, l'appli s'en servira ensuite.");
    return { date, focus, minutes, level, list, notes, est: Math.round(est()) };
  };

  // Bilan des 2 semaines : l'apport calorique suit la vraie courbe de poids et les performances.
  // Seulement une PROPOSITION : rien ne change sans validation. Moyennes de pesées sur 14 jours (au moins 2 pesées par période).
  const calReview = (core, mlist, days, date) => {
    if (!core || !core.goals || !+core.goals.kcal || !core.profile) return null;
    const last = core.calReview; if (last && last.date > addDays(date, -14)) return null;
    if (date < addDays(start(), 14)) return null;
    const ws = (mlist || []).filter(m => m.weight != null && m.date <= date);
    const inR = (a, b) => ws.filter(m => m.date > a && m.date <= b).map(m => +m.weight);
    const now = inR(addDays(date, -14), date), prev = inR(addDays(date, -28), addDays(date, -14));
    if (now.length < 2 || prev.length < 2) return null;
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length, aN = avg(now), aP = avg(prev);
    const rate = (aP - aN) / aP / 2 * 100;                                   // % du poids par semaine (positif = perte)
    const ans = core.profile.answers || {}, tMax = +core.goals.targetMax, tMin = +core.goals.targetMin;
    let goal = ans.goal || (tMax && aN > tMax + 0.3 ? "perte" : tMin && aN < tMin - 0.3 ? "prise" : "maintien");
    // Performances : meilleure charge estimée (1RM) des exercices de base, 2 dernières semaines contre les 2 d'avant
    let withData = 0, down = 0;
    EXERCISES.filter(e => !e.iso).forEach(e => { const h = history(days, e.id);
      const b = (a, z) => Math.max(0, ...h.filter(x => x.date > a && x.date <= z).map(x => bestOf(x.sets).v));
      const n = b(addDays(date, -14), date), pv = b(addDays(date, -28), addDays(date, -14));
      if (n > 0 && pv > 0) { withData++; if (n < pv * 0.97) down++; } });
    const perfDown = withData >= 3 && down >= Math.ceil(withData / 2);
    const from = +core.goals.kcal, step = 150;
    const floor = Math.max(Math.round(bmr(aN, core) * 1.1 / 10) * 10, core.profile.sex === "F" ? 1200 : 1500);
    let kind = "ok", reason = "";
    if (goal === "perte" || goal === "seche" || goal === "recompo") {
      const slow = goal === "recompo" ? 0.1 : 0.25;
      if (tMax && aN <= tMax) { kind = "ok"; reason = "target"; }
      else if (rate > 1 || (perfDown && rate > slow)) { kind = "up"; reason = rate > 1 ? "fast" : "perf"; }
      else if (rate < slow && !perfDown) { kind = "down"; reason = "slow"; }
    } else if (goal === "prise") {
      const gain = -rate;
      if (gain < 0.1) { kind = "up"; reason = "slowgain"; } else if (gain > 0.5) { kind = "down"; reason = "fastgain"; }
    } else if (Math.abs(rate) > 0.3) { kind = rate > 0 ? "up" : "down"; reason = "drift"; }
    let to = kind === "up" ? from + step : kind === "down" ? from - step : from;
    if (to < floor) { to = Math.max(floor, from); if (to === from && kind === "down") { kind = "ok"; reason = "floor"; } }
    return { kind, reason, from, to, aN: Math.round(aN * 10) / 10, aP: Math.round(aP * 10) / 10, rate: Math.round(rate * 100) / 100, perfDown, withData, goal };
  };
  // Semaine de décharge : proposée seulement, jamais appliquée sans validation
  const deloadCheck = (days, date) => {
    const c = curCore(); if (c && c.deload && c.deload.to >= addDays(date, -21)) return null; // déjà fait récemment
    const wk = weekOf(date); const why = [];
    const main = EXERCISES.filter(e => !e.iso).map(e => history(days, e.id)).filter(h => h.length >= 4);
    const stuck = main.filter(h => { const v = h.map(x => bestOf(x.sets).v); const last3 = Math.max(...v.slice(-3)), before = Math.max(...v.slice(0, -3)); return last3 <= before; });
    if (main.length >= 3 && stuck.length >= Math.ceil(main.length / 2)) why.push("tes charges stagnent sur " + stuck.length + " exercices de base sur " + main.length);
    const ans = (c && c.profile && c.profile.answers) || {}, learn = ans.level === "debutant" ? 2 : 1, per = ans.level === "avance" ? 5 : 6;
    const dlWeek = isLegacy(c) ? wk >= 5 && wk % 5 === 0 : wk > learn && (wk - learn) % per === 0;
    if (dlWeek) why.push("tu es à la semaine " + wk + " du programme");
    const recent = Object.keys(days).filter(k => k <= date && k > addDays(date, -7)).map(k => recoveryScore(days[k].sleep)).filter(v => v != null);
    if (recent.length >= 4 && recent.reduce((a, b) => a + b, 0) / recent.length < 50) why.push("ta récupération est faible depuis une semaine");
    return why.length ? why : null;
  };

  // Historique par exercice à partir des journées
  const history = (days, exId) => {
    const out = [];
    Object.keys(days).sort().forEach(d => (days[d].workouts || []).forEach(wo => {
      const s = (wo.ex && wo.ex[exId]) || []; const done = s.filter(x => x.done);
      if (done.length) out.push({ date: d, sets: done });
    }));
    return out;
  };
  const e1rm = (w, r) => (w && r ? w * (1 + r / 30) : 0);
  const bestOf = sets => sets.reduce((b, s) => { const v = e1rm(num(s.w), num(s.reps)); return v > b.v ? { v, s } : b; }, { v: 0, s: null });
  // Repère de charge pour la toute première séance d'un exercice : estimation prudente (fraction du poids du corps,
  // selon le niveau et le sexe), arrondie au matériel. Ce n'est qu'un point de départ : jamais pré-rempli, à ajuster dès la 1re série.
  const START_RATIO = { bench_bb: .6, incline_bb: .5, squat_bb: .7, rdl: .6, hip_thrust: .8, leg_press: 1.4, chest_press: .5, pec_deck: .4, machine_ohp: .35,
    db_press: .2, incline_db: .17, ohp_db: .13, lat_bench: .05, lat_uni: .06, rear_fly: .05, cable_fly: .12, lat_pull: .55, seated_row: .55, tbar_row: .45, db_row: .25,
    uni_pull: .25, straight_pd: .25, face_pull: .2, shrug: .3, alt_curl: .1, hammer_seated: .11, spider_curl: .08, rope_ext: .2, dips_machine: .5, oh_uni: .08,
    leg_ext: .4, leg_curl: .35, calf: .8, goblet_squat: .25, cable_crunch: .35, pow_swing: .2, agi_farmer: .3 };
  const PER_HAND = new Set(["db_press", "incline_db", "ohp_db", "lat_bench", "lat_uni", "rear_fly", "db_row", "shrug", "alt_curl", "hammer_seated", "spider_curl", "oh_uni", "agi_farmer"]);
  const LOWER = new Set(["squat_bb", "rdl", "hip_thrust", "leg_press", "leg_ext", "leg_curl", "calf", "goblet_squat", "pow_swing"]);
  const startLoad = ex => {
    const r = START_RATIO[ex.id]; if (!r) return null;
    const c = curCore(), st = window.BPStore && window.BPStore.st, ms = st && st.measures && st.measures.list || [];
    const last = ms.filter(m => m.weight != null).sort((a, b) => a.date < b.date ? -1 : 1).pop();
    const bw = last ? +last.weight : c && c.profile && +c.profile.weight; if (!bw) return null;     // sans poids connu : pas d'estimation
    const lvl = (c && c.profile && c.profile.answers && c.profile.answers.level) || "intermediaire";
    const female = c && c.profile && c.profile.sex === "F";
    let kg = bw * r * ({ debutant: .65, intermediaire: 1, avance: 1.2 }[lvl] || 1) * (female ? (LOWER.has(ex.id) ? .75 : .55) : 1) * .85;
    const hand = PER_HAND.has(ex.id), bar = ["bench_bb", "incline_bb", "squat_bb", "rdl", "hip_thrust"].includes(ex.id);
    const step = hand ? (kg < 10 ? 1 : 2) : bar ? 2.5 : 5;
    kg = Math.max(hand ? 2 : bar ? 20 : 5, Math.round(kg / step) * step);
    return { kg, hand };
  };
  const suggestion = (ex, hist) => {
    // Blocs athlétiques : la qualité du mouvement prime, pas la charge
    if (ex.blk === "mob" || ex.blk === "calm") return { text: "Va un peu plus loin dans l'amplitude que la dernière fois, sans douleur.", up: false };
    const sl0 = !hist.length && (ex.blk === "pow" || ex.blk === "agi") ? startLoad(ex) : null, pre = sl0 ? "Repère pour démarrer : environ " + r1(sl0.kg) + " kg" + (sl0.hand ? " par main" : "") + ", à ajuster. " : "";
    if (ex.blk === "pow") return { text: pre + "Chaque répétition à fond, technique propre. Repose-toi bien entre les séries : la vitesse compte plus que la fatigue.", up: false };
    if (ex.blk === "agi") return { text: pre + (hist.length ? "Un peu plus vite ou un peu plus longtemps que la dernière fois, en gardant le contrôle." : "Trouve un rythme rapide que tu peux tenir jusqu'au bout."), up: false };
    const sl = !hist.length && ex.unit !== "sec" ? startLoad(ex) : null;
    if (sl) return { text: "Repère pour démarrer : environ " + r1(sl.kg) + " kg" + (sl.hand ? " par haltère" : "") + ". Fais la 1re série avec : si tu peux faire plus de " + (ex.rmax + 3) + " répétitions, monte un peu ; si c'est dur avant " + ex.rmin + ", baisse. C'est une estimation, ton ressenti passe avant.", up: false, start: sl.kg };
    if (!hist.length && (ex.equip || []).includes("pdc") && !START_RATIO[ex.id]) return { text: "Première séance : fais les répétitions prévues en gardant " + String(ex.rir || "RIR 1–2").replace("RIR ", "").replace("–", " à ") + " répétitions en réserve. Trop facile ? Prends la version plus difficile ou ralentis la descente.", up: false };
    if (!hist.length) return { text: "Première séance : choisis une charge qui laisse " + (isLegacy() && ex.day === "legs" ? "3" : String(ex.rir || "RIR 1–2").replace("RIR ", "").replace("—", "1 à 2")) + " répétitions en réserve et note-la.", up: false };
    const last = hist[hist.length - 1].sets;
    if (ex.unit === "sec") return { text: "Dernière fois : " + last.map(s => (s.reps || "?") + " s").join(" · "), up: false };
    const allTop = last.length >= ex.sets && last.every(s => num(s.reps) >= ex.rmax && (s.rir == null || s.rir === "" || num(s.rir) >= 1 || ex.day !== "legs"));
    if (ex.unit === "reps" && ex.equip && !ex.equip.includes("salle") && !ex.equip.includes("hal") && allTop) return { text: "Toutes les séries au maximum : passe à une variante plus difficile ou ralentis la descente (3 s).", up: true };
    const w = Math.max(...last.map(s => num(s.w) || 0));
    if (allTop && w > 0) {
      const inc = ex.iso ? (w < 20 ? 1 : 2.5) : (w < (isLegacy() ? 40 : 60) ? 2.5 : 5);
      return { text: "Toutes les séries au maximum de répétitions : propose " + r1(w + inc) + " kg (+" + r1(inc) + ") si la technique est restée propre.", up: true, w: w + inc };
    }
    return { text: "Garde " + r1(w) + " kg et vise +1 répétition sur une série.", up: false, w };
  };

  // ---------- Courses ----------
  const shoppingFor = (core, week) => {
    const days = core.menuPlan.slice(week === 1 ? 0 : 7, week === 1 ? 7 : 14);
    const tot = {};
    days.forEach(d => d.forEach(mid => { const m = getMeal(mid, core); if (!m) return; m.items.forEach(([id, g]) => { tot[id] = (tot[id] || 0) + g * (core.portions || 1); }); }));
    return tot;
  };
  const CATS = ["Viandes", "Poissons", "Œufs", "Produits laitiers", "Féculents", "Fruits", "Légumes", "Matières grasses", "Épicerie", "Boissons"];

  // ---------- Stockage ----------
  // Ordre : base Claude (db, privée à l'utilisateur) → localStorage (cet appareil) → mémoire seule.
  const LS = {
    ok: (() => { try { localStorage.setItem("__bp", "1"); localStorage.removeItem("__bp"); return true; } catch (e) { return false; } })(),
    get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } }
  };

  // Série de jours actifs, avec un joker par semaine (lundi→dimanche) : un jour raté isolé ne casse pas la série
  const isActive = (days, d) => { const x = days[d]; return !!x && ((x.food || []).some(i => i.validated) || (x.workouts || []).length > 0 || !!x.football || (x.checks && x.checks.sport === true)); };
  const monday = d => { const dt = parse(d), k = (dt.getDay() + 6) % 7; return addDays(d, -k); };
  const streakInfo = (days, date) => {
    let n = 0, d = isActive(days, date) ? date : addDays(date, -1); const jokers = [];
    for (let i = 0; i < 800; i++) {
      if (isActive(days, d)) { n++; d = addDays(d, -1); continue; }
      const prev = addDays(d, -1);
      if (n > 0 && isActive(days, prev) && !jokers.some(j => monday(j) === monday(d))) { jokers.push(d); d = prev; continue; }
      break;
    }
    const wk = monday(date), usedThisWeek = jokers.some(j => monday(j) === wk);
    return { n, jokers, usedThisWeek };
  };
  // Qualité conseillée selon le budget (0 = petit, 1 = moyen, 2 = confortable). Aucun prix : seulement le type de produit.
  const QF = ["De saison", "Bio de saison", "Bio, local et de saison"], QX = ["", "Bio", "Bio et équitable"];
  const QUALITY = {
    poulet: ["Origine France", "Label Rouge", "Fermier Label Rouge ou bio"], dinde: ["Origine France", "Label Rouge", "Fermier Label Rouge ou bio"],
    boeuf5: ["Origine France", "Race à viande, origine France", "Bio, race à viande (Charolaise, Limousine…)"],
    oeuf: ["Plein air (code 1)", "Bio (code 0)", "Bio (code 0), petit élevage fermier"], blanc: ["Œufs plein air", "Bio", "Bio"],
    saumon: ["Label Rouge", "Label Rouge ou bio", "Sauvage d'Alaska ou bio"], thon: ["Au naturel, pêche durable (MSC)", "Pêché à la canne, MSC", "Germon ou albacore pêché à la canne"], cabillaud: ["Pêche durable (MSC)", "Pêché à la ligne, MSC", "Pêche à la ligne, de petit bateau"],
    skyr: ["Nature, sans sucre ajouté", "Bio, nature", "Bio, lait de pâturage"], lait: ["", "Bio, ou lait cru de ferme", "Lait cru bio, fermier"], fblanc: ["Nature, sans additif", "Bio, nature", "Fermier au lait cru"], whey: ["Sans édulcorant ni additif", "Sans édulcorant ni additif", "Native, lait de vaches nourries à l'herbe, sans additif"],
    riz: ["", "Bio", "Basmati bio"], pates: ["", "Bio", "Bio, blé dur français"], patesc: ["", "Bio, complètes", "Bio, blé dur français"], pdt: ["Origine France", "Origine France", "Bio, origine France"], patate: ["", "Bio", "Bio"],
    pain: ["Au levain, de boulangerie", "Au levain, farine bio", "Au levain bio, farine complète ou T80"], avoine: ["Flocons 100 % avoine", "Bio", "Bio, origine France"], galette: ["Riz complet, sans additif", "Bio, riz complet seul ingrédient", "Bio, riz complet seul ingrédient"], wrap: ["Sans additif, ingrédients courts", "Bio, sans additif", "Bio, au levain si possible"],
    poischiche: ["", "Bio", "Bio, origine France"], lentilles: ["", "Bio", "Bio, origine France"], tofu: ["", "Bio", "Bio, soja français"],
    banane: QX, avocat: QX, orange: QF, kiwi: QF, pomme: QF, rouges: ["", "Bio", "Bio, origine France"], dattes: ["", "Bio", "Medjool bio"],
    huile: ["Vierge extra", "Vierge extra bio", "Vierge extra bio, première pression à froid"], amandes: ["", "Bio", "Bio, non grillées"], noix: ["", "Bio", "Bio, noix de France"],
    hverts: QF, epinards: QF, concombre: QF, tomate: QF, brocoli: QF, carotte: QF, poivron: QF, oignon: QF, citron: QF,
    coulis: ["100 % tomate, sans sucre ajouté", "Bio, 100 % tomate", "Bio, tomates françaises, 100 % tomate"], miel: ["Miel pur, pas de « préparation au miel »", "Origine France", "Miel d'apiculteur français"]
  };
  // Fromage au lait cru : proposé seulement si la personne aime le fromage et n'a pas d'intolérance au lactose
  const cheeseOk = core => { const p = (core && core.profile) || {}; if (isLegacy(core)) return false; const dis = ((p.dislikes || (p.answers && p.answers.dislikes) || "") + "").toLowerCase(); const al = p.allergies || (p.answers && p.answers.allergies) || []; return !/fromage/.test(dis) && !al.includes("lactose") && p.diet !== "vegan"; };
  // Types de journée proposés à cette personne (ceux de son programme + foot/sport + repos)
  // Horaires d'un type de journée ; une séance sans heure reprend celle des autres séances (ou du questionnaire)
  const schedFor = (core, type) => { core = core || curCore(); const sc = (core && core.schedule) || {}, s = Object.assign({}, sc[type] || {});
    const T = DAY_TYPES[type]; if (T && T.kind === "muscu" && !s.training) { const o = Object.keys(sc).map(k => sc[k]).find(x => x && x.training); const a = core.profile && core.profile.answers;
      if (o) { s.training = o.training; if (!s.trainingEnd && o.trainingEnd) s.trainingEnd = o.trainingEnd; } else if (a && a.trainStart) { s.training = a.trainStart; if (a.trainEnd) s.trainingEnd = a.trainEnd; } }
    ["wake", "bed", "breakfast", "lunch", "snack", "dinner"].forEach(k => { if (!s[k]) { const o = Object.keys(sc).map(x => sc[x]).find(x => x && x[k]); if (o) s[k] = o[k]; } });
    return s; };
  // Heures des repas calculées depuis TES horaires (lever, séance, coucher), sauf si tu as fixé une heure toi-même
  // Photos du corps : prochaine date (réglée à chaque nouvelle série de photos, toutes les 4 semaines par défaut)
  const photoNext = st => { const c = st.core || {}, L = ((st.measures && st.measures.list) || []).filter(m => m.photos && Object.keys(m.photos).length).map(m => m.date).sort();
    if (!L.length) return null; const last = L[L.length - 1], pn = c.photoNext || {}, every = pn.every || 28;
    if (pn.date && pn.last && pn.last >= last) return { date: pn.date, every, last: pn.last }; return { date: addDays(last, every), every, last }; };
  // Heures du jour : celles du planning, sauf un repas déplacé ce jour-là (day.mealTime)
  const dayMealTimes = (core, type, day) => { const mt = Object.assign({}, mealTimes(core, type)); const o = (day && day.mealTime) || {}; Object.keys(o).forEach(k => { const v = toMin(o[k]); if (v != null) mt[k] = v; }); return mt; };
  const mealTimes = (core, type) => { const sc = schedFor(core, type), T = DAY_TYPES[type] || {}; const m = t => toMin(t);
    const W = m(sc.wake) != null ? m(sc.wake) : 420, Bd = m(sc.bed) != null ? m(sc.bed) : 1380;
    const tr = T.kind === "foot" ? m(sc.foot) : T.kind === "rest" ? null : m(sc.training);
    const te = tr == null ? null : (m(T.kind === "foot" ? sc.footEnd : sc.trainingEnd) || tr + 75);
    const morning = tr != null && tr - W <= 240;
    const pdj = m(sc.breakfast) != null ? m(sc.breakfast) : morning ? Math.max(W, Math.min(W + 30, tr - 45)) : W + 30;
    const dej = m(sc.lunch) != null ? m(sc.lunch) : Math.max(690, Math.min(810, pdj + 270));
    let din = m(sc.dinner) != null ? m(sc.dinner) : Math.max(1110, Math.min(1260, Bd - 180));
    if (m(sc.dinner) == null && tr != null && !morning && te > din - 30) din = te + 45;
    let col = m(sc.snack) != null ? m(sc.snack) : tr != null && !morning && tr > dej + 120 ? tr - 75 : Math.round((dej + din) / 2 / 5) * 5;
    return { wake: W, bed: Bd, train: tr, trainEnd: te, morning, pdj, dej, col, din, col2: Math.min(Bd - 45, din + 120), perso: col }; };
  const myDayTypes = core => { core = core || curCore(); const base = d => (core.plan && core.plan.week ? core.plan.week[d] : null) || TYPE_BY_WD[d];
    const types = []; [1, 2, 3, 4, 5, 6, 0].forEach(d => { const t = base(d); if (t && !types.includes(t)) types.push(t); });
    const kinds = types.map(t => DAY_TYPES[t] && DAY_TYPES[t].kind);
    if (!kinds.includes("foot") && (isLegacy(core) || (core.profile && core.profile.answers && core.profile.answers.sport))) types.push(isLegacy(core) ? "foot" : "sport");
    if (!kinds.includes("rest")) types.push(isLegacy(core) ? "repos" : "rest");
    return { base, types: types.filter(t => DAY_TYPES[t]) }; };
  const qualityTier = core => ({ b30: 0, b50: 1, b80: 2, b80p: 2 })[core && core.profile && core.profile.budget] ?? 1;
  const quality = (id, core) => { const q = QUALITY[id]; return q ? q[qualityTier(core)] || null : null; };
  // Prénom du coach selon le profil : homme → Adam, femme → Lina
  const COACH_M = ["Adam", "Noah", "Léo", "Liam", "Sami", "Yanis", "Enzo", "Malik", "Rayan", "Hugo", "Nathan", "Elias", "Lucas", "Théo", "Karim", "Marco", "Ilyes", "Tom"];
  const COACH_F = ["Lina", "Inès", "Sarah", "Léa", "Nora", "Maya", "Jade", "Yasmine", "Emma", "Lena", "Sofia", "Kenza", "Chloé", "Alicia", "Zoé", "Amira", "Mila", "Elsa"];
  const coachList = core => (core && core.profile && core.profile.sex === "F" ? COACH_F : COACH_M);
  // Tiré au hasard une fois (puis gardé) ; si le sexe du profil change, un nouveau prénom est tiré
  const coachName = core => { const L = coachList(core); return core && L.includes(core.coach) ? core.coach : L[0]; };
  const coachPick = core => { const L = coachList(core); return L[Math.floor(Math.random() * L.length)]; };
  const coachOf = core => { const n = coachName(core); return (/^[AEIOUYÉ]/.test(n) ? "d'" : "de ") + n; };
  window.BP = { mealTimes, DIS_FRUITS, DIS_VEG, schedFor, myDayTypes, quality, qualityTier, cheeseOk, coachName, coachOf, coachPick, coachList, COACH_F, streakInfo, isActive, monday,
    FOODS, MEALS, DAYS, EXERCISES, DAY_TYPES, EX, MET, CATS,
    pad, ymd, parse, addDays, diffDays, today, start, isLegacy, kneeCare, curCore, scaleItems, eveningPlan, mealFor, mealForMacro, TYPE_BY_WD, dayMealTimes, photoNext, calReview, get TOTAL() { return total(); }, weeks, total, get START() { return start(); }, get END() { return addDays(start(), total() - 1); }, WD, MO, fmtLong, fmtShort, fmtDM, progDay, weekOf, dayType, menuIndex, toMin, fromMin, hm,
    num, r0, r1, clamp, uid, defaultCore, seedMeasures, emptyDay,
    food, allFoods, macroOf, sumM, itemsMacro, mealMacro, getMeal, logMacro, consumed,
    weightAt, bmr, metKcal, metActive, footMET, durationOf, activities, energy, deficitColor, deficitLabel,
    sleepDur, recoveryScore, recoveryAdvice, caffeineTotal, creatineTotal,
    exFor, estDuration, planSets, buildImpro, deloadCheck, IMPRO_FOCUS, groupRest, sessionTarget, expressCap, history, e1rm, bestOf, suggestion, shoppingFor, LS
  };
})();
