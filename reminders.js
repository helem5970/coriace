/* Rappels : fichier calendrier (.ics) à ajouter au Calendrier de l'iPhone.
   Le Calendrier envoie ensuite de vraies notifications, même quand l'app est fermée, sans aucun serveur. */
(function () {
  const { useState } = React;
  const { html, TimeField, Check, Note, NumField } = window.UI;
  const B = window.BP, S = window.BPStore;

  const DEF = { workout: { on: true, before: 30, time: "18:00" }, water: { on: true, times: ["10:00", "14:00", "17:00"] }, supp: { on: false, time: "09:00", label: "Créatine / compléments" },
    bed: { on: true, before: 30 }, weigh: { on: true, time: "", day: 1 }, review: { on: true, time: "10:00" } };
  const get = core => { const r = core.reminders || {}; const o = {}; Object.keys(DEF).forEach(k => { o[k] = Object.assign({}, DEF[k], r[k] || {}); }); return o; };
  const ymdC = s => s.replace(/-/g, "");
  const tC = t => t.replace(":", "") + "00";
  const esc = s => String(s).replace(/\\/g, "\\\\").replace(/[,;]/g, m => "\\" + m).replace(/\n/g, "\\n");
  const firstOn = (start, wd) => { let d = start; for (let i = 0; i < 7; i++) { if (B.parse(d).getDay() === wd) return d; d = B.addDays(d, 1); } return start; };
  const add = (t, m) => B.fromMin(B.toMin(t) + m);
  const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

  function buildICS(core, r) {
    const start = B.start(), end = B.addDays(start, B.TOTAL - 1), until = ymdC(end) + "T235900";
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const ev = [];
    const E = ({ date, time, dur, title, desc, rule, alarm }) => {
      const s = time; const e = add(time, dur || 15);
      ev.push(["BEGIN:VEVENT", "UID:" + B.uid() + "@coriace", "DTSTAMP:" + stamp, "DTSTART:" + ymdC(date) + "T" + tC(s),
        "DTEND:" + ymdC(B.toMin(e) < B.toMin(s) ? B.addDays(date, 1) : date) + "T" + tC(e), "SUMMARY:" + esc(title), desc ? "DESCRIPTION:" + esc(desc) : null, rule ? "RRULE:" + rule : null,
        "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(title), "TRIGGER:" + (alarm ? "-PT" + alarm + "M" : "PT0M"), "END:VALARM", "END:VEVENT"].filter(Boolean).join("\r\n"));
    };
    const week = {}; for (let d = 0; d < 7; d++) { const date = firstOn(start, d); week[d] = B.dayType(date, core); }
    if (r.workout.on) Object.keys(week).forEach(d => { const t = week[d], T = B.DAY_TYPES[t]; if (!T || T.kind !== "muscu") return;
      const time = (core.schedule[t] && core.schedule[t].training) || r.workout.time;
      E({ date: firstOn(start, +d), time, dur: 60, title: "Séance " + T.label + " — CORIACE", desc: T.long + ". Ouvre l'app pour la séance guidée.", rule: "FREQ=WEEKLY;BYDAY=" + BYDAY[d] + ";UNTIL=" + until, alarm: +r.workout.before || 0 }); });
    if (r.water.on) r.water.times.filter(t => B.toMin(t) != null).forEach(t => E({ date: start, time: t, dur: 5, title: "Boire de l'eau — CORIACE", desc: "Objectif du jour : " + (core.goals.water / 1000).toLocaleString("fr-FR") + " L.", rule: "FREQ=DAILY;UNTIL=" + until }));
    if (r.supp.on && B.toMin(r.supp.time) != null) E({ date: start, time: r.supp.time, dur: 5, title: (r.supp.label || "Compléments") + " — CORIACE", rule: "FREQ=DAILY;UNTIL=" + until });
    const bed = Object.values(core.schedule || {}).map(x => x && x.bed).find(Boolean) || (core.profile.answers && core.profile.answers.bed) || "23:00";
    const wake = Object.values(core.schedule || {}).map(x => x && x.wake).find(Boolean) || (core.profile.answers && core.profile.answers.wake) || "07:00";
    if (r.bed.on) E({ date: start, time: add(bed, -(+r.bed.before || 30)), dur: +r.bed.before || 30, title: "Préparer le coucher — CORIACE", desc: "Coucher prévu à " + bed + "." + (core.goals.sleepNeed ? " Pour dormir " + B.hm(core.goals.sleepNeed * 60) + " avec un réveil à " + wake + ", vise un coucher vers " + add(wake, -Math.round(core.goals.sleepNeed * 60) - 15) + "." : "") + " Écrans coupés, chambre fraîche et sombre.", rule: "FREQ=DAILY;UNTIL=" + until });
    if (r.weigh.on) { const t = r.weigh.time || add(wake, 10); E({ date: firstOn(start, +r.weigh.day), time: t, dur: 10, title: "Pesée de la semaine — CORIACE", desc: "À jeun, après les toilettes. Ouvre CORIACE : l'écran « Pesée » t'attend dans Ma journée.", rule: "FREQ=WEEKLY;BYDAY=" + BYDAY[+r.weigh.day] + ";UNTIL=" + until }); }
    if (r.review.on) E({ date: B.addDays(start, 13), time: r.review.time || "10:00", dur: 20, title: "Bilan des 14 jours — CORIACE", desc: "Mesures, photos (facultatif) et bilan dans Progression.", rule: "FREQ=WEEKLY;INTERVAL=2;BYDAY=" + BYDAY[B.parse(B.addDays(start, 13)).getDay()] + ";UNTIL=" + until });
    return { text: ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CORIACE//Rappels//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:CORIACE"].concat(ev, ["END:VCALENDAR"]).join("\r\n") + "\r\n", n: ev.length };
  }

  function Reminders({ core, download }) {
    const r = get(core);
    const setR = (k, v) => S.setCore(c => { c.reminders = Object.assign({}, c.reminders || {}); c.reminders[k] = Object.assign({}, get(c)[k], v); });
    const [msg, setMsg] = useState(null);
    const muscuDays = [1, 2, 3, 4, 5, 6, 0].filter(d => { const T = B.DAY_TYPES[B.dayType(firstOn(B.start(), d), core)]; return T && T.kind === "muscu"; });
    return html`<div class="card"><h4>Rappels et notifications</h4>
      <p class="muted small">L'app crée un fichier de rappels pour le Calendrier de ton iPhone. Ensuite, c'est le Calendrier qui t'envoie les notifications, même quand l'app est fermée. Les rappels courent sur tes ${B.weeks()} semaines (du ${B.fmtShort(B.start())} au ${B.fmtShort(B.addDays(B.start(), B.TOTAL - 1))}).</p>
      <${Check} on=${r.workout.on} onClick=${() => setR("workout", { on: !r.workout.on })} label="Séances de musculation" sub=${muscuDays.map(d => B.WD[d]).join(", ") + " · à l'heure notée dans Musculation › Semaine (sinon à l'heure ci-dessous)"}/>
      ${r.workout.on ? html`<div class="grid g2 tight"><${TimeField} id="rm-wt" label="Heure par défaut" value=${r.workout.time} onChange=${v => setR("workout", { time: v })}/><${NumField} id="rm-wb" label="Prévenir avant" unit="min" value=${r.workout.before} min=${0} max=${240} onChange=${v => v != null && setR("workout", { before: v })}/></div>` : null}
      <${Check} on=${r.water.on} onClick=${() => setR("water", { on: !r.water.on })} label="Boire de l'eau" sub="3 rappels par jour"/>
      ${r.water.on ? html`<div class="grid g3 tight">${r.water.times.map((t, i) => html`<${TimeField} key=${i} id=${"rm-w" + i} label=${"Rappel " + (i + 1)} value=${t} onChange=${v => { const l = r.water.times.slice(); l[i] = v; setR("water", { times: l }); }}/>`)}</div>` : null}
      <${Check} on=${r.supp.on} onClick=${() => setR("supp", { on: !r.supp.on })} label="Créatine / compléments" sub="1 rappel par jour"/>
      ${r.supp.on ? html`<${TimeField} id="rm-s" label="Heure" value=${r.supp.time} onChange=${v => setR("supp", { time: v })}/>` : null}
      <${Check} on=${r.bed.on} onClick=${() => setR("bed", { on: !r.bed.on })} label="Préparer le coucher" sub="30 min avant ton heure de coucher"/>
      <${Check} on=${r.weigh.on} onClick=${() => setR("weigh", { on: !r.weigh.on })} label="Pesée de la semaine" sub="Un écran « Pesée » s'ajoute ce matin-là dans Ma journée, et tu y notes ton poids"/>
      ${r.weigh.on ? html`<div class="grid g2 tight"><label class="field"><span>Jour</span><select class="inp" value=${r.weigh.day} onChange=${e => setR("weigh", { day: +e.target.value })}>${[1, 2, 3, 4, 5, 6, 0].map(d => html`<option key=${d} value=${d}>${B.WD[d]}</option>`)}</select></label>
        <${TimeField} id="rm-wg" label="Heure (vide = 10 min après le réveil)" value=${r.weigh.time} onChange=${v => setR("weigh", { time: v })}/></div>` : null}
      <${Check} on=${r.review.on} onClick=${() => setR("review", { on: !r.review.on })} label="Bilan tous les 14 jours"/>
      <button class="btn" onClick=${async () => { const ics = buildICS(core, r); await download("coriace-rappels.ics", ics.text, "text/calendar"); setMsg(ics.n + " rappels récurrents dans le fichier."); }}>Créer mes rappels pour le Calendrier</button>
      ${msg ? html`<p class="chip">${msg}</p>` : null}
      <details class="hist"><summary>Comment les ajouter sur iPhone</summary><ol class="bul">
        <li>Touche « Créer mes rappels » : le fichier <b>coriace-rappels.ics</b> s'ouvre ou se télécharge.</li>
        <li>Ouvre-le (Fichiers › Téléchargements si besoin), puis touche <b>« Ajouter tout »</b>. Choisis de préférence un nouveau calendrier « CORIACE ».</li>
        <li>Vérifie que les notifications du Calendrier sont autorisées (Réglages › Notifications › Calendrier).</li>
        <li>Pour tout retirer : Calendrier › Calendriers › CORIACE › Supprimer le calendrier. Si tu changes tes horaires, supprime l'ancien calendrier avant d'ajouter le nouveau fichier.</li>
      </ol></details>
    </div>`;
  }

  window.BPRem = { Reminders, buildICS };
})();
