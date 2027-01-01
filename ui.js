/* Composants réutilisables : jauges, barres, graphiques, champs, feuilles modales, icônes */
(function () {
  const { useState, useEffect, useRef } = React;
  const html = htm.bind(React.createElement);
  const B = window.BP;

  // Icônes (traits simples, originales)
  const IP = {
    home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
    dumbbell: "M2 10v4M5 7v10M8 9v6M8 12h8M16 9v6M19 7v10M22 10v4",
    food: "M7 3v8a3 3 0 0 0 3 3v7M10 3v6M4 3v6a3 3 0 0 0 3 3M17 21V3c-2 1-3 4-3 7s1 4 3 4",
    cal: "M4 6h16v15H4zM4 10h16M8 3v5M16 3v5",
    moon: "M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z",
    pill: "M8.5 15.5l7-7a3.5 3.5 0 0 0-5-5l-7 7a3.5 3.5 0 0 0 5 5zM7 9l8 8",
    chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    cart: "M3 4h2l2.5 11h11l2-8H6.5M9 20a1 1 0 1 0 0-.1M18 20a1 1 0 1 0 0-.1",
    gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 14H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 10h.1a2 2 0 1 1 0 4z",
    plus: "M12 5v14M5 12h14", minus: "M5 12h14", check: "M4 12l5 5L20 6", x: "M6 6l12 12M18 6L6 18",
    left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7", up: "M5 15l7-7 7 7", down: "M5 9l7 7 7-7", play: "M7 4l13 8-13 8z", pause: "M7 4h4v16H7zM14 4h4v16h-4z",
    trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13", copy: "M8 8h12v12H8zM4 16V4h12", star: "M12 3l2.8 5.9 6.2.8-4.6 4.3 1.2 6.2L12 17.3 6.4 20.2l1.2-6.2L3 9.7l6.2-.8z",
    drop: "M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z", ball: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7l4 3-1.5 4.5h-5L8 10z",
    clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2", flame: "M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z",
    more: "M5 12h.01M12 12h.01M19 12h.01", share: "M4 13v6a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6M12 3v12M7 8l5-5 5 5", bolt: "M13 2L4 14h7l-1 8 9-12h-7z", grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", brush: "M18.4 3.6a2 2 0 0 1 2.9 2.9L12 15.8 8.2 12zM8.2 12c-2.3 0-4 1.8-4 4 0 1.4-.6 2.6-1.7 3.4 3.3.9 8.2.4 9.5-3.6z", info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.01", camera: "M4 8h3l2-3h6l2 3h3v12H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
    chat: "M4 5h16v11H8l-4 4z",
  mic: "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3M8 21h8",
    walk: "M13 4a1.5 1.5 0 1 0 0-.1M10 21l2-6 3 3v3M9 12l2-4 4 2 2 3M11 8l-2 5"
  };
  const Icon = ({ n, s = 20, c = "currentColor", w = 2 }) => html`<svg width=${s} height=${s} viewBox="0 0 24 24" fill="none" stroke=${c} stroke-width=${w} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${IP[n] || IP.info}/></svg>`;

  // Jauge circulaire
  const Ring = ({ value = 0, max = 1, size = 120, stroke = 11, color = "var(--acc)", label, sub, children, over }) => {
    const col = color === "var(--acc)" ? "url(#gAcc)" : color, r = (size - stroke) / 2, C = 2 * Math.PI * r, pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
    const ov = max > 0 && value > max;
    return html`<div class="ring" style=${{ width: size, height: size }}>
      <svg width=${size} height=${size} viewBox=${`0 0 ${size} ${size}`}>
        <circle cx=${size / 2} cy=${size / 2} r=${r} fill="none" stroke="var(--track)" stroke-width=${stroke}/>
        <circle cx=${size / 2} cy=${size / 2} r=${r} fill="none" stroke=${ov && over ? over : col} stroke-width=${stroke} stroke-linecap="round"
          stroke-dasharray=${C} stroke-dashoffset=${C * (1 - pct)} transform=${`rotate(-90 ${size / 2} ${size / 2})`} class="arc"/>
      </svg>
      <div class="ring-in">${children || html`<b>${label}</b><small>${sub}</small>`}</div>
    </div>`;
  };
  const Bar = ({ value = 0, max = 1, color = "var(--acc)", h = 8 }) => {
    const pct = max > 0 ? Math.max(0, Math.min(100, value / max * 100)) : 0;
    return html`<div class="bar" style=${{ height: h }}><i style=${{ width: pct + "%", background: color }}></i></div>`;
  };
  const MacroRow = ({ label, v, goal, unit = "g", color }) => html`<div class="mrow">
    <div class="mrow-h"><span>${label}</span><span><b>${B.r0(v)}</b> / ${B.r0(goal)} ${unit} <em>${goal ? Math.round(v / goal * 100) : 0} %</em></span></div>
    <${Bar} value=${v} max=${goal} color=${color}/>
    <div class="mrow-s">${goal - v >= 0 ? "Reste " + B.r0(goal - v) + " " + unit : "Dépassé de " + B.r0(v - goal) + " " + unit}</div>
  </div>`;

  // Largeur mesurée (graphiques)
  const useWidth = () => {
    const ref = useRef(null); const [w, setW] = useState(320);
    useEffect(() => { if (!ref.current) return; const ro = new ResizeObserver(e => setW(Math.max(200, e[0].contentRect.width))); ro.observe(ref.current); return () => ro.disconnect(); }, []);
    return [ref, w];
  };
  // Graphique en ligne : series [{pts:[[i, y]], color, dash, label}] ; xs : libellés
  const LineChart = ({ series, xs = [], h = 180, yfmt = v => B.r1(v), band, empty = "Pas encore de données." }) => {
    const [ref, W] = useWidth();
    const all = series.flatMap(s => s.pts.map(p => p[1])).filter(v => v != null && isFinite(v));
    if (!all.length) return html`<div ref=${ref} class="empty">${empty}</div>`;
    let lo = Math.min(...all, band ? band[0] : Infinity), hi = Math.max(...all, band ? band[1] : -Infinity);
    if (hi - lo < 1e-6) { lo -= 1; hi += 1; } const pad = (hi - lo) * 0.12; lo -= pad; hi += pad;
    const L = 40, R = 10, T = 10, Bt = 24, n = Math.max(2, xs.length || Math.max(...series.flatMap(s => s.pts.map(p => p[0]))) + 1);
    const X = i => L + (W - L - R) * (n === 1 ? 0.5 : i / (n - 1)), Y = v => T + (h - T - Bt) * (1 - (v - lo) / (hi - lo));
    const ticks = [lo + pad, (lo + hi) / 2, hi - pad];
    const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(W / 60))));
    return html`<div ref=${ref} class="chart"><svg width=${W} height=${h} role="img">
      ${band ? html`<rect x=${L} width=${W - L - R} y=${Y(band[1])} height=${Math.max(0, Y(band[0]) - Y(band[1]))} fill="rgba(47,128,255,.08)"/>` : null}
      ${ticks.map((t, i) => html`<g key=${i}><line x1=${L} x2=${W - R} y1=${Y(t)} y2=${Y(t)} stroke="var(--line)"/><text x=${L - 6} y=${Y(t) + 4} text-anchor="end" class="ax">${yfmt(t)}</text></g>`)}
      ${xs.map((x, i) => i % step === 0 ? html`<text key=${i} x=${X(i)} y=${h - 6} text-anchor="middle" class="ax">${x}</text>` : null)}
      ${series.map((s, si) => {
        const pts = s.pts.filter(p => p[1] != null && isFinite(p[1]));
        const d = pts.map((p, i) => (i ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join(" ");
        return html`<g key=${si}><path d=${d} fill="none" stroke=${s.color} stroke-width=${s.w || 2.5} stroke-dasharray=${s.dash || null} stroke-linejoin="round" stroke-linecap="round"/>
          ${s.dots !== false ? pts.map((p, i) => html`<circle key=${i} cx=${X(p[0])} cy=${Y(p[1])} r="3.2" fill=${s.color}><title>${(xs[p[0]] || "") + " : " + yfmt(p[1])}</title></circle>`) : null}</g>`;
      })}
    </svg>${series.length > 1 ? html`<div class="legend">${series.map((s, i) => html`<span key=${i}><i style=${{ background: s.color }}></i>${s.label}</span>`)}</div>` : null}</div>`;
  };
  // Barres verticales : data [{x, v, color}]
  const BarChart = ({ data, h = 160, band, yfmt = v => B.r0(v), zero = false, empty = "Pas encore de données." }) => {
    const [ref, W] = useWidth();
    const vals = data.map(d => d.v).filter(v => v != null);
    if (!vals.length) return html`<div ref=${ref} class="empty">${empty}</div>`;
    let lo = zero ? Math.min(0, ...vals) : 0, hi = Math.max(...vals, band ? band[1] : 0, 1);
    if (zero) { const m = Math.max(Math.abs(lo), Math.abs(hi)); lo = Math.min(lo, -m * 0.2); }
    const L = 40, R = 6, T = 8, Bt = 22, n = data.length, bw = (W - L - R) / n;
    const Y = v => T + (h - T - Bt) * (1 - (v - lo) / (hi - lo || 1));
    return html`<div ref=${ref} class="chart"><svg width=${W} height=${h}>
      ${band ? html`<rect x=${L} width=${W - L - R} y=${Y(band[1])} height=${Math.max(0, Y(band[0]) - Y(band[1]))} fill="rgba(47,128,255,.09)"/>` : null}
      <line x1=${L} x2=${W - R} y1=${Y(0)} y2=${Y(0)} stroke="var(--line)"/>
      <text x=${L - 6} y=${Y(hi) + 8} text-anchor="end" class="ax">${yfmt(hi)}</text>
      ${zero && lo < 0 ? html`<text x=${L - 6} y=${Y(lo)} text-anchor="end" class="ax">${yfmt(lo)}</text>` : null}
      ${data.map((d, i) => html`<g key=${i}>
        ${d.v != null ? html`<rect x=${L + i * bw + bw * 0.18} width=${bw * 0.64} y=${Math.min(Y(d.v), Y(0))} height=${Math.max(1.5, Math.abs(Y(0) - Y(d.v)))} rx="3" fill=${d.color || "var(--acc)"}><title>${d.x + " : " + yfmt(d.v)}</title></rect>` : html`<rect x=${L + i * bw + bw * 0.3} width=${bw * 0.4} y=${Y(0) - 2} height="2" fill="var(--line)"/>`}
        ${n <= 16 || i % Math.ceil(n / 14) === 0 ? html`<text x=${L + i * bw + bw / 2} y=${h - 6} text-anchor="middle" class="ax">${d.x}</text>` : null}
      </g>`)}
    </svg></div>`;
  };

  // Champ numérique avec validation (valeur vide autorisée)
  const NumField = ({ id, label, value, onChange, min, max, step = "any", unit, placeholder, small }) => {
    const [txt, setTxt] = useState(value == null ? "" : String(value).replace(".", ","));
    const [err, setErr] = useState(null);
    useEffect(() => { const cur = B.num(txt); if (cur !== (value == null ? null : Number(value))) setTxt(value == null ? "" : String(value).replace(".", ",")); }, [value]);
    const commit = t => {
      setTxt(t);
      if (t.trim() === "") { setErr(null); onChange(null); return; }
      const v = B.num(t);
      if (v == null) { setErr("Nombre invalide"); return; }
      if (min != null && v < min) { setErr("Minimum " + min); return; }
      if (max != null && v > max) { setErr("Maximum " + max); return; }
      setErr(null); onChange(v);
    };
    return html`<label class=${"field" + (small ? " sm" : "")} for=${id}>${label ? html`<span>${label}</span>` : null}
      <div class="inp"><input id=${id} inputmode="decimal" value=${txt} placeholder=${placeholder || ""} onInput=${e => commit(e.target.value)} aria-invalid=${!!err}/>${unit ? html`<em>${unit}</em>` : null}</div>
      ${err ? html`<small class="err">${err}</small>` : null}</label>`;
  };
  const TextField = ({ id, label, value, onChange, type = "text", placeholder }) => html`<label class="field" for=${id}>${label ? html`<span>${label}</span>` : null}
    <div class="inp"><input id=${id} type=${type} value=${value || ""} placeholder=${placeholder || ""} onInput=${e => onChange(e.target.value)}/></div></label>`;
  const TimeField = ({ id, label, value, onChange }) => html`<label class="field" for=${id}>${label ? html`<span>${label}</span>` : null}
    <div class="inp"><input id=${id} type="time" value=${value || ""} onInput=${e => onChange(e.target.value)}/>${value ? html`<button type="button" class="clr" aria-label="Effacer" onClick=${() => onChange("")}><${Icon} n="x" s=${14}/></button>` : null}</div></label>`;
  const Select = ({ id, label, value, onChange, options }) => html`<label class="field" for=${id}>${label ? html`<span>${label}</span>` : null}
    <div class="inp"><select id=${id} value=${value == null ? "" : value} onChange=${e => onChange(e.target.value)}>${options.map(o => html`<option key=${o[0]} value=${o[0]}>${o[1]}</option>`)}</select></div></label>`;
  // Échelle 0–10 / 1–5
  const Scale = ({ label, value, onChange, min = 0, max = 10, lowTxt, highTxt, danger }) => html`<div class="scale"><span>${label}</span>
    <div class="scale-row">${Array.from({ length: max - min + 1 }, (_, i) => min + i).map(v => html`<button type="button" key=${v} class=${"sc" + (value === v ? " on" : "") + (danger && v >= danger && value === v ? " warn" : "")} aria-pressed=${value === v} onClick=${() => onChange(value === v ? null : v)}>${v}</button>`)}</div>
    ${lowTxt ? html`<div class="scale-l"><small>${lowTxt}</small><small>${highTxt}</small></div>` : null}</div>`;
  const Seg = ({ value, onChange, options }) => html`<div class="seg" role="tablist">${options.map(o => html`<button type="button" key=${o[0]} role="tab" aria-selected=${value === o[0]} class=${value === o[0] ? "on" : ""} onClick=${() => onChange(o[0])}>${o[1]}</button>`)}</div>`;
  const Check = ({ on, onClick, label, sub, auto }) => html`<button type="button" class=${"chk" + (on ? " on" : "")} onClick=${onClick} aria-pressed=${on}>
    <i>${on ? html`<${Icon} n="check" s=${16} w=${3}/>` : null}</i><span>${label}${sub ? html`<small>${sub}</small>` : null}</span>${auto ? html`<em>auto</em>` : null}</button>`;

  // Feuille modale
  const Sheet = ({ title, onClose, children, wide }) => {
    useEffect(() => { const k = e => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
    return html`<div class="sheet-bg" onClick=${e => e.target === e.currentTarget && onClose()}>
      <div class=${"sheet" + (wide ? " wide" : "")} role="dialog" aria-modal="true" aria-label=${title}>
        <header><h3>${title}</h3><button class="ib" onClick=${onClose} aria-label="Fermer"><${Icon} n="x"/></button></header>
        <div class="sheet-body">${children}</div>
      </div></div>`;
  };
  const Confirm = ({ title, text, ok = "Confirmer", danger, onOk, onClose, typed }) => {
    const [t, setT] = useState("");
    return html`<${Sheet} title=${title} onClose=${onClose}><p>${text}</p>
      ${typed ? html`<${TextField} id="confirm-typed" label=${"Tape « " + typed + " » pour confirmer"} value=${t} onChange=${setT}/>` : null}
      <div class="row end"><button class="btn ghost" onClick=${onClose}>Annuler</button><button class=${"btn " + (danger ? "danger" : "")} disabled=${typed && t !== typed} onClick=${() => { onOk(); onClose(); }}>${ok}</button></div><//>`;
  };
  const Stat = ({ k, v, u, sub, color }) => html`<div class="stat"><span>${k}</span><b style=${color ? { color } : null}>${v}<small>${u || ""}</small></b>${sub ? html`<em>${sub}</em>` : null}</div>`;
  const Empty = ({ children }) => html`<div class="empty">${children}</div>`;
  const Note = ({ children, kind = "info" }) => html`<div class=${"note " + kind}><${Icon} n="info" s=${16}/><div>${children}</div></div>`;


  // ---------- Molette CORIACE (on choisit en faisant défiler, sans taper) ----------
  const WH = 44;
  function WheelCol({ items, index, onIndex }) {
    const ref = React.useRef(null), tm = React.useRef(null);
    React.useEffect(() => { if (ref.current) ref.current.scrollTop = index * WH; }, []);
    const onScroll = () => { clearTimeout(tm.current); const el = ref.current; const i = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / WH))); if (i !== index) onIndex(i); tm.current = setTimeout(() => { el.scrollTo({ top: i * WH, behavior: "smooth" }); }, 120); };
    return html`<div class="wh-col" ref=${ref} onScroll=${onScroll}><div class="wh-pad"></div>${items.map((l, i) => html`<div key=${i} class=${"wh-it" + (i === index ? " on" : Math.abs(i - index) === 1 ? " n1" : "")} onClick=${() => { ref.current.scrollTo({ top: i * WH, behavior: "smooth" }); }}>${l}</div>`)}<div class="wh-pad"></div></div>`;
  }
  function WheelSheet({ title, cols, onDone, onClose, extra }) {
    const [idx, setIdx] = React.useState(cols.map(c => c.index));
    return ReactDOM.createPortal(html`<div class="wh-ov" onClick=${onClose}><div class="wh-sh" onClick=${e => e.stopPropagation()}>
      <div class="wh-h"><button class="wh-x" onClick=${onClose}>Annuler</button><b>${title}</b><button class="wh-ok" onClick=${() => onDone(idx)}>OK</button></div>
      <div class="wh-w">${cols.map((c, k) => html`<${WheelCol} key=${k} items=${c.items} index=${idx[k]} onIndex=${i => setIdx(a => a.map((x, j) => j === k ? i : x))}/>`)}<div class="wh-band"></div></div>
      ${extra ? html`<button class="wh-extra" onClick=${() => extra.onClick()}>${extra.label}</button>` : null}
    </div></div>`, document.body);
  }
  // Ligne qui ouvre la molette pour choisir parmi des options [valeur, libellé]
  function WheelPick({ label, value, opts, onPick }) {
    const [open, setOpen] = React.useState(false);
    const i = Math.max(0, opts.findIndex(([v]) => v === value));
    return html`<button type="button" class="pick" onClick=${() => setOpen(true)}><span>${label}</span><b class="pick-v">${opts[i] ? opts[i][1] : ""}<${Icon} n="right" s=${16}/></b></button>
      ${open ? html`<${WheelSheet} title=${label} cols=${[{ items: opts.map(o => o[1]), index: i }]} onClose=${() => setOpen(false)} onDone=${([k]) => { setOpen(false); onPick(opts[k][0]); }}/>` : null}`;
  }
  // Heure à la molette : heures + minutes (par 5)
  const HH = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0")), MM = Array.from({ length: 12 }, (_, m) => String(m * 5).padStart(2, "0"));
  function TimeWheel({ label, value, onChange, id, dflt }) {
    const [open, setOpen] = React.useState(false);
    const m = /^(\d{1,2}):(\d{2})/.exec(value || dflt || ""), h = m ? +m[1] : 7, mi = m ? Math.round(+m[2] / 5) % 12 : 0;
    return html`<button type="button" id=${id} class="pick time" onClick=${() => setOpen(true)}><span>${label}</span><b class="pick-v">${value || "—"}<${Icon} n="right" s=${16}/></b></button>
      ${open ? html`<${WheelSheet} title=${label} cols=${[{ items: HH, index: h }, { items: MM, index: mi }]} onClose=${() => setOpen(false)} onDone=${([a, b]) => { setOpen(false); onChange(HH[a] + ":" + MM[b]); }} extra=${value ? { label: "Effacer", onClick: () => { setOpen(false); onChange(""); } } : null}/>` : null}`;
  }

  // Rubrique repliable : on touche le titre, elle s'ouvre
  function Fold({ t, cls, children }) {
    const [o, setO] = React.useState(false);
    return html`<div class=${"card fold" + (cls ? " " + cls : "") + (o ? " open" : "")}><button type="button" class="fold-h" aria-expanded=${o} onClick=${() => setO(!o)}><h4>${t}</h4><${Icon} n="right" s=${18}/></button><div class="fold-b">${children}</div></div>`;
  }

  // Fruits et légumes que je n'aime pas : on touche pour cocher, rien à écrire
  const FEMO = { pomme: "🍎", banane: "🍌", kiwi: "🥝", orange: "🍊", rouges: "🍓", dattes: "🌴", avocat: "🥑", citron: "🍋", brocoli: "🥦", hverts: "🫛", carotte: "🥕", poivron: "🫑", concombre: "🥒", tomate: "🍅", epinards: "🥬", oignon: "🧅" };
  function FoodDislikes({ value, onChange }) {
    const B = window.BP, v = value || [], F = window.BP_DATA.FOODS;
    const tog = id => onChange(v.includes(id) ? v.filter(x => x !== id) : v.concat([id]));
    const row = (t, L) => html`<div class="fd-g"><small>${t}</small><div class="pick-r">${L.filter(id => F[id]).map(id => html`<button type="button" key=${id} class=${"ob-chip fd" + (v.includes(id) ? " on" : "")} aria-pressed=${v.includes(id)} onClick=${() => tog(id)}>${FEMO[id] || ""} ${F[id].name.replace(/\s*\(.*\)|\s+surgelés/g, "")}</button>`)}</div></div>`;
    return html`<div class="fd-w">${row("Fruits", B.DIS_FRUITS)}${row("Légumes", B.DIS_VEG)}</div>`;
  }
  window.UI = { FoodDislikes, Fold, WheelPick, TimeWheel, WheelSheet, html, Icon, Ring, Bar, MacroRow, LineChart, BarChart, NumField, TextField, TimeField, Select, Scale, Seg, Check, Sheet, Confirm, Stat, Empty, Note, useWidth };
})();
