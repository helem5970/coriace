/* CORIACE — langues. Traduit l'interface affichée (le code reste en français).
   Les textes sans traduction restent en français. */
(function () {
  const LANGS = [["fr", "Français", "🇫🇷"], ["en", "English", "🇬🇧"], ["es", "Español", "🇪🇸"], ["de", "Deutsch", "🇩🇪"], ["pt", "Português", "🇵🇹"], ["ar", "العربية", "🇸🇦"]];
  const IDX = { en: 0, es: 1, de: 2, pt: 3, ar: 4 };
  const EXTRA = { j: ["d", "d", "T", "d", "ي"] };
  let lang = "fr";
  try { lang = localStorage.getItem("coriace_lang") || "fr"; } catch (e) {}
  if (!LANGS.some(l => l[0] === lang)) lang = "fr";
  const D = () => window.I18N_DICT || {};

  const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const LOC = { en: "en-GB", es: "es-ES", de: "de-DE", pt: "pt-PT", ar: "ar-u-nu-latn" };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function fmtDate(d, m, y, wd, capFirst) {
    const dt = new Date(+y, m, +d, 12);
    const o = { day: "numeric", month: "long" };
    if (y) o.year = "numeric";
    if (wd) o.weekday = "long";
    let s = dt.toLocaleDateString(LOC[lang], o);
    return capFirst ? cap(s) : s;
  }

  function look(core) {
    const e = D()[core] || EXTRA[core];
    if (e && e[IDX[lang]]) return e[IDX[lang]];
    const low = core.charAt(0).toLowerCase() + core.slice(1);
    if (low !== core) { const f = D()[low]; if (f && f[IDX[lang]]) return cap(f[IDX[lang]]); }
    return null;
  }

  // Phrases construites : [regex, (match, t) => texte]
  const P = [
    [/^(Lundi|Mardi|Mercredi|Jeudi|Vendredi|Samedi|Dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche) (\d{1,2}) (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|Janvier|Février|Mars|Avril|Mai|Juin|Juillet|Août|Septembre|Octobre|Novembre|Décembre)( \d{4})?(?: — (.+))?$/,
      (m, t) => fmtDate(m[2], MONTHS.indexOf(m[3].toLowerCase()), m[4] ? m[4].trim() : new Date().getFullYear(), true, /^[A-Z]/.test(m[1])) + (m[5] ? " — " + t(m[5]) : "")],
    [/^(\d{1,2}) (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)( \d{4})?$/,
      m => fmtDate(m[1], MONTHS.indexOf(m[2]), m[3] ? m[3].trim() : 0, false)],
    [/^J(-?\d+) · S(\d+)$/, m => ({ en: "D" + m[1] + " · W" + m[2], es: "D" + m[1] + " · S" + m[2], de: "T" + m[1] + " · W" + m[2], pt: "D" + m[1] + " · S" + m[2], ar: "ي" + m[1] + " · أ" + m[2] })[lang]],
    [/^J-(\d+)$/, m => ({ en: "D-", es: "D-", de: "T-", pt: "D-", ar: "ي-" })[lang] + m[1]],
    [/^(\d+) séances? par semaine$/, m => ({ en: m[1] + (m[1] == 1 ? " session" : " sessions") + " a week", es: m[1] + (m[1] == 1 ? " sesión" : " sesiones") + " por semana", de: m[1] + (m[1] == 1 ? " Einheit" : " Einheiten") + " pro Woche", pt: m[1] + (m[1] == 1 ? " sessão" : " sessões") + " por semana", ar: m[1] + (m[1] == 1 ? " حصة" : " حصص") + " في الأسبوع" })[lang]],
    [/^(\d+) séances?$/, m => ({ en: m[1] + (m[1] == 1 ? " session" : " sessions"), es: m[1] + (m[1] == 1 ? " sesión" : " sesiones"), de: m[1] + (m[1] == 1 ? " Einheit" : " Einheiten"), pt: m[1] + (m[1] == 1 ? " sessão" : " sessões"), ar: m[1] + (m[1] == 1 ? " حصة" : " حصص") })[lang]],
    [/^(.+) : marquer comme fait$/, (m, t) => t(m[1]) + ({ en: ": mark as done", es: ": marcar como hecho", de: ": als erledigt markieren", pt: ": marcar como feito", ar: ": تحديد كمنجز" })[lang]],
    [/^Entre (\d\d:\d\d) et (\d\d:\d\d) · 30 à 45 min avant la salle$/, m => ({ en: "Between " + m[1] + " and " + m[2] + " · 30–45 min before the gym", es: "Entre las " + m[1] + " y las " + m[2] + " · 30–45 min antes del gimnasio", de: "Zwischen " + m[1] + " und " + m[2] + " · 30–45 Min. vor dem Training", pt: "Entre as " + m[1] + " e as " + m[2] + " · 30–45 min antes do ginásio", ar: "بين " + m[1] + " و" + m[2] + " · قبل الصالة بـ 30–45 دقيقة" })[lang]],
    [/^Non faite · ([^(]+?)( \((.*)\))?$/, (m, t) => ({ en: "Not done · ", es: "No hecha · ", de: "Nicht gemacht · ", pt: "Não feita · ", ar: "لم تُنجز · " })[lang] + t(m[1]) + (m[2] ? " (" + m[3] + ")" : "")],
    [/^(.*?)ajouté par (\S+)$/, m => m[1] + ({ en: "added by ", es: "añadido por ", de: "hinzugefügt von ", pt: "adicionado por ", ar: "أضافه " })[lang] + m[2]],
    [/^Pas de foot · ([^(]+?)( \((.*)\))?$/, (m, t) => ({ en: "No football · ", es: "Sin fútbol · ", de: "Kein Fußball · ", pt: "Sem futebol · ", ar: "لا كرة قدم · " })[lang] + t(m[1]) + (m[2] ? " (" + m[3] + ")" : "")],
    [/^🕐 (\d\d:\d\d) · (.+)$/, (m, t) => "🕐 " + m[1] + " · " + t(m[2])],
    [/^Déplacer : (.+)$/, (m, t) => ({ en: "Move: ", es: "Mover: ", de: "Verschieben: ", pt: "Mover: ", ar: "نقل: " })[lang] + t(m[1])],
    [/^Déplacer à (\d\d:\d\d)$/, m => ({ en: "Move to ", es: "Mover a las ", de: "Verschieben auf ", pt: "Mover para ", ar: "نقل إلى " })[lang] + m[1]],
    [/^Remettre à l'heure prévue \((\d\d:\d\d)\)$/, m => ({ en: "Back to the planned time", es: "Volver a la hora prevista", de: "Zurück zur geplanten Zeit", pt: "Voltar à hora prevista", ar: "العودة إلى الوقت المخطط" })[lang] + " (" + m[1] + ")"],
    [/^Ajouté : (.+)$/, (m, t) => ({ en: "Added: ", es: "Añadido: ", de: "Hinzugefügt: ", pt: "Adicionado: ", ar: "أضيف: " })[lang] + t(m[1])],
    [/^Retiré : (.+)$/, (m, t) => ({ en: "Removed: ", es: "Quitado: ", de: "Entfernt: ", pt: "Removido: ", ar: "أزيل: " })[lang] + t(m[1])],
    [/^(.+) : pas mangé$/, (m, t) => t(m[1]) + ({ en: ": not eaten", es: ": no comido", de: ": nicht gegessen", pt: ": não comido", ar: ": لم يؤكل" })[lang]],
    [/^(.+) déplacé à (\d\d:\d\d)$/, (m, t) => t(m[1]) + ({ en: " moved to ", es: " movido a las ", de: " verschoben auf ", pt: " movido para ", ar: " نُقل إلى " })[lang] + m[2]],
    [/^(.+) noté : (.+)$/, (m, t) => t(m[1]) + ({ en: " logged: ", es: " anotado: ", de: " eingetragen: ", pt: " registado: ", ar: " سُجّل: " })[lang] + t(m[2])],
    [/^Fourchette probable : (.+) à (.+) kcal$/, m => ({ en: "Likely range: ", es: "Rango probable: ", de: "Wahrscheinlicher Bereich: ", pt: "Intervalo provável: ", ar: "النطاق المرجح: " })[lang] + m[1] + "–" + m[2] + " kcal"],
    [/^dans (\d+) jours$/, m => ({ en: "in " + m[1] + " days", es: "en " + m[1] + " días", de: "in " + m[1] + " Tagen", pt: "daqui a " + m[1] + " dias", ar: "بعد " + m[1] + " أيام" })[lang]],
    [/^en retard de (\d+) jours?$/, m => ({ en: m[1] + " day(s) late", es: m[1] + " día(s) de retraso", de: m[1] + " Tag(e) zu spät", pt: m[1] + " dia(s) de atraso", ar: "متأخر " + m[1] + " يوم" })[lang]],
    [/^(Dans (\d+) jours|Demain|Aujourd'hui|En retard de (\d+) j) · face, profil, dos(, même lumière)?$/, m => (m[1] === "Demain" ? ({ en: "Tomorrow", es: "Mañana", de: "Morgen", pt: "Amanhã", ar: "غدًا" })[lang] : m[1] === "Aujourd'hui" ? ({ en: "Today", es: "Hoy", de: "Heute", pt: "Hoje", ar: "اليوم" })[lang] : m[2] ? ({ en: "In " + m[2] + " days", es: "En " + m[2] + " días", de: "In " + m[2] + " Tagen", pt: "Daqui a " + m[2] + " dias", ar: "بعد " + m[2] + " أيام" })[lang] : ({ en: m[3] + " d late", es: m[3] + " d de retraso", de: m[3] + " T. zu spät", pt: m[3] + " d de atraso", ar: "متأخر " + m[3] + " يوم" })[lang]) + ({ en: " · front, side, back", es: " · frente, perfil, espalda", de: " · vorne, seitlich, hinten", pt: " · frente, perfil, costas", ar: " · أمام، جانب، خلف" })[lang]],
    [/^Faites · prochaines le (.+)$/, (m, t) => ({ en: "Done · next on ", es: "Hechas · próximas el ", de: "Erledigt · nächste am ", pt: "Feitas · próximas a ", ar: "تمت · القادمة في " })[lang] + t(m[1])],
    [/^(.+) → (.+) · (\d+) jours d'écart$/, (m, t) => t(m[1]) + " → " + t(m[2]) + " · " + m[3] + ({ en: " days apart", es: " días de diferencia", de: " Tage Abstand", pt: " dias de diferença", ar: " يومًا بينهما" })[lang]],
    [/^(Avant|Après) · (.+)$/, (m, t) => t(m[1]) + " · " + t(m[2])],
    [/^(Poids|Tour de taille) : (.+)$/, (m, t) => t(m[1]) + " : " + m[2]],
    [/^Repas sauté plus tôt : portions un peu plus copieuses, (.+) kcal au lieu de (.+), pour rattraper une partie du manque sans te forcer\.$/, m => ({ en: "Meal skipped earlier: slightly bigger portions, " + m[1] + " kcal instead of " + m[2] + ", to make up part of the gap without forcing it.", es: "Comida saltada antes: raciones un poco más grandes, " + m[1] + " kcal en vez de " + m[2] + ", para recuperar parte de lo que falta sin forzar.", de: "Früher eine Mahlzeit ausgelassen: etwas größere Portionen, " + m[1] + " kcal statt " + m[2] + ", um einen Teil der Lücke ohne Zwang aufzuholen.", pt: "Refeição saltada mais cedo: porções um pouco maiores, " + m[1] + " kcal em vez de " + m[2] + ", para recuperar parte do que falta sem forçar.", ar: "وجبة فائتة سابقًا: حصص أكبر قليلًا، " + m[1] + " سعرة بدل " + m[2] + "، لتعويض جزء من النقص دون إجبار." })[lang]],
    [/^Séance athlétique — (.+)$/, (m, t) => ({ en: "Athletic session — ", es: "Sesión atlética — ", de: "Athletische Einheit — ", pt: "Sessão atlética — ", ar: "حصة رياضية — " })[lang] + t(m[1])],
    [/^Portions ajustées : ([\d\s\u00a0\u202f.,]+) kcal au lieu de ([\d\s\u00a0\u202f.,]+), pour rester dans les ([\d\s\u00a0\u202f.,]+) kcal qui te restent\.( Le dîner ne descend pas plus bas : mieux vaut un petit dépassement qu'un dîner sauté\.)?$/, m => ({ en: "Portions adjusted: " + m[1] + " kcal instead of " + m[2] + ", to stay within the " + m[3] + " kcal you have left." + (m[4] ? " Dinner won't go any lower: a small overshoot beats skipping dinner." : ""), es: "Porciones ajustadas: " + m[1] + " kcal en lugar de " + m[2] + ", para quedarte en las " + m[3] + " kcal que te quedan." + (m[4] ? " La cena no baja más: mejor pasarse un poco que saltarse la cena." : ""), de: "Portionen angepasst: " + m[1] + " kcal statt " + m[2] + ", damit du bei den verbleibenden " + m[3] + " kcal bleibst." + (m[4] ? " Weniger Abendessen geht nicht: lieber etwas drüber als das Abendessen auslassen." : ""), pt: "Porções ajustadas: " + m[1] + " kcal em vez de " + m[2] + ", para ficares nas " + m[3] + " kcal que te restam." + (m[4] ? " O jantar não desce mais: mais vale passar um pouco do que saltar o jantar." : ""), ar: "تم تعديل الكميات: " + m[1] + " سعرة بدل " + m[2] + "، لتبقى ضمن " + m[3] + " سعرة المتبقية." + (m[4] ? " لن ينخفض العشاء أكثر: تجاوز بسيط أفضل من ترك العشاء." : "") })[lang]],
    [/^Il te reste ([\d\s\u00a0\u202f.,]+) kcal pour la soirée : garde-les pour le dîner et saute cette collation aujourd'hui\. Si tu as vraiment faim, prends-la quand même : c'est un écart, pas un drame\.$/, m => ({ en: "You have " + m[1] + " kcal left for the evening: keep them for dinner and skip this snack today. If you're really hungry, have it anyway: it's a slip, not a disaster.", es: "Te quedan " + m[1] + " kcal para la noche: guárdalas para la cena y sáltate este tentempié hoy. Si tienes mucha hambre, tómalo igualmente: es un desliz, no un drama.", de: "Du hast noch " + m[1] + " kcal für den Abend: heb sie fürs Abendessen auf und lass diesen Snack heute weg. Wenn du wirklich Hunger hast, iss ihn trotzdem: ein Ausrutscher, kein Drama.", pt: "Restam-te " + m[1] + " kcal para a noite: guarda-as para o jantar e salta este lanche hoje. Se tiveres mesmo fome, come na mesma: é um deslize, não um drama.", ar: "بقي لك " + m[1] + " سعرة للمساء: احتفظ بها للعشاء وتخطَّ هذه الوجبة الخفيفة اليوم. إن كنت جائعًا حقًا فتناولها: إنها هفوة وليست كارثة." })[lang]],
    [/^Ajusté : ([\d\s\u00a0\u202f.,]+) kcal au lieu de ([\d\s\u00a0\u202f.,]+)$/, m => ({ en: "Adjusted: " + m[1] + " kcal instead of " + m[2], es: "Ajustado: " + m[1] + " kcal en lugar de " + m[2], de: "Angepasst: " + m[1] + " kcal statt " + m[2], pt: "Ajustado: " + m[1] + " kcal em vez de " + m[2], ar: "معدّل: " + m[1] + " سعرة بدل " + m[2] })[lang]],
    [/^(.+) · à sauter ce soir \(calories atteintes\)$/, (m, t) => t(m[1]) + ({ en: " · skip tonight (calories reached)", es: " · saltar esta noche (calorías alcanzadas)", de: " · heute Abend auslassen (Kalorien erreicht)", pt: " · saltar esta noite (calorias atingidas)", ar: " · تخطَّها الليلة (تم بلوغ السعرات)" })[lang]],
    [/^Séance (.+)$/, (m, t) => ({ en: "Session ", es: "Sesión ", de: "Einheit ", pt: "Sessão ", ar: "حصة " })[lang] + t(m[1])],
    [/^Musculation — (.+)$/, (m, t) => ({ en: "Strength — ", es: "Musculación — ", de: "Krafttraining — ", pt: "Musculação — ", ar: "كمال الأجسام — " })[lang] + t(m[1])],
    [/^(\d+) min$/, m => m[1] + (lang === "ar" ? " د" : " min")],
    [/^(\d+) j$/, m => m[1] + ({ en: " d", es: " d", de: " T", pt: " d", ar: " ي" })[lang]],
    [/^(\d+) jours$/, m => m[1] + ({ en: " days", es: " días", de: " Tage", pt: " dias", ar: " أيام" })[lang]],
    [/^Voir le prix de (.+) chez (.+)$/, (m, t) => ({ en: "See the price of " + t(m[1]) + " at ", es: "Ver el precio de " + t(m[1]) + " en ", de: "Preis von " + t(m[1]) + " bei ", pt: "Ver o preço de " + t(m[1]) + " no ", ar: "عرض سعر " + t(m[1]) + " في " })[lang] + m[2] + (lang === "de" ? " ansehen" : "")],
    [/^Chez (.+)$/, m => ({ en: "At ", es: "En ", de: "Bei ", pt: "No ", ar: "في " })[lang] + m[1]],
    [/^(\d[\d,.]*) (.+)$/, (m, t) => { const r = t(m[2]); return r === m[2] ? null : m[1] + " " + r; }],
    [/^(lun|mar|mer|jeu|ven|sam|dim) (.+)$/, (m, t) => t(m[1]) + " " + t(m[2])],
    [/^(\d+) jours actifs avant « (.+) »$/, (m, t) => m[1] + ({ en: " active days to “", es: " días activos para «", de: " aktive Tage bis „", pt: " dias ativos até «", ar: " أيام نشيطة قبل «" })[lang] + t(m[2]) + ({ en: "”", es: "»", de: "“", pt: "»", ar: "»" })[lang]],
    [/^(\d\d:\d\d(?::\d\d)?) (\(.+\))$/, (m, t) => m[1] + " " + t(m[2])],
    [/^Le mot (?:d'|de )(\S+)$/, m => ({ en: m[1] + "'s tip", es: "El consejo de " + m[1], de: m[1] + "s Tipp", pt: (fem(m[1]) ? "A dica da " : "A dica do ") + m[1], ar: "كلمة " + an(m[1]) })[lang]],
    [/^✨ Avis (?:d'|de )(\S+) sur mes photos$/, m => "✨ " + ({ en: m[1] + "'s take on my photos", es: "La opinión de " + m[1] + " sobre mis fotos", de: m[1] + "s Meinung zu meinen Fotos", pt: "A opinião " + (fem(m[1]) ? "da " : "do ") + m[1] + " sobre as minhas fotos", ar: "رأي " + an(m[1]) + " في صوري" })[lang]],
    [/^Poser une question à (\S+)$/, m => ({ en: "Ask " + m[1] + " a question", es: "Hacer una pregunta a " + m[1], de: m[1] + " eine Frage stellen", pt: "Fazer uma pergunta " + (fem(m[1]) ? "à " : "ao ") + m[1], ar: "اطرح سؤالًا على " + an(m[1]) })[lang]],
    [/^(.+), voici$/, (m) => m[1] + ({ en: ", here is", es: ", aquí tienes", de: ", hier ist", pt: ", aqui está", ar: "، إليك" })[lang]],
  ];

  const AN = { Adam: "آدم", Noah: "نوح", "Léo": "ليو", Liam: "ليام", Sami: "سامي", Yanis: "يانيس", Enzo: "إنزو", Malik: "مالك", Rayan: "ريان", Hugo: "هوغو", Nathan: "ناثان", Elias: "إلياس", Lucas: "لوكاس", "Théo": "تيو", Karim: "كريم", Marco: "ماركو", Ilyes: "إلياس", Tom: "توم", Lina: "لينا", "Inès": "إيناس", Sarah: "سارة", "Léa": "ليا", Nora: "نورة", Maya: "مايا", Jade: "جاد", Yasmine: "ياسمين", Emma: "إيما", Lena: "لينا", Sofia: "صوفيا", Kenza: "كنزة", "Chloé": "كلوي", Alicia: "أليسيا", "Zoé": "زوي", Amira: "أميرة", Mila: "ميلا", Elsa: "إلسا" };
  const an = n => AN[n] || n;
  const fem = n => !!(window.BP && window.BP.COACH_F && window.BP.COACH_F.includes(n));
  const LETTER = /[A-Za-zÀ-ÿŒœ]/;
  function tr(s, depth) {
    if (lang === "fr" || !s || !LETTER.test(s)) return s;
    depth = depth || 0;
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const pre = m[1], core = m[2], post = m[3];
    let out = look(core);
    if (out == null) {
      for (const [re, fn] of P) { const r = core.match(re); if (r) { const o = fn(r, x => tr(x, depth + 1)); if (o != null) { out = o; break; } } }
    }
    if (out == null) {
      // emoji / symboles autour
      const e = core.match(/^([^A-Za-zÀ-ÿŒœ0-9«"]*)([\s\S]*?)([^A-Za-zÀ-ÿŒœ0-9.»"!?)…%€]*)$/);
      if (e && (e[1] || e[3]) && e[2] && depth < 3) { const c = tr(e[2], depth + 1); if (c !== e[2]) out = e[1] + c + e[3]; }
    }
    if (out == null && depth < 3) {
      // morceaux séparés par « · » ou « — » ou « : »
      for (const sep of [" · ", " — ", " : "]) {
        if (core.includes(sep)) {
          const parts = core.split(sep);
          const tp = parts.map(x => tr(x, depth + 1));
          if (tp.some((x, i) => x !== parts[i])) { out = tp.join(sep); break; }
        }
      }
    }
    if (out == null && depth < 3) {
      // nombre + unité ou nom suivi d'un nombre
      const n = core.match(/^([^\d]+?) (\d[\d\s,.]*(?: ?[a-zA-Z%€]+)?)$/);
      if (n) { const c = look(n[1]); if (c) out = c + " " + n[2]; }
    }
    return out == null ? s : pre + out + post;
  }

  // ---- DOM ----
  const ATTRS = ["placeholder", "aria-label", "title"];
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, NOSCRIPT: 1 };
  function skipEl(el) { while (el) { if (el.nodeType === 1 && (SKIP[el.tagName] || el.hasAttribute("data-noi18n") || el.isContentEditable)) return true; el = el.parentNode; } return false; }
  function doText(n) {
    const v = n.nodeValue;
    if (n.__i18o === v) return;          // déjà notre sortie
    n.__i18f = v;
    const wd = n.parentNode && n.parentNode.dataset && n.parentNode.dataset.wd;
    const o = wd && lang !== "fr" ? new Date(wd + "T12:00").toLocaleDateString(LOC[lang], { weekday: "narrow" }).toUpperCase() : tr(v);
    n.__i18o = o;
    if (o !== v) n.nodeValue = o;
  }
  function doAttr(el, a) {
    const v = el.getAttribute(a); if (v == null) return;
    el.__i18a = el.__i18a || {};
    const st = el.__i18a[a];
    if (st && st.o === v) return;
    const o = tr(v);
    el.__i18a[a] = { f: v, o };
    if (o !== v) el.setAttribute(a, o);
  }
  function walk(n) {
    if (n.nodeType === 3) { if (!skipEl(n.parentNode)) doText(n); return; }
    if (n.nodeType !== 1 || SKIP[n.tagName] || n.hasAttribute("data-noi18n")) return;
    for (const a of ATTRS) if (n.hasAttribute(a)) doAttr(n, a);
    if (n.tagName === "INPUT" && (n.type === "button" || n.type === "submit") && n.value) { /* rare */ }
    for (let c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  function restore(n) {
    if (n.nodeType === 3) { if (n.__i18f != null) { n.nodeValue = n.__i18f; n.__i18o = undefined; } return; }
    if (n.nodeType !== 1) return;
    if (n.__i18a) for (const a in n.__i18a) { n.setAttribute(a, n.__i18a[a].f); n.__i18a[a].o = undefined; }
    for (let c = n.firstChild; c; c = c.nextSibling) restore(c);
  }
  let obs = null, busy = false;
  function start() {
    const root = document.body; if (!root) return;
    if (obs) obs.disconnect();
    obs = new MutationObserver(ms => {
      if (busy) return; busy = true;
      try {
        for (const m of ms) {
          if (m.type === "characterData") { if (!skipEl(m.target.parentNode)) doText(m.target); }
          else if (m.type === "attributes") { if (!skipEl(m.target)) doAttr(m.target, m.attributeName); }
          else m.addedNodes.forEach(x => { if (!skipEl(x.parentNode)) walk(x); });
        }
      } finally { busy = false; }
    });
    obs.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    walk(root);
  }

  function setLang(l) {
    if (!LANGS.some(x => x[0] === l) || l === lang) { closeMenu(); return; }
    busy = true;
    try { restore(document.body); lang = l; try { localStorage.setItem("coriace_lang", l); } catch (e) {} document.documentElement.lang = l; document.documentElement.dir = l === "ar" ? "rtl" : "ltr"; walk(document.body); }
    finally { busy = false; }
    paint(); closeMenu();
  }

  // ---- bouton ----
  let btn, menu;
  function paint() { if (btn) { const L = LANGS.find(x => x[0] === lang); btn.textContent = L[0].toUpperCase(); btn.setAttribute("aria-label", "Langue : " + L[1]); } }
  function closeMenu() { if (menu) menu.hidden = true; }
  function ui() {
    btn = document.createElement("button");
    btn.id = "lang-btn"; btn.type = "button"; btn.setAttribute("data-noi18n", "");
    menu = document.createElement("div"); menu.id = "lang-menu"; menu.hidden = true; menu.setAttribute("data-noi18n", ""); menu.setAttribute("role", "menu");
    LANGS.forEach(([k, name, flag]) => {
      const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "menuitem"); b.dataset.l = k;
      b.innerHTML = "<i>" + flag + "</i><span>" + name + "</span><b>" + k.toUpperCase() + "</b>";
      b.onclick = () => setLang(k); menu.appendChild(b);
    });
    btn.onclick = e => { e.stopPropagation(); menu.hidden = !menu.hidden; menu.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.l === lang)); };
    document.addEventListener("click", e => { if (!menu.hidden && !menu.contains(e.target)) closeMenu(); });
    document.body.appendChild(btn); document.body.appendChild(menu); paint();
  }

  window.I18N = { t: s => tr(s), get lang() { return lang; }, set: setLang, LANGS };
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  function boot() { ui(); start(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
