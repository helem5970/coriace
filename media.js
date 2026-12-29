/* Démonstrations d'exercices : tes propres vidéos ou photos, gardées uniquement sur cet appareil (IndexedDB).
   Rien n'est envoyé vers un service externe ; rien n'est analysé. */
(function () {
  const { useState, useEffect, useRef } = React;
  const { html, Icon, Note } = window.UI;
  const DB = "bp12_media", ST = "m", MAX = 300 * 1024 * 1024;
  const mem = {}; // secours en mémoire si IndexedDB est indisponible (perdu à la fermeture : affiché comme tel)
  const subs = new Set(), urls = {};
  // Démos fournies avec l'app (vidéos que tu m'as transmises), remplaçables par la tienne
  const BUILTIN = {}; // plus de vidéo intégrée : toutes les démos sont les photos de la bibliothèque (ou la vidéo de l utilisateur)
  // Photos départ / arrivée de Free Exercise DB (domaine public, github.com/yuhonas/free-exercise-db), stockées dans ex/
  const PHOTOS = new Set(["mob_wgs", "mob_shoulder", "pow_squatjump", "pow_broad", "pow_splitjump", "pow_plyopu", "pow_mbthrow", "pow_slam", "agi_skater", "agi_climber", "agi_farmer", "core_side", "sl_rdl", "calm_hipflex", "bench_bb", "pec_deck", "machine_ohp", "seated_row", "straight_pd", "inv_row", "leg_ext", "split_squat", "step_up", "diamond_pu", "leg_raise", "pushup_incline", "pushup_feet", "decline_pu", "pullup_band", "goblet_bench", "bridge_single", "cable_fly", "incline_bb", "chest_press", "rear_fly", "lat_bench", "lat_uni", "dips_machine", "rope_ext", "oh_uni", "lat_pull", "tbar_row", "uni_pull", "shrug", "face_pull", "alt_curl", "hammer_seated", "spider_curl", "leg_press", "rdl", "leg_curl", "hip_thrust", "calf", "cable_crunch", "plank", "db_press", "incline_db", "pushup", "ohp_db", "db_row", "pullup", "superman", "goblet_squat", "bw_squat", "glute_bridge", "calf_bw", "bench_dips", "dead_bug", "squat_bb", "lunges"]);
  const photoOf = id => PHOTOS.has(id) ? ["ex/" + id + "_0.jpg", "ex/" + id + "_1.jpg"] : null;
  const Flip = ({ id, name }) => {
    const [k, setK] = useState(0);
    useEffect(() => { const t = setInterval(() => setK(x => 1 - x), 1100); return () => clearInterval(t); }, [id]);
    const ph = photoOf(id);
    return html`<div class="xflip">${ph.map((u, i) => html`<img key=${u} src=${u} alt=${i ? "" : "Démonstration : " + name} style=${{ opacity: k === i ? 1 : 0 }}/>`)}<span class="xflip-t">${k ? "Arrivée" : "Départ"}</span></div>`;
  };
  const copyTxt = t => { try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(() => true, () => fb(t)); } catch (e) { } return Promise.resolve(fb(t)); };
  const fb = t => { const ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand("copy"); } catch (e) { } ta.remove(); return ok; };
  const show3d = { off: false };
  let persist = null; // true / false une fois testé

  const open = () => new Promise((res, rej) => {
    try {
      if (!window.indexedDB) return rej(new Error("no idb"));
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(ST);
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error || new Error("idb"));
    } catch (e) { rej(e); }
  });
  let dbp = null;
  const db = () => dbp || (dbp = open().then(d => { persist = true; return d; }, e => { persist = false; throw e; }));
  const tx = (mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction(ST, mode), s = t.objectStore(ST); const r = fn(s); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error("quota")); }));

  const M = {
    async get(id) { try { return await tx("readonly", s => s.get(id)) || null; } catch (e) { return mem[id] || null; } },
    async put(id, file) {
      const rec = { blob: file, type: file.type || "", name: file.name || "", date: Date.now() };
      try { await tx("readwrite", s => s.put(rec, id)); } catch (e) { if (persist !== false) throw e; mem[id] = rec; }
      if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; }
      subs.forEach(f => f(id));
    },
    async del(id) {
      try { await tx("readwrite", s => s.delete(id)); } catch (e) { delete mem[id]; }
      if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; }
      subs.forEach(f => f(id));
    },
    async clear() { try { await tx("readwrite", s => s.clear()); } catch (e) { } Object.keys(mem).forEach(k => delete mem[k]); Object.keys(urls).forEach(k => { URL.revokeObjectURL(urls[k]); delete urls[k]; subs.forEach(f => f(k)); }); },
    persistent: () => persist,
    sub(f) { subs.add(f); return () => subs.delete(f); },
  };

  const useMedia = id => {
    const [rec, setRec] = useState(undefined);
    useEffect(() => {
      let live = true;
      const load = () => M.get(id).then(r => { if (!live) return; if (r && !urls[id]) urls[id] = URL.createObjectURL(r.blob); setRec(r ? Object.assign({ url: urls[id] }, r) : BUILTIN[id] ? { url: BUILTIN[id], type: "video/mp4", name: BUILTIN[id], builtin: true } : null); });
      load(); const un = M.sub(x => { if (x === id) load(); });
      return () => { live = false; un(); };
    }, [id]);
    return rec;
  };
  const isVid = r => r && (r.type.startsWith("video") || /\.(mov|mp4|m4v|webm)$/i.test(r.name));

  // Vignette 56 px (liste des exercices)
  const ExThumb = ({ id, photo }) => {
    const r = useMedia(id), pid = photo === "none" ? null : photo || id;
    if (!r && pid && photoOf(pid)) return html`<div class="exthumb"><img src=${photoOf(pid)[1]} alt=""/></div>`;
    return html`<div class="exthumb">${r ? (isVid(r) ? html`<video src=${r.url + "#t=0.5"} muted playsinline preload="metadata"></video>` : html`<img src=${r.url} alt=""/>`) : html`<${Icon} n="play" s=${20}/>`}</div>`;
  };

  // Zone démonstration (fiche d'exercice et séance guidée)
  const ExMedia = ({ id, name, compact, photo }) => {
    const pid = photo === "none" ? null : photo || id;
    const r = useMedia(id), inp = useRef(null);
    const [err, setErr] = useState(null), [busy, setBusy] = useState(false);
    const [cp, setCp] = useState(null), [show, setShow] = useState(false);
    const pick = () => { setErr(null); inp.current && inp.current.click(); };
    const onFile = async ev => {
      const f = ev.target.files && ev.target.files[0]; ev.target.value = "";
      if (!f) return;
      if (!/^(video|image)\//.test(f.type) && !/\.(mov|mp4|m4v|webm|jpe?g|png|heic|webp)$/i.test(f.name)) return setErr("Choisis une vidéo ou une photo.");
      if (f.size > MAX) return setErr("Fichier trop lourd (max 300 Mo) : coupe la vidéo à une ou deux répétitions.");
      setBusy(true);
      try { await M.put(id, f); } catch (e) { setErr("Enregistrement impossible : mémoire de l'appareil pleine ou stockage bloqué."); }
      setBusy(false);
    };
    const input = html`<input ref=${inp} type="file" accept="video/*,image/*" hidden onChange=${onFile}/>`;
    if (r === undefined) return html`<div class="exmedia empty"><span class="muted">Chargement…</span></div>`;
    const ex = window.BP && window.BP.EX[id], A = window.BPV && window.BPV.ExerciseAnim;
    // Pas de vidéo perso : photos de la bibliothèque si on les a
    if (!r && pid && photoOf(pid)) return html`<div class=${"exmedia" + (compact ? " compact" : "")}>${input}
      <${Flip} id=${pid} name=${name}/>
      <span class="muted small">Photos : Free Exercise DB (domaine public)</span>
      <div class="row gap mrow"><button class="btn ghost sm" disabled=${busy} onClick=${pick}>${busy ? "Enregistrement…" : "Mettre ma vidéo"}</button></div>
      ${err ? html`<span class="err small">${err}</span>` : null}</div>`;
    if (!r) return html`<div class=${"exmedia empty" + (compact ? " compact" : "")}>${input}
      <${Icon} n="play" s=${compact ? 26 : 34}/>
      <b>Ajoute ta démo${compact ? "" : " pour « " + name + " »"}</b>
      ${compact ? null : html`<span class="muted small">Filme une répétition propre (ou importe une vidéo/photo de ta galerie). Elle reste uniquement sur ce téléphone.</span>`}
      <button class="btn" disabled=${busy} onClick=${pick}>${busy ? "Enregistrement…" : "Filmer ou importer"}</button>
      ${err ? html`<span class="err small">${err}</span>` : null}</div>`;
    return html`<div class=${"exmedia" + (compact ? " compact" : "")}>${input}
      ${isVid(r) ? html`<video ref=${v => { if (v) { v.muted = true; v.defaultMuted = true; v.setAttribute("muted", ""); if (v.paused) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => { }); } } }} src=${r.url} autoplay loop muted playsinline controls></video>` : html`<img src=${r.url} alt=${"Démonstration : " + name}/>`}
      <div class="row gap mrow"><button class="btn ghost sm" disabled=${busy} onClick=${pick}>${r.builtin ? "Mettre ma propre vidéo" : "Remplacer"}</button>
        ${compact || r.builtin ? null : html`<button class="btn ghost sm" onClick=${() => { if (confirm(BUILTIN[id] ? "Supprimer ta vidéo et revenir à la démo de l'app ?" : "Supprimer cette démo de l'appareil ?")) M.del(id); }}>Supprimer</button>`}</div>
      ${M.persistent() === false && !r.builtin ? html`<${Note} kind="warn">Stockage local bloqué dans cet affichage : cette démo sera perdue à la fermeture. Utilise la version installée de l'app pour la garder.<//>` : null}
      ${err ? html`<span class="err small">${err}</span>` : null}</div>`;
  };

  window.BPMedia = Object.assign(M, { ExMedia, ExThumb, useMedia });
})();
