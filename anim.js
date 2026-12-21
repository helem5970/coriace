/* Animations SVG originales des exercices, schéma anatomique et illustrations d'assiettes.
   Aucune image externe : tout est dessiné ici. */
(function () {
  const h = React.createElement;
  const SIDE = [["n", "p", "k", "a", "t"], ["n", "e", "w"]];
  const SIDE2 = [["n", "p", "k", "a", "t"], ["n", "e2", "w2"], ["n", "e", "w"]];
  const FRONT = [["sl", "sr"], ["n", "p"], ["hl", "hr"], ["hl", "kl", "al"], ["hr", "kr", "ar"], ["sl", "el", "wl"], ["sr", "er", "wr"]];
  const stand = { h: [100, 38], n: [100, 56], p: [100, 110], k: [101, 145], a: [100, 180], t: [114, 180] };
  const front = { h: [100, 36], n: [100, 54], sl: [85, 58], sr: [115, 58], p: [100, 108], hl: [92, 108], hr: [108, 108], kl: [91, 144], kr: [109, 144], al: [90, 180], ar: [110, 180] };
  const P = (o, x) => Object.assign({}, o, x);
  // Chaque anim : { sk: squelette, A, B, props: (pose) => [éléments], dur }
  const ANIMS = {
    fly: { sk: SIDE2, A: P(stand, { n: [103, 57], e: [80, 70], w: [62, 76], e2: [82, 68], w2: [64, 74] }), B: P(stand, { n: [104, 57], e: [122, 74], w: [134, 86], e2: [120, 72], w2: [132, 84] }),
      props: (q, k) => [tower(14, 8, 180, [22, 24], 0, k * 14), cab([22, 24], q.w2, "d"), cab([22, 24], q.w, "d")] },
    inclinePress: { sk: [["n", "p", "k", "a", "t"], ["n", "e", "w"]], A: { h: [134, 90], n: [122, 102], p: [82, 140], k: [56, 140], a: [52, 178], t: [64, 180], e: [108, 120], w: [124, 104] }, B: { h: [134, 90], n: [122, 102], p: [82, 140], k: [56, 140], a: [52, 178], t: [64, 180], e: [112, 80], w: [106, 58] },
      props: (q, k) => [base(40, 160), tube([150, 40], [150, 178], 6), tube([150, 70], [140, 70], 4), tube([140, 64], [140, 70], 3), tube([92, 150], [92, 178], 6), tube([60, 156], [60, 178], 6), padL([70, 154], [136, 98], 11), padL([46, 150], [80, 150], 10), knob([92, 166]), disc([q.w[0], q.w[1]], 14)] },
    chestPress: { sk: SIDE, A: { h: [88, 58], n: [86, 76], p: [86, 128], k: [122, 130], a: [124, 176], t: [136, 178], e: [72, 96], w: [100, 88] }, B: { h: [88, 58], n: [86, 76], p: [86, 128], k: [122, 130], a: [124, 176], t: [136, 178], e: [112, 86], w: [140, 86] },
      props: (q, k) => [stack(28, 176, k * 14), base(12, 168), tube([56, 30], [56, 178], 7), tube([56, 30], [150, 30], 6), tube([150, 30], [150, 44], 5), tube([150, 44], [q.w[0] + 2, q.w[1] - 6], 5, C.frame), grip(q.w, true), tube([97, 138], [97, 176], 6), knob([97, 160]), padL([73, 60], [73, 128], 11), padL([76, 135], [124, 135], 10), tube([62, 96], [69, 96], 4)] },
    rearFly: { sk: SIDE, A: { h: [146, 72], n: [132, 80], p: [96, 112], k: [104, 146], a: [100, 180], t: [114, 180], e: [132, 104], w: [131, 126] }, B: { h: [146, 72], n: [132, 80], p: [96, 112], k: [104, 146], a: [100, 180], t: [114, 180], e: [126, 86], w: [118, 70] },
      props: (q, k) => [db(q.w)] },
    lateral: { sk: FRONT, A: P(front, { el: [82, 82], wl: [82, 104], er: [118, 82], wr: [118, 104] }), B: P(front, { el: [64, 62], wl: [46, 64], er: [136, 62], wr: [154, 64] }),
      props: (q, k) => [db(q.wl), db(q.wr), ln([66, 120], [134, 120], "bench", 8)] },
    lateralUni: { sk: FRONT, A: P(front, { el: [84, 82], wl: [86, 104], er: [126, 70], wr: [140, 66] }), B: P(front, { el: [64, 62], wl: [46, 64], er: [126, 70], wr: [140, 66] }),
      props: (q, k) => [ln([150, 40], [150, 180], "frame"), db(q.wl)] },
    dips: { sk: SIDE, A: { h: [100, 50], n: [100, 68], p: [98, 120], k: [128, 122], a: [130, 168], t: [142, 170], e: [86, 90], w: [104, 98] }, B: { h: [100, 50], n: [100, 68], p: [98, 120], k: [128, 122], a: [130, 168], t: [142, 170], e: [94, 96], w: [104, 120] },
      props: (q, k) => [stack(28, 176, k * 14), base(12, 160), tube([58, 40], [58, 178], 7), tube([58, 74], [q.w[0] - 4, q.w[1]], 5, C.frame), grip(q.w), tube([104, 134], [104, 176], 6), knob([104, 160]), padL([82, 52], [82, 126], 11), padL([85, 131], [128, 131], 10)] },
    pushdown: { sk: SIDE, A: P(stand, { n: [104, 57], e: [104, 86], w: [124, 76] }), B: P(stand, { n: [104, 57], e: [104, 86], w: [112, 112] }),
      props: (q, k) => [tower(156, 4, 180, [149, 14], 0, k * 14), cab([149, 14], q.w, "rope")] },
    overhead: { sk: SIDE, A: P(stand, { e: [106, 22], w: [86, 38] }), B: P(stand, { e: [104, 24], w: [106, 0] }),
      props: (q, k) => [db(q.w)] },
    pulldown: { sk: SIDE2, A: { h: [96, 58], n: [96, 76], p: [100, 126], k: [134, 128], a: [136, 172], t: [148, 174], e: [104, 46], w: [110, 20], e2: [100, 46], w2: [104, 20] }, B: { h: [94, 58], n: [94, 76], p: [100, 126], k: [134, 128], a: [136, 172], t: [148, 174], e: [90, 98], w: [112, 76], e2: [88, 98], w2: [108, 76] },
      props: (q, k) => [tower(36, 2, 180, [104, 10], 0, k * 14), base(28, 150), tube([112, 140], [112, 178], 6), knob([112, 160]), tube([146, 112], [146, 178], 5), padL([96, 135], [134, 135], 10), padL([126, 116], [148, 116], 9), cab([104, 10], [q.w[0] - 6, q.w[1]], null), h("path", { key: K(), "data-bar": 1, d: `M${q.w[0] - 30} ${q.w[1] + 5} Q${q.w[0] - 28} ${q.w[1]} ${q.w[0] - 20} ${q.w[1]} L${q.w[0] + 8} ${q.w[1]} Q${q.w[0] + 16} ${q.w[1]} ${q.w[0] + 18} ${q.w[1] + 5}`, fill: "none", stroke: C.chromeLo, strokeWidth: 4.5, strokeLinecap: "round" })] },
    row: { sk: SIDE, A: { h: [146, 70], n: [132, 80], p: [94, 112], k: [110, 140], a: [104, 180], t: [118, 180], e: [134, 106], w: [134, 132] }, B: { h: [146, 70], n: [132, 80], p: [94, 112], k: [110, 140], a: [104, 180], t: [118, 180], e: [108, 90], w: [118, 112] },
      props: (q, k) => [h("rect", { key: K(), x: 28, y: 170, width: 22, height: 9, rx: 2, fill: C.frame }), tube([40, 172], [q.w[0] + 8, q.w[1]], 5, C.chromeLo), disc([q.w[0] - 6, q.w[1] + 8], 14), tube([q.w[0], q.w[1] - 2], [q.w[0] + 6, q.w[1] + 6], 5, C.rubber)] },
    uniPull: { sk: SIDE, A: P(stand, { n: [104, 57], e: [128, 40], w: [144, 26] }), B: P(stand, { n: [102, 57], e: [90, 86], w: [104, 78] }),
      props: (q, k) => [tower(176, 2, 180, [169, 10], 0, k * 14), cab([169, 10], q.w, "d")] },
    shrug: { sk: FRONT, A: P(front, { el: [84, 84], wl: [84, 108], er: [116, 84], wr: [116, 108] }), B: P(front, { sl: [85, 50], sr: [115, 50], n: [100, 52], el: [84, 76], wl: [84, 100], er: [116, 76], wr: [116, 100] }),
      props: (q, k) => [db(q.wl), db(q.wr)] },
    facePull: { sk: SIDE, A: P(stand, { n: [98, 57], e: [124, 52], w: [146, 48] }), B: P(stand, { n: [98, 57], e: [86, 44], w: [114, 38] }),
      props: (q, k) => [tower(186, 6, 180, [179, 46], 0, k * 14), cab([179, 46], q.w, "rope")] },
    curl: { sk: SIDE, A: P(stand, { e: [100, 86], w: [104, 114] }), B: P(stand, { e: [100, 86], w: [116, 60] }),
      props: (q, k) => [db(q.w)] },
    hammer: { sk: SIDE, A: { h: [100, 50], n: [100, 68], p: [98, 120], k: [132, 122], a: [134, 168], t: [146, 170], e: [102, 96], w: [108, 122] }, B: { h: [100, 50], n: [100, 68], p: [98, 120], k: [132, 122], a: [134, 168], t: [146, 170], e: [102, 96], w: [118, 70] },
      props: (q, k) => [db(q.w, true), ln([80, 128], [130, 128], "bench", 7)] },
    spider: { sk: SIDE, A: { h: [140, 58], n: [126, 70], p: [80, 110], k: [62, 140], a: [64, 178], t: [76, 180], e: [126, 96], w: [126, 122] }, B: { h: [140, 58], n: [126, 70], p: [80, 110], k: [62, 140], a: [64, 178], t: [76, 180], e: [126, 96], w: [144, 80] },
      props: (q, k) => [ln([70, 128], [134, 80], "bench", 8), ln([96, 118], [96, 180], "frame"), db(q.w)] },
    legPress: { sk: SIDE, A: { h: [52, 104], n: [62, 116], p: [96, 150], k: [126, 112], a: [146, 140], t: [156, 128], e: [80, 138], w: [94, 152] }, B: { h: [52, 104], n: [62, 116], p: [96, 150], k: [138, 128], a: [176, 112], t: [184, 98], e: [80, 138], w: [94, 152] },
      props: (q, k) => { const c = [(q.a[0] + q.t[0]) / 2 + 4, (q.a[1] + q.t[1]) / 2 - 4], d = [.707, -.707], u = [.707, .707], P2 = (o, a, b) => [o[0] + d[0] * a + u[0] * b, o[1] + d[1] * a + u[1] * b]; return [base(22, 196), tube([138, 178], [200, 116], 6), tube([186, 130], [186, 178], 5), tube([150, 166], [150, 178], 5), h("circle", { key: K(), cx: P2(c, 13, -6)[0], cy: P2(c, 13, -6)[1], r: 13, fill: "#2f353a", stroke: "#6b747b", strokeWidth: 2 }), h("circle", { key: K(), cx: P2(c, 13, -6)[0], cy: P2(c, 13, -6)[1], r: 2.5, fill: C.chromeLo }), h("polygon", { key: K(), points: [P2(c, 0, -20), P2(c, 0, 20), P2(c, 8, 22), P2(c, 8, -18)].map(p => p.join(",")).join(" "), fill: C.frame }), tube(P2(c, 8, 16), P2(c, 8, 24), 5), tube(P2(c, -1, -21), P2(c, -1, 21), 5, C.rubber), tube([48, 120], [48, 178], 6), tube([92, 160], [92, 178], 6), padL([38, 108], [86, 156], 12), padL([88, 160], [112, 168], 10), grip([104, 160])]; } },
    rdl: { sk: SIDE, A: P(stand, { e: [102, 84], w: [104, 110] }), B: { h: [150, 84], n: [136, 88], p: [96, 108], k: [104, 144], a: [100, 180], t: [114, 180], e: [132, 116], w: [126, 140] },
      props: (q, k) => [plate(q.w, 12)] },
    legCurl: { sk: SIDE, A: { h: [88, 56], n: [88, 74], p: [88, 126], k: [128, 126], a: [166, 130], t: [176, 122], e: [104, 102], w: [118, 116] }, B: { h: [88, 56], n: [88, 74], p: [88, 126], k: [128, 126], a: [124, 168], t: [134, 172], e: [104, 102], w: [118, 116] },
      props: (q, k) => { const kx = q.k[0], ky = q.k[1], dx = q.a[0] - kx, dy = q.a[1] - ky, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, r = [q.a[0] - ux * 5 - uy * 9, q.a[1] - uy * 5 + ux * 9]; return [stack(26, 176, (1 - k) * 0 + k * 14), base(10, 170), tube([52, 40], [52, 178], 7), tube([52, 40], [128, 40], 6), tube([128, 40], [128, 104], 5), padL([116, 113], [142, 113], 9), tube([96, 140], [96, 176], 6), knob([96, 160]), tube([kx, ky + 2], r, 5, C.frame), h("circle", { key: K(), cx: kx, cy: ky + 2, r: 4, fill: C.chrome, stroke: C.frame, strokeWidth: 1.5 }), padL([75, 58], [75, 128], 11), padL([78, 135], [132, 135], 10), h("circle", { key: K(), cx: r[0], cy: r[1], r: 7, fill: C.pad, stroke: C.padHi, strokeWidth: 1.5 })]; } },
    hipThrust: { sk: SIDE, A: { h: [44, 102], n: [58, 108], p: [96, 150], k: [128, 130], a: [138, 176], t: [150, 178], e: [76, 128], w: [96, 140] }, B: { h: [44, 100], n: [58, 106], p: [100, 106], k: [138, 112], a: [138, 176], t: [150, 178], e: [78, 100], w: [100, 98] },
      props: (q, k) => [tube([36, 122], [36, 178], 5), tube([70, 122], [70, 178], 5), padL([26, 117], [78, 117], 12), disc([q.p[0], q.p[1] - 12], 15)] },
    calf: { sk: SIDE, A: P(stand, { a: [100, 176], t: [114, 172], e: [96, 60], w: [100, 46] }), B: { h: [100, 26], n: [100, 44], p: [100, 98], k: [101, 133], a: [102, 164], t: [116, 172], e: [96, 48], w: [100, 34] },
      props: (q, k) => [stack(26, 176, k * 14), base(10, 150), tube([62, 4], [62, 178], 8), h("rect", { key: K(), x: 56, y: q.n[1] - 16, width: 12, height: 26, rx: 2, fill: C.frame }), tube([66, q.n[1] - 4], [94, q.n[1] - 4], 5), padL([88, q.n[1] - 3], [112, q.n[1] - 3], 9), h("rect", { key: K(), x: 104, y: 172, width: 36, height: 8, rx: 2, fill: C.pad }), h("rect", { key: K(), x: 104, y: 172, width: 36, height: 2, fill: C.padHi })] },
    crunch: { sk: SIDE, A: { h: [104, 62], n: [104, 80], p: [100, 132], k: [118, 168], a: [80, 172], t: [70, 176], e: [118, 72], w: [110, 60] }, B: { h: [138, 118], n: [128, 104], p: [100, 132], k: [118, 168], a: [80, 172], t: [70, 176], e: [144, 104], w: [140, 118] },
      props: (q, k) => [tower(168, 0, 180, [161, 8], 0, k * 14), cab([161, 8], q.w, "rope"), rc(60, 176, 80, 6)] },
    plank: { sk: SIDE, A: { h: [158, 124], n: [146, 130], p: [96, 136], k: [68, 146], a: [40, 156], t: [36, 166], e: [140, 160], w: [160, 162] }, B: { h: [158, 123], n: [146, 129], p: [96, 134], k: [68, 145], a: [40, 156], t: [36, 166], e: [140, 160], w: [160, 162] },
      props: (q, k) => [rc(20, 166, 160, 6)] }
  };
  function ln(a, b, kind, w) { return { t: "l", a, b, kind, w }; }
  function tower(x, y1, y2, pulley, off, lift) { return { t: "tower", x, y1, y2, pulley, off: off || 0, lift: lift || 0 }; }
  function cab(a, b, handle) { return { t: "cab", a, b, handle }; }
  // ================= Matériel réaliste =================
  const C = { frame: "#3a404b", frameHi: "#6e7787", frameLo: "#23272f", chrome: "#d9dfe8", chromeLo: "#8d97a6", pad: "#1f232a", padHi: "#454c58", iron: "#26292f", ironHi: "#4d535e", rubber: "#17191d", orange: "#ff6a13" };
  let KC = 0; const K = () => "m" + (KC++);
  const META = new WeakMap(); const tag = (el, d) => { META.set(el, d); return el; };
  const f1 = v => Math.round(v * 10) / 10;
  const nrmOf = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [dy / L, -dx / L, dx / L, dy / L, L]; };
  const line = (a, b, col, w, extra) => h("line", Object.assign({ key: K(), x1: f1(a[0]), y1: f1(a[1]), x2: f1(b[0]), y2: f1(b[1]), stroke: col, strokeWidth: w, strokeLinecap: "round" }, extra || {}));
  // Tube d'acier peint (avec reflet)
  const tube = (a, b, w, col) => tag(tube0(a, b, w, col), { t: "tube", a, b, w: w || 5, col: col || C.frame });
  const tube0 = (a, b, w, col) => { w = w || 5; const [nx, ny] = nrmOf(a, b), o = -w * 0.22; return h("g", { key: K() }, line(a, b, col || C.frame, w), line([a[0] + nx * o, a[1] + ny * o], [b[0] + nx * o, b[1] + ny * o], col === C.chrome ? "#fff" : C.frameHi, Math.max(0.8, w * 0.22), { opacity: .75 })); };
  const chromeBar = (a, b, w) => tag(chromeBar0(a, b, w), { t: "tube", a, b, w: w || 3.2, col: C.chrome });
  const chromeBar0 = (a, b, w) => { w = w || 3.2; const [nx, ny] = nrmOf(a, b); return h("g", { key: K() }, line(a, b, C.chromeLo, w), line([a[0] - nx * w * .18, a[1] - ny * w * .18], [b[0] - nx * w * .18, b[1] - ny * w * .18], C.chrome, w * .5), line(a, b, "rgba(0,0,0,.25)", w * .9, { strokeDasharray: ".6 1.1", strokeLinecap: "butt" })); };
  // Rembourrage en simili cuir avec couture
  const padL = (a, b, th) => tag(padL0(a, b, th), { t: "pad", a, b, th: th || 10 });
  const padL0 = (a, b, th) => { th = th || 10; const [nx, ny] = nrmOf(a, b), o = -th * 0.26; return h("g", { key: K() }, line(a, b, C.pad, th), line([a[0] + nx * o, a[1] + ny * o], [b[0] + nx * o, b[1] + ny * o], C.padHi, th * .28, { opacity: .8 }), line([a[0] + nx * th * .3, a[1] + ny * th * .3], [b[0] + nx * th * .3, b[1] + ny * th * .3], "#5a6270", .5, { strokeDasharray: "1.4 1.2" })); };
  const knob = c => tag(knob0(c), { t: "knob", c });
  const knob0 = c => h("g", { key: K() }, h("circle", { cx: c[0], cy: c[1], r: 3.2, fill: C.orange, stroke: "#b84400", strokeWidth: .8 }), h("circle", { cx: c[0] - .9, cy: c[1] - .9, r: 1, fill: "#ffc39a" }));
  const grip = (c, vert) => tag(grip0(c, vert), { t: "grip", c, vert });
  const grip0 = (c, vert) => { const a = vert ? [c[0], c[1] - 8] : [c[0] - 8, c[1]], b = vert ? [c[0], c[1] + 8] : [c[0] + 8, c[1]]; return h("g", { key: K() }, line(a, b, C.rubber, 5.5), line(a, b, "#3b3f47", 5.5, { strokeDasharray: ".7 1.3", strokeLinecap: "butt", opacity: .8 })); };
  const bolt = c => h("circle", { key: K(), cx: c[0], cy: c[1], r: 1.1, fill: C.chrome, stroke: C.frameLo, strokeWidth: .4 });
  // Disque en fonte / bumper vu de face
  const disc = (c, r) => tag(disc0(c, r), { t: "disc", c, r });
  const disc0 = (c, r) => h("g", { key: K() },
    h("circle", { cx: c[0], cy: c[1], r, fill: C.iron, stroke: "#101215", strokeWidth: .8 }),
    h("circle", { cx: c[0], cy: c[1], r: r - 1.6, fill: "none", stroke: C.ironHi, strokeWidth: 1.2 }),
    h("circle", { cx: c[0], cy: c[1], r: r * .62, fill: "none", stroke: "#33373e", strokeWidth: r * .28, strokeDasharray: "2 1.4" }),
    h("path", { d: `M${f1(c[0] - r * .7)} ${f1(c[1] - r * .45)} A${r * .84} ${r * .84} 0 0 1 ${f1(c[0] + r * .2)} ${f1(c[1] - r * .82)}`, fill: "none", stroke: "rgba(255,255,255,.18)", strokeWidth: 1.4, strokeLinecap: "round" }),
    h("circle", { cx: c[0], cy: c[1], r: Math.max(2.4, r * .22), fill: C.chrome, stroke: C.chromeLo, strokeWidth: .8 }),
    h("circle", { cx: c[0], cy: c[1], r: Math.max(1, r * .09), fill: "#5d6674" }));
  // Pile de poids avec carter, tige sélectrice et goupille
  function stack(x, yb, lift, n) { return tag(stack0(x, yb, lift, n), { t: "stack", x, yb, lift, n: n || 9 }); }
  function stack0(x, yb, lift, n) {
    n = n || 9; const top = yb - 6 - n * 6, els = [];
    els.push(h("rect", { key: "sh", x: x - 15, y: top - 28, width: 30, height: yb - top + 28, rx: 2, fill: "rgba(160,175,200,.10)", stroke: C.frame, strokeWidth: 2 }));
    els.push(h("line", { key: "g1", x1: x - 9.5, y1: top - 26, x2: x - 9.5, y2: yb, stroke: C.chrome, strokeWidth: 1.5 }));
    els.push(h("line", { key: "g2", x1: x + 9.5, y1: top - 26, x2: x + 9.5, y2: yb, stroke: C.chrome, strokeWidth: 1.5 }));
    els.push(h("line", { key: "rod", x1: x, y1: top - 28, x2: x, y2: top - lift + 3, stroke: C.chrome, strokeWidth: 1.8 }));
    els.push(h("rect", { key: "hp", x: x - 11.5, y: top - 6 - lift, width: 23, height: 5, rx: 1.5, fill: C.chromeLo, stroke: "#5d6674", strokeWidth: .5 }));
    for (let k = 0; k < n; k++) { const up = k < 4 ? lift : 0, y = top + k * 6 - up; els.push(h("g", { key: "p" + k }, h("rect", { x: x - 11.5, y, width: 23, height: 5.2, rx: 1, fill: C.iron, stroke: "#0f1114", strokeWidth: .5 }), h("line", { x1: x - 10.5, y1: y + .9, x2: x + 10.5, y2: y + .9, stroke: C.ironHi, strokeWidth: .7 }), h("rect", { x: x + 4, y: y + 1.6, width: 5, height: 2.2, rx: .4, fill: "#e8ecf2", opacity: .85 }))); }
    els.push(h("line", { key: "pinr", x1: x, y1: top + 3 * 6 + 2.6 - lift, x2: x + 13, y2: top + 3 * 6 + 2.6 - lift, stroke: C.chrome, strokeWidth: 1.2 }));
    els.push(h("circle", { key: "pin", cx: x + 14, cy: top + 3 * 6 + 2.6 - lift, r: 2.4, fill: C.orange, stroke: "#b84400", strokeWidth: .6 }));
    els.push(h("rect", { key: "b", x: x - 17, y: yb - 2.5, width: 34, height: 5, rx: 1.5, fill: C.frame }));
    els.push(bolt([x - 13, yb]), bolt([x + 13, yb]));
    return h("g", { key: K() }, els);
  }
  const base = (x1, x2) => tag(h("g", { key: K() }, tube([x1, 178], [x2, 178], 6), bolt([x1 + 3, 178]), bolt([x2 - 3, 178])), { t: "base", x1, x2 });
  function rc(x, y, w, hh) { return { t: "r", x, y, w, h: hh }; }
  function circ(c, r) { return { t: "c", c, r }; }
  function plate(c, r) { return { t: "c", c, r: r || 9, plate: true }; }
  function db(c, vert) { return { t: "db", c, vert }; }
  const lerp = (A, B, k) => { const o = {}; for (const key in A) { const b = B[key] || A[key]; o[key] = [A[key][0] + (b[0] - A[key][0]) * k, A[key][1] + (b[1] - A[key][1]) * k]; } return o; };
  const ease = t => 0.5 - Math.cos(t * Math.PI) / 2;
  // Haltère hexagonal caoutchouc, poignée chromée moletée
  function dumbbell(x, y, vert) {
    const head = (cx, cy) => vert
      ? h("polygon", { points: [[cx - 6, cy - 2.5], [cx - 4, cy - 4.5], [cx + 4, cy - 4.5], [cx + 6, cy - 2.5], [cx + 6, cy + 2.5], [cx + 4, cy + 4.5], [cx - 4, cy + 4.5], [cx - 6, cy + 2.5]].map(p => p.map(f1).join(",")).join(" "), fill: C.rubber, stroke: "#3a3e46", strokeWidth: .7 })
      : h("polygon", { points: [[cx - 2.5, cy - 6.5], [cx + 2.5, cy - 6.5], [cx + 4.5, cy - 4], [cx + 4.5, cy + 4], [cx + 2.5, cy + 6.5], [cx - 2.5, cy + 6.5], [cx - 4.5, cy + 4], [cx - 4.5, cy - 4]].map(p => p.map(f1).join(",")).join(" "), fill: C.rubber, stroke: "#3a3e46", strokeWidth: .7 });
    return vert
      ? h("g", { key: K() }, chromeBar([x, y - 9], [x, y + 9], 3), head(x, y - 11), head(x, y + 11), line([x - 4, y - 12.5], [x + 4, y - 12.5], "#4a4f58", .8), line([x - 4, y + 9.5], [x + 4, y + 9.5], "#4a4f58", .8))
      : h("g", { key: K() }, chromeBar([x - 9, y], [x + 9, y], 3), head(x - 11, y), head(x + 11, y), line([x - 12.5, y - 4], [x - 12.5, y + 4], "#4a4f58", .8), line([x + 9.5, y - 4], [x + 9.5, y + 4], "#4a4f58", .8));
  }
  function pulleyWheel(c) {
    return h("g", { key: K() },
      h("circle", { cx: c[0], cy: c[1], r: 7, fill: C.frameLo }),
      h("circle", { cx: c[0], cy: c[1], r: 5.6, fill: "#c9d0db", stroke: "#7d8796", strokeWidth: 1 }),
      [0, 60, 120].map(a => { const r = a * Math.PI / 180; return h("line", { key: a, x1: f1(c[0] + Math.cos(r) * 4.6), y1: f1(c[1] + Math.sin(r) * 4.6), x2: f1(c[0] - Math.cos(r) * 4.6), y2: f1(c[1] - Math.sin(r) * 4.6), stroke: "#7d8796", strokeWidth: .9 }); }),
      h("circle", { cx: c[0], cy: c[1], r: 1.8, fill: C.frame, stroke: C.chrome, strokeWidth: .6 }));
  }

  function drawProp(pr, i) {
    if (pr.t === "tower") {
      const { x, y1, y2, pulley } = pr; const sx = x + pr.off; const els = [];
      els.push(h("rect", { key: "u", x: sx - 8, y: y1, width: 16, height: y2 - y1, rx: 1.5, fill: "url(#frameG)" }));
      for (let yy = y1 + 14; yy < y2 - 70; yy += 9) els.push(h("circle", { key: "hole" + yy, cx: sx, cy: yy, r: 1.3, fill: C.frameLo }));
      els.push(h("rect", { key: "c", x: sx - 12, y: y1, width: 24, height: 6, rx: 2, fill: C.frame }));
      els.push(h("rect", { key: "b", x: sx - 16, y: y2 - 4, width: 32, height: 6, rx: 1.5, fill: C.frame }));
      els.push(bolt([sx - 12, y2 - 1]), bolt([sx + 12, y2 - 1]));
      els.push(h("rect", { key: "sh", x: sx - 13, y: y2 - 90, width: 26, height: 86, rx: 2, fill: "rgba(160,175,200,.10)", stroke: C.frame, strokeWidth: 1.6 }));
      els.push(h("line", { key: "g1", x1: sx - 9, y1: y2 - 88, x2: sx - 9, y2: y2 - 4, stroke: C.chrome, strokeWidth: 1.4 }));
      els.push(h("line", { key: "g2", x1: sx + 9, y1: y2 - 88, x2: sx + 9, y2: y2 - 4, stroke: C.chrome, strokeWidth: 1.4 }));
      els.push(h("line", { key: "rod", x1: sx, y1: y2 - 64 - pr.lift, x2: sx, y2: pulley[1], stroke: "#2b2f36", strokeWidth: 1.4 }));
      els.push(h("rect", { key: "hp", x: sx - 11, y: y2 - 65 - pr.lift, width: 22, height: 4.5, rx: 1.4, fill: C.chromeLo }));
      for (let k = 0; k < 9; k++) { const yy = y2 - 58 + k * 6 - (k < 4 ? pr.lift : 0); els.push(h("g", { key: "p" + k }, h("rect", { x: sx - 11, y: yy, width: 22, height: 5.2, rx: 1, fill: C.iron, stroke: "#0f1114", strokeWidth: .5 }), h("line", { x1: sx - 10, y1: yy + .9, x2: sx + 10, y2: yy + .9, stroke: C.ironHi, strokeWidth: .7 }), h("rect", { x: sx + 3.5, y: yy + 1.6, width: 5, height: 2.2, rx: .4, fill: "#e8ecf2", opacity: .85 }))); }
      els.push(h("circle", { key: "pin", cx: sx + 13, cy: y2 - 37.4 - pr.lift, r: 2.4, fill: C.orange, stroke: "#b84400", strokeWidth: .6 }));
      // bras + chape de poulie
      els.push(tube([sx, pulley[1]], [pulley[0], pulley[1]], 4.5));
      els.push(h("rect", { key: "ch", x: pulley[0] - 4, y: pulley[1] - 9, width: 8, height: 18, rx: 2, fill: C.frame, opacity: .9 }));
      els.push(pulleyWheel(pulley));
      return h("g", { key: i }, els);
    }
    if (pr.t === "cab") {
      const [x, y] = pr.b; const els = [line(pr.a, pr.b, "#1a1d22", 1.8), line(pr.a, pr.b, "#7b8494", .6, { opacity: .7 })];
      els.push(h("ellipse", { key: "car", cx: x, cy: y - 2.5, rx: 1.6, ry: 2.6, fill: "none", stroke: C.chrome, strokeWidth: 1 }));
      if (pr.handle === "rope") {
        const rope = (dx, col) => h("g", { key: "r" + dx }, line([x, y], [x + dx, y + 10], col, 3.8), line([x, y], [x + dx, y + 10], "#7a5a2c", 3.8, { strokeDasharray: "1 1", strokeLinecap: "butt", opacity: .55 }), h("ellipse", { cx: x + dx * 1.05, cy: y + 11.5, rx: 2.7, ry: 2.2, fill: C.rubber }));
        els.push(rope(-5, "#cfae74"), rope(5, "#c19f63"), h("circle", { key: "cl", cx: x, cy: y, r: 2, fill: C.chrome }));
      } else if (pr.handle === "d") {
        els.push(h("path", { key: "d", d: `M${f1(x - 5)} ${f1(y)} Q${f1(x)} ${f1(y - 7)} ${f1(x + 5)} ${f1(y)}`, fill: "none", stroke: C.chrome, strokeWidth: 1.6 }), line([x - 5, y + .5], [x + 5, y + .5], C.rubber, 3.6));
      }
      return h("g", { key: i }, els);
    }
    if (pr.t === "l") {
      if (pr.kind === "bench") return h(React.Fragment, { key: i }, padL(pr.a, pr.b, (pr.w || 7) + 2));
      if (pr.kind === "frame") return h(React.Fragment, { key: i }, tube(pr.a, pr.b, 4.5));
      if (pr.kind === "bar") return h(React.Fragment, { key: i }, chromeBar(pr.a, pr.b, pr.w || 4));
      if (pr.kind === "plate") return h(React.Fragment, { key: i }, line(pr.a, pr.b, C.iron, pr.w || 6));
      return h(React.Fragment, { key: i }, chromeBar(pr.a, pr.b, pr.w || 4));
    }
    if (pr.t === "r") return h("g", { key: i }, h("rect", { x: pr.x, y: pr.y, width: pr.w, height: pr.h, rx: 2, fill: "#2a3140" }), h("rect", { x: pr.x + 1, y: pr.y + .8, width: pr.w - 2, height: 1.2, rx: .6, fill: "#4a5468" }));
    if (pr.t === "c") return pr.plate ? h(React.Fragment, { key: i }, disc(pr.c, pr.r + 3)) : h("g", { key: i }, h("circle", { cx: pr.c[0], cy: pr.c[1], r: pr.r, fill: C.pad, stroke: C.padHi, strokeWidth: 1.4 }));
    if (pr.t === "db") return h(React.Fragment, { key: i }, dumbbell(pr.c[0], pr.c[1], pr.vert));
    return null;
  }

  // ================= Silhouette réaliste torse nu =================
  const SKIN = "url(#skinG)", SKIN_FAR = "url(#skinFar)", LINE = "rgba(105,58,32,.55)", SHORTS = "#1c2d55", SHOE = "#22262e";
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
  function crPath(pts) {
    const n = pts.length; let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
    }
    return d + "Z";
  }
  // Repère d'un segment : u = direction, n = face avant (antérieure)
  const frame = (A, B) => { const [nx, ny, ux, uy, L] = nrmOf(A, B); return { P: (s, o) => [A[0] + ux * L * s + nx * o, A[1] + uy * L * s + ny * o], L }; };
  // prof : [s, demi-largeur avant, demi-largeur arrière]
  function limbPts(A, B, prof, cap) {
    const F = frame(A, B), fr = prof.map(([s, a]) => F.P(s, a)), bk = prof.slice().reverse().map(([s, , b]) => F.P(s, -b));
    const c0 = prof[0], c1 = prof[prof.length - 1];
    return [F.P(-(cap || .12), (c0[1] - c0[2]) / 2)].concat(fr, [F.P(1 + (cap || .12) * .8, (c1[1] - c1[2]) / 2)], bk);
  }
  function slicePts(A, B, prof) { const F = frame(A, B), c0 = prof[0]; return [F.P(-.12, (c0[1] - c0[2]) / 2)].concat(prof.map(([s, a]) => F.P(s, a)), prof.slice().reverse().map(([s, , b]) => F.P(s, -b))); }
  const PROF = {
    thigh: [[0, 8.5, 9], [.3, 9.5, 8], [.7, 7.4, 6.6], [1, 6, 5.6]],
    shin: [[0, 5.6, 5.6], [.22, 5, 7.6], [.5, 4.2, 5.4], [1, 3, 3.1]],
    upper: [[0, 6.6, 6.6], [.45, 6.6, 5.6], [1, 4.3, 4.3]],
    fore: [[0, 4.3, 4.3], [.25, 5, 4.9], [1, 2.9, 2.9]],
    neck: [[0, 5.2, 5.6], [1, 4.4, 4.6]]
  };
  const shape = (pts, fill, key) => h("path", { key: key || K(), d: crPath(pts), fill, stroke: "rgba(92,48,26,.75)", strokeWidth: .7, strokeLinejoin: "round" });
  const muscle = (d, key, w) => h("path", { key: key || K(), d, fill: "none", stroke: LINE, strokeWidth: w || .8, strokeLinecap: "round" });
  const qpath = (a, c, b) => `M${f1(a[0])} ${f1(a[1])} Q${f1(c[0])} ${f1(c[1])} ${f1(b[0])} ${f1(b[1])}`;

  function sideFigure(q) {
    const out = [];
    const legChain = (p, k, a, t, fill, far) => {
      const thighF = frame(p, k), shinF = frame(k, a);
      out.push(shape(limbPts(p, k, PROF.thigh), fill));
      out.push(shape(limbPts(k, a, PROF.shin), fill));
      if (!far) {
        out.push(muscle(qpath(thighF.P(.18, 5), thighF.P(.55, 7.5), thighF.P(.92, 3)), null, .7));
        out.push(muscle(qpath(thighF.P(.5, -3), thighF.P(.8, -5), thighF.P(.95, -2)), null, .6));
        out.push(muscle(qpath(shinF.P(.08, -3), shinF.P(.28, -6.5), shinF.P(.55, -3)), null, .7));
        out.push(muscle(qpath(shinF.P(.1, 2.5), shinF.P(.5, 3.2), shinF.P(.85, 1.6)), null, .5));
      }
      out.push(shoe(a, t, k, far));
      // short (haut de cuisse)
      out.push(h("path", { key: K(), d: "M" + slicePts(p, k, [[0, 9.8, 10.4], [.2, 10.4, 9.6], [.38, 10.2, 9], [.42, 10.1, 8.9]]).map(v => f1(v[0]) + " " + f1(v[1])).join(" L") + "Z", fill: far ? "#14213f" : SHORTS, stroke: "rgba(0,0,0,.25)", strokeWidth: .5, strokeLinejoin: "round" }));
    };
    // Membres éloignés
    const off = [-3, -1.5];
    if (q.p && q.k && q.a && q.t && !q.noFar) legChain(add(q.p, off), add(q.k, off), add(q.a, off), add(q.t, off), SKIN_FAR, true);
    if (q.n && q.e2 && q.w2) armChain(q.n, q.e2, q.w2, SKIN_FAR, true, out);
    if (q.p && q.k && q.a && q.t) legChain(q.p, q.k, q.a, q.t, SKIN, false);
    // Tronc
    if (q.n && q.p) {
      const T = frame(q.n, q.p), sc = Math.max(.85, Math.min(1.12, T.L / 54));
      const FR = [[0, 6], [.12, 11.5], [.3, 13.6], [.42, 11.2], [.56, 9.2], [.76, 9.3], [.92, 10], [1.04, 8.5]], BK = [[1.04, -9.5], [.9, -12.5], [.74, -8.8], [.55, -9.2], [.34, -11.4], [.14, -11.2], [0, -7]];
      const pts = FR.concat(BK).map(([s, o]) => T.P(s, o * sc));
      out.push(shape(pts, SKIN, "torso"));
      out.push(muscle(qpath(T.P(.42, 11 * sc), T.P(.4, 5 * sc), T.P(.28, 1.5 * sc)), "pec", 1));
      out.push(muscle(qpath(T.P(.14, 9 * sc), T.P(.22, 5 * sc), T.P(.3, 4 * sc)), "pec2", .6));
      [.52, .62, .72].forEach((s, i2) => out.push(muscle(qpath(T.P(s, 9.2 * sc), T.P(s + .015, 7 * sc), T.P(s, 5 * sc)), "ab" + i2, .75)));
      out.push(muscle(qpath(T.P(.47, 9.8 * sc), T.P(.66, 7.4 * sc), T.P(.82, 8.6 * sc)), "abl", .5));
      out.push(muscle(qpath(T.P(.42, 2 * sc), T.P(.6, 3.5 * sc), T.P(.84, 5.5 * sc)), "obl", .7));
      out.push(muscle(qpath(T.P(.16, -9 * sc), T.P(.38, -5 * sc), T.P(.6, -7 * sc)), "lat", .8));
      out.push(muscle(qpath(T.P(.42, 6 * sc), T.P(.44, 4 * sc), T.P(.48, 3 * sc)), "ser", .5));
      // short (bassin) + ceinture
      const sp = [[.8, 10], [.92, 10.8], [1.08, 9.6], [1.08, -10.4], [.92, -13.2], [.8, -9.5]].map(([s, o]) => T.P(s, o * sc));
      out.push(shape(sp, SHORTS, "shorts"));
      out.push(line(T.P(.8, 9.6 * sc), T.P(.8, -9 * sc), "#2f4a86", 2.2, { key: "belt" }));
      out.push(line(T.P(.86, 10.4 * sc), T.P(1.04, 9.8 * sc), "#3a5aa0", .8, { key: "stripe" }));
      // Cou + tête
      if (q.h) {
        const up = (() => { const dx = q.h[0] - q.n[0], dy = q.h[1] - q.n[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; })();
        const nTop = add(q.h, mul(up, -6));
        out.push(shape(limbPts(add(q.n, mul(up, 2)), nTop, PROF.neck, .05), SKIN, "neck"));
        out.push(head(q.h, up));
      }
    }
    if (q.n && q.e && q.w) armChain(q.n, q.e, q.w, SKIN, false, out);
    return out;
  }
  function armChain(n, e, w, fill, far, out) {
    const U = frame(n, e), Fo = frame(e, w);
    out.push(shape(limbPts(n, e, PROF.upper), fill));
    out.push(shape(limbPts(e, w, PROF.fore), fill));
    out.push(h("ellipse", { key: K(), cx: f1(w[0]), cy: f1(w[1]), rx: 4.4, ry: 3.8, fill, stroke: "rgba(92,48,26,.75)", strokeWidth: .7 }));
    if (!far) {
      // Deltoïde
      out.push(shape(limbPts(add(n, mul([U.P(1, 0)[0] - n[0], U.P(1, 0)[1] - n[1]], -.08)), U.P(.42, 0), [[0, 7.6, 7.4], [.5, 7.8, 7.2], [1, 4.2, 4.4]], .2), fill));
      out.push(muscle(qpath(U.P(.2, 6.5), U.P(.32, 0), U.P(.5, -4.5)), null, .7));
      out.push(muscle(qpath(U.P(.45, 5.2), U.P(.7, 6.4), U.P(.92, 3)), null, .7));
      out.push(muscle(qpath(Fo.P(.1, 3.6), Fo.P(.3, 4.6), Fo.P(.62, 2)), null, .55));
    }
  }
  function shoe(a, t, k, far) {
    const dx = t[0] - a[0], dy = t[1] - a[1], L = Math.hypot(dx, dy) || 1, d = [dx / L, dy / L];
    let yv = [k[0] - a[0], k[1] - a[1]]; const dot = yv[0] * d[0] + yv[1] * d[1]; yv = [yv[0] - d[0] * dot, yv[1] - d[1] * dot]; const yl = Math.hypot(yv[0], yv[1]) || 1; yv = [yv[0] / yl, yv[1] / yl];
    const P = (x, y) => [a[0] + d[0] * x + yv[0] * y, a[1] + d[1] * x + yv[1] * y];
    const body = [P(-5.5, -1.5), P(-5.5, 5), P(-1, 7), P(5, 5.2), P(L + 1, 1.5), P(L + 3.5, -1.5), P(L + 2, -3.6), P(-4, -3.6)];
    return h("g", { key: K() }, h("path", { d: crPath(body), fill: far ? "#15181d" : SHOE }), line(P(-4.5, -3.2), P(L + 2.5, -3.2), far ? "#9aa1ab" : "#eef1f5", 2), line(P(1, 4.6), P(L - 1, 1.8), "#59606c", .7, { strokeDasharray: "1.2 1.2" }));
  }
  function head(c, up) {
    const fr = [-up[1], up[0]]; // face avant
    const fx = fr[0] > 0 ? fr : fr; const P = (x, y) => [c[0] + fx[0] * x + up[0] * y, c[1] + fx[1] * x + up[1] * y];
    const face = [[-9.2, 1], [-8, 7], [-3, 10.6], [4, 9.8], [8.3, 5.6], [9, 1.8], [10.4, -1.6], [9, -3.6], [9.2, -5.8], [8.2, -8.6], [4.4, -10.4], [-.5, -8.6], [-5.5, -6.5], [-8.6, -3.2]].map(([x, y]) => P(x, y));
    const hair = [[-9.8, 1], [-9, 7.8], [-3.2, 11.8], [4.6, 11], [9, 6.6], [8.6, 5], [5, 7.6], [-1.4, 7.4], [-5.5, 4.6], [-7.4, .4]].map(([x, y]) => P(x, y));
    const eye = P(5.8, 2.2), brow = [P(4, 4.3), P(8, 4.3)], ear = P(-1.6, .4);
    return h("g", { key: "head" },
      h("path", { d: crPath(face), fill: SKIN, stroke: "rgba(92,48,26,.75)", strokeWidth: .7 }),
      h("path", { d: crPath(hair), fill: "#1a1512" }),
      h("ellipse", { cx: f1(ear[0]), cy: f1(ear[1]), rx: 2.2, ry: 3, fill: "#c07f59", stroke: "rgba(92,48,26,.6)", strokeWidth: .6 }),
      h("circle", { cx: f1(eye[0]), cy: f1(eye[1]), r: 1.05, fill: "#1a1512" }),
      line(brow[0], brow[1], "#1a1512", 1.1),
      muscle(qpath(P(7.6, -6.2), P(6.4, -6.8), P(5, -6.3)), "mouth", .7),
      h("path", { d: crPath([P(-1, -8.4), P(4.4, -10.2), P(8.2, -8.4), P(9, -6.4), P(6, -7.4), P(1, -6.4)]), fill: "rgba(26,21,18,.35)" }));
  }

  function frontFigure(q) {
    const out = [], { sl, sr, hl, hr, n, p } = q;
    const leg = (hp, kn, an) => {
      out.push(shape(limbPts(hp, kn, [[0, 9, 9], [.3, 9.4, 9.4], [1, 6, 6]]), SKIN));
      out.push(shape(limbPts(kn, an, [[0, 5.6, 5.6], [.25, 6.6, 6.6], [1, 3.2, 3.2]]), SKIN));
      const F = frame(kn, an); out.push(muscle(qpath(F.P(.1, 3), F.P(.3, 6), F.P(.55, 3)), null, .6));
      out.push(h("ellipse", { key: K(), cx: an[0], cy: an[1] + 1.5, rx: 6, ry: 4, fill: SHOE }), line([an[0] - 5.5, an[1] + 4.6], [an[0] + 5.5, an[1] + 4.6], "#eef1f5", 2));
      out.push(h("path", { key: K(), d: "M" + slicePts(hp, kn, [[0, 10.4, 10.4], [.2, 10.6, 10.6], [.4, 10.2, 10.2], [.42, 10.2, 10.2]]).map(v => f1(v[0]) + " " + f1(v[1])).join(" L") + "Z", fill: SHORTS, stroke: "rgba(0,0,0,.25)", strokeWidth: .5 }));
    };
    leg(hl, q.kl, q.al); leg(hr, q.kr, q.ar);
    const tor = [[n[0] - 5, n[1] - 5], [sl[0] + 2, sl[1] - 3.5], [sl[0] - 5, sl[1] + 3], [sl[0] + 1, sl[1] + 16], [sl[0] + 2.5, sl[1] + 26], [hl[0] - 3.5, hl[1] - 16], [hl[0] - 4.5, hl[1] + 2], [p[0], p[1] + 6], [hr[0] + 4.5, hr[1] + 2], [hr[0] + 3.5, hr[1] - 16], [sr[0] - 2.5, sr[1] + 26], [sr[0] - 1, sr[1] + 16], [sr[0] + 5, sr[1] + 3], [sr[0] - 2, sr[1] - 3.5], [n[0] + 5, n[1] - 5]];
    out.push(shape(tor, SKIN, "torso"));
    const cx = n[0], y0 = sl[1];
    out.push(muscle(`M${cx} ${y0 + 3} L${cx} ${hl[1] - 8}`, "alba", .8));
    out.push(muscle(qpath([cx - 1, y0 + 15], [sl[0] + 4, y0 + 18], [sl[0] + 2, y0 + 6]), "pl", 1));
    out.push(muscle(qpath([cx + 1, y0 + 15], [sr[0] - 4, y0 + 18], [sr[0] - 2, y0 + 6]), "pr", 1));
    out.push(muscle(qpath([cx - 2, y0 + 1], [cx - 8, y0 - 1.5], [sl[0] + 3, y0 - 1]), "cl", .6), muscle(qpath([cx + 2, y0 + 1], [cx + 8, y0 - 1.5], [sr[0] - 3, y0 - 1]), "cr", .6));
    [24, 31, 38].forEach((dy, i2) => out.push(muscle(`M${cx - 6} ${y0 + dy} Q${cx - 3} ${y0 + dy + 1.2} ${cx} ${y0 + dy}`, "al" + i2, .7), muscle(`M${cx + 6} ${y0 + dy} Q${cx + 3} ${y0 + dy + 1.2} ${cx} ${y0 + dy}`, "ar" + i2, .7)));
    out.push(muscle(qpath([sl[0] + 3, y0 + 20], [hl[0] - 3, hl[1] - 14], [cx - 5, hl[1] - 2]), "ol", .6), muscle(qpath([sr[0] - 3, y0 + 20], [hr[0] + 3, hr[1] - 14], [cx + 5, hr[1] - 2]), "or", .6));
    out.push(h("ellipse", { key: "nav", cx, cy: hl[1] - 9, rx: .9, ry: 1.3, fill: LINE }));
    out.push(shape([[hl[0] - 4.8, hl[1] - 5], [hr[0] + 4.8, hr[1] - 5], [hr[0] + 6, hr[1] + 6], [p[0], p[1] + 9], [hl[0] - 6, hl[1] + 6]], SHORTS, "shorts"));
    out.push(line([hl[0] - 4.6, hl[1] - 4], [hr[0] + 4.6, hr[1] - 4], "#2f4a86", 2.2, { key: "belt" }));
    // Cou, trapèzes, tête
    out.push(shape([[n[0] - 4.5, n[1] - 13], [n[0] + 4.5, n[1] - 13], [n[0] + 5.5, n[1] - 3], [n[0] + 11, n[1] + 1], [n[0] - 11, n[1] + 1], [n[0] - 5.5, n[1] - 3]], SKIN, "neck"));
    const hc = q.h, P = (x, y) => [hc[0] + x, hc[1] - y];
    out.push(h("g", { key: "head" },
      h("ellipse", { cx: hc[0] - 9, cy: hc[1] + .5, rx: 2, ry: 3, fill: "#c07f59" }), h("ellipse", { cx: hc[0] + 9, cy: hc[1] + .5, rx: 2, ry: 3, fill: "#c07f59" }),
      h("path", { d: crPath([P(-8.6, 3), P(-7.6, 8.6), P(0, 11), P(7.6, 8.6), P(8.6, 3), P(7.8, -4), P(4, -9.6), P(0, -10.6), P(-4, -9.6), P(-7.8, -4)]), fill: SKIN, stroke: "rgba(92,48,26,.75)", strokeWidth: .7 }),
      h("path", { d: crPath([P(-9, 3), P(-8, 9.6), P(0, 12), P(8, 9.6), P(9, 3), P(7.6, 5.6), P(0, 7.6), P(-7.6, 5.6)]), fill: "#1a1512" }),
      h("circle", { cx: hc[0] - 3.4, cy: hc[1] - 1.4, r: 1, fill: "#1a1512" }), h("circle", { cx: hc[0] + 3.4, cy: hc[1] - 1.4, r: 1, fill: "#1a1512" }),
      line(P(-5.4, 3.4), P(-1.6, 3.2), "#1a1512", 1), line(P(1.6, 3.2), P(5.4, 3.4), "#1a1512", 1),
      muscle(qpath(P(0, 1), P(-1.2, -3.6), P(.4, -4)), "nose", .6), muscle(qpath(P(-2.6, -6.6), P(0, -7.2), P(2.6, -6.6)), "mouth", .7),
      h("path", { d: crPath([P(-7.6, -4), P(-4, -9.6), P(0, -10.8), P(4, -9.6), P(7.6, -4), P(4, -7), P(0, -8), P(-4, -7)]), fill: "rgba(26,21,18,.35)" })));
    // Bras
    const arm = (s, e, w) => {
      out.push(shape(limbPts(s, e, [[0, 6.4, 6.4], [.45, 6.6, 6.6], [1, 4.3, 4.3]]), SKIN));
      out.push(shape(limbPts(e, w, [[0, 4.3, 4.3], [.25, 5, 5], [1, 2.9, 2.9]]), SKIN));
      out.push(h("ellipse", { key: K(), cx: w[0], cy: w[1], rx: 4.2, ry: 4.2, fill: SKIN, stroke: "rgba(92,48,26,.75)", strokeWidth: .7 }));
      const U = frame(s, e);
      out.push(shape(limbPts(s, U.P(.4, 0), [[0, 7.6, 7.6], [.5, 7.8, 7.8], [1, 4.4, 4.4]], .22), SKIN));
      out.push(muscle(qpath(U.P(.48, 4.8), U.P(.7, 6), U.P(.92, 3)), null, .6));
    };
    arm(sl, q.el, q.wl); arm(sr, q.er, q.wr);
    return out;
  }

  function ExerciseAnim({ anim, playing = true, size }) {
    const A = ANIMS[anim] || ANIMS.curl;
    const [k, setK] = React.useState(0);
    React.useEffect(() => {
      const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!playing || reduce) { setK(reduce ? 0.5 : k); return; }
      let raf, t0 = performance.now();
      const loop = t => { const ph = ((t - t0) / 2600) % 1; setK(ease(ph < 0.5 ? ph * 2 : 2 - ph * 2)); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(raf);
    }, [anim, playing]);
    const q = lerp(A.A, A.B, k); KC = 0;
    const props = (A.props ? A.props(q, k) : []).map((pr, i) => pr && pr.$$typeof ? h(React.Fragment, { key: "e" + i }, pr) : drawProp(pr, i));
    const fig = q.sl ? frontFigure(q) : sideFigure(q);
    const over = A.over ? A.over(q, k).map((pr, i) => pr && pr.$$typeof ? h(React.Fragment, { key: "o" + i }, pr) : drawProp(pr, 100 + i)) : null;
    return h("svg", { viewBox: "0 0 200 200", className: "anim", style: size ? { width: size, height: size } : null, role: "img", "aria-label": "Animation du mouvement" },
      h("defs", null,
        h("linearGradient", { id: "frameG", x1: 0, x2: 1 }, h("stop", { offset: 0, stopColor: "#262a32" }), h("stop", { offset: .45, stopColor: "#5c6473" }), h("stop", { offset: 1, stopColor: "#262a32" })),
        h("radialGradient", { id: "skinG", cx: .38, cy: .32, r: .85 }, h("stop", { offset: 0, stopColor: "#e2a985" }), h("stop", { offset: .6, stopColor: "#c98a64" }), h("stop", { offset: 1, stopColor: "#a96c4a" })),
        h("radialGradient", { id: "skinFar", cx: .4, cy: .35, r: .85 }, h("stop", { offset: 0, stopColor: "#b47a58" }), h("stop", { offset: 1, stopColor: "#8a5536" })),
        h("linearGradient", { id: "floorG", x1: 0, x2: 0, y1: 0, y2: 1 }, h("stop", { offset: 0, stopColor: "#dfe6f2" }), h("stop", { offset: 1, stopColor: "#f2f6ff" }))),
      h("rect", { x: 0, y: 181, width: 200, height: 19, fill: "url(#floorG)" }),
      h("line", { x1: 0, y1: 181, x2: 200, y2: 181, stroke: "#c3cfe6", strokeWidth: 1.2 }),
      h("ellipse", { cx: 100, cy: 182, rx: 74, ry: 3.4, fill: "rgba(20,28,45,.16)" }),
      props, fig, over
    );
  }


  // ---------- Schéma anatomique ----------
  // [vue (f/b), dx (depuis l'axe), y, rx, ry] — symétrisé si dx ≠ 0
  const MUSC = {
    pecs: [["f", 12, 64, 11, 8]], pecs_up: [["f", 12, 57, 10, 4]], fdelts: [["f", 24, 56, 5, 7]], ldelts: [["f", 29, 60, 4, 8], ["b", 29, 60, 4, 8]],
    biceps: [["f", 31, 80, 4.5, 10]], brachialis: [["f", 34, 88, 3, 6]], forearms: [["f", 36, 106, 4, 11], ["b", 36, 106, 4, 11]],
    abs: [["f", 0, 92, 8, 19]], obliques: [["f", 14, 94, 4, 13]], quads: [["f", 10, 146, 7, 21]], calves: [["b", 10, 190, 5, 13], ["f", 11, 190, 3.5, 11]],
    traps: [["b", 9, 52, 9, 7], ["f", 9, 49, 6, 3]], rdelts: [["b", 25, 57, 5, 6]], triceps: [["b", 31, 80, 4.5, 11]], lats: [["b", 15, 80, 9, 17]],
    rhomb: [["b", 6, 66, 5, 8]], lowback: [["b", 5, 102, 5, 10]], glutes: [["b", 9, 124, 9, 9]], hams: [["b", 10, 150, 7, 19]]
  };
  const MNAME = { pecs: "Pectoraux", pecs_up: "Haut des pectoraux", fdelts: "Deltoïdes antérieurs", ldelts: "Deltoïdes latéraux", rdelts: "Deltoïdes postérieurs", biceps: "Biceps", brachialis: "Brachial", forearms: "Avant-bras", abs: "Grand droit de l'abdomen", obliques: "Obliques", quads: "Quadriceps", calves: "Mollets", traps: "Trapèzes", triceps: "Triceps", lats: "Grand dorsal", rhomb: "Rhomboïdes / trapèze moyen", lowback: "Lombaires", glutes: "Fessiers", hams: "Ischio-jambiers" };
  function bodyShape(cx, key) {
    return h("g", { key, fill: "#d3ddf0" },
      h("circle", { cx, cy: 30, r: 10 }), h("rect", { x: cx - 5, y: 38, width: 10, height: 8 }),
      h("path", { d: `M${cx - 26} 52 Q${cx} 44 ${cx + 26} 52 L${cx + 20} 112 L${cx - 20} 112 Z` }),
      h("path", { d: `M${cx - 20} 110 L${cx + 20} 110 L${cx + 18} 132 L${cx - 18} 132 Z` }),
      [-1, 1].map(s => h("g", { key: s },
        h("rect", { x: cx + s * 31 - 5, y: 56, width: 10, height: 40, rx: 5, transform: `rotate(${s * -6} ${cx + s * 31} 56)` }),
        h("rect", { x: cx + s * 35 - 4.5, y: 94, width: 9, height: 30, rx: 4.5 }),
        h("rect", { x: cx + s * 10 - 8, y: 126, width: 16, height: 48, rx: 7 }),
        h("rect", { x: cx + s * 10 - 6, y: 172, width: 12, height: 34, rx: 6 })
      ))
    );
  }
  function Anatomy({ prim = [], sec = [] }) {
    const els = [];
    Object.keys(MUSC).forEach(key => {
      const role = prim.includes(key) ? "p" : sec.includes(key) ? "s" : null;
      MUSC[key].forEach((m, i) => {
        const cx = m[0] === "f" ? 60 : 180;
        const xs = m[1] === 0 ? [cx] : [cx - m[1], cx + m[1]];
        xs.forEach((x, j) => els.push(h("ellipse", { key: key + i + j, cx: x, cy: m[2], rx: m[3], ry: m[4], fill: role === "p" ? "var(--acc)" : role === "s" ? "rgba(47,128,255,.35)" : "#bccbe6" })));
      });
    });
    return h("svg", { viewBox: "0 0 240 212", className: "anat", role: "img", "aria-label": "Schéma anatomique : muscles principaux en bleu vif, secondaires en bleu pâle" },
      bodyShape(60, "f"), bodyShape(180, "b"), els,
      h("text", { x: 60, y: 211, textAnchor: "middle", fill: "var(--mute)", fontSize: 9 }, "Face"),
      h("text", { x: 180, y: 211, textAnchor: "middle", fill: "var(--mute)", fontSize: 9 }, "Dos"));
  }

  // ---------- Illustration d'assiette ----------
  const LOOK = {
    poulet: ["#e8c79a", "slab"], dinde: ["#efd3ae", "slab"], boeuf5: ["#7a3b2a", "crumble"], oeuf: ["#ffd24a", "egg"], blanc: ["#f4f1e8", "egg"], saumon: ["#ff8a65", "slab"], thon: ["#c9a48a", "crumble"], cabillaud: ["#f3efe6", "slab"],
    skyr: ["#f7f7f2", "cream"], lait: ["#f7f7f2", "cream"], fblanc: ["#f7f7f2", "cream"], whey: ["#e9e2d0", "cream"], riz: ["#f6f3ea", "grains"], pates: ["#f1c86a", "pasta"], patesc: ["#c99a55", "pasta"], pdt: ["#e5b85c", "chunks"], patate: ["#f08a3c", "chunks"],
    pain: ["#a8744a", "bread"], avoine: ["#d8c49a", "grains"], galette: ["#efe3c2", "disc"], wrap: ["#e7cf9e", "disc"], poischiche: ["#d9b56f", "dots"], banane: ["#ffe066", "slices"], pomme: ["#e5483f", "round"], orange: ["#ff9a1f", "slices"], kiwi: ["#8bc34a", "slices"],
    rouges: ["#b0183c", "dots"], dattes: ["#6b3a1e", "dots"], amandes: ["#c48a52", "dots"], noix: ["#a0703f", "dots"], avocat: ["#9ccc65", "slices"], hverts: ["#3aa655", "sticks"], epinards: ["#2e7d32", "leaves"], concombre: ["#a5d6a7", "slices"], tomate: ["#e53935", "slices"],
    brocoli: ["#2e9d4c", "florets"], carotte: ["#ff8f1f", "slices"], poivron: ["#e53935", "sticks"], oignon: ["#e1c6e8", "sticks"], coulis: ["#c62828", "sauce"], miel: ["#f2b632", "sauce"], citron: ["#ffe94a", "slices"], huile: ["#d4c25a", "none"], cafe: ["#4e342e", "none"]
  };
  function seeded(n) { let s = n; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
  function Plate({ items, size = 120, seed = 1 }) {
    const bowl = items.some(([id]) => ["avoine", "skyr", "fblanc"].includes(id)) && !items.some(([id]) => ["poulet", "dinde", "saumon", "cabillaud", "boeuf5"].includes(id));
    const vis = items.filter(([id]) => LOOK[id] && LOOK[id][1] !== "none").sort((a, b) => b[1] - a[1]).slice(0, 6);
    const total = vis.reduce((a, b) => a + Math.sqrt(b[1]), 0) || 1;
    const rnd = seeded(seed * 7 + vis.length);
    const els = []; let ang = -Math.PI / 2;
    vis.forEach(([id, g], idx) => {
      const [col, shape] = LOOK[id];
      const span = Math.sqrt(g) / total * Math.PI * 2;
      const mid = ang + span / 2; const rr = 22 + rnd() * 6;
      const cx = 60 + Math.cos(mid) * rr, cy = 60 + Math.sin(mid) * rr;
      const n = Math.max(3, Math.round(span * 4));
      const kk = id + idx;
      if (shape === "slab") els.push(h("g", { key: kk }, h("ellipse", { cx, cy, rx: 17, ry: 11, fill: col, transform: `rotate(${mid * 57} ${cx} ${cy})` }), h("path", { d: `M${cx - 9} ${cy - 3} l18 0 M${cx - 9} ${cy + 3} l18 0`, stroke: "rgba(0,0,0,.18)", strokeWidth: 1.4, transform: `rotate(${mid * 57} ${cx} ${cy})` })));
      else if (shape === "cream") els.push(h("ellipse", { key: kk, cx, cy, rx: 18, ry: 14, fill: col }));
      else if (shape === "sauce") els.push(h("ellipse", { key: kk, cx, cy, rx: 12, ry: 9, fill: col, opacity: 0.9 }));
      else if (shape === "egg") els.push(h("g", { key: kk }, h("ellipse", { cx, cy, rx: 14, ry: 11, fill: "#fbf8ef" }), h("circle", { cx: cx + 1, cy, r: 5.5, fill: col })));
      else if (shape === "bread" || shape === "disc") els.push(h("g", { key: kk }, h("rect", { x: cx - 14, y: cy - 11, width: 28, height: 22, rx: shape === "disc" ? 11 : 7, fill: col }), h("rect", { x: cx - 10, y: cy - 7, width: 20, height: 14, rx: shape === "disc" ? 7 : 4, fill: "rgba(255,255,255,.18)" })));
      else if (shape === "leaves" || shape === "florets") for (let i = 0; i < n + 2; i++) els.push(h("ellipse", { key: kk + i, cx: cx + (rnd() - .5) * 22, cy: cy + (rnd() - .5) * 18, rx: shape === "florets" ? 5 : 7, ry: shape === "florets" ? 5 : 3.5, fill: col, transform: `rotate(${rnd() * 180} ${cx} ${cy})` }));
      else if (shape === "sticks") for (let i = 0; i < n + 2; i++) { const x = cx + (rnd() - .5) * 20, y = cy + (rnd() - .5) * 16, a = rnd() * 3; els.push(h("line", { key: kk + i, x1: x, y1: y, x2: x + Math.cos(a) * 11, y2: y + Math.sin(a) * 11, stroke: col, strokeWidth: 3.2, strokeLinecap: "round" })); }
      else if (shape === "grains" || shape === "dots" || shape === "crumble") { const m = shape === "grains" ? 26 : 12; els.push(h("ellipse", { key: kk + "b", cx, cy, rx: 15, ry: 12, fill: shape === "grains" ? col : "transparent", opacity: .9 })); for (let i = 0; i < m; i++) els.push(h("circle", { key: kk + i, cx: cx + (rnd() - .5) * 26, cy: cy + (rnd() - .5) * 20, r: shape === "grains" ? 1.6 : 2.6, fill: shape === "grains" ? "#ddd6c4" : col })); }
      else if (shape === "pasta") for (let i = 0; i < 7; i++) els.push(h("path", { key: kk + i, d: `M${cx + (rnd() - .5) * 20} ${cy + (rnd() - .5) * 16} q6 -6 12 0`, stroke: col, strokeWidth: 3.5, fill: "none", strokeLinecap: "round" }));
      else if (shape === "chunks") for (let i = 0; i < 6; i++) els.push(h("rect", { key: kk + i, x: cx + (rnd() - .5) * 20 - 4, y: cy + (rnd() - .5) * 16 - 4, width: 9, height: 8, rx: 2.5, fill: col }));
      else for (let i = 0; i < 4; i++) els.push(h("circle", { key: kk + i, cx: cx + (rnd() - .5) * 18, cy: cy + (rnd() - .5) * 14, r: 6, fill: col, stroke: "rgba(255,255,255,.35)", strokeWidth: 1 }));
      ang += span;
    });
    return h("svg", { viewBox: "0 0 120 120", width: size, height: size, className: "plate", role: "img", "aria-label": "Illustration du plat" },
      h("defs", null, h("radialGradient", { id: "pg" + seed }, h("stop", { offset: "70%", stopColor: bowl ? "#2b3236" : "#f2f2ee" }), h("stop", { offset: "100%", stopColor: bowl ? "#1a1f22" : "#cfd3d1" }))),
      h("circle", { cx: 60, cy: 62, r: 56, fill: "rgba(0,0,0,.35)" }),
      h("circle", { cx: 60, cy: 60, r: 56, fill: `url(#pg${seed})` }),
      h("circle", { cx: 60, cy: 60, r: 44, fill: bowl ? "#20262a" : "#fafaf7" }),
      els);
  }

  window.BPV = { _META: META, _C: C, ExerciseAnim, Anatomy, Plate, MNAME, ANIMS };
})();
