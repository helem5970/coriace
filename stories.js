/* Accueil « Ma journée » : la journée défile dans l'ordre, du réveil au coucher, un écran par moment.
   Tout se fait ici (nuit, repas, photo d'un plat, séance, eau, petites tâches). Les onglets donnent le détail.
   Couleur selon le moment : réveil (violet), repas (vert), séance (orange), eau (bleu), tâches (turquoise), soir (nuit). */
(function () {
  const { useState, useRef, useEffect } = React;
  const { html, Icon } = window.UI;
  const B = window.BP, S = window.BPStore, V = window.BPV;
  const KIND_TO_SLOT = { pdj: "pdj", dej: "dej", col: "col", din: "din", col2: "col2", perso: "col" };
  const SLOTN = { pdj: "Petit-déjeuner", dej: "Déjeuner", col: "Collation", din: "Dîner", col2: "Collation du soir", encas: "En-cas" };
  // En-cas rapides : portion habituelle (grammes) de quelques aliments de la base
  const SNACKS = [["banane", 120, "1 banane"], ["pomme", 150, "1 pomme"], ["orange", 150, "1 orange"], ["kiwi", 75, "1 kiwi"], ["skyr", 150, "1 pot de skyr"], ["fblanc", 150, "Fromage blanc 150 g"],
    ["amandes", 20, "Poignée d'amandes"], ["noix", 20, "Poignée de noix"], ["dattes", 24, "3 dattes"], ["whey", 30, "1 dose de whey"], ["pain", 50, "Tranche de pain"], ["oeuf", 50, "1 œuf"]];
  function Snack({ date, onClose, onOther }) {
    const core = S.full().core;
    const [added, setAdded] = useState([]);
    const add = ([id, g, label]) => { const f = B.food(id, core); if (!f) return;
      S.setDay(date, d => { d.food.push({ id: B.uid(), foodId: id, name: f.name, grams: g, per100: { kcal: f.kcal, p: f.p, g: f.g, l: f.l, f: f.f || 0 }, meal: "encas", validated: true, src: "En-cas", at: B.fromMin(new Date().getHours() * 60 + new Date().getMinutes()) }); });
      setAdded(added.concat([label + " · " + Math.round(f.kcal * g / 100) + " kcal"])); };
    return html`<div class="s-sheet" onClick=${stop} onTouchStart=${stop} onTouchEnd=${stop}>
      <div class="s-sheet-h"><b>J'ai mangé un en-cas</b><button class="s-x" aria-label="Fermer" onClick=${onClose}><${Icon} n="x" s=${18}/></button></div>
      ${(() => { const d0 = (S.full().days[date] || {}).food || [], ea = d0.filter(x => x.validated && x.meal === "encas"); return ea.length ? html`<details class="s-more" open=${ea.some(x => x.photo)}><summary>Déjà noté aujourd'hui · ${fr(ea.reduce((a, x) => a + B.logMacro(x).kcal, 0))} kcal</summary><${Eaten} list=${ea}/></details>` : null; })()}
      <p class="s-p">Un appui = ajouté à ta journée, à l'heure qu'il est.</p>
      <div class="s-pills">${SNACKS.filter(x => B.food(x[0], core)).map(x => html`<button key=${x[0]} class="s-pill" onClick=${() => add(x)}>${x[2]}</button>`)}</div>
      ${added.length ? html`<${Done}>Ajouté : ${added.join(" · ")}<//>` : null}
      <button class="s-cta ghost" onClick=${onOther}><${Icon} n="camera" s=${18}/> Autre chose (photo, texte ou à la main)</button>
      ${added.length ? html`<button class="s-cta" onClick=${onClose}>Terminé</button>` : null}
    </div>`;
  }
  const fr = n => Math.round(n || 0).toLocaleString("fr-FR");
  const dareText = n => "Coriace : " + n + " jours d'affilée sans lâcher 💪 Tu tiens combien, toi ? L'appli est gratuite : https://helem5970.github.io/coriace/";
  const stop = e => e && e.stopPropagation();

  const Gauge = ({ v, max, label, unit }) => {
    const p = max > 0 ? Math.min(100, v / max * 100) : 0;
    return html`<div class=${"sg" + (max > 0 && v > max * 1.02 && unit === "kcal" ? " over" : "")}><div class="sg-h"><span>${label}</span><b>${fr(v)}<small> / ${fr(max)} ${unit}</small></b></div><div class="sg-t"><i style=${{ width: p + "%" }}></i></div></div>`;
  };
  // Ce que j'ai vraiment mangé (photo, plat scanné, aliments) : visible quand on rouvre le repas
  const PhotoBig = ({ id }) => { const r = window.BPMedia.useMedia(id); return r && r.url ? html`<div class="s-ph"><img class="s-photo" src=${r.url} alt="Photo de ton plat"/></div>` : null; };
  const Eaten = ({ list }) => {
    if (!list || !list.length) return null;
    const pids = Array.from(new Set(list.flatMap(x => x.photos || (x.photo ? [x.photo] : []))));
    const dish = (list.find(x => x.dish) || {}).dish;
    const mac = list.reduce((a, x) => { const m = B.logMacro(x); a.kcal += m.kcal || 0; a.p += m.p || 0; return a; }, { kcal: 0, p: 0 });
    return html`<div class="td-eaten">
      ${pids.length ? html`<div class=${"s-photos n" + Math.min(pids.length, 4)}>${pids.map(id => html`<${PhotoBig} key=${id} id=${id}/>`)}</div>` : null}
      ${dish ? html`<h3>${dish}</h3>` : null}
      <p class="muted">${fr(mac.kcal)} kcal · ${fr(mac.p)} g de protéines</p>
      <ul class="td-ing">${list.map(x => html`<li key=${x.id}><span>${x.name}</span><b>${fr(x.grams)} g · ${fr(B.logMacro(x).kcal)} kcal</b></li>`)}</ul>
    </div>`;
  };
  const PhotoMini = ({ id }) => { const r = window.BPMedia.useMedia(id); return r && r.url ? html`<img class="td-ph" src=${r.url} alt=""/>` : null; };
  window.BPEaten = { Eaten: (p) => Eaten(p), PhotoMini: (p) => PhotoMini(p) };
  const PhotoThumb = ({ id }) => { const r = window.BPMedia.useMedia(id); return r && r.url ? html`<img class="s-photo s-photo-sm" src=${r.url} alt="Photo de ton plat"/>` : null; };
  const Done = ({ children }) => html`<div class="s-done"><${Icon} n="check" s=${18} w=${3}/> ${children}</div>`;

  // ---------- Photo d'un plat ----------
  // La photo reste sur le téléphone. Elle n'est envoyée à Claude que si on touche « Analyser » (version Claude de l'app).
  // Claude : texte (coach) et images (photo de plat, ticket) sont deux choses séparées. Le coach n'a pas besoin des images.
  let aiP = null, samplerP = null;
  const getAI = () => aiP || (aiP = (window.claude && window.claude.use ? Promise.resolve(window.claude.use("sample")).catch(() => null) : Promise.resolve(null)));
  const getSampler = () => samplerP || (samplerP = getAI().then(async s => { if (!s) return null; try { const l = await s.limits(); return l && l.images ? s : null; } catch (e) { return null; } }));
  // Pourquoi une fonction Claude manque : message clair au lieu de la cacher
  const AI_WHY = () => !(window.claude && window.claude.use) ? "Cette fonction marche dans la version Claude de l'app."
    : "Claude n'est pas disponible dans cette fenêtre. Ouvre le lien de l'app dans Safari ou Chrome (pas depuis l'icône de l'écran d'accueil), connecté à ton compte claude.ai, puis réessaie.";
  // Réduit la photo sur le téléphone. Plusieurs méthodes, car tous les téléphones ne lisent pas les mêmes formats (HEIC…)
  const drawTo = (src, w, h, max, q) => new Promise((res, rej) => { const k = Math.min(1, max / Math.max(w, h)); const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    c.getContext("2d").drawImage(src, 0, 0, c.width, c.height); c.toBlob(b => b ? res(b) : rej(new Error("image")), "image/jpeg", q); });
  const viaImg = (file, max, q) => new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(u); drawTo(img, img.naturalWidth || img.width, img.naturalHeight || img.height, max, q).then(res, rej); };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error("image")); };
    img.src = u;
  });
  const shrink = async (file, max, q) => {
    if (window.createImageBitmap) { try { const bm = await createImageBitmap(file, { imageOrientation: "from-image" }); try { return await drawTo(bm, bm.width, bm.height, max, q); } finally { bm.close && bm.close(); } } catch (e) { } }
    try { return await viaImg(file, max, q); } catch (e) { }
    // Dernier recours : la photo telle quelle si elle n'est pas trop lourde
    if (file && /^image\/(jpeg|png|webp)/.test(file.type) && file.size < 4.5e6) return file;
    throw new Error("image");
  };
  // Sans photo : même méthode, à partir de la description écrite
  const txtPrompt = () => PROMPT.replace("Regarde la ou les photos de ce repas et estime ce qu'il contient. S'il y a plusieurs photos, elles montrent le même repas (plusieurs assiettes, ou le même plat sous plusieurs angles) : additionne les aliments différents, mais ne compte jamais deux fois le même aliment vu sur deux photos.",
    "Il n'y a pas de photo : l'utilisateur décrit son repas par écrit. Estime ce qu'il contient à partir de sa description. S'il ne donne pas de quantité, prends une portion adulte habituelle (ex. assiette de restaurant, sandwich entier) et dis-le dans la remarque.")
    .replace("Repère chaque composant visible", "Repère chaque composant décrit").replace("Estime les portions avec des repères : une assiette plate mesure environ 26 cm, une fourchette 19 cm, une canette 33 cl, un poing fermé ≈ 250 ml, une paume ≈ 100 g de viande.", "Convertis les quantités dites (louche, cuillère, assiette, part, tranche, canette) en grammes.")
    .replace("Si la photo ne montre pas de nourriture", "Si la description ne parle pas de nourriture");
  const PROMPT = `Tu es diététicien. Regarde la ou les photos de ce repas et estime ce qu'il contient. S'il y a plusieurs photos, elles montrent le même repas (plusieurs assiettes, ou le même plat sous plusieurs angles) : additionne les aliments différents, mais ne compte jamais deux fois le même aliment vu sur deux photos.
Méthode, étape par étape :
1. Repère chaque composant visible (féculent, protéine, légumes, sauce, pain, boisson, dessert).
2. Estime les portions avec des repères : une assiette plate mesure environ 26 cm, une fourchette 19 cm, une canette 33 cl, un poing fermé ≈ 250 ml, une paume ≈ 100 g de viande. Indique des grammes cuits.
3. Tiens compte du mode de cuisson (frit, pané, grillé, vapeur) et ajoute les ingrédients cachés probables comme aliments séparés marqués "cache": true : huile ou beurre de cuisson, sauce, vinaigrette, sucre, fromage fondu. Sois réaliste, ni trop bas ni trop haut : un plat de restaurant contient souvent 1 à 2 cuillères à soupe de matière grasse.
4. Vérifie la cohérence : kcal ≈ 4 × protéines + 4 × glucides + 9 × lipides.
5. Donne une fourchette totale (kcal_min, kcal_max) qui reflète ton incertitude.
6. S'il reste une incertitude qui change vraiment le total (plus de 80 kcal), pose au maximum 3 questions très courtes avec 2 à 4 réponses courtes chacune (ex. « Cuisson ? » : « À l'huile », « Sans matière grasse »). Sinon, "questions": [].
Réponds uniquement avec un objet JSON de cette forme :
{"plat": "nom court du plat", "aliments": [{"nom": "aliment", "grammes": 150, "kcal": 200, "proteines": 20, "glucides": 10, "lipides": 8, "cache": false}], "kcal_min": 550, "kcal_max": 750, "questions": [{"q": "question courte", "options": ["réponse 1", "réponse 2"]}], "confiance": "faible" | "moyenne" | "bonne", "remarque": "phrase courte"}
Les valeurs kcal/proteines/glucides/lipides sont pour la quantité en grammes indiquée (pas pour 100 g).
Si la photo ne montre pas de nourriture, renvoie "aliments": [] et explique-le dans "remarque".`;

  function PhotoMeal({ date, slot: slot0, onClose }) {
    const [slot, setSlot] = useState(slot0);
    const [desc, setDesc] = useState("");
    const inp = useRef(null);
    const [imgs, setImgs] = useState([]);      // [{ full, thumb, url }] : jusqu'à 4 photos du même repas
    const img = imgs[0] || null, MAXP = 4;
    const [sampler, setSampler] = useState(null);
    const [st, setSt] = useState("pick");      // pick | ready | busy | result | error
    const [res, setRes] = useState(null);      // { plat, items:[{nom,g,g0,kcal,p,c,l}], confiance, remarque }
    const [err, setErr] = useState("");
    const [man, setMan] = useState({ nom: "", kcal: "", p: "" });
    const [ans, setAns] = useState({}), [portion, setPortion] = useState(1);   // réponses aux questions de l'analyse ; part mangée
    useEffect(() => { let live = true; getSampler().then(s => live && setSampler(() => s)); return () => { live = false; }; }, []);
    const [tSampler, setTSampler] = useState(null), [txt, setTxt] = useState("");
    useEffect(() => { let live = true; getAI().then(s => live && s && setTSampler(() => s)); return () => { live = false; }; }, []);
    const onFile = async ev => {
      const fs = Array.from(ev.target.files || []).slice(0, MAXP - imgs.length); ev.target.value = ""; if (!fs.length) return;
      try { const add = []; for (const f of fs) { const full = await shrink(f, 1024, 0.82), thumb = await shrink(f, 420, 0.75); add.push({ full, thumb, url: URL.createObjectURL(thumb) }); }
        setImgs(imgs.concat(add)); setErr(""); setRes(null); setSt("ready"); }
      catch (e) { setErr("Ton téléphone n'a pas pu ouvrir cette photo (format HEIC ?). Dans Réglages › Appareil photo › Formats, choisis « Le plus compatible », ou fais une capture d'écran de la photo et envoie-la."); setSt(imgs.length ? "ready" : "pick"); }
    };
    const analyse = async () => {
      setSt("busy"); setErr("");
      try {
        const qa = res && res.qs ? res.qs.filter((q, i) => ans[i]).map((q, i0) => q.q + " " + ans[res.qs.indexOf(q)]).join(" ; ") : "";
        const desc2 = [desc.trim(), qa].filter(Boolean).join(" ; ");
        const extra = desc2 ? "\n\nPrécisions données par l'utilisateur (ingrédients invisibles sur la photo, quantités, marques, réponses à tes questions) : « " + desc2.slice(0, 700) + " ». Tiens-en compte en priorité sur ce que tu crois voir, et ne repose pas une question déjà répondue." : "";
        const v = imgs.length ? await sampler.json(PROMPT + extra, { images: imgs.map(x => x.full), modelTier: "default" })
          : await tSampler.json(txtPrompt() + "\n\nDescription du repas : « " + txt.trim().slice(0, 600) + " »." + extra, { modelTier: "default" });
        const items = (v && Array.isArray(v.aliments) ? v.aliments : []).map(a => { const g0 = Math.max(1, Math.round(+a.grammes || 100)); const p = Math.max(0, +a.proteines || 0), c = Math.max(0, +a.glucides || 0), l = Math.max(0, +a.lipides || 0);
          let kcal = Math.max(0, +a.kcal || 0); const km = 4 * p + 4 * c + 9 * l; if (km > 0 && (kcal <= 0 || Math.abs(kcal - km) > Math.max(25, km * 0.2))) kcal = km;   // chiffres incohérents : on garde les macros
          return { nom: String(a.nom || "Aliment"), g: g0, g0, kcal, p, c, l, cache: !!a.cache }; });
        const qs = (v && Array.isArray(v.questions) ? v.questions : []).filter(q => q && q.q && Array.isArray(q.options) && q.options.length >= 2).slice(0, 3).map(q => ({ q: String(q.q).slice(0, 80), options: q.options.slice(0, 4).map(o => String(o).slice(0, 40)) }));
        const kmin = +v.kcal_min > 0 ? Math.round(+v.kcal_min) : null, kmax = +v.kcal_max > 0 ? Math.round(+v.kcal_max) : null;
        setRes({ plat: String(v && v.plat || "Mon plat"), items, kmin, kmax, qs, confiance: String(v && v.confiance || ""), remarque: String(v && v.remarque || "") }); setAns({}); setPortion(1);
        setSt("result");
      } catch (e) {
        setErr(e && e.code === "not_granted" ? "Analyse refusée : tu peux saisir le plat à la main." : e && e.code === "rate_limited" ? "Trop de demandes pour l'instant : réessaie dans un moment, ou saisis le plat à la main." : "L'analyse n'a pas marché. Réessaie, ou saisis le plat à la main.");
        setSt(imgs.length ? "ready" : "pick");
      }
    };
    const k = it => it.g / it.g0 * portion;
    const tot = res ? res.items.reduce((a, it) => ({ kcal: a.kcal + it.kcal * k(it), p: a.p + it.p * k(it), c: a.c + it.c * k(it), l: a.l + it.l * k(it) }), { kcal: 0, p: 0, c: 0, l: 0 }) : null;
    const base0 = res ? res.items.reduce((a, it) => a + it.kcal, 0) : 0;   // total tel qu'estimé, pour recaler la fourchette
    // Verdict : comparaison avec le repas prévu à ce créneau (ou, à défaut, avec ce qui reste dans la journée). N'invente rien : seulement les chiffres de l'appli.
    const verdict = (() => {
      if (!tot || !res.items.length) return null;
      const core = S.full().core, day = S.full().days[date] || B.emptyDay(date);
      const menu = (core.menuPlan || [])[B.menuIndex(date)] || [];
      const mid = menu.find(m => { const mm = B.getMeal(m, core); return mm && (KIND_TO_SLOT[mm.kind] || "col") === slot; });
      const eaten = B.consumed(day), goal = core.goals || {};
      const left = (+goal.kcal || 0) - eaten.kcal, after = left - tot.kcal;
      const out = [];
      let ok = true, ref = null;
      if (mid) {
        const pm = B.mealMacro(mid, core), d = tot.kcal - pm.kcal;
        ref = "Prévu : " + fr(pm.kcal) + " kcal · " + fr(pm.p) + " g de protéines.";
        if (pm.kcal > 0 && d > pm.kcal * 0.2) { ok = false; out.push("Plus copieux que prévu : " + fr(d) + " kcal de plus."); }
        else if (pm.kcal > 0 && -d > pm.kcal * 0.25) out.push("Plus léger que prévu : " + fr(-d) + " kcal de moins. Tu peux compléter plus tard.");
        if (pm.p > 0 && tot.p < pm.p * 0.75) { ok = false; out.push("Il manque environ " + fr(pm.p - tot.p) + " g de protéines par rapport au repas prévu."); }
      }
      if (goal.kcal && after < -150) { ok = false; out.push("Avec ce repas, tu dépasses ton objectif du jour de " + fr(-after) + " kcal : allège le reste de la journée."); }
      else if (goal.kcal) out.push("Il te restera " + fr(Math.max(0, after)) + " kcal pour la journée.");
      const what = slot === "col" || slot === "col2" || slot === "encas" ? "Collation" : "Repas";
      return { ok, title: ok ? what + (what === "Collation" ? " validée" : " validé") : what + " à ajuster", ref, lines: out };
    })();
    const save = async (entries, dishName) => {
      let pid = null;
      const pids = [];
      for (const x of imgs) { const id = "plat_" + B.uid(); try { await window.BPMedia.put(id, x.thumb); pids.push(id); } catch (e) { } }
      pid = pids[0] || null;
      S.setDay(date, d => { entries.forEach(x => d.food.push(Object.assign({ id: B.uid(), foodId: null, meal: slot, validated: true, src: imgs.length ? "Photo" : "Texte", dish: dishName, photo: pid, photos: pids.length > 1 ? pids : undefined }, x))); });
      onClose(true);
    };
    const addAnalysed = () => save(res.items.filter(it => it.g * portion > 0).map(it => ({ name: it.nom, grams: Math.round(it.g * portion), per100: { kcal: it.kcal / it.g0 * 100, p: it.p / it.g0 * 100, g: it.c / it.g0 * 100, l: it.l / it.g0 * 100, f: 0 } })), res.plat);
    const addManual = () => { const kc = +String(man.kcal).replace(",", "."), pr = +String(man.p).replace(",", ".") || 0; if (!(kc > 0)) return setErr("Indique au moins les calories."); save([{ name: man.nom || "Mon plat", grams: 100, per100: { kcal: kc, p: pr, g: 0, l: 0, f: 0 } }], man.nom || "Mon plat"); };
    const setG = (i, v) => setRes(Object.assign({}, res, { items: res.items.map((it, j) => j === i ? Object.assign({}, it, { g: Math.max(0, Math.round(+v || 0)) }) : it) }));
    const manual = html`<div class="s-man"><label>Nom du plat<input value=${man.nom} onInput=${e => setMan(Object.assign({}, man, { nom: e.target.value }))} placeholder="Ex. : kebab, salade…"/></label>
      <div class="s-row"><label>Calories<input inputmode="decimal" value=${man.kcal} onInput=${e => setMan(Object.assign({}, man, { kcal: e.target.value }))} placeholder="kcal"/></label>
      <label>Protéines<input inputmode="decimal" value=${man.p} onInput=${e => setMan(Object.assign({}, man, { p: e.target.value }))} placeholder="g"/></label></div>
      <button class="s-cta ghost" onClick=${addManual}>Ajouter à la main</button></div>`;

    return html`<div class="s-sheet" onClick=${stop} onTouchStart=${stop} onTouchEnd=${stop}>
      <div class="s-sheet-h"><b>${imgs.length ? "Photo de mon plat" : "Mon plat"} · ${SLOTN[slot] || "Repas"}</b><button class="s-x" aria-label="Fermer" onClick=${() => onClose(false)}><${Icon} n="x" s=${18}/></button></div>
      <div class="s-pills s-for"><small>C'est pour :</small>${["pdj", "dej", "col", "din", "col2", "encas"].map(k => html`<button key=${k} class=${"s-pill" + (slot === k ? " on" : "")} onClick=${() => setSlot(k)}>${SLOTN[k]}</button>`)}</div>
      <input ref=${inp} type="file" accept="image/*" multiple hidden onChange=${onFile}/>
      ${imgs.length ? html`<div class=${"s-photos n" + imgs.length}>${imgs.map((x, i) => html`<div key=${i} class="s-ph"><img class="s-photo" src=${x.url} alt=${"Photo " + (i + 1) + " du repas"}/>
          ${st !== "busy" ? html`<button class="s-phx" aria-label=${"Retirer la photo " + (i + 1)} onClick=${() => { const l = imgs.filter((_, j) => j !== i); setImgs(l); setRes(null); setSt(l.length ? "ready" : "pick"); }}><${Icon} n="x" s=${14}/></button>` : null}</div>`)}</div>
        ${imgs.length < MAXP && st !== "busy" ? html`<button class="s-cta ghost" onClick=${() => inp.current && inp.current.click()}><${Icon} n="camera" s=${18}/> Ajouter une photo (${imgs.length}/${MAXP})</button>` : null}` : null}
      ${err ? html`<p class="s-err">${err}</p>` : null}
      ${st === "pick" || st === "error" ? html`<p class="s-p">Tu as mangé autre chose que le menu ? Prends ton plat en photo (jusqu'à 4 photos : plusieurs assiettes ou plusieurs angles). Elles restent sur ton téléphone.</p>
        <button class="s-cta" onClick=${() => inp.current && inp.current.click()}><${Icon} n="camera" s=${18}/> Prendre la photo</button>
        ${tSampler ? html`<div class="s-txt"><small>Pas de photo ? Décris ton plat</small>
          <textarea class="inp" rows="3" maxlength="600" value=${txt} onInput=${e => setTxt(e.target.value)} placeholder="Ex. : assiette de couscous au poulet, 2 louches de semoule, pois chiches, un verre de jus d'orange"></textarea>
          <button class="s-cta" disabled=${st === "busy" || txt.trim().length < 3} onClick=${analyse}>${st === "busy" ? "Calcul en cours…" : "Calculer les calories"}</button>
          <p class="s-hint">Seul ton texte est envoyé à Claude pour l'estimation. Plus tu donnes de quantités, plus c'est précis.</p></div>` : null}
        <details class="s-more"><summary>Saisir les calories à la main</summary>${manual}</details>` : null}
      ${st === "busy" && !imgs.length ? html`<p class="s-p">Calcul en cours…</p>` : null}
      ${(st === "ready" || st === "busy") && imgs.length ? html`
        ${sampler ? html`<label class="s-desc">Précisions (facultatif)<textarea class="inp" rows="2" maxlength="500" value=${desc} onInput=${e => setDesc(e.target.value)} placeholder="Ex. : pâtes avec 100 g de fromage blanc protéiné, sauce maison sans crème…"></textarea></label>
          <button class="s-cta" disabled=${st === "busy"} onClick=${analyse}>${st === "busy" ? "Analyse en cours…" : "Analyser les calories"}</button>
          <p class="s-hint">La photo est envoyée à Claude seulement pour cette analyse. Le résultat est une estimation : tu pourras corriger les quantités.</p>` :
          html`<p class="s-hint">Analyse automatique indisponible ici. ${AI_WHY()} En attendant, note le plat à la main (calories de l'emballage, ou ton estimation).</p>`}
        ${manual}` : null}
      ${st === "result" ? html`
        <h3 class="s-res-t">${res.plat}</h3>
        ${res.items.length ? html`<div class="s-items">${res.items.map((it, i) => html`<div key=${i} class=${"s-it" + (it.g === 0 ? " off" : "")}><span>${it.nom}${it.cache ? html` <em class="s-cache">caché</em>` : null}</span>
            <label><input inputmode="numeric" aria-label=${"Grammes de " + it.nom} value=${it.g} onInput=${e => setG(i, e.target.value)}/> g</label><b>${fr(it.kcal * k(it))} kcal</b>
            <button class="s-itx" aria-label=${(it.g ? "Retirer " : "Remettre ") + it.nom} onClick=${() => setG(i, it.g ? 0 : it.g0)}>${it.g ? "×" : "↺"}</button></div>`)}</div>
          <div class="s-portion"><small>J'en ai mangé :</small>${[[0.5, "la moitié"], [0.75, "les 3/4"], [1, "tout"], [1.25, "un peu plus"]].map(([v, l]) => html`<button key=${v} class=${"s-pill" + (portion === v ? " on" : "")} onClick=${() => setPortion(v)}>${l}</button>`)}</div>
          <p class="s-p"><b>Total : ${fr(tot.kcal)} kcal · ${fr(tot.p)} g de protéines</b>${res.kmin && res.kmax && base0 > 0 ? html`<br/><small class="muted">Fourchette probable : ${fr(res.kmin * tot.kcal / base0)} à ${fr(res.kmax * tot.kcal / base0)} kcal</small>` : null}</p>
          <div class="s-macros"><span>Protéines <b>${fr(tot.p)} g</b></span><span>Glucides <b>${fr(tot.c)} g</b></span><span>Lipides <b>${fr(tot.l)} g</b></span></div>` : null}
        ${res.qs && res.qs.length ? html`<div class="s-qs"><small>Pour être plus précis :</small>${res.qs.map((q, i) => html`<div key=${i} class="s-q"><span>${q.q}</span><div>${q.options.map(o => html`<button key=${o} class=${"s-pill" + (ans[i] === o ? " on" : "")} onClick=${() => setAns(Object.assign({}, ans, { [i]: ans[i] === o ? undefined : o }))}>${o}</button>`)}</div></div>`)}
          ${Object.values(ans).some(Boolean) ? html`<button class="s-cta ghost" onClick=${analyse}>Recalculer avec mes réponses</button>` : null}</div>` : null}
        ${verdict ? html`<div class=${"s-verdict " + (verdict.ok ? "ok" : "warn")} role="status"><b><${Icon} n=${verdict.ok ? "check" : "x"} s=${16} w=${3}/> ${verdict.title}</b>
          ${verdict.ref ? html`<span>${verdict.ref}</span>` : null}${verdict.lines.map((l, i) => html`<span key=${i}>${l}</span>`)}</div>` : null}
        <p class="s-hint">Estimation de Claude${res.confiance ? " (confiance " + res.confiance + ")" : ""}${res.remarque ? " : " + res.remarque : "."} Corrige les grammes si besoin.</p>
        ${res.items.length ? html`<button class="s-cta" onClick=${addAnalysed}><${Icon} n="check" s=${18} w=${3}/> Ajouter à ma journée</button>` : null}
        <label class="s-desc">Une erreur ? Précise ici (ex. : « 2 œufs, pas 3 », « + 30 g de fromage râpé »)<textarea class="inp" rows="2" maxlength="500" value=${desc} onInput=${e => setDesc(e.target.value)}></textarea></label>
        ${desc.trim() && !Object.values(ans).some(Boolean) ? html`<button class="s-cta ghost" onClick=${analyse}>Réanalyser avec mes précisions</button>` : null}
        <button class="s-cta ghost" onClick=${() => setSt(imgs.length ? "ready" : "pick")}>${imgs.length ? "Saisir à la main" : "Modifier ma description"}</button>` : null}
    </div>`;
  }

  // ---------- La journée ----------
  function Stories({ st, date, go, openWorkout, checks }) {
    const { core, days } = st;
    const [sms2, setSms2] = useState(null);
    useEffect(() => { const f = e => setSms2(e.detail); window.addEventListener("coriace-sms", f); return () => window.removeEventListener("coriace-sms", f); }, []);
    const day = days[date] || B.emptyDay(date);
    const g = core.goals, c = B.consumed(day);
    const type = B.dayType(date, core), T = B.DAY_TYPES[type];
    const sched = B.schedFor(core, type);
    const name = (core.profile && core.profile.name) || "";
    const pd = B.progDay(date);
    const menu = (core.menuPlan || [])[B.menuIndex(date)] || [];
    const sl = B.sleepDur(day.sleep);
    const need = (g.sleepNeed || 8) * 60;
    const wake = sched.wake || "07:00", wakeM = B.toMin(wake);
    const bedRec = B.fromMin(wakeM - need - 15);
    const ex = T.kind === "muscu" ? B.exFor(type, core) : [];
    const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
    const isToday = date === B.today();
    const [nb, setNb] = useState({ bed: "", wake: "" });
    const [editNight, setEditNight] = useState(false);
    const [kg, setKg] = useState(""), [editKg, setEditKg] = useState(false);
    const [dare, setDare] = useState(null);
    const [altFor, setAltFor] = useState(null);
    const [fbForm, setFbForm] = useState(null), [jump, setJump] = useState(null);
    const [photo, setPhoto] = useState(null);
    const [editT, setEditT] = useState(null);
    const [extra, setExtra] = useState(false); // choix d'une séance improvisée
    const [imp, setImp] = useState({ focus: "auto", minutes: 0, res: null }); // { wake, start, end } pendant qu'on change ses horaires
    const [tuto, setTuto] = useState(() => { try { return !localStorage.getItem("coriace_tuto_jour"); } catch (e) { return false; } });
    useEffect(() => { const f = () => setTuto(false); addEventListener("coriace-tuto-vu", f); return () => removeEventListener("coriace-tuto-vu", f); }, []);
    const closeTuto = e => { stop(e); try { localStorage.setItem("coriace_tuto_jour", "1"); } catch (x) { } setTuto(false); };
    const done = checks ? checks.def.filter(([k]) => checks.isOn(k)).length : 0;
    const water = day.water || 0;

    // Heures de la journée : celles de ton planning, sinon des heures par défaut
    const at = (t, dflt) => { const m = B.toMin(t); return m != null ? m : dflt; };
    const trainAt = at(T.kind === "foot" ? sched.foot : sched.training, 18 * 60);
    const trainEnd = at(T.kind === "foot" ? sched.footEnd : sched.trainingEnd, trainAt + Math.max(45, B.sessionTarget() || 60));
    const morningTrain = T.kind !== "rest" && trainAt >= wakeM && trainAt - wakeM <= 4 * 60;
    // Séance du matin : le petit-déjeuner passe avant (au moins 30 min avant si possible)
    const pdjAt = sched.breakfast ? at(sched.breakfast, wakeM + 30) : morningTrain ? Math.max(wakeM, Math.min(wakeM + 30, trainAt - 30)) : wakeM + 30;
    const mealAt = B.dayMealTimes(core, type, day);
    const ate = slot => (day.food || []).filter(x => x.validated && x.meal === slot);
    const ev = B.eveningPlan(core, day, date);
    const trained = (day.workouts || []).length > 0 || !!day.football || !!(day.cardio && B.num(day.cardio.minutes)) || day.checks.sport === true || (day.extras || []).length > 0;
    const [skipOpen, setSkipOpen] = useState(false);

    const logMeal = (mid, forSlot) => S.setDay(date, d => {
      const m = B.mealFor(mid, core, ev), slot = forSlot || KIND_TO_SLOT[m.kind] || "col";
      m.items.forEach(([id, gg]) => { const f = B.food(id, core); d.food.push({ id: B.uid(), foodId: id, name: f.name, grams: gg, per100: { kcal: f.kcal, p: f.p, g: f.g, l: f.l, f: f.f || 0 }, meal: slot, validated: true, src: m.name }); });
    });

    // Alternatives : autres plats du même type, triés par calories proches du plat prévu
    const alts = (mid, kind) => { const ref = B.mealMacro(mid, core);
      return Object.keys(B.MEALS).filter(id => id !== mid && B.MEALS[id].kind === kind).map(id => ({ id, m: B.getMeal(id, core), mm: B.mealMacro(id, core) }))
        .filter(a => a.m && a.m.items.length).sort((a, b) => Math.abs(a.mm.kcal - ref.kcal) - Math.abs(b.mm.kcal - ref.kcal)).slice(0, 3); };
    const slides = [];
    // 1. Réveil
    slides.push({ k: "reveil", t: wakeM, tone: "t-dawn", done: sl != null, body: html`
      <small class="s-kick">${wake} · ${B.fmtLong(date)}${pd >= 1 && pd <= B.total() ? " · jour " + pd + "/" + B.total() : ""}</small>
      <h1 class="s-big">${nowM < 12 * 60 ? "Bonjour" : nowM < 18 * 60 ? "Salut" : "Bonsoir"}${name ? " " + name : ""}.</h1>
      ${sl != null && !editNight ? html`<${Done}>Nuit notée : ${B.hm(sl)}<//><p class="s-p">${sl >= need - 20 ? "Bonne récupération." : "Un peu court : vise " + B.hm(need) + " ce soir."}</p>
          <button class="s-link" onClick=${e => { stop(e); setNb({ bed: day.sleep.bed || "", wake: day.sleep.wake || "" }); setEditNight(true); }}>Modifier ma nuit</button>`
        : html`<p class="s-p"><b>Question du matin :</b> à quelle heure tu t'es couché et levé ?</p>
          <div class="s-row s-times"><label>Couché à<input type="time" value=${nb.bed || bedRec} onInput=${e => setNb(Object.assign({}, nb, { bed: e.target.value }))}/></label>
            <label>Levé à<input type="time" value=${nb.wake || wake} onInput=${e => setNb(Object.assign({}, nb, { wake: e.target.value }))}/></label></div>
          <button class="s-cta" onClick=${e => { stop(e); const bed = nb.bed || bedRec, wk = nb.wake || wake; S.setDay(date, d => { d.sleep = Object.assign({}, d.sleep, { bed, wake: wk }); }); setEditNight(false); }}><${Icon} n="check" s=${18} w=${3}/> Valider ma nuit</button>`}
      <p class="s-p">Aujourd'hui : <b>${T.long}</b>.</p>` });

    // 1 bis. Pesée : le jour choisi dans Rappels (lundi par défaut)
    const rw = Object.assign({ on: true, day: 1, time: "" }, (core.reminders || {}).weigh || {});
    const mlist = ((st.measures && st.measures.list) || []).filter(m => m.weight != null).sort((a, b) => a.date < b.date ? -1 : 1);
    const wToday = mlist.filter(m => m.date === date).pop();
    const wPrev = mlist.filter(m => m.date < date).pop();
    if (rw.on && (B.parse(date).getDay() === +rw.day || wToday)) {
      const saveKg = e => { stop(e); const v = +String(kg).replace(",", "."); if (!(v >= 30 && v <= 300)) return;
        S.setMeasures(m => { const l = m.list; const x = l.find(y => y.date === date && y.weight != null) || l.find(y => y.date === date);
          if (x) x.weight = v; else l.push({ id: B.uid(), date, weight: v, note: "Pesée de la semaine" }); });
        setEditKg(false); setKg(""); };
      const dd = wToday && wPrev ? Math.round((wToday.weight - wPrev.weight) * 10) / 10 : null;
      slides.push({ k: "pesee", t: wakeM + 5, tone: "t-dawn", done: !!wToday, body: html`
        <small class="s-kick">${rw.time || B.fromMin(wakeM + 10)} · pesée de la semaine</small>
        <h1 class="s-big">${wToday && !editKg ? (wToday.weight + "").replace(".", ",") + " kg" : "Monte sur la balance."}</h1>
        ${wToday && !editKg ? html`<${Done}>Poids noté${dd != null ? " · " + (dd > 0 ? "+" : "") + String(dd).replace(".", ",") + " kg depuis le " + B.fmtLong(wPrev.date) : ""}<//>
            <p class="s-p">Une pesée seule ne veut pas dire grand-chose : c'est la tendance sur plusieurs semaines qui compte. Courbe dans Progression.</p>
            <button class="s-link" onClick=${ev => { stop(ev); setKg(String(wToday.weight)); setEditKg(true); }}>Corriger mon poids</button>`
          : html`<p class="s-p">À jeun, après les toilettes, avant de boire ou manger. Toujours la même balance.</p>
            <div class="s-row s-times"><label>Mon poids (kg)<input inputmode="decimal" aria-label="Mon poids en kg" placeholder=${wPrev ? String(wPrev.weight).replace(".", ",") : "kg"} value=${kg} onClick=${stop} onInput=${ev => setKg(ev.target.value)}/></label></div>
            <button class="s-cta" disabled=${!(+String(kg).replace(",", ".") >= 30)} onClick=${saveKg}><${Icon} n="check" s=${18} w=${3}/> Noter mon poids</button>
            ${wPrev ? html`<p class="s-hint">Dernière pesée : ${String(wPrev.weight).replace(".", ",")} kg, le ${B.fmtLong(wPrev.date)}.</p>` : null}`}` });
    }

    // 2. Chaque repas du menu, à son heure
    menu.forEach(mid => {
      const m = B.mealFor(mid, core, ev); if (!m) return;
      const slot = KIND_TO_SLOT[m.kind] || "col", t = mealAt[m.kind] != null ? mealAt[m.kind] : 13 * 60;
      const eaten = ate(slot), skM = !eaten.length && (day.mealSkip || {})[slot], isDone = eaten.length > 0 || !!skM, mm = B.mealForMacro(mid, core, ev), adj = !isDone && ev[mid];
      const kc = eaten.reduce((a, x) => a + B.logMacro(x).kcal, 0);
      slides.push({ k: "m_" + mid + "_" + slot, t, tone: "t-food", done: isDone, body: html`
        <small class="s-kick">${B.fromMin(t)} · ${SLOTN[slot] || "Repas"}</small>
        ${(() => { const ph = eaten.find(x => x.photo); return ph ? html`<${PhotoThumb} id=${ph.photo}/>` : html`<div class="s-plate"><${V.Plate} items=${m.items} size=${130} seed=${mid.length}/></div>`; })()}
        ${(() => { const same = eaten.some(x => x.src === m.name); const other = isDone && !same;
          const what = other ? (eaten.find(x => x.dish) || {}).dish || (eaten[0].src && eaten[0].src !== "Photo" && eaten[0].src !== "Texte" && eaten[0].src !== "En-cas" ? eaten[0].src : eaten.map(x => x.name).slice(0, 3).join(", ")) : m.name;
          return html`<h2 class="s-mid">${what}</h2>
          <p class="s-p">${other ? html`<s>Prévu : ${m.name}</s>` : html`Prévu : ${fr(mm.kcal)} kcal · ${fr(mm.p)} g de protéines`}</p>
          ${adj ? html`<p class="s-adj">${adj.skip ? "Il te reste " + fr(Math.max(0, adj.left)) + " kcal pour la soirée : garde-les pour le dîner et saute cette collation aujourd'hui. Si tu as vraiment faim, prends-la quand même : c'est un écart, pas un drame." : adj.up ? "Repas sauté plus tôt : portions un peu plus copieuses, " + fr(adj.kcal) + " kcal au lieu de " + fr(adj.orig) + ", pour rattraper une partie du manque sans te forcer." : "Portions ajustées : " + fr(adj.kcal) + " kcal au lieu de " + fr(adj.orig) + ", pour rester dans les " + fr(Math.max(0, adj.left)) + " kcal qui te restent." + (adj.floor ? " Le dîner ne descend pas plus bas : mieux vaut un petit dépassement qu'un dîner sauté." : "")}</p>` : null}`; })()}
        ${skM ? html`<${Done}>Pas mangé aujourd'hui<//><button class="s-link" onClick=${e => { stop(e); S.setDay(date, d => { const o = Object.assign({}, d.mealSkip || {}); delete o[slot]; d.mealSkip = o; }); }}>Finalement, je le mange</button>`
        : isDone ? html`<${Done}>${SLOTN[slot] && /ollation/.test(SLOTN[slot]) ? "Collation validée" : "Repas validé"} · ${fr(kc)} kcal<//>`
        : altFor === slot ? html`<p class="s-p"><b>Autres idées pour ce ${(SLOTN[slot] || "repas").toLowerCase()}</b>, proches du prévu :</p>
          <div class="s-alts">${alts(mid, m.kind).map(a => html`<button key=${a.id} class="s-alt" onClick=${e => { stop(e); logMeal(a.id, slot); setAltFor(null); }}>
            <span><b>${a.m.name}</b><small>${fr(a.mm.kcal)} kcal · ${fr(a.mm.p)} g de protéines · ${a.m.prep} min</small></span><i>Je mange ça</i></button>`)}</div>
          ${m.alt ? html`<p class="s-hint">Ou garde ce plat avec des échanges : ${m.alt}</p>` : null}
          <button class="s-link" onClick=${e => { stop(e); setAltFor(null); }}>Retour au plat prévu</button>` : html`
          <button class="s-cta" onClick=${e => { stop(e); logMeal(mid); }}><${Icon} n="check" s=${18} w=${3}/> J'ai mangé ce repas</button>
          <div class="s-row"><button class="s-cta ghost" onClick=${e => { stop(e); setAltFor(slot); }}>Autre plat</button>
          <button class="s-cta ghost" onClick=${e => { stop(e); setPhoto(slot); }}><${Icon} n="camera" s=${18}/> Photo / à la main</button></div>
          <button class="s-link" onClick=${e => { stop(e); S.setDay(date, d => { d.mealSkip = Object.assign({}, d.mealSkip || {}, { [slot]: true }); }); }}>Je ne le mange pas aujourd'hui</button>`}
        <${Gauge} v=${c.kcal} max=${g.kcal} label="Calories du jour" unit="kcal"/>` });
    });
    if (!menu.length) slides.push({ k: "repas", t: at(sched.lunch, 750), tone: "t-food", done: ate("dej").length > 0, body: html`
      <small class="s-kick">Repas</small><h2 class="s-mid">Pas de menu prévu aujourd'hui.</h2>
      <button class="s-cta" onClick=${e => { stop(e); setPhoto("dej"); }}><${Icon} n="camera" s=${18}/> Prendre mon plat en photo</button>
      <${Gauge} v=${c.kcal} max=${g.kcal} label="Calories du jour" unit="kcal"/>` });

    // 3. Sport
    const active = day.active;
    const progTypes = core.plan && core.plan.week ? [...new Set(Object.values(core.plan.week))] : ["push", "pull", "legs"];
    const lastOf = t => { let l = null; Object.keys(st.days).forEach(k => { if (k <= date && (st.days[k].workouts || []).some(w => w.type === t) && (!l || k > l)) l = k; }); return l; };
    const extraOpts = progTypes.filter(t => B.DAY_TYPES[t] && B.DAY_TYPES[t].kind === "muscu").map(t => ({ t, last: lastOf(t) }))
      .sort((a, b) => (T.kind === "foot" ? (/legs|lower|bas/i.test(a.t) - /legs|lower|bas/i.test(b.t)) : 0) || (a.last || "") .localeCompare(b.last || ""));
    const improUI = () => imp.res ? html`<p class="s-p"><b>Ta séance sur mesure</b> · ${B.IMPRO_FOCUS[imp.res.focus].label} · ≈ ${imp.res.est} min</p>
        <ul class="s-list">${imp.res.list.map(x => html`<li key=${x.id}>${B.EX[x.id].name}<span>${x.sets} × ${B.EX[x.id].rmin === B.EX[x.id].rmax ? B.EX[x.id].rmin : B.EX[x.id].rmin + "–" + B.EX[x.id].rmax}</span></li>`)}</ul>
        ${imp.res.notes.map(n => html`<p key=${n} class="s-hint">${n}</p>`)}
        <p class="s-hint">Les charges proposées viennent de tes séances déjà notées sur chaque exercice.</p>
        <button class="s-cta" onClick=${e => { stop(e); const r = imp.res; S.setCore(c => { c.impro = { date, focus: r.focus, list: r.list }; }); setExtra(false); setImp(Object.assign({}, imp, { res: null })); setTimeout(() => openWorkout("impro"), 50); }}><${Icon} n="play" s=${18}/> Commencer cette séance</button>
        <button class="s-link" onClick=${e => { stop(e); setImp(Object.assign({}, imp, { res: null })); }}>Modifier</button>`
        : html`<p class="s-p"><b>Séance improvisée sur mesure</b> : je la construis selon ton niveau, ton matériel, ta récup et les muscles déjà travaillés.</p>
        <div class="s-pills">${[["auto", "Choisis pour moi"], ["haut", "Haut"], ["bas", "Bas"], ["full", "Complet"], ["bras", "Bras"]].map(([k, l]) => html`<button key=${k} class=${"s-pill" + (imp.focus === k ? " on" : "")} onClick=${e => { stop(e); setImp(Object.assign({}, imp, { focus: k })); }}>${l}</button>`)}</div>
        <div class="s-pills">${[30, 45, 60, 75].map(m => html`<button key=${m} class=${"s-pill" + ((imp.minutes || 60) === m ? " on" : "")} onClick=${e => { stop(e); setImp(Object.assign({}, imp, { minutes: m })); }}>${m} min</button>`)}</div>
        <button class="s-cta" onClick=${e => { stop(e); setImp(Object.assign({}, imp, { res: B.buildImpro(st.days, date, { focus: imp.focus, minutes: imp.minutes || 60 }) })); }}><${Icon} n="check" s=${18} w=${3}/> Créer ma séance</button>
        <p class="s-hint">Ou refais une séance de ton programme :</p>
        <div class="s-extra">${extraOpts.map((o, i) => html`<button key=${o.t} class=${"s-chk" + (i === 0 ? " on" : "")} onClick=${e => { stop(e); setExtra(false); openWorkout(o.t); }}><b>${B.DAY_TYPES[o.t].label}</b><span>${o.last ? "Dernière fois : " + B.fmtShort(o.last) : "Pas encore faite"}${i === 0 ? " · conseillée" : ""}</span></button>`)}</div>
        <p class="s-hint">Conseillée = celle que tu as faite il y a le plus longtemps, pour laisser récupérer les autres muscles.${T.kind === "foot" ? " Jour de foot : évite les jambes." : ""}</p>
        <button class="s-link" onClick=${e => { stop(e); setExtra(false); }}>Annuler</button>`;
    const footLink = T.kind !== "foot" && !day.football && !fbForm ? html`<button class="s-link" onClick=${e => { stop(e); setFbForm({ kind: "Five", start: "19:00", end: "20:00" }); setJump("foot_extra"); }}>Un five ou un match pas prévu aujourd'hui ? L'ajouter</button>` : null;
    slides.push({ k: "sport", t: trainAt, tone: "t-train" + (T.kind === "muscu" ? " s-ses" : ""), done: trained, body: T.kind === "muscu" ? html`
      <small class="s-kick">${B.fromMin(trainAt)} – ${B.fromMin(trainEnd)} · Séance</small>
      <h1 class="s-big">${T.label}</h1>
      ${editT ? html`<p class="s-p"><b>Tes horaires d'entraînement</b> : l'accueil range ta journée selon ces heures.</p>
        <div class="s-row s-times"><label>Réveil<input type="time" value=${editT.wake} onInput=${e => setEditT(Object.assign({}, editT, { wake: e.target.value }))}/></label>
          <label>Début<input type="time" value=${editT.start} onInput=${e => setEditT(Object.assign({}, editT, { start: e.target.value }))}/></label>
          <label>Fin<input type="time" value=${editT.end} onInput=${e => setEditT(Object.assign({}, editT, { end: e.target.value }))}/></label></div>
        <button class="s-cta" onClick=${e => { stop(e); const v = editT; if (B.toMin(v.start) == null) return; S.setCore(cc => { Object.keys(B.DAY_TYPES).filter(t => B.DAY_TYPES[t].kind === "muscu").forEach(t => { cc.schedule[t] = Object.assign({}, cc.schedule[t], { training: v.start, trainingEnd: v.end || undefined }, B.toMin(v.wake) != null ? { wake: v.wake } : {}); }); }); setEditT(null); }}><${Icon} n="check" s=${18} w=${3}/> Enregistrer pour mes jours de muscu</button>
        <button class="s-link" onClick=${e => { stop(e); setEditT(null); }}>Annuler</button>` : extra && !active ? improUI() : html`
      <p class="s-p">${ex.length} exercices · environ ${B.sessionTarget()} min</p>
      <ul class="s-exl">${ex.slice(0, 4).map(e => html`<li key=${e.id}>${window.BPMedia && window.BPMedia.ExThumb ? html`<${window.BPMedia.ExThumb} id=${e.id}/>` : null}<div><b>${e.name}</b><span>${e.sets} séries × ${e.rmin === e.rmax ? e.rmin : e.rmin + "–" + e.rmax} rép.${B.EX[e.id] && B.EX[e.id].perArm ? " / bras" : ""}</span></div></li>`)}${ex.length > 4 ? html`<li class="s-more">+ ${ex.length - 4} autre${ex.length - 4 > 1 ? "s" : ""}</li>` : null}</ul>
      ${trained ? html`<${Done}>Séance faite. Bien joué !<//>` : day.skip ? html`<${Done}>Séance non faite · ${skipLabel(day.skip.reason)}<//><button class="s-link" onClick=${e => { stop(e); S.setDay(date, d => { delete d.skip; }); }}>Finalement, je la fais</button>`
        : skipOpen ? html`<${SkipPicker} date=${date} type=${type} onClose=${() => setSkipOpen(false)}/>` : html`<button class="s-cta" onClick=${e => { stop(e); openWorkout(type); }}><${Icon} n="play" s=${18}/> ${active ? "Reprendre la séance" : "Commencer la séance"}</button>
        ${!active ? html`<button class="s-link" onClick=${e => { stop(e); setSkipOpen(true); }}>Je ne fais pas ma séance aujourd'hui</button>` : null}`}
      <button class="s-link" onClick=${e => { stop(e); setEditT({ wake, start: B.fromMin(trainAt), end: B.fromMin(trainEnd) }); }}>${sched.training ? "Changer mes horaires d'entraînement" : "Définir mes horaires d'entraînement"}</button>
      ${!trained && !active ? html`<button class="s-link" onClick=${e => { stop(e); setExtra(true); }}>Pas le temps ou envie d'autre chose ? Séance improvisée</button>` : null}${footLink}`}` : html`
      <small class="s-kick">${T.kind === "foot" || T.kind === "cardio" ? B.fromMin(trainAt) + " · " : ""}Sport</small><h1 class="s-big">${T.label}</h1>
      <p class="s-p">${T.kind === "foot" ? "Football" + (sched.foot ? " à " + sched.foot : "") + "." : T.kind === "cardio" ? (core.plan && core.plan.cardio ? core.plan.cardio.txt : "Cardio modéré 30–40 min si tu es récupéré.") : "Récupération : 20–30 min de marche, un peu de mobilité, et un bon sommeil."}</p>
      ${active ? html`<button class="s-cta" onClick=${e => { stop(e); openWorkout(active.type); }}><${Icon} n="play" s=${18}/> Reprendre ta séance ${B.DAY_TYPES[active.type].label}</button>`

        : extra ? improUI()
        : trained ? html`<${Done}>C'est fait !<//>` : day.skip ? html`<${Done}>${T.kind === "foot" ? "Pas de foot" : "Pas fait"} · ${skipLabel(day.skip.reason)}<//><button class="s-link" onClick=${e => { stop(e); S.setDay(date, d => { delete d.skip; }); }}>Finalement, j'y vais</button>`
        : skipOpen ? html`<${SkipPicker} date=${date} type=${type} onClose=${() => setSkipOpen(false)}/>` : html`<button class="s-cta" onClick=${e => { stop(e); S.setDay(date, d => { d.checks.sport = true; }); }}><${Icon} n="check" s=${18} w=${3}/> C'est fait</button>
          ${T.kind === "foot" ? html`<button class="s-link" onClick=${e => { stop(e); setSkipOpen(true); }}>Pas de foot aujourd'hui</button>` : null}`}
      ${!active && !extra ? html`<button class="s-link" onClick=${e => { stop(e); setExtra(true); }}>Envie d'aller à la salle ? Faire une séance improvisée</button>` : null}${footLink}` });

    // 3 bis. Foot pas prévu au programme (five, match…) : on l'ajoute à la journée
    if (T.kind !== "foot" && (day.football || fbForm)) {
      const fb = day.football;
      const fs = fb && B.toMin(fb.start) != null ? B.toMin(fb.start) : fbForm && B.toMin(fbForm.start) != null ? B.toMin(fbForm.start) : 19 * 60;
      slides.push({ k: "foot_extra", t: fs, tone: "t-train", done: !!fb, body: fb ? html`
        <small class="s-kick">${fb.start || ""}${fb.end ? " – " + fb.end : ""} · Football</small><h1 class="s-big">${fb.kind || "Foot"}</h1>
        <${Done}>Ajouté à ta journée${fb.start ? " à " + fb.start : ""}<//>
        <p class="s-p">Il compte dans ta dépense du jour. Ajoute ton poste et ta fatigue pour une estimation plus juste.</p>
        <button class="s-cta" onClick=${e => { stop(e); go("training", "foot"); }}>Compléter (poste, intensité, fatigue)</button>
        <button class="s-link" onClick=${e => { stop(e); S.setDay(date, d => { d.football = null; }); }}>Retirer ce foot</button>`
      : fbForm ? html`
        <small class="s-kick">Football</small><h2 class="s-mid">Un foot aujourd'hui ?</h2>
        <div class="s-pills">${["Five", "Match", "Entraînement"].map(k => html`<button key=${k} class=${"s-pill" + (fbForm.kind === k ? " on" : "")} onClick=${e => { stop(e); setFbForm(Object.assign({}, fbForm, { kind: k })); }}>${k}</button>`)}</div>
        <div class="s-row s-times"><label>Début<input type="time" value=${fbForm.start} onClick=${stop} onInput=${e => setFbForm(Object.assign({}, fbForm, { start: e.target.value }))}/></label>
          <label>Fin<input type="time" value=${fbForm.end} onClick=${stop} onInput=${e => setFbForm(Object.assign({}, fbForm, { end: e.target.value }))}/></label></div>
        <button class="s-cta" onClick=${e => { stop(e); const f = fbForm; if (B.toMin(f.start) == null) return; S.setDay(date, d => { d.football = Object.assign({}, d.football, { kind: f.kind, start: f.start, end: f.end, intensity: f.kind === "Match" ? "intense" : "modere" }); }); setFbForm(null); }}><${Icon} n="check" s=${18} w=${3}/> Ajouter à ma journée</button>
        <button class="s-link" onClick=${e => { stop(e); setFbForm(null); }}>Annuler</button>`
 : null });
    }

    // 4. Eau (milieu d'après-midi)
    slides.push({ k: "eau", t: 15 * 60, tone: "t-water", done: water >= g.water, body: html`
      <small class="s-kick">Hydratation</small>
      <h2 class="s-mid">${water >= g.water ? "Objectif d'eau atteint." : "Encore " + fr(g.water - water) + " ml à boire."}</h2>
      <${Gauge} v=${water} max=${g.water} label="Eau" unit="ml"/>
      <div class="s-row"><button class="s-cta" onClick=${e => { stop(e); S.setDay(date, d => { d.water = (d.water || 0) + 250; }); }}>+ 250 ml</button>
        <button class="s-cta ghost" onClick=${e => { stop(e); S.setDay(date, d => { d.water = (d.water || 0) + 500; }); }}>+ 500 ml</button></div>
      ${water ? html`<button class="s-undo" onClick=${e => { stop(e); S.setDay(date, d => { d.water = Math.max(0, (d.water || 0) - 250); }); }}>Je me suis trompé : − 250 ml</button>` : null}
      <${Gauge} v=${c.p} max=${g.p} label="Protéines du jour" unit="g"/>` });

    // 5. Petites tâches, puis 6. coucher
    const bedM = B.toMin(bedRec);
    if (checks) slides.push({ k: "taches", t: bedM - 60, tone: "t-task", done: done === checks.def.length, body: html`
      <small class="s-kick">Tes petites tâches · ${done}/${checks.def.length}</small>
      <h2 class="s-mid">${done === checks.def.length ? "Tout est fait. Journée bouclée !" : "Coche ce que tu as fait aujourd'hui."}</h2>
      <div class="s-checks">${checks.def.map(([k, l]) => html`<button key=${k} class=${"s-chk" + (checks.isOn(k) ? " on" : "")} onClick=${e => { stop(e); checks.toggle(k); }}><i>${checks.isOn(k) ? html`<${Icon} n="check" s=${16} w=${3}/>` : null}</i>${l}</button>`)}</div>
      <p class="s-hint">Les repas, l'eau et la séance se cochent tout seuls quand tu les valides.</p>` });
    // Série de jours actifs (au moins un repas validé, une séance ou une tâche sport) jusqu'à aujourd'hui
    const activeDay = d => { const x = st.days[d]; return !!x && ((x.food || []).some(i => i.validated) || (x.workouts || []).length > 0 || (x.checks && x.checks.sport === true)); };
    const sk = B.streakInfo(days, date), streak = sk.n;
    const backupLate = !window.claude && Object.keys(st.days).length >= 5 && (!core.lastBackup || B.diffDays(core.lastBackup, date) >= 7);
    slides.push({ k: "soir", t: bedM, tone: "t-night", done: false, body: html`
      <small class="s-kick">${bedRec} · Ce soir</small><h1 class="s-big">Au lit vers ${bedRec}.</h1>
      <p class="s-p">Pour dormir ${B.hm(need)} avant ton réveil de ${wake}. Écrans coupés 30 min avant.</p>
      ${checks ? html`<p class="s-p">Ta journée : <b>${done}/${checks.def.length}</b> tâches faites · <b>${fr(c.kcal)}</b> / ${fr(g.kcal)} kcal${done === checks.def.length ? ". Bravo, lâche rien !" : "."}</p>` : null}
      ${B.parse(date).getDay() === 0 ? html`<button class="s-cta" onClick=${e => { stop(e); go("progress", "semaine"); }}>Voir le bilan de ma semaine</button>` : null}
      ${streak >= 2 ? html`<p class="s-p">🔥 <b>${streak} jours d'affilée</b> sans lâcher.</p>
        <button class="s-cta ghost" onClick=${async e => { stop(e); const t = dareText(streak);
          if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (er) { if (er && er.name === "AbortError") return; } }
          setDare({ t, copied: false }); }}>Défier mes potes</button>
        ${dare ? html`<div class="s-dare" onClick=${stop} onTouchStart=${stop} onTouchEnd=${stop}><p class="s-p">Envoie ce message à tes potes :</p>
          <textarea class="inp" readonly rows="3" onFocus=${ev => ev.target.select()}>${dare.t}</textarea>
          <div class="s-row"><a class="s-cta" href=${"https://wa.me/?text=" + encodeURIComponent(dare.t)} target="_blank" rel="noopener">WhatsApp</a>
          <button class="s-cta ghost" onClick=${async () => { try { await navigator.clipboard.writeText(dare.t); setDare(Object.assign({}, dare, { copied: true })); } catch (er) { setDare(Object.assign({}, dare, { copied: "manuel" })); } }}>${dare.copied === true ? "Copié ✓" : "Copier"}</button></div>
          ${dare.copied === "manuel" ? html`<p class="s-hint">Copie impossible ici : appuie longuement sur le texte pour le copier.</p>` : null}</div>` : null}` : null}
      ${backupLate ? html`<p class="s-hint">${core.lastBackup ? "Dernière sauvegarde il y a " + B.diffDays(core.lastBackup, date) + " jours." : "Tu n'as jamais sauvegardé tes données."} Elles ne sont que sur ce téléphone.</p>
        <button class="s-link" onClick=${e => { stop(e); go("settings"); }}>Sauvegarder maintenant</button>` : null}
      <p class="s-hint">Demain matin, une nouvelle journée recommence ici.</p>` });

    // Ordre de la journée : du réveil au coucher
    const rel = m => (m - wakeM + 1440) % 1440;
    const rank = s => s.k === "reveil" ? -1 : s.k === "soir" ? 1e5 : s.k === "taches" ? 1e5 - 1 : rel(s.t) + (s.k === "sport" ? 0.5 : 0);
    slides.sort((a, b) => rank(a) - rank(b));

    // Écran de départ : la première étape passée et pas encore faite, sinon le moment présent
    const first = () => {
      if (!isToday) return 0;
      const nr = rel(nowM);
      const late = slides.findIndex(s => !s.done && rank(s) <= nr + 30);
      if (late >= 0) return late;
      let cur = 0; slides.forEach((s, j) => { if (rank(s) <= nr + 30) cur = j; });
      return cur;
    };
    const [i, setI] = useState(first);
    useEffect(() => { if (!jump) return; const j = slides.findIndex(x => x.k === jump); if (j >= 0) setI(j); setJump(null); }, [jump]);
    const [key, setKey] = useState(date);
    if (key !== date) { setKey(date); setI(first()); }
    const sx = useRef(null);
    const n = slides.length, s = slides[Math.min(i, n - 1)];
    const move = d => setI(x => Math.max(0, Math.min(n - 1, x + d)));
    useEffect(() => { const k = e => { if (e.target.closest && e.target.closest("input,textarea,select")) return; if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [n]);
    const tap = e => { if (photo || tuto || e.target.closest("button,input,label,select,a,summary,details")) return; const r = e.currentTarget.getBoundingClientRect(); move(e.clientX - r.left < r.width * 0.33 ? -1 : 1); };

    return html`<section class=${"stories " + s.tone} onClick=${tap}
        onTouchStart=${e => { sx.current = photo || e.target.closest("input,select") ? null : e.touches[0].clientX; }} onTouchEnd=${e => { if (sx.current == null) return; const dx = e.changedTouches[0].clientX - sx.current; sx.current = null; if (Math.abs(dx) > 50) { e.preventDefault(); move(dx < 0 ? 1 : -1); } }}
        aria-roledescription="carrousel" aria-label="Ta journée, du réveil au coucher">${sms2 ? html`<${CoachSms} who=${B.coachName(core)} text=${sms2} kind="tip" onClose=${() => setSms2(null)}/>` : null}
      <div class="s-bars">${slides.map((x, j) => html`<button key=${x.k} aria-label=${"Écran " + (j + 1) + (x.done ? " (fait)" : "")} class=${(j <= i ? "on" : "") + (x.done ? " ok" : "")} onClick=${e => { stop(e); setI(j); }}></button>`)}</div>
      <div class="s-body" key=${s.k}>${s.body}</div>
      <div class="s-foot"><button class="s-nav" aria-label="Écran précédent" disabled=${i === 0} onClick=${e => { stop(e); move(-1); }}>‹</button>
        <span>Ma journée · ${i + 1}/${n}</span>
        ${i < n - 1 ? html`<button class="s-nav next" onClick=${e => { stop(e); move(1); }}>Suivant ›</button>` : html`<span class="s-end">Détails plus bas ↓</span>`}</div>
      ${photo === "snack" ? html`<${Snack} date=${date} onClose=${() => setPhoto(null)} onOther=${() => setPhoto("encas")}/>` : photo ? html`<${PhotoMeal} date=${date} slot=${photo} onClose=${() => setPhoto(null)}/>` : null}
      <button class="s-snack" onClick=${e => { stop(e); setPhoto("snack"); }}>+ En-cas${ate("encas").length ? " · " + fr(ate("encas").reduce((a, x) => a + B.logMacro(x).kcal, 0)) + " kcal" : ""}</button>
      ${window.claude ? html`<button class="s-snack s-coach" onClick=${e => { stop(e); window.dispatchEvent(new Event("coriace-coach")); }}><${Icon} n="chat" s=${14}/> ${B.coachName(core)}</button>` : null}
      ${tuto ? html`<div class="s-tuto" onClick=${closeTuto}><div><b>Ta journée, du réveil au coucher</b>
        <p>Chaque écran = un moment de ta journée, dans l'ordre : réveil, repas, séance, eau, petites tâches, coucher.</p>
        <p>Glisse vers la gauche ou touche <b>Suivant</b> pour avancer. Tu réponds et tu valides directement ici. Tu as mangé autre chose ? Prends ton plat en photo.</p>
        <p>Pour plus de détails, utilise les onglets en bas (Musculation, Nutrition…).</p><button class="s-cta">Compris</button></div></div>` : null}
    </section>`;
  }

  // Coach : questions à Claude (version Claude uniquement, via le compte de l'utilisateur : pas de clé, rien à payer en plus)
  // Accueil simplifié : une seule page. Calories restantes, puis la journée à cocher en un geste.
  const isTodayFn = d => d === B.today();
  // ---------- Message du coach façon SMS : conseil le matin (selon la veille et le programme), citation quand la journée est bouclée ----------
  const QUOTES = ["Ta perception crée ta réalité. Vois-toi déjà là où tu veux aller.", "La discipline, c'est choisir ce que tu veux le plus plutôt que ce que tu veux maintenant.",
    "Un jour à la fois. C'est comme ça qu'on construit un corps, et un mental.", "Personne ne voit les jours ordinaires. Ce sont eux qui font les résultats.",
    "La motivation te lance. L'habitude te fait tenir.", "Tu n'as pas besoin d'être parfait, juste de revenir chaque jour.", "Le progrès est silencieux. Un matin, le miroir te le dira.",
    "Ce que tu fais aujourd'hui, ton corps s'en souviendra demain.", "Dur aujourd'hui, fort demain.", "Chaque journée validée est une promesse tenue envers toi-même.",
    "Tu es plus fort que tes excuses.", "Le corps suit là où le mental décide d'aller.", "La régularité bat le talent quand le talent n'est pas régulier.", "Bien joué. Repose-toi, demain on remet ça."];
  // Phrases du coach selon la journée : victoire, humour, série, fatigue, matin, retour après un raté
  const PH = {"win": ["Journée bouclée. Ton futur toi te dit merci.", "Tu n'as pas eu de la chance aujourd'hui. Tu as eu de la discipline.", "Un jour de plus où tu as tenu parole envers toi-même.", "Les résultats aiment les gens réguliers. Aujourd'hui, tu en fais partie.", "Personne ne t'a vu le faire. C'est justement ça qui compte.", "Petite victoire aujourd'hui, grosse différence dans trois mois.", "Le corps suit toujours ce que la tête a décidé.", "Tu viens de voter pour la personne que tu veux devenir.", "Rien d'extraordinaire aujourd'hui. Juste tout ce qu'il fallait. C'est ça, la force.", "La motivation t'a peut-être lâché. Toi, tu n'as pas lâché.", "Ce soir, tu peux dormir fier. C'est le meilleur oreiller.", "Ta perception crée ta réalité. Aujourd'hui, tu t'es vu gagnant, et tu as gagné.", "Pas besoin d'être parfait. Il fallait juste être là. Tu étais là.", "Chaque case cochée, c'est une brique. Tu construis quelque chose de solide.", "Aujourd'hui, l'excuse a perdu. Toi, tu as gagné.", "La version de toi qui abandonne n'a pas été invitée aujourd'hui.", "Le plus dur, ce n'est pas un jour parfait. C'est de le refaire demain.", "Tu ne t'entraînes pas pour aujourd'hui. Tu t'entraînes pour qui tu seras.", "Le confort a frappé à la porte. Tu n'as pas ouvert.", "Mission du jour : accomplie. Agent CORIACE, repos mérité."], "fun": ["Tes muscles viennent d'envoyer une demande d'ami à ta discipline. Acceptée.", "Le canapé a appelé. J'ai dit que tu étais occupé à devenir une légende.", "Même ton frigo est fier de toi. Bon, surtout le skyr.", "Alerte : niveau de flemme aujourd'hui = zéro. Un record.", "Si la régularité était un sport, tu serais déjà sélectionné.", "Ta gourde pense que vous êtes en couple. Je n'ai pas osé lui dire.", "Aujourd'hui, les excuses ont pris un jour de congé. Elles reviennent jamais, j'espère.", "Tu as fait tout ça et il n'est même pas minuit. Frimeur.", "Ton miroir va bientôt demander un autographe.", "J'ai vérifié : la flemme t'a cherché toute la journée. Elle ne t'a pas trouvé.", "Les protéines sont arrivées à destination. Les muscles signent le bon de livraison.", "À ce rythme, il va falloir racheter des t-shirts. Une taille au-dessus, aux épaules.", "Bonne nouvelle : tu es officiellement plus têtu que ta flemme.", "Tes objectifs ont été validés. Ils demandent s'ils peuvent être un peu plus durs demain.", "Je dirais bien « bravo », mais tu commences à avoir l'habitude."], "streak": ["Ta série grandit. Ne la casse pas pour un petit plaisir de cinq minutes.", "Une semaine complète. À ce stade, ce n'est plus de la motivation, c'est ton style de vie.", "Les habitudes, au début, on les porte. Ensuite, ce sont elles qui te portent.", "Ta série, c'est la preuve que tu es capable. Garde-la comme un trophée.", "Jour après jour, sans bruit. C'est comme ça qu'on devient coriace.", "Ton record de série te regarde. Il commence à avoir peur.", "Les gens appellent ça de la volonté. Toi, tu sais que c'est juste une habitude bien installée.", "Encore un jour coché. Ton calendrier commence à ressembler à une œuvre d'art."], "tired": ["Fatigué, mais tu l'as fait quand même. Ça vaut double.", "Ce soir, la meilleure séance, c'est ton lit. Couche-toi tôt.", "Le muscle grandit pendant que tu dors. Alors dors, champion.", "Les jours sans énergie, ce sont ceux qui construisent le mental.", "Petite forme, grande tête. Bravo d'avoir tenu.", "Aujourd'hui tu as tenu avec peu de sommeil. Demain, offre-toi une vraie nuit.", "Même ton café est impressionné.", "Fatigue d'un jour, fierté pour longtemps."], "morning": ["Pas besoin d'avoir envie. Il suffit de commencer.", "Une journée réussie, c'est juste une suite de petits choix réussis.", "Le premier rep de la journée, c'est te lever. Déjà fait.", "Aujourd'hui, fais au moins une chose dont ton toi de ce soir sera fier.", "Le café est prêt, le plan aussi. Il ne manque que toi.", "Vise propre, pas parfait.", "Aujourd'hui compte. Pas plus que les autres jours, mais pas moins non plus.", "Ta perception crée ta réalité : décide ce matin que ce sera une bonne journée.", "Debout, légende. Le canapé t'attendra, lui.", "Un verre d'eau maintenant. Ton cerveau te dira merci dans dix minutes."], "comeback": ["Un jour raté ne fait pas une semaine ratée. On repart.", "Ne rate jamais deux fois de suite. C'est la seule règle.", "Hier, c'est hier. Aujourd'hui, c'est une page blanche.", "Les champions tombent aussi. Ils se relèvent juste plus vite.", "Pas de culpabilité, pas de rattrapage. Juste le plan d'aujourd'hui.", "Le retour est toujours plus fort que la chute.", "Ta flemme a gagné une manche. Le match, c'est toi qui le gagnes."]};
  const pickPh = (k, seed) => { const L = PH[k] || PH.win; return L[((seed % L.length) + L.length) % L.length]; };
  // Séance faite = séance guidée, foot, cardio, ou bouton « C'est fait »
  const didTrain = d => !!d && ((d.workouts || []).length > 0 || !!d.football || !!(d.cardio && B.num(d.cardio.minutes)) || !!(d.checks && d.checks.sport === true));
  // Humeur du jour : fatigue (nuit courte), série longue, retour après un jour raté
  const dayMood = (st, date) => { const { core, days } = st, y = B.addDays(date, -1), yd = days[y];
    const dur = B.sleepDur(days[date] && days[date].sleep); if (dur != null && dur < 390) return "tired";
    const Ty = B.DAY_TYPES[B.dayType(y, core)] || {};
    if (yd && Ty.kind === "muscu" && !didTrain(yd)) return "comeback";
    if (B.streakInfo(days, date).n >= 7) return "streak"; return null; };
  function morningTip(st, date) {
    const { core, days } = st, y = B.addDays(date, -1), yd = days[y], g = core.goals || {};
    const T = B.DAY_TYPES[B.dayType(date, core)] || {}, Ty = B.DAY_TYPES[B.dayType(y, core)] || {};
    const mt = B.mealTimes(core, B.dayType(date, core));
    const today = T.kind === "muscu" ? (mt.morning ? "Séance " + (T.label || "") + " à " + B.fromMin(mt.train) + " : petit-déj léger vers " + B.fromMin(mt.pdj) + ", puis go." : "Aujourd'hui : " + (T.long || T.label) + ". Mange ton repas 1 h 30 à 2 h avant la séance.") : T.kind === "rest" || /repos/i.test(T.label || "") ? "Jour de repos : marche 30 minutes, c'est aujourd'hui que tes muscles se construisent." : "Aujourd'hui, suis ton plan repas : un appui sur « Mangé » à chaque repas suffit.";
    if (!yd) return today;
    const cy = B.consumed(yd), logged = (yd.food || []).some(x => x.validated), worked = didTrain(yd);
    const dur = B.sleepDur(days[date] && days[date].sleep);
    if (dur != null && dur < 390) return "Nuit courte (" + Math.floor(dur / 60) + " h " + String(dur % 60).padStart(2, "0") + ") : garde 3 répétitions en réserve aujourd'hui et couche-toi 30 min plus tôt ce soir.";
    if (Ty.kind === "muscu" && !worked) return "Hier, la séance est passée à la trappe. Pas grave : aujourd'hui on repart, sans chercher à tout rattraper.";
    if (logged && g.p && cy.p < g.p * .8) return "Hier : " + Math.round(cy.p) + " g de protéines sur " + Math.round(g.p) + ". Ajoute un skyr ou 2 œufs à ton petit-déj aujourd'hui.";
    if (logged && (yd.water || 0) < (g.water || 2500) * .6) return "Hier, seulement " + String(Math.round((yd.water || 0) / 100) / 10).replace(".", ",") + " L d'eau. Garde une gourde près de toi dès ce matin.";
    if (logged && g.kcal && cy.kcal > g.kcal + 300) return "Hier, un peu au-dessus (" + Math.round(cy.kcal) + " kcal). Aujourd'hui, on reste sur le plan, sans sauter de repas pour compenser.";
    if (worked) return "Belle séance hier 👊 " + today;
    return today;
  }
  window.BPTip = { morningTip, dayMood: (st, d) => dayMood(st, d) };
  function CoachSms({ who, text, kind, extra, onClose }) {
    const [typing, setTyping] = useState(true);
    useEffect(() => { const a = setTimeout(() => setTyping(false), 1100), b = setTimeout(onClose, extra ? 14000 : 11000); return () => { clearTimeout(a); clearTimeout(b); }; }, []);
    return ReactDOM.createPortal(html`<div class=${"sms" + (kind === "quote" ? " quote" : "")} role="status" onClick=${e => { e.stopPropagation(); onClose(); }}>
      <div class="sms-av" data-l=${who.charAt(0)}>${who.charAt(0)}</div>
      <div class="sms-b"><div class="sms-h"><b>${who}</b><small>${kind === "quote" ? "ta citation du soir" : "maintenant"}</small></div>
        ${typing ? html`<div class="sms-typing"><i></i><i></i><i></i></div>` : (kind === "quote" ? html`<p>« ${text} »</p>` : html`<p>${text}</p>${extra ? html`<p class="sms-x">${extra}</p>` : null}`)}</div>
    </div>`, document.body);
  }

  // Séance non faite : on la note avec une raison (la journée est complète, le coach ne relance plus)
  const SKIP_R = [["blessure", "Blessure / douleur"], ["fatigue", "Fatigue"], ["malade", "Malade"], ["temps", "Pas le temps"], ["annule", "Match / séance annulé"], ["autre", "Autre raison"]];
  const skipLabel = k => (SKIP_R.find(r => r[0] === k) || [k, k])[1];
  // Déplacer un repas ce jour-là (appui long sur la ligne, ou « Changer l'heure »)
  function MovePicker({ slot, label, cur, base, moved, onPick, onClose }) {
    const [t, setT] = useState(cur); const ref = useRef(null);
    useEffect(() => { if (ref.current && ref.current.scrollIntoView) ref.current.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, []);
    const shift = d => { const m = B.toMin(t); if (m == null) return; setT(B.fromMin(Math.max(0, Math.min(1439, m + d)))); };
    return html`<div class="td-skip td-move" ref=${ref}>
      <b>Déplacer : ${label}</b><small class="muted">Pour aujourd'hui seulement. Ta journée se remet dans l'ordre.</small>
      <div class="chips">${[[-60, "−1 h"], [-30, "−30 min"], [30, "+30 min"], [60, "+1 h"]].map(([d, l]) => html`<button key=${d} class="chip" onClick=${() => shift(d)}>${l}</button>`)}</div>
      <label class="td-move-t">Nouvelle heure <input type="time" value=${t} onInput=${e => setT(e.target.value)}/></label>
      <div class="s-row"><button class="btn" onClick=${() => onPick(t === base ? null : t)}>Déplacer à ${t}</button><button class="btn ghost" onClick=${onClose}>Annuler</button></div>
      ${moved ? html`<button class="s-link" onClick=${() => onPick(null)}>Remettre à l'heure prévue (${base})</button>` : null}
    </div>`;
  }
  // Petit mot du coach quand une séance ou un foot n'est pas fait : encourager, et un conseil simple selon la raison
  const CHEER = {
    blessure: ["Bien de l'avoir noté. Mets la zone au repos et reste à l'écoute : si ça ne passe pas en quelques jours, un kiné ou un médecin. Le haut du corps ou la marche restent souvent possibles si ça ne tire pas.",
      "Une blessure, ça se soigne, ça ne se force pas. Repos de la zone, glace si ça gonfle, et on reprend plus léger quand ça va mieux. Prends soin de toi."],
    malade: ["Soigne-toi d'abord : dors, bois beaucoup, mange simple. Le corps récupère mieux au repos qu'à la salle. On reprend dès que tu te sens mieux.",
      "Malade = repos, c'est le bon choix. Pas de rattrapage à faire : quand tu vas mieux, tu reprends ton programme normalement."],
    fatigue: ["Un jour off quand tu es cuit, c'est intelligent, pas paresseux. Couche-toi tôt ce soir, et demain tu repars plus fort.",
      "Écouter sa fatigue, c'est aussi s'entraîner. Une petite marche de 15 min si tu as envie, sinon repos total et bonne nuit."],
    temps: ["Pas le temps aujourd'hui, ça arrive. Même 10 min de pompes, squats ou marche comptent. Sinon on se rattrape à la prochaine.",
      "Journée chargée ? Pas grave. Garde tes repas et ton sommeil bien calés, c'est déjà une grosse partie du boulot."],
    annule: ["Match annulé ? Profites-en pour une marche ou 15 min de mobilité, et garde l'énergie pour la prochaine.",
      "Annulé, ce n'est pas toi qui lâches. Repos actif ce soir, et on est prêts pour la suite."],
    autre: ["Noté. Un jour sans, ça ne casse rien : c'est la régularité sur les semaines qui compte. On se retrouve à la prochaine.",
      "Pas de souci. L'important, c'est de revenir à la prochaine séance. Je compte sur toi."]
  };
  const skipCheer = (r, foot, date) => { const L = CHEER[r] || CHEER.autre; const t = L[(new Date(date).getDate() + (foot ? 1 : 0)) % L.length];
    return foot && r === "temps" ? "Pas de foot aujourd'hui, ça arrive. Une petite marche ou 10 min de mobilité, et tu seras frais pour le prochain match." : t; };
  function SkipPicker({ date, type, onClose }) {
    const [r, setR] = useState(null), [note, setNote] = useState(""), ref = useRef(null);
    useEffect(() => { try { ref.current && ref.current.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { } }, []);
    return html`<div class="td-skip" ref=${ref} onClick=${e => e.stopPropagation()}>
      <b>${(B.DAY_TYPES[type] || {}).kind === "foot" ? "Pourquoi pas de foot aujourd'hui ?" : "Pourquoi tu ne fais pas ta séance aujourd'hui ?"}</b>
      <div class="td-skip-r">${SKIP_R.map(([k, l]) => html`<button key=${k} class=${"chip" + (r === k ? " on" : "")} onClick=${() => setR(k)}>${l}</button>`)}</div>
      ${r ? html`<input class="td-skip-n" placeholder=${r === "blessure" ? "Où ? (ex. cheville droite, au foot)" : "Un mot si tu veux (facultatif)"} value=${note} maxLength=${120} onInput=${e => setNote(e.target.value)}/>` : null}
      ${r === "blessure" ? html`<p class="td-skip-h">Repos de la zone touchée. Si la douleur est forte, gonfle, ou ne baisse pas en quelques jours, consulte (médecin ou kiné). À la reprise, commence plus léger.</p>` : r === "fatigue" ? html`<p class="td-skip-h">Un jour de repos de temps en temps, c'est normal. Si la fatigue revient souvent, regarde ton sommeil et tes calories.</p>` : r === "malade" ? html`<p class="td-skip-h">Repos et hydratation. Reprends quand tu n'as plus de fièvre, avec une séance plus légère.</p>` : null}
      <div class="s-row"><button class="s-cta" disabled=${!r} onClick=${() => { if (!r) return; S.setDay(date, d => { d.skip = { reason: r, note: note.trim(), type }; }); onClose(); const txt = skipCheer(r, (B.DAY_TYPES[type] || {}).kind === "foot", date); setTimeout(() => window.dispatchEvent(new CustomEvent("coriace-sms", { detail: txt })), 350); }}>Noter</button>
        <button class="s-cta ghost" onClick=${onClose}>Annuler</button></div></div>`;
  }

  function Today({ st, date, go, openWorkout }) {
    const { core, days } = st;
    const [skipAsk, setSkipAsk] = useState(false);
    const day = days[date] || B.emptyDay(date);
    const g = core.goals, c = B.consumed(day);
    const type = B.dayType(date, core), T = B.DAY_TYPES[type];
    const sched = B.schedFor(core, type);
    const name = (core.profile && core.profile.name) || "";
    const menu = (core.menuPlan || [])[B.menuIndex(date)] || [];
    const [sheet, setSheet] = useState(null); // { mid, slot } | { alts, mid, slot }
    const [photo, setPhoto] = useState(null);
    const [kg, setKg] = useState("");
    const [dare, setDare] = useState(null);
    const ate = slot => (day.food || []).filter(x => x.validated && x.meal === slot);
    const ev = B.eveningPlan(core, day, date);
    const kcalOf = list => list.reduce((a, x) => a + B.logMacro(x).kcal, 0);
    const trained = (day.workouts || []).length > 0 || !!day.football || !!(day.cardio && B.num(day.cardio.minutes)) || day.checks.sport === true || (day.extras || []).length > 0;
    const at = (t, d) => { const m = B.toMin(t); return m != null ? m : d; };
    const mealAt = B.dayMealTimes(core, type, day);
    const logMeal = (mid, forSlot) => S.setDay(date, d => {
      const m = B.mealFor(mid, core, ev), slot = forSlot || KIND_TO_SLOT[m.kind] || "col";
      m.items.forEach(([id, gg]) => { const f = B.food(id, core); d.food.push({ id: B.uid(), foodId: id, name: f.name, grams: gg, per100: { kcal: f.kcal, p: f.p, g: f.g, l: f.l, f: f.f || 0 }, meal: slot, validated: true, src: m.name }); });
    });
    const unlog = slot => S.setDay(date, d => { d.food = d.food.filter(x => !(x.validated && x.meal === slot)); });
    const skipMeal = (slot, on) => S.setDay(date, d => { const o = Object.assign({}, d.mealSkip || {}); if (on) o[slot] = true; else delete o[slot]; d.mealSkip = o; });
    const moveMeal = (slot, t) => S.setDay(date, d => { const o = Object.assign({}, d.mealTime || {}); if (t) o[slot] = t; else delete o[slot]; d.mealTime = o; });
    const [moveAsk, setMoveAsk] = useState(null);
    const alts = (mid, kind) => { const ref = B.mealMacro(mid, core);
      return Object.keys(B.MEALS).filter(id => id !== mid && B.MEALS[id].kind === kind && window.BPPlan.mealOk(id, core.profile)).map(id => ({ id, m: B.getMeal(id, core), mm: B.mealMacro(id, core) }))
        .filter(a => a.m && a.m.items.length).sort((a, b) => Math.abs(a.mm.kcal - ref.kcal) - Math.abs(b.mm.kcal - ref.kcal)).slice(0, 3); };
    const activeDay = d => { const x = days[d]; return !!x && ((x.food || []).some(i => i.validated) || (x.workouts || []).length > 0 || (x.checks && x.checks.sport === true)); };
    const sk = B.streakInfo(days, date), streak = sk.n;
    const [open, setOpen] = useState({});
    const left = Math.round((g.kcal || 0) - c.kcal), pct = g.kcal ? Math.min(100, c.kcal / g.kcal * 100) : 0;
    const water = day.water || 0;
    const nowM = new Date().getHours() * 60 + new Date().getMinutes();

    // La journée, dans l'ordre des heures
    const rows = [];
    menu.forEach(mid => { const m = B.mealFor(mid, core, ev); if (!m) return; const slot = KIND_TO_SLOT[m.kind] || "col"; const eaten = ate(slot); const mm = B.mealForMacro(mid, core, ev); const adj = !eaten.length && ev[mid];
      const dish = eaten.length && !eaten.some(x => x.src === m.name) ? ((eaten.find(x => x.dish) || {}).dish || (eaten[0].src && eaten[0].src !== "Photo" && eaten[0].src !== "Texte" ? eaten[0].src : eaten.map(x => x.name).slice(0, 2).join(", "))) : null;
      const skM = !eaten.length && (day.mealSkip || {})[slot], tm = mealAt[slot] || 990, moved = (day.mealTime || {})[slot];
      rows.push({ k: slot, t: tm, done: eaten.length > 0 || !!skM, ph: (eaten.find(x => x.photo) || {}).photo, title: SLOTN[slot], meal: true, sub: skM ? "Pas mangé aujourd'hui" : (moved ? "🕐 " + moved + " · " : "") + (dish ? dish + " · " + fr(kcalOf(eaten)) + " kcal" : adj && adj.skip ? m.name + " · à sauter ce soir (calories atteintes)" : m.name + " · " + fr(eaten.length ? kcalOf(eaten) : mm.kcal) + " kcal" + (adj ? " · ajusté" : "")),
        act: eaten.length || skM ? null : "Mangé", act2: eaten.length || skM || !(isTodayFn(date) ? tm <= nowM : date < B.today()) ? null : "Sauté", onAct2: () => skipMeal(slot, true),
        onAct: () => logMeal(mid), onOpen: () => setSheet({ mid, slot }), onHold: () => setMoveAsk(slot), onUndo: () => skM ? skipMeal(slot, false) : unlog(slot) }); });
    if (T.kind === "muscu") { const ta = at(sched.training, 1080);
      const sk = !trained && day.skip;
      rows.push({ k: "sport", t: ta, done: trained || !!sk, title: "Séance " + T.label, sub: sk ? "Non faite · " + skipLabel(sk.reason) + (sk.note ? " (" + sk.note + ")" : "") : (sched.training ? sched.training + " · " : "") + B.sessionTarget() + " min",
        act: trained || sk ? null : day.active ? "Reprendre" : "Go", act2: trained || sk || day.active ? null : "Pas fait", onAct2: () => setSkipAsk(true),
        onAct: () => openWorkout(day.active ? day.active.type : type), onUndo: sk ? () => S.setDay(date, d => { delete d.skip; }) : null, onOpen: () => sk ? setSkipAsk(false) : openWorkout(day.active ? day.active.type : type) }); }
    else if (T.kind === "foot" || day.football) { const skF = !day.football && T.kind === "foot" && day.skip;
      rows.push({ k: "foot", t: at(sched.foot, 1140), done: !!day.football || !!skF, title: "Football", sub: skF ? "Pas de foot · " + skipLabel(skF.reason) + (skF.note ? " (" + skF.note + ")" : "") : sched.foot ? "à " + sched.foot : "Note ton match",
        act: day.football || skF ? null : "Noter", act2: day.football || skF || T.kind !== "foot" ? null : "Pas fait", onAct2: () => setSkipAsk(true),
        onAct: () => go("training", "foot"), onUndo: skF ? () => S.setDay(date, d => { delete d.skip; }) : null, onOpen: () => go("training", "foot") }); }
    // Ta nuit : un appui le matin (heures habituelles), sinon on touche pour modifier
    const usual = { bed: sched.bed || "23:00", wake: sched.wake || "07:00" };
    if (isTodayFn(date) && !(day.sleep && day.sleep.wake) && nowM < 14 * 60)
      rows.push({ k: "nuit", t: at(usual.wake, 420) - 1, done: false, title: "Ta nuit", sub: usual.bed + " → " + usual.wake + " ?", act: "OK", onAct: () => S.setDay(date, d => { d.sleep = Object.assign({}, d.sleep, usual); }), onOpen: () => go("sleep") });
    // Photos du corps : rappel 2 jours avant la date prévue, jusqu'à ce que les photos soient prises
    { const pn = isTodayFn(date) && B.photoNext(st); const phToday = ((st.measures && st.measures.list) || []).some(m => m.date === date && m.photos && Object.keys(m.photos).length);
      if (pn && (phToday ? pn.last === date : B.diffDays(date, pn.date) <= 2)) { const dd = B.diffDays(date, pn.date);
        rows.push({ k: "photos", t: at(usual.wake, 420) + 12, done: phToday, title: "Photos du corps", sub: phToday ? "Faites · prochaines le " + B.fmtShort(pn.date) : dd > 0 ? (dd === 1 ? "Demain" : "Dans " + dd + " jours") + " · face, profil, dos" : dd === 0 ? "Aujourd'hui · face, profil, dos, même lumière" : "En retard de " + (-dd) + " j · face, profil, dos",
          act: phToday || dd > 0 ? null : "Prendre", onAct: () => go("progress", "photos"), onOpen: () => go("progress", "photos") }); } }
    // Pré-workout : seulement les jours de salle, 30 à 45 min avant la séance ; jamais dans la ligne du matin
    const isPre = x => /pr[ée][\s-]?(work ?out|training|entra[iî]nement)|booster/i.test(x.name || "") || x.id === "pre" || x.id === "preworkout";
    const allSup = core.suppList || [], preSup = allSup.filter(isPre);
    if (preSup.length && T.kind === "muscu") {
      const tkP = x => !!(day.supps && day.supps[x.id]), ta = at(sched.training, 1080), doneP = preSup.every(tkP);
      const setP = v => S.setDay(date, d => { d.supps = Object.assign({}, d.supps); preSup.forEach(x => { d.supps[x.id] = v; }); });
      rows.push({ k: "supp_pre", t: ta - 45, done: doneP, title: "Pré-workout", sub: "Entre " + B.fromMin(Math.max(0, ta - 45)) + " et " + B.fromMin(Math.max(0, ta - 30)) + " · 30 à 45 min avant la salle", act: doneP ? null : "Pris", onAct: () => setP(true), onUndo: () => setP(false), onOpen: () => go("supplements") }); }
    // Après une séance du matin : protéines dans l'heure (skyr ou yaourt protéiné). Le soir s'ajuste ensuite pour rester dans le total.
    const POST = "Après la séance", postDone = (day.food || []).some(x => x.validated && x.src === POST);
    // Séance marquée « non faite » : pas de prise d'après-séance (sauf si déjà prise), la journée reste celle du menu
    if (T.kind === "muscu" && mealAt.morning && mealAt.trainEnd != null && mealAt.dej - mealAt.trainEnd >= 120 && (postDone || !(day.skip && !trained))) {
      rows.push({ k: "post", t: mealAt.trainEnd + 15, done: postDone, title: POST, sub: "Skyr ou yaourt protéiné · 150 g ≈ 16 g de protéines", act: postDone ? null : "Pris",
        onAct: () => S.setDay(date, d => { const f = B.food("skyr", core); d.food.push({ id: B.uid(), foodId: "skyr", name: f.name, grams: 150, per100: { kcal: f.kcal, p: f.p, g: f.g, l: f.l, f: f.f || 0 }, meal: "encas", validated: true, src: POST }); }),
        onUndo: () => S.setDay(date, d => { d.food = d.food.filter(x => x.src !== POST); }), onOpen: () => go("nutrition") }); }
    const sup = allSup.filter(x => !isPre(x));
    if (sup.length) { const tk = x => x.id === "creatine" ? !!(day.creatine && day.creatine.taken) : !!(day.supps && day.supps[x.id]);
      const setAll = v => S.setDay(date, d => { d.supps = Object.assign({}, d.supps); sup.forEach(x => { if (x.id === "creatine") d.creatine = Object.assign({}, d.creatine, { taken: v }); else d.supps[x.id] = v; }); });
      const allT = sup.every(tk);
      rows.push({ k: "supp", t: at(usual.wake, 420) + 40, done: allT, title: "Compléments", sub: sup.map(x => x.name).join(", "), act: allT ? null : "Pris", onAct: () => setAll(true), onUndo: () => setAll(false), onOpen: () => go("supplements") }); }
    // Séances en plus (improvisées, ou une autre que celle prévue) et activités ajoutées (à la main ou par le coach), à leur heure
    (day.workouts || []).forEach((w, i) => { if (w.type === type && T.kind === "muscu") return; const DT = B.DAY_TYPES[w.type] || {};
      rows.push({ k: "wo" + i, t: B.toMin(w.start) != null ? B.toMin(w.start) : 720, done: true, title: w.type === "impro" ? "Séance improvisée" : "Séance " + (DT.label || ""), sub: (w.start ? w.start + " · " : "") + (w.durationMin ? w.durationMin + " min" : "faite"), onOpen: () => go("training") }); });
    (day.extras || []).forEach(x => rows.push({ k: "x_" + x.id, t: B.toMin(x.time) != null ? B.toMin(x.time) : 720, done: true, title: x.label, sub: [x.time, x.min ? x.min + " min" : null, x.src === "coach" ? "ajouté par " + B.coachName(core) : null].filter(Boolean).join(" · "),
      onUndo: () => S.setDay(date, d => { d.extras = (d.extras || []).filter(y => y.id !== x.id); }), onOpen: () => { } }));
    rows.sort((a, b) => a.t - b.t);
    const doneN = rows.filter(r => r.done).length;

    // Pesée : seulement le jour choisi (lundi par défaut)
    const rw = Object.assign({ on: true, day: 1 }, (core.reminders || {}).weigh || {});
    const wToday = ((st.measures && st.measures.list) || []).filter(m => m.date === date && m.weight != null).pop();
    const weighDay = rw.on && B.parse(date).getDay() === +rw.day;
    const saveKg = () => { const v = +String(kg).replace(",", "."); if (!(v >= 30 && v <= 300)) return;
      S.setMeasures(m => { const x = m.list.find(y => y.date === date); if (x) x.weight = v; else m.list.push({ id: B.uid(), date, weight: v, note: "Pesée de la semaine" }); }); setKg(""); };

    // Le petit mot du coach : une phrase, selon ta journée (rien d'inventé : calculé sur ce que tu as noté)
    const TIPS = ["Une assiette simple : moitié légumes, un quart féculents, un quart protéines.", "Un verre d'eau avant chaque repas : facile, et ça cale.", "Envie de grignoter ? Attends 10 minutes avec un verre d'eau. Souvent, ça passe.",
      "Le sommeil fait partie de l'entraînement : vise 7 à 9 h.", "Tu n'as pas besoin d'être parfait, juste régulier.", "Mange lentement : ton corps met 20 minutes à sentir qu'il est calé.", "Monte les escaliers aujourd'hui : chaque pas compte."];
    const doy = Math.floor((B.parse(date) - new Date(B.parse(date).getFullYear(), 0, 0)) / 864e5);
    const protLeft = Math.round((g.p || 0) - c.p), waterGoal = g.water || 2500;
    const sportRow = rows.find(r => r.k === "sport");
    // Journée déjà lancée : quelque chose de fait, ou plus de 3 h après le lever
    const started = rows.some(r => r.done && r.k !== "nuit") || nowM > mealAt.wake + 180;
    // Selon où tu en es : pas commencé, en route, en retard sur un repas, ou fini
    const lateAll = rows.filter(r => !r.done && r.k !== "nuit" && r.k !== "pesee" && r.t <= nowM).sort((x, y) => y.t - x.t);
    const lateRow = lateAll.find(r => ["pdj", "dej", "din", "sport", "foot"].includes(r.k)) || lateAll[0];
    const firstTodo = rows.filter(r => !r.done && r.k !== "nuit").sort((x, y) => x.t - y.t)[0];
    const nextRow = rows.filter(r => !r.done && r.t > nowM).sort((x, y) => x.t - y.t)[0];
    // Avis du coach sur les calories de la journée : jamais culpabilisant, adapté à l'objectif
    const kv = (() => { const goalK = (core.profile && core.profile.goal) || "perte", gain = ["prise", "perf"].includes(goalK), tgt = g.kcal || 0, eat = c.kcal || 0, d = Math.round(eat - tgt), r = tgt ? eat / tgt : 1;
      const lvl = r > 1.15 ? "hi" : r > 1.05 ? "mid" : r > 1 ? "low" : r >= 0.8 ? "ok" : "under";
      const ring = { low: "Juste au-dessus : rien de grave. Garde simplement un œil sur la suite de la journée.", mid: gain ? "Au-dessus de ton objectif : pour prendre du muscle, ça reste correct." : "Un peu au-dessus aujourd'hui. Si tu as encore faim : légumes, soupe ou une protéine maigre.", hi: gain ? "Bien au-dessus : ça arrive. Reste sur des repas simples pour la suite." : "Grosse journée : ça arrive à tout le monde. Pour la suite : de l'eau, des légumes, et on reprend le plan demain." }[lvl] || "";
      const night = lvl === "ok" ? "Pile dans ton objectif aujourd'hui (" + fr(eat) + " / " + fr(tgt) + " kcal) 👌 C'est exactement comme ça que les résultats arrivent."
        : lvl === "low" ? "Quasiment pile : +" + fr(d) + " kcal, c'est dans la marge. Bonne journée."
        : lvl === "mid" ? (gain ? "+" + fr(d) + " kcal au-dessus : pour ta prise de muscle, ça ne pose aucun problème." : "+" + fr(d) + " kcal au-dessus aujourd'hui. Rien de grave : sur une semaine, ça se lisse. Demain, on suit simplement le plan.")
        : lvl === "hi" ? (gain ? "+" + fr(d) + " kcal au-dessus : ça arrive. Demain, retour à ton plan, sans rien changer d'autre." : "+" + fr(d) + " kcal au-dessus aujourd'hui. Une journée ne défait pas tes progrès. Surtout, ne compense pas en sautant un repas demain : reprends ton plan normalement, bois bien et dors bien.")
        : eat > 0 ? (gain ? "Il te manque " + fr(-d) + " kcal pour progresser : un en-cas avant de dormir (skyr, amandes, banane)." : "Seulement " + fr(eat) + " kcal aujourd'hui. Trop peu manger fait perdre du muscle et donne faim demain : un en-cas protéiné ce soir si tu as faim.") : "";
      const dinDone = (day.food || []).some(x => x.validated && (x.meal === "din" || x.meal === "col2"));
      return { lvl, ring, night: lvl === "under" && !dinDone ? "" : night }; })();
    const evening = isTodayFn(date) ? nowM >= 20 * 60 + 30 : true;
    const tip = !isTodayFn(date) ? null : evening && kv.night && c.kcal > 0 ? (doneN === rows.length && rows.length ? "Journée bouclée 🔥 " : "") + kv.night : doneN === rows.length && rows.length ? "Journée bouclée. Bravo 🔥"
      : !rows.some(r => r.done && r.k !== "nuit") && nowM < mealAt.wake + 180 ? "On démarre : " + (firstTodo || rows[0]).title.toLowerCase() + " d'abord. Un appui suffit."
      : sportRow && !sportRow.done && sportRow.t - nowM > 0 && sportRow.t - nowM <= 120 ? "Séance dans moins de 2 h : sac prêt et un grand verre d'eau."
      : lateRow ? lateRow.title + " pas encore noté" + (lateRow.k === "sport" ? "e" : "") + ". " + (lateRow.k === "sport" ? "Même 20 min, ça compte." : "Tu l'as mangé ? Touche « Mangé ».")
      : nowM >= 960 && protLeft >= 40 ? "Il te manque " + protLeft + " g de protéines : un skyr ou 2 œufs et c'est bon."
      : nowM >= 900 && water < waterGoal / 2 ? "Seulement " + String(Math.round(water / 100) / 10).replace(".", ",") + " L d'eau : un grand verre maintenant."
      : doneN > 0 && nextRow ? doneN + "/" + rows.length + " déjà fait 👊 Prochain : " + nextRow.title.toLowerCase() + " vers " + B.fromMin(nextRow.t) + "."
      : TIPS[doy % TIPS.length];
    const holdRef = useRef(null);
    const Row = r => html`<div key=${r.k} class=${"td-row" + (r.done ? " ok" : "") + (r.meal ? " hold" : "")}>
        <button class="td-ck" aria-label=${r.done ? r.title + " : fait" + (r.onUndo ? ", toucher pour annuler" : "") : r.title + " : marquer comme fait"} onClick=${() => r.done ? r.onUndo && r.onUndo() : r.onAct()}>${r.done ? html`<${Icon} n="check" s=${18} w=${3}/>` : null}</button>
        <button class=${"td-t" + (r.ph ? " has-ph" : "")} onClick=${e => { if (holdRef.current === "fired") { holdRef.current = null; return; } r.onOpen(); }} onContextMenu=${r.onHold ? e => e.preventDefault() : null}
          onPointerDown=${r.onHold ? () => { clearTimeout(holdRef.t); holdRef.current = null; holdRef.t = setTimeout(() => { holdRef.current = "fired"; try { navigator.vibrate && navigator.vibrate(15); } catch (e) { } r.onHold(); }, 550); } : null}
          onPointerUp=${r.onHold ? () => clearTimeout(holdRef.t) : null} onPointerLeave=${r.onHold ? () => clearTimeout(holdRef.t) : null} onPointerCancel=${r.onHold ? () => clearTimeout(holdRef.t) : null}>${r.ph ? html`<${PhotoMini} id=${r.ph}/>` : null}<span><b>${r.title}</b><small>${r.sub}</small></span></button>
        ${r.act2 ? html`<button class="td-act ghost" onClick=${r.onAct2}>${r.act2}</button>` : null}${r.act ? html`<button class="td-act" onClick=${r.onAct}>${r.act}</button>` : null}</div>`;
    const SECT = [["m", "Matin", 0, 660], ["mi", "Midi", 660, 990], ["s", "Soir", 990, 2000]];
    // Récap du soir : la récompense de la journée
    const allDoneDay = rows.length && doneN === rows.length;
    const showRecap = isTodayFn(date) ? (allDoneDay || nowM >= 19 * 60 + 30) && doneN > 0 : doneN > 0;
    const recap = !showRecap ? null : html`<div class=${"td-recap" + (allDoneDay ? " win" : "")}>
      ${allDoneDay ? html`<div class="td-conf" aria-hidden="true">${["🎉", "🔥", "💪", "✨", "🎉", "⭐"].map((e, k) => html`<i key=${k} style=${{ "--k": k }}>${e}</i>`)}</div>` : null}
      <small>${allDoneDay ? "Journée validée" : "Ta journée"}</small>
      <b>${allDoneDay ? "✅ Tout est fait" : doneN + "/" + rows.length + " fait"}</b>
      <div class="td-rc"><span><b>${fr(c.kcal)}</b>/${fr(g.kcal)} kcal</span><span><b>${fr(c.p)}</b>/${fr(g.p)} g prot.</span>${rows.some(r => r.k === "sport" || r.k === "foot") || trained ? html`<span><b>${trained ? "✓" : "—"}</b> ${T.kind === "muscu" ? "séance" : "sport"}</span>` : html`<span><b>😴</b> jour de repos</span>`}<span><b>🔥 ${streak}</b> jour${streak > 1 ? "s" : ""}</span></div>
      ${!isTodayFn(date) && kv.night ? html`<p class=${"td-verdict v-" + kv.lvl}><b>${"Le mot " + B.coachOf(core)}</b>${kv.night}</p>` : null}
      ${allDoneDay ? html`<p>Demain on remet ça. Ta série passe à ${streak} jour${streak > 1 ? "s" : ""}.</p>` : html`<p>Il reste ${rows.filter(r => !r.done).map(r => r.title.toLowerCase()).join(", ")}. Même tard, ça compte.</p>`}
    </div>`;
    // Semaine suivante prête : le dimanche (et le lundi si pas encore vue)
    const wd = B.parse(date).getDay(), nextMon = wd === 0 ? B.addDays(date, 1) : wd === 1 ? date : null;
    const weekCard = (() => { if (!nextMon || !isTodayFn(date) || (core.weekSeen || {})[nextMon]) return null;
      const types = []; for (let k = 0; k < 7; k++) { const t = B.dayType(B.addDays(nextMon, k), core); if (B.DAY_TYPES[t] && B.DAY_TYPES[t].kind === "muscu" && !types.includes(t)) types.push(t); }
      const lines = []; types.forEach(t => (B.exFor(t, core) || []).filter(e => !e.iso).slice(0, 2).forEach(e => { const h = B.history(days, e.id); if (!h.length) return; const sg = B.suggestion(e, h); lines.push({ id: e.id, name: e.name, txt: sg.text, up: sg.up }); }));
      const nUp = lines.filter(l => l.up).length;
      return html`<div class="td-week"><small>${wd === 0 ? "Demain" : "Aujourd'hui"} · nouvelle semaine</small><b>Ta semaine est prête 🗓️</b>
        <p class="muted small">${types.length ? types.length + " séance" + (types.length > 1 ? "s" : "") + " · menus" : "Menus"} et liste de courses mis à jour${lines.length ? " · " + (nUp ? nUp + " charge" + (nUp > 1 ? "s" : "") + " à monter" : "charges à garder") : ""}</p>
        ${lines.slice(0, 4).map(l => html`<div key=${l.id} class=${"td-wl" + (l.up ? " up" : "")}><b>${l.up ? "↑ " : "= "}${l.name}</b><small>${l.txt}</small></div>`)}
        <div class="row gap"><button class="btn grow" onClick=${() => S.setCore(cc => { cc.weekSeen = Object.assign({}, cc.weekSeen, { [nextMon]: true }); })}>C'est parti</button>
          <button class="btn ghost" onClick=${() => go("shopping")}>🛒 Courses</button></div></div>`; })();
    const sm = sheet && sheet.mid ? B.mealFor(sheet.mid, core, ev) : null, smm = sm ? B.mealForMacro(sheet.mid, core, ev) : null;
    const smsKey = k => "coriace_sms_" + k;
    const [sms, setSms] = useState(null);
    useEffect(() => { const f = e => setSms({ kind: "tip", text: e.detail }); window.addEventListener("coriace-sms", f); return () => window.removeEventListener("coriace-sms", f); }, []);
    useEffect(() => {
      if (!isTodayFn(date)) return;
      let seen = {}; try { seen = JSON.parse(localStorage.getItem(smsKey("seen")) || "{}"); } catch (e) {}
      const mark = k => { seen[k] = date; try { localStorage.setItem(smsKey("seen"), JSON.stringify(seen)); } catch (e) {} };
      if (allDoneDay && seen.quote !== date) { mark("quote"); const t = setTimeout(() => setSms({ kind: "quote", text: (() => { const m = dayMood(st, date), seed = doy * 7 + streak; const k = m === "tired" ? "tired" : m === "streak" && seed % 2 ? "streak" : ["win", "fun", "win"][seed % 3]; return seed % 5 === 4 ? QUOTES[seed % QUOTES.length] : pickPh(k, seed); })() }), 1600); return () => clearTimeout(t); }
      if (!allDoneDay && seen.tip !== date) { mark("tip"); const t = setTimeout(() => setSms({ kind: "tip", text: (started ? tip : morningTip(st, date)), extra: started ? null : pickPh(dayMood(st, date) === "tired" ? "tired" : dayMood(st, date) === "comeback" ? "comeback" : "morning", doy) }), 1900); return () => clearTimeout(t); }
    }, [date, !!allDoneDay]);
    return html`<section class="today">
      ${sms ? html`<${CoachSms} who=${B.coachName(core)} text=${sms.text} kind=${sms.kind} extra=${sms.extra} onClose=${() => setSms(null)}/>` : null}
      <div class="td-h"><div><small>${B.fmtLong(date)}</small><h1>${nowM < 720 ? "Bonjour" : nowM < 1080 ? "Salut" : "Bonsoir"}${name ? " " + name : ""}</h1></div>
        <button class="td-streak" onClick=${async () => { const t = dareText(streak); try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch (e) { if (e && e.name === "AbortError") return; } setDare(t); }} aria-label="Ma série : défier mes potes">🔥 ${streak} j${sk.usedThisWeek ? " 🛡️" : ""}</button></div>
      ${sk.jokers.includes(B.addDays(date, -1)) && isTodayFn(date) ? html`<p class="td-joker">🛡️ Hier, ton joker de la semaine a sauvé ta série. Le prochain jour raté avant lundi la remettra à zéro.</p>` : null}
      ${(() => { if (!isTodayFn(date)) return null; const rv = B.calReview(core, (st.measures && st.measures.list) || [], days, date); if (!rv) return null;
        const decide = (ok) => S.setCore(cc => { const today = B.today();
          if (ok && rv.to !== rv.from) { const dk = rv.to - rv.from; const ng = Object.assign({}, cc.goals, { kcal: rv.to, g: Math.max(50, Math.round(cc.goals.g + dk / 4)) }); cc.goals = ng;
            cc.goalsHistory = (cc.goalsHistory || []).concat([{ date: today, goals: Object.assign({}, ng), note: "Bilan des 2 semaines validé (" + (dk > 0 ? "+" : "") + dk + " kcal/jour)" }]); }
          cc.calReview = { date: today, decision: ok ? "ok" : "keep", from: rv.from, to: rv.to }; });
        const f1 = v => String(v).replace(".", ","), sign = rv.rate > 0 ? "−" : "+";
        const why = { slow: "Ta perte ralentit. C'est normal : plus tu es léger, moins tu dépenses. Pour continuer à perdre du gras :", fast: "Tu perds plus vite que prévu. Trop vite, on risque de perdre du muscle. Pour protéger ton muscle :", perf: "Tes charges baissent alors que tu perds du poids : il te manque un peu d'énergie. Pour garder ta force :", slowgain: "Ton poids ne monte presque pas : pour construire du muscle, il faut un peu plus d'énergie :", fastgain: "Ton poids monte vite : une partie risque d'être du gras. Pour une prise plus propre :", drift: "Ton poids s'éloigne de ta zone de maintien. Pour le stabiliser :", target: "Tu es dans ta zone de poids visé. On garde ton apport actuel.", floor: "Ta perte ralentit, mais ton apport est déjà au minimum conseillé : on ne descend pas plus bas. Bouge un peu plus (marche) plutôt que de manger moins.", "": "Tout est dans les clous : ton poids évolue au bon rythme. On ne touche à rien." }[rv.reason];
        return html`<div class="td-review">
          <small class="s-kick">Bilan des 2 semaines</small>
          <p class="tr-num">Moyenne de tes pesées : <b>${f1(rv.aP)} kg</b> → <b>${f1(rv.aN)} kg</b> <span>(${sign}${f1(Math.abs(rv.rate))} % par semaine)</span></p>
          ${rv.withData >= 3 ? html`<p class="tr-perf">${rv.perfDown ? "Tes charges : en baisse sur la plupart des exercices de base." : "Tes charges : stables ou en hausse."}</p>` : null}
          <p>${why}</p>
          ${rv.to !== rv.from ? html`<p class="tr-prop">Proposition : <b>${fr(rv.from)}</b> → <b>${fr(rv.to)} kcal</b> par jour</p>
            <div class="s-row"><button class="s-cta" onClick=${() => decide(true)}>Valider</button><button class="s-cta ghost" onClick=${() => decide(false)}>Garder mes calories</button></div>`
          : html`<button class="s-cta ghost" onClick=${() => decide(false)}>Compris</button>`}
        </div>`; })()}
      ${dare ? html`<div class="s-dare"><p>${dare}</p><div class="s-row"><a class="s-cta" href=${"https://wa.me/?text=" + encodeURIComponent(dare)} target="_blank" rel="noopener">WhatsApp</a>
        <button class="s-cta ghost" onClick=${() => { try { navigator.clipboard.writeText(dare); } catch (e) { } setDare(null); }}>Copier</button></div></div>` : null}
      ${(() => { const ov = left < 0 ? -left : 0, r = g.kcal ? ov / g.kcal : 0, x = Math.min(100, r * 100), lvl = !ov ? "" : r > 0.15 ? " over hi" : r > 0.05 ? " over mid" : " over";
        return html`<div class=${"td-ring" + lvl} style=${{ "--p": pct, "--x": Math.max(x, ov > 0 ? 2 : 0) }}><div><b>${ov ? "+" : ""}${fr(Math.abs(left))}</b><span>${left >= 0 ? "kcal restantes" : "kcal au-dessus"}</span></div></div>
        ${ov >= 50 && !(isTodayFn(date) && nowM >= 20 * 60 + 30) ? html`<p class=${"td-over" + lvl}>${kv.ring}</p>` : null}`; })()}
      <div class="td-chips"><span>P ${fr(c.p)}/${fr(g.p)} g</span>
        <span class="td-water"><button class="tw-m" onClick=${() => S.setDay(date, d => { d.water = Math.max(0, (d.water || 0) - 250); })} disabled=${!water} aria-label="Retirer un verre d'eau">−</button><span>💧 ${String(Math.round(water / 100) / 10).replace(".", ",")}/${String(Math.round((g.water || 2500) / 100) / 10).replace(".", ",")} L</span><button class="tw-p" onClick=${() => S.setDay(date, d => { d.water = (d.water || 0) + 250; })} aria-label="Ajouter un verre d'eau">+</button></span>
        <span>${doneN}/${rows.length} fait</span></div>
      ${tip ? html`<p class="td-tip"><b>${"Le mot " + B.coachOf(core)}</b>${tip}</p>` : null}

      ${weighDay && !wToday ? html`<div class="td-row td-weigh"><div class="td-ck"></div><div class="td-t"><b>Pesée de la semaine</b><small>Le matin, à jeun</small></div>
        <input class="inp" inputmode="decimal" placeholder="kg" aria-label="Ton poids en kg" value=${kg} onInput=${e => setKg(e.target.value)}/><button class="td-act" onClick=${saveKg}>OK</button></div>` : null}
      ${recap}
      ${weekCard}
      ${SECT.map(([sk2, lab, a0, a1]) => { const rs = rows.filter(r => r.t >= a0 && r.t < a1); if (!rs.length) return null;
        const allDone = rs.every(r => r.done), past = !isTodayFn(date) || nowM >= a1;
        const fold = allDone && past && !open[sk2];
        return html`<div key=${sk2} class="td-sec"><div class="td-sh"><b>${lab}</b><small>${rs.filter(r => r.done).length}/${rs.length}</small></div>
          ${fold ? html`<button class="td-fold" onClick=${() => setOpen(Object.assign({}, open, { [sk2]: true }))}><${Icon} n="check" s=${16} w=${3}/> ${lab} validé · ${rs.map(r => r.title).join(", ")}</button>` : rs.map(r => (r.k === "sport" || r.k === "foot") && skipAsk ? html`<div key="sport-w">${Row(r)}<${SkipPicker} date=${date} type=${type} onClose=${() => setSkipAsk(false)}/></div>` : r.k === moveAsk ? html`<div key=${"mv-" + r.k}>${Row(r)}<${MovePicker} slot=${r.k} label=${r.title} cur=${B.fromMin(r.t)} base=${B.fromMin(B.mealTimes(core, type)[r.k])} moved=${!!(day.mealTime || {})[r.k]} onPick=${t => { moveMeal(r.k, t); setMoveAsk(null); }} onClose=${() => setMoveAsk(null)}/></div>` : Row(r))}</div>`; })}
      <div class="td-more"><button class="td-pill" onClick=${() => setPhoto("snack")}>+ En-cas${ate("encas").length ? " · " + fr(kcalOf(ate("encas"))) + " kcal" : ""}</button>
        <button class="td-pill" onClick=${() => setPhoto("encas")}>📷 J'ai mangé autre chose (photo ou texte)</button>
        ${window.claude ? html`<button class="td-pill td-coach" onClick=${() => window.dispatchEvent(new Event("coriace-coach"))}><${Icon} n="chat" s=${14}/> ${B.coachName(core)}</button>` : null}</div>

      ${sheet ? html`<div class="td-bg" onClick=${() => setSheet(null)}><div class="td-sheet" role="dialog" aria-modal="true" onClick=${stop}>
        ${sheet.alts ? html`<small>${SLOTN[sheet.slot]} · autres plats</small><h2>Choisis ton plat</h2>
          ${alts(sheet.mid, sm.kind).map(a => html`<button key=${a.id} class="td-alt" onClick=${() => { logMeal(a.id, sheet.slot); setSheet(null); }}><span><b>${a.m.name}</b><small>${fr(a.mm.kcal)} kcal · ${fr(a.mm.p)} g de protéines</small></span><i>Je mange ça</i></button>`)}
          <button class="btn ghost wide" onClick=${() => setSheet({ mid: sheet.mid, slot: sheet.slot })}>Retour</button>`
        : html`${(() => { const ea = ate(sheet.slot), other = ea.length && !ea.every(x => x.src === sm.name); return other ? html`<small>${SLOTN[sheet.slot]} · ce que tu as mangé</small><${Eaten} list=${ea}/>` : html`<small>${SLOTN[sheet.slot]}</small><h2>${sm.name}</h2><p class="muted">${fr(smm.kcal)} kcal · P ${fr(smm.p)} g · G ${fr(smm.g)} g · L ${fr(smm.l)} g</p>${(() => { const a = !ate(sheet.slot).length && ev[sheet.mid]; return a ? html`<p class="s-adj s-adj-sh">${a.skip ? "Il te reste " + fr(Math.max(0, a.left)) + " kcal pour la soirée : garde-les pour le dîner et saute cette collation aujourd'hui. Si tu as vraiment faim, prends-la quand même : c'est un écart, pas un drame." : a.up ? "Repas sauté plus tôt : portions un peu plus copieuses, " + fr(a.kcal) + " kcal au lieu de " + fr(a.orig) + ", pour rattraper une partie du manque sans te forcer." : "Portions ajustées : " + fr(a.kcal) + " kcal au lieu de " + fr(a.orig) + ", pour rester dans les " + fr(Math.max(0, a.left)) + " kcal qui te restent." + (a.floor ? " Le dîner ne descend pas plus bas : mieux vaut un petit dépassement qu'un dîner sauté." : "")}</p>` : null; })()}
          <ul class="td-ing">${sm.items.map(([id, gg]) => { const f = B.food(id, core); return html`<li key=${id}><span>${f ? f.name : id}</span><b>${fr(gg)} g</b></li>`; })}</ul>`; })()}
          ${ate(sheet.slot).length ? html`<button class="btn ghost wide" onClick=${() => { unlog(sheet.slot); setSheet(null); }}>Annuler : je ne l'ai pas mangé</button>` : html`<button class="btn wide" onClick=${() => { logMeal(sheet.mid); setSheet(null); }}><${Icon} n="check" s=${18} w=${3}/> J'ai mangé ça</button>`}
          <button class="btn ghost wide" onClick=${() => { const sl = sheet.slot; setSheet(null); setPhoto(sl); }}>📷 J'ai mangé autre chose (photo ou texte)</button>
          ${ate(sheet.slot).length ? null : html`<button class="btn ghost wide" onClick=${() => setSheet({ alts: true, mid: sheet.mid, slot: sheet.slot })}>🔁 Me proposer un autre plat</button>`}
          <button class="btn ghost wide" onClick=${() => { const sl = sheet.slot; setSheet(null); setMoveAsk(sl); }}>🕐 Changer l'heure</button>
          ${ate(sheet.slot).length ? null : (day.mealSkip || {})[sheet.slot] ? html`<button class="btn ghost wide" onClick=${() => { skipMeal(sheet.slot, false); setSheet(null); }}>Finalement, je le mange</button>` : html`<button class="btn ghost wide" onClick=${() => { skipMeal(sheet.slot, true); setSheet(null); }}>🚫 Je ne le mange pas</button>`}`}
      </div></div>` : null}
      ${photo === "snack" ? html`<${Snack} date=${date} onClose=${() => setPhoto(null)} onOther=${() => setPhoto("encas")}/>` : photo ? html`<${PhotoMeal} date=${date} slot=${photo} onClose=${() => setPhoto(null)}/>` : null}
    </section>`;
  }

  // ---------- Voix du coach (tout reste dans le téléphone : reconnaissance et synthèse du navigateur) ----------
  const VLANG = { fr: "fr-FR", en: "en-US", es: "es-ES", de: "de-DE", pt: "pt-PT", ar: "ar-SA" };
  const vLang = () => VLANG[(window.I18N && window.I18N.lang) || "fr"] || "fr-FR";
  const V_FEM = /am[ée]lie|audrey|aur[ée]lie|marie|virginie|julie|hortense|denise|c[ée]line|l[ée]a\b|chantal|sylvie|[ée]lo[iï]se|vivienne|brigitte|female|femme|femenin|weiblich|samantha|karen|moira|tessa|monica|m[oó]nica|paulina|anna|helena|joana|luciana|catarina|mariam|laila|zira|hazel|susan|victoria|fiona|allison|ava\b|serena|flo\b|sandy|shelley|petra|marlene|vicki|paloma|elvira|francisca|raquel|hoda|salma|zariyah/i;
  const V_MAL = /thomas|nicolas|daniel|paul\b|henri|claude|mathieu|antoine|alain|guillaume|r[ée]my|\bmale\b|homme|masculin|m[aä]nnlich|alex\b|jorge|diego|juan|markus|yannick|hans|maged|tarik|aaron|arthur|gordon|rishi|oliver|george|david|mark\b|james|conrad|killian|alvaro|duarte|cristiano|hamed|naayf|eddy|reed|rocko/i;
  const V_NOV = /bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|junior|ralph|kathy|fred\b|grandma|grandpa|jacques/i;
  const pickVoice = fem => { const ss = window.speechSynthesis; if (!ss) return null; const L = vLang(), p2 = L.slice(0, 2);
    const vs = ss.getVoices().filter(v => (v.lang || "").replace("_", "-").toLowerCase().startsWith(p2) && !V_NOV.test(v.name));
    const gOf = v => V_FEM.test(v.name) ? "F" : V_MAL.test(v.name) ? "M" : null;
    const score = v => (gOf(v) === (fem ? "F" : "M") ? 100 : gOf(v) ? -100 : 0) + ((v.lang || "").replace("_", "-") === L ? 20 : 0) + (/enhanced|premium|am[ée]lior|natural|neural|online/i.test(v.name) ? 15 : 0) + (/eddy|reed|rocko|flo\b|sandy|shelley/i.test(v.name) ? -30 : 0) + (v.localService ? 3 : 0);
    const best = vs.sort((a, b) => score(b) - score(a))[0]; return best ? { v: best, match: gOf(best) === (fem ? "F" : "M") } : null; };
  const sayClean = t => String(t || "").replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").replace(/\s+/g, " ").trim();
  const speak = (text, fem, onEnd) => { const ss = window.speechSynthesis; if (!ss || !window.SpeechSynthesisUtterance) { onEnd && onEnd(); return; }
    try { ss.cancel(); const u = new SpeechSynthesisUtterance(sayClean(text)); const pv = pickVoice(fem); u.lang = pv ? pv.v.lang : vLang(); if (pv) u.voice = pv.v;
      u.pitch = pv && pv.match ? 1 : fem ? 1.2 : 0.8; u.rate = 1.02; u.onend = () => onEnd && onEnd(); u.onerror = () => onEnd && onEnd(); ss.speak(u); } catch (e) { onEnd && onEnd(); } };
  const unlockSpeech = () => { try { const ss = window.speechSynthesis; if (ss && !unlockSpeech.done) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; ss.speak(u); unlockSpeech.done = true; } } catch (e) { } };
  try { window.speechSynthesis && window.speechSynthesis.getVoices(); } catch (e) { }

  function Coach({ st, date, home }) {
    const [sampler, setSampler] = useState(null);
    const [open, setOpen] = useState(false);
    useEffect(() => { const o = () => setOpen(true); window.addEventListener("coriace-coach", o); return () => window.removeEventListener("coriace-coach", o); }, []);
    const [msgs, setMsgs] = useState([]); // {role, content}
    const [q, setQ] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(null);
    const end = useRef(null);
    const [aiDone, setAiDone] = useState(false);
    const SRc = window.SpeechRecognition || window.webkitSpeechRecognition;
    const [voiceOn, setVoiceOn] = useState(() => { try { return localStorage.getItem("coriace_voice") === "1"; } catch (e) { return false; } });
    const [listening, setListening] = useState(false), [micErr, setMicErr] = useState(null); const recRef = useRef(null), byVoice = useRef(false);
    const fem = B.COACH_F.includes(B.coachName(st.core));
    const toggleVoice = () => { const v = !voiceOn; setVoiceOn(v); try { localStorage.setItem("coriace_voice", v ? "1" : "0"); } catch (e) { } if (v) { unlockSpeech(); speak("C'est " + B.coachName(st.core) + ". Je te réponds à voix haute.", fem); } else try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { } };
    const listen = () => { if (!SRc) return; if (listening && recRef.current) { try { recRef.current.stop(); } catch (e) { } return; }
      unlockSpeech(); try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { }
      let fin = ""; const rec = new SRc(); recRef.current = rec; rec.lang = vLang(); rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1; setMicErr(null);
      rec.onresult = e => { let t = ""; for (let k = 0; k < e.results.length; k++) { t += e.results[k][0].transcript; if (e.results[k].isFinal) fin = t; } setQ(t); };
      rec.onerror = e => { setMicErr(e && (e.error === "not-allowed" || e.error === "service-not-allowed") ? "Micro bloqué ici. Autorise le micro, ou utilise la dictée du clavier (le 🎤 du clavier de l'iPhone)." : e && e.error === "no-speech" ? "Je n'ai rien entendu. Réessaie." : null); };
      rec.onend = () => { setListening(false); recRef.current = null; if (fin.trim()) { byVoice.current = true; send(fin); } };
      try { rec.start(); setListening(true); } catch (e) { setMicErr("Micro indisponible ici. Utilise la dictée du clavier (🎤)."); } };
    useEffect(() => () => { try { recRef.current && recRef.current.abort(); window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { } }, []);
    useEffect(() => { let live = true; getAI().then(s => { if (!live) return; setSampler(() => s); setAiDone(true); }); return () => { live = false; }; }, []);
    useEffect(() => { if (end.current) end.current.scrollIntoView({ block: "end" }); }, [msgs, busy]);
    if (!window.claude || !window.claude.use || !aiDone) return null;
    const ctx = () => {
      const core = st.core, day = st.days[date] || {}, p = core.profile || {}, g = core.goals || {};
      const type = B.dayType(date, core), T = B.DAY_TYPES[type];
      const ex = T.kind === "muscu" ? B.exFor(type).map(e => e.name + " " + e.sets + "×" + e.rmin + "-" + e.rmax).join(", ") : "";
      const c = B.consumed(day);
      const last = Object.keys(st.days).filter(k => k <= date).sort().slice(-7).flatMap(k => (st.days[k].workouts || []).map(w => k + " " + B.DAY_TYPES[w.type].label + " " + w.setsDone + " séries")).join(" ; ");
      return ["Profil : " + [p.sex, p.age && p.age + " ans", p.height && p.height + " cm", p.level, p.equip, (p.injuries || []).length ? "douleurs / blessures : " + p.injuries.map(z => z === "autre" ? "autre zone" : z).join(", ") + (p.answers && p.answers.injuryNote ? " (" + p.answers.injuryNote + ")" : "") : "", B.kneeCare(core) ? "genou fragile" : "", p.diet, p.dislikes ? "n'aime pas : " + p.dislikes : "", (p.dislikedFoods || []).length ? "ne mange pas : " + p.dislikedFoods.map(id => (B.FOODS[id] || {}).name || id).join(", ") : ""].filter(Boolean).join(", "),
        "Objectifs (validés par l'utilisateur, ne jamais les changer) : " + [g.kcal && g.kcal + " kcal", g.protein && g.protein + " g protéines", g.water && g.water + " ml d'eau"].filter(Boolean).join(", "),
        "Aujourd'hui (" + B.fmtLong(date) + ") : " + T.long + (ex ? " — " + ex : ""),
        "Mangé aujourd'hui : " + Math.round(c.kcal) + " kcal, " + Math.round(c.p) + " g protéines" + ((day.food || []).length ? " (" + day.food.filter(x => x.validated).map(x => x.name).slice(0, 8).join(", ") + ")" : ""),
        "Heure actuelle : " + B.fromMin(new Date().getHours() * 60 + new Date().getMinutes()) + (date === B.today() ? "" : " (on parle d'un autre jour)"),
        (() => { const mt = B.mealTimes(core, type), sc = B.schedFor(core, type), K = { pdj: "petit-déj", dej: "déjeuner", col: "collation", din: "dîner" };
          const eat = k => (day.food || []).some(x => x.validated && x.meal === k);
          return "Journée prévue : lever " + B.fromMin(mt.wake) + (mt.train != null ? ", séance " + B.fromMin(mt.train) : "") + ", " + Object.keys(K).map(k => K[k] + " " + B.fromMin(mt[k]) + (eat(k) ? " (fait)" : " (pas encore)")).join(", ") + ", coucher " + B.fromMin(mt.bed)
            + ". Séance du jour " + ((day.workouts || []).length || (day.checks && day.checks.sport) ? "faite" : "pas encore faite") + "."; })(),
        "Activités déjà ajoutées aujourd'hui : " + (((st.days[B.today()] || {}).extras || []).map(x => x.label + " " + x.time).join(", ") || "aucune"),
        (() => { const d0 = st.days[B.today()] || {}; return "État du jour : repas sautés " + (Object.keys(d0.mealSkip || {}).join(", ") || "aucun") + " ; repas déplacés " + (Object.entries(d0.mealTime || {}).map(([k, v]) => k + " à " + v).join(", ") || "aucun") + " ; séance marquée non faite : " + (d0.skip ? d0.skip.reason : "non") + " ; eau " + (d0.water || 0) + " ml ; aliments notés : " + ((d0.food || []).filter(x => x.validated).map(x => x.name + " " + Math.round(x.grams) + " g (" + x.meal + ")").slice(0, 14).join(", ") || "aucun"); })(),
        "Repas (codes) : pdj petit-déj, dej déjeuner, col collation, din dîner, col2 collation du soir, encas en-cas. Aliments connus (id:nom) : " + Object.keys(B.FOODS || {}).map(k => k + ":" + B.FOODS[k].name + (B.FOODS[k].unit ? " [1 " + B.FOODS[k].unit[1] + " = " + B.FOODS[k].unit[0] + " g]" : "")).join(", "),
        "Séances des 7 derniers jours : " + (last || "aucune notée")].join("\n");
    };
    const RULES = "Tu es " + B.coachName(st.core) + ", le coach de l'appli Coriace. Si on te demande ton nom, c'est " + B.coachName(st.core) + ". Réponds en français, tutoiement, comme un SMS de pote : 2 ou 3 phrases courtes maximum (40 mots), simples, sans jargon, sans liste, sans titres, sans astérisques ni mise en forme. Une seule idée et une action concrète. Plus long seulement si on te le demande. " +
      "Base-toi sur le contexte ci-dessous. Ne modifie jamais les objectifs : si un changement semble utile, propose-le et dis que c'est à l'utilisateur de le valider dans l'appli. " +
      "N'invente pas de charges ni de chiffres que tu n'as pas : dis comment les trouver. Pour une douleur, une blessure ou un doute médical, conseille la prudence et un professionnel de santé. " +
      "Tu peux agir sur la journée d'AUJOURD'HUI quand l'utilisateur le dit ou le demande (ajouter, enlever, remettre, déplacer). Dans ce cas, réponds normalement (une phrase suffit) puis ajoute À LA FIN, seul sur la dernière ligne : [[ACTIONS [ ... ]]] avec une liste JSON d'objets parmi : " +
      "{\"a\":\"activite\",\"quoi\":\"description courte\",\"type\":\"muscu|cardio|foot|marche|autre\",\"min\":minutes ou null,\"heure\":\"HH:MM\" ou null} ; {\"a\":\"activite_retirer\",\"quoi\":\"…\"} ; " +
      "{\"a\":\"seance_pas_faite\",\"raison\":\"blessure|fatigue|malade|temps|annule|autre\",\"note\":\"…\"} ; {\"a\":\"seance_remettre\"} ; " +
      "{\"a\":\"repas_mange\",\"repas\":\"pdj|dej|col|din|col2\"} (le plat prévu) ; {\"a\":\"repas_annuler\",\"repas\":…} (enlève ce qui est noté pour ce repas) ; {\"a\":\"repas_saute\",\"repas\":…} ; {\"a\":\"repas_remettre\",\"repas\":…} ; {\"a\":\"repas_heure\",\"repas\":…,\"heure\":\"HH:MM\" ou null pour revenir à l'heure prévue} ; " +
      "{\"a\":\"aliment\",\"id\":\"id de la liste des aliments\",\"g\":grammes ou null,\"n\":nombre d'unités ou null,\"repas\":\"pdj|dej|col|din|col2|encas\"} ; {\"a\":\"aliment_retirer\",\"nom\":\"…\"} ; " +
      "{\"a\":\"eau\",\"ml\":250 (négatif pour enlever)} ; {\"a\":\"complements\",\"pris\":true|false} ; {\"a\":\"preworkout\",\"pris\":true|false}. " +
      "N'utilise une action que pour ce que l'utilisateur a dit ou demandé, jamais de toi-même. Pour un aliment absent de la liste, n'invente pas de valeurs : propose la photo ou l'ajout à la main. Tu ne peux pas changer les objectifs, les charges, les séries, les mesures, les photos ni le programme de la semaine : dis où le faire dans l'appli. " +
      "Pour l'appli : séance improvisée sur l'écran Séance, « Machine prise ? Remplacer cet exo » pendant la séance, « + En-cas » sur l'accueil, bilan dans Progression › Semaine.\n\nContexte :\n";
    // Actions du coach sur la journée d'aujourd'hui. Chaque lot peut être annulé d'un coup (on garde la journée d'avant).
    const applyActs = list => {
      const today = B.today(), core = st.core, before = JSON.stringify(st.days[today] || B.emptyDay(today)), labels = [];
      const nowT = B.fromMin(new Date().getHours() * 60 + new Date().getMinutes()), hm = h => /^\d{1,2}:\d{2}$/.test(h || "") ? h.padStart(5, "0") : null;
      const SL = ["pdj", "dej", "col", "din", "col2"], N = SLOTN, low = x => String(x || "").toLowerCase();
      const menu = (core.menuPlan && core.menuPlan[B.menuIndex(today)]) || [];
      const typeT = B.dayType(today, core), allSup = core.suppList || [], isPre = x => /pr[ée][\s-]?(work ?out|training|entra[iî]nement)|booster/i.test(x.name || "") || x.id === "pre" || x.id === "preworkout";
      S.setDay(today, d => {
        d.food = d.food || []; const ev = B.eveningPlan(core, d, today);
        list.forEach(a => { const rp = SL.includes(a.repas) ? a.repas : null;
          if (a.a === "activite" && a.quoi) { const it = { id: B.uid(), label: String(a.quoi).slice(0, 60).replace(/^./, c => c.toUpperCase()), type: ["muscu", "cardio", "foot", "marche", "autre"].includes(a.type) ? a.type : "autre", min: +a.min > 0 && +a.min <= 600 ? Math.round(+a.min) : null, time: hm(a.heure) || nowT, src: "coach" };
            d.extras = (d.extras || []).concat([it]); labels.push("Ajouté : " + it.label + " · " + it.time + (it.min ? " · " + it.min + " min" : "")); }
          else if (a.a === "activite_retirer") { const L0 = d.extras || [], q = low(a.quoi), hit = L0.filter(x => !q || low(x.label).includes(q) || q.includes(low(x.label)));
            if (hit.length) { d.extras = L0.filter(x => !hit.includes(x)); labels.push("Retiré : " + hit.map(x => x.label).join(", ")); } }
          else if (a.a === "seance_pas_faite") { d.skip = { reason: SKIP_R.some(r => r[0] === a.raison) ? a.raison : "autre", note: String(a.note || "").slice(0, 120), type: typeT }; labels.push((B.DAY_TYPES[typeT] || {}).kind === "foot" ? "Pas de foot noté" : "Séance notée non faite"); }
          else if (a.a === "seance_remettre") { if (d.skip) { delete d.skip; labels.push("Séance remise dans ta journée"); } }
          else if (a.a === "repas_mange" && rp) { const mid = menu.find(m0 => { const mm = B.getMeal(m0, core); return mm && (KIND_TO_SLOT[mm.kind] || "col") === rp; });
            if (mid && !d.food.some(x => x.validated && x.meal === rp)) { const m = B.mealFor(mid, core, ev); m.items.forEach(([id, gg]) => { const f = B.food(id, core); d.food.push({ id: B.uid(), foodId: id, name: f.name, grams: gg, per100: { kcal: f.kcal, p: f.p, g: f.g, l: f.l, f: f.f || 0 }, meal: rp, validated: true, src: m.name }); });
              if (d.mealSkip) delete d.mealSkip[rp]; labels.push(N[rp] + " noté : " + m.name); } }
          else if (a.a === "repas_annuler" && rp) { const n0 = d.food.length; d.food = d.food.filter(x => !(x.validated && x.meal === rp)); if (d.food.length < n0) labels.push(N[rp] + " enlevé"); }
          else if (a.a === "repas_saute" && rp) { d.mealSkip = Object.assign({}, d.mealSkip || {}, { [rp]: true }); labels.push(N[rp] + " : pas mangé"); }
          else if (a.a === "repas_remettre" && rp) { if (d.mealSkip && d.mealSkip[rp]) { d.mealSkip = Object.assign({}, d.mealSkip); delete d.mealSkip[rp]; labels.push(N[rp] + " remis"); } }
          else if (a.a === "repas_heure" && rp) { const o = Object.assign({}, d.mealTime || {}), h = hm(a.heure); if (h) o[rp] = h; else delete o[rp]; d.mealTime = o; labels.push(N[rp] + (h ? " déplacé à " + h : " remis à l'heure prévue")); }
          else if (a.a === "aliment" && a.id && B.food(a.id, core)) { const f = B.food(a.id, core); const gg = +a.g > 0 ? +a.g : +a.n > 0 && f.unit ? +a.n * f.unit[0] : +a.n > 0 ? null : null;
            if (gg && gg <= 2000) { const ml = ["pdj", "dej", "col", "din", "col2", "encas"].includes(a.repas) ? a.repas : "encas";
              d.food.push({ id: B.uid(), foodId: a.id, name: f.name, grams: Math.round(gg), per100: { kcal: f.kcal, p: f.p, g: f.g, l: f.l, f: f.f || 0 }, meal: ml, validated: true, src: "Coach" }); labels.push("Ajouté : " + f.name + " " + Math.round(gg) + " g (" + (N[ml] || "En-cas").toLowerCase() + ")"); } }
          else if (a.a === "aliment_retirer" && a.nom) { const q = low(a.nom), idx = d.food.map((x, k) => [x, k]).filter(([x]) => x.validated && (low(x.name).includes(q) || q.includes(low(x.name)) || x.foodId === a.nom)).map(([, k]) => k).pop();
            if (idx != null) { labels.push("Retiré : " + d.food[idx].name); d.food.splice(idx, 1); } }
          else if (a.a === "eau" && +a.ml) { d.water = Math.max(0, Math.min(8000, (d.water || 0) + Math.round(+a.ml))); labels.push((+a.ml > 0 ? "+" : "−") + Math.abs(Math.round(+a.ml)) + " ml d'eau"); }
          else if (a.a === "complements") { const v = !!a.pris; d.supps = Object.assign({}, d.supps); allSup.filter(x => !isPre(x)).forEach(x => { if (x.id === "creatine") d.creatine = Object.assign({}, d.creatine, { taken: v }); else d.supps[x.id] = v; }); labels.push(v ? "Compléments pris" : "Compléments remis à faire"); }
          else if (a.a === "preworkout") { const v = !!a.pris; d.supps = Object.assign({}, d.supps); allSup.filter(isPre).forEach(x => { d.supps[x.id] = v; }); if (allSup.some(isPre)) labels.push(v ? "Pré-workout pris" : "Pré-workout remis à faire"); }
        });
      });
      return { labels, before, date: today };
    };
    const undoActs = (i, a) => { S.setDay(a.date, d => { Object.keys(d).forEach(k => delete d[k]); Object.assign(d, JSON.parse(a.before)); }); setMsgs(ms => ms.map((mm, j) => j === i ? Object.assign({}, mm, { acts: Object.assign({}, mm.acts, { undone: true }) }) : mm)); };
    const send = async text => {
      const t = (text || q).trim(); if (!t || busy) return;
      const next = msgs.concat([{ role: "user", content: t }]); setMsgs(next); setQ(""); setBusy(true); setErr(null);
      const conv = next.slice(-8).map((m, i, a) => i === 0 ? { role: "user", content: RULES + ctx() + "\n\nQuestion : " + m.content } : m);
      if (conv[0].role !== "user") conv.shift();
      try {
        const r = await sampler(conv, { modelTier: "default", cache: false, onText: ({ text }) => setMsgs(next.concat([{ role: "assistant", content: text.replace(/\[\[(AJOUT|ACTIONS)[\s\S]*$/, "").trim() }])) });
        const acts = [];
        let clean = String(r.text || "").replace(/\[\[ACTIONS\s*(\[[\s\S]*?\])\s*\]\]/g, (all, js) => { try { const a = JSON.parse(js); if (Array.isArray(a)) a.forEach(x => x && x.a && acts.push(x)); } catch (e) { } return ""; });
        clean = clean.replace(/\[\[AJOUT\s*(\{[\s\S]*?\})\s*\]\]/g, (all, js) => { try { const a = JSON.parse(js); if (a && a.quoi) acts.push(Object.assign({ a: "activite" }, a)); } catch (e) { } return ""; }).trim();
        const done = acts.length ? applyActs(acts.slice(0, 8)) : null;
        setMsgs(next.concat([{ role: "assistant", content: clean, acts: done && done.labels.length ? done : null }]));
        const viaMic = byVoice.current; byVoice.current = false;
        if (voiceOn && clean) speak(clean, fem, () => { if (viaMic && SRc && document.querySelector(".coach")) setTimeout(listen, 250); });
      } catch (e) { setErr(e && e.code === "rate_limited" ? "Trop de questions d'un coup : réessaie dans une minute." : e && e.code === "not_granted" ? "Accès à Claude refusé pour cette appli." : "Pas de réponse pour l'instant. Réessaie."); setMsgs(next); }
      setBusy(false);
    };
    const IDEAS = ["Je peux remplacer mon dîner par quoi ?", "J'ai mal au genou, je fais quoi aujourd'hui ?", "Il me manque combien de protéines ?", "Je suis fatigué, je m'entraîne quand même ?"];
    return html`<button class=${"coach-b" + (home ? " home" : "")} onClick=${() => setOpen(true)} aria-label=${"Poser une question à " + B.coachName(st.core)}><${Icon} n="chat" s=${20}/> ${B.coachName(st.core)}</button>
      ${open ? html`<div class="coach" role="dialog" aria-label=${B.coachName(st.core)}><div class="coach-box">
        <div class="coach-h"><b>${B.coachName(st.core)}<small> · ton coach</small></b>${window.speechSynthesis ? html`<button class=${"coach-vo" + (voiceOn ? " on" : "")} onClick=${toggleVoice} aria-pressed=${voiceOn} aria-label="Réponses à voix haute">${voiceOn ? "🔊 Voix" : "🔇 Voix"}</button>` : null}<button class="s-x" aria-label="Fermer" onClick=${() => setOpen(false)}><${Icon} n="x" s=${18}/></button></div>
        <div class="coach-l">${!sampler ? html`<p class="err small">${AI_WHY()}</p>` : null}${sampler && !msgs.length ? html`<p class="muted small">Pose ta question : nutrition, séance, récup, utilisation de l'appli. Ta question et un résumé de ta journée (profil, menu, séances) sont envoyés à Claude pour répondre. Aucune photo n'est envoyée.</p>
          <div class="s-extra">${IDEAS.map(t => html`<button key=${t} class="btn ghost wide" onClick=${() => send(t)}>${t}</button>`)}</div>` : null}
          ${msgs.map((m, i) => html`<div key=${i} class=${"coach-m " + m.role}>${(m.content || "…").replace(/\*\*|__|^#+\s*|^[-*•]\s+/gm, "")}</div>
            ${m.acts ? html`<div class=${"coach-add" + (m.acts.undone ? " undone" : "")}>${m.acts.undone ? "Annulé." : html`✓ Fait dans ta journée :<ul>${m.acts.labels.map((l, k) => html`<li key=${k}>${l}</li>`)}</ul><button class="s-link" onClick=${() => undoActs(i, m.acts)}>Annuler</button>`}</div>` : null}`)}
          ${busy && msgs[msgs.length - 1].role === "user" ? html`<div class="coach-m assistant">…</div>` : null}
          ${err ? html`<p class="err small">${err}</p>` : null}${micErr ? html`<p class="err small">${micErr}</p>` : null}<div ref=${end}></div></div>
        ${sampler ? html`<form class="coach-f" onSubmit=${e => { e.preventDefault(); if (voiceOn) unlockSpeech(); send(); }}>${SRc ? html`<button type="button" class=${"coach-mic" + (listening ? " on" : "")} onClick=${listen} aria-label=${listening ? "Arrêter d'écouter" : "Parler à " + B.coachName(st.core)}><${Icon} n="mic" s=${18}/></button>` : null}<input value=${q} onInput=${e => setQ(e.target.value)} placeholder=${listening ? "Je t'écoute…" : "Ta question…"} aria-label="Ta question"/><button class="btn" disabled=${busy || !q.trim()}>Envoyer</button></form>` : null}
      </div></div>` : null}`;
  }

  window.SC5 = { Stories, Today, Coach, getSampler, getAI, AI_WHY, shrink };
})();
