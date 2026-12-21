/* Rendu 3D (WebGL / three.js) des animations d'exercices : homme torse nu modélisé
   en volumes + matériel de salle en 3D. Tout est généré ici, aucun modèle externe.
   Repli automatique sur le dessin 2D si la 3D n'est pas disponible. */
(function () {
  const BPV = window.BPV; if (!BPV) return;
  const h = React.createElement;
  const SVGAnim = BPV.ExerciseAnim, ANIMS = BPV.ANIMS, META = BPV._META;
  const S = 0.01;
  const ease = t => 0.5 - Math.cos(t * Math.PI) / 2;
  const lerp = (A, B, k) => { const o = {}; for (const key in A) { const b = B[key] || A[key]; o[key] = [A[key][0] + (b[0] - A[key][0]) * k, A[key][1] + (b[1] - A[key][1]) * k]; } return o; };
  let webglOK = null;
  function canGL() {
    if (webglOK !== null) return webglOK;
    try { const c = document.createElement("canvas"); webglOK = !!(window.THREE && window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"))); } catch (e) { webglOK = false; }
    return webglOK;
  }
  // Bras : écart des coudes / poignets selon la prise
  const ARMZ = { pushdown: [.14, .06], facePull: [.21, .08], crunch: [.12, .05], pulldown: [.27, .31], chestPress: [.22, .22], dips: [.21, .23], row: [.13, .07], inclinePress: [.26, .26], legPress: [.2, .22], hipThrust: [.24, .26], calf: [.2, .2], rdl: [.18, .17], shrug: [.2, .2], spider: [.18, .16] };
  const UNI = { uniPull: 1, overhead: 1 };

  function build(THREE) {
    const M = (color, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal || 0 }, extra || {}));
    const MAT = {
      skin: M(0xc98a64, .55, 0), skinD: M(0xb27552, .6, 0), shorts: M(0x1c2d55, .85, 0, { side: 2 }), stripe: M(0x3a5aa0, .7), shoe: M(0x22262e, .7), sole: M(0xf1f3f6, .6), hair: M(0x17130f, .9), eye: M(0x111111, .3), lace: M(0xd9dde4, .6),
      frame: M(0x2e333c, .38, .75), chrome: M(0xf2f4f7, .12, 1), chromeD: M(0x9aa3b0, .3, 1), pad: M(0x1b1e24, .62, 0, { }), iron: M(0x1e2125, .48, .8), rubber: M(0x151719, .8), orange: M(0xff6a13, .4), rope: M(0xcfae74, .9), cable: M(0x16181c, .5, .4), white: M(0xe9edf2, .5),
      glass: M(0xaebbd0, .2, 0, { transparent: true, opacity: .18 }), floor: M(0xe9eef7, .95)
    };
    Object.values(MAT).forEach(m => m.color.convertSRGBToLinear());
    const G = {
      cyl: new THREE.CylinderGeometry(1, 1, 1, 20), box: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(1, 24, 16), hex: new THREE.CylinderGeometry(1, 1, 1, 6),
      tor: new THREE.TorusGeometry(1, .18, 10, 24)
    };
    const lathe = (prof, n) => { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; let r = prof[0][1]; for (let j = 0; j < prof.length - 1; j++) { const [t0, r0] = prof[j], [t1, r1] = prof[j + 1]; if (t >= t0 && t <= t1) { const k = (t - t0) / (t1 - t0 || 1), e = 0.5 - Math.cos(k * Math.PI) / 2; r = r0 + (r1 - r0) * e; } } if (t > prof[prof.length - 1][0]) r = prof[prof.length - 1][1]; pts.push(new THREE.Vector2(r * S, t)); } return new THREE.LatheGeometry(pts, 22); };
    { const r = .18, sh = new THREE.Shape(), w = 1 - 2 * r, hh = 1 - 2 * r; sh.moveTo(-w / 2, -hh / 2 - r); sh.lineTo(w / 2, -hh / 2 - r); sh.quadraticCurveTo(w / 2 + r, -hh / 2 - r, w / 2 + r, -hh / 2); sh.lineTo(w / 2 + r, hh / 2); sh.quadraticCurveTo(w / 2 + r, hh / 2 + r, w / 2, hh / 2 + r); sh.lineTo(-w / 2, hh / 2 + r); sh.quadraticCurveTo(-w / 2 - r, hh / 2 + r, -w / 2 - r, hh / 2); sh.lineTo(-w / 2 - r, -hh / 2); sh.quadraticCurveTo(-w / 2 - r, -hh / 2 - r, -w / 2, -hh / 2 - r);
      const eg = new THREE.ExtrudeGeometry(sh, { depth: .8, bevelEnabled: true, bevelThickness: .1, bevelSize: .06, bevelSegments: 4, curveSegments: 6 }); eg.translate(0, 0, -.4); eg.computeBoundingBox(); const bb = eg.boundingBox; eg.scale(1 / (bb.max.x - bb.min.x), 1 / (bb.max.y - bb.min.y), 1 / (bb.max.z - bb.min.z)); eg.computeVertexNormals(); G.rbox = eg; }
    G.thigh = lathe([[0, 9.2], [.28, 9.6], [.7, 7.3], [1, 5.9]], 14);
    G.shin = lathe([[0, 5.7], [.22, 6.9], [.55, 4.7], [1, 3.3]], 14);
    G.upper = lathe([[0, 6.4], [.45, 6.6], [1, 4.4]], 12);
    G.fore = lathe([[0, 4.5], [.25, 5.1], [1, 3]], 12);
    G.neck = lathe([[0, 5.6], [1, 4.8]], 4);
    G.sthigh = lathe([[0, 10.6], [1, 10]], 4);
    return { MAT, G };
  }

  // ---------- Construction de la liste de primitives (pose -> pièces 3D) ----------
  function makeSpecs(THREE, A, q, k, animKey, MAT, G, opts) {
    opts = opts || {};
    const out = [];
    const V = (p, z) => new THREE.Vector3((p[0] - 100) * S, (181 - p[1]) * S, z || 0);
    const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
    const quatFromTo = (dir) => new THREE.Quaternion().setFromUnitVectors(Y, dir.clone().normalize());
    const basisQ = (bx, by, bz) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(bx, by, bz));
    const add = (geo, mat, pos, quat, scale, noShadow) => out.push({ geo, mat, pos, quat: quat || new THREE.Quaternion(), scale, cast: !noShadow });
    const seg = (geo, mat, a3, b3, sx, sz) => { const d = b3.clone().sub(a3), L = d.length() || 1e-4; add(geo, mat, a3, quatFromTo(d), new THREE.Vector3(sx || 1, L, sz || sx || 1)); };
    const cyl = (mat, a3, b3, r) => { const d = b3.clone().sub(a3), L = d.length() || 1e-4; add("cyl", mat, a3.clone().add(b3).multiplyScalar(.5), quatFromTo(d), new THREE.Vector3(r, L, r)); };
    const sph = (mat, c3, r, sc, quat) => add("sph", mat, c3, quat, sc ? new THREE.Vector3(r * sc[0], r * sc[1], r * sc[2]) : new THREE.Vector3(r, r, r));
    const obox = (mat, c3, along, L, th, zw) => { const u = along.clone().normalize(), n = new THREE.Vector3(-u.y, u.x, 0); add(mat === MAT.pad ? "rbox" : "box", mat, c3, basisQ(u, n, Z), new THREE.Vector3(L, th, zw)); };

    // ===== Silhouette =====
    const front = !!q.sl;
    const [EZ, WZ] = ARMZ[animKey] || [.19, .17];
    const uni = !!UNI[animKey];
    const limb = (geo, a, b, za, zb, mat, jr) => { const a3 = V(a, za), b3 = V(b, zb); seg(geo, mat, a3, b3); if (jr) sph(mat, b3, jr * S); return [a3, b3]; };
    const head = (c3, up3, fr3, mat) => {
      const lat = new THREE.Vector3().crossVectors(fr3, up3).normalize();
      const Q = basisQ(fr3, up3, lat);
      const P = (x, y, z) => c3.clone().add(fr3.clone().multiplyScalar(x * S)).add(up3.clone().multiplyScalar(y * S)).add(lat.clone().multiplyScalar(z * S));
      sph(MAT.skin, P(0, 0, 0), 10 * S, [1, 1.12, .9], Q);
      sph(MAT.skin, P(3, -5, 0), 6.6 * S, [1, .78, .92], Q); // mâchoire
      sph(MAT.hair, P(-1.2, 2.4, 0), 10.3 * S, [1, 1.02, .93], Q); // cheveux
      sph(MAT.skin, P(9.6, -1.2, 0), 1.3 * S, [1.1, 1.5, .9], Q); // nez
      [-1, 1].forEach(sd => { sph(MAT.skinD, P(-.8, 0, sd * 9), 2.4 * S, [.7, 1.3, .6], Q); sph(MAT.eye, P(9.1, 1.8, sd * 3.3), .8 * S, null, Q); sph(MAT.hair, P(9.3, 4.1, sd * 3.5), .9 * S, [.5, .35, 1.9], Q); });
    };
    if (opts.noBody) { /* corps réaliste rendu à part */ }
    else if (!front && q.n && q.p) {
      const n2 = q.n, p2 = q.p, du = [p2[0] - n2[0], p2[1] - n2[1]], L2 = Math.hypot(du[0], du[1]) || 1, u = [du[0] / L2, du[1] / L2], f = [u[1], -u[0]];
      const T = (t, o) => [n2[0] + du[0] * t + f[0] * o, n2[1] + du[1] * t + f[1] * o];
      const F3 = new THREE.Vector3(f[0], -f[1], 0), U3 = new THREE.Vector3(-u[0], u[1], 0), TQ = basisQ(F3, U3, Z);
      const sc = Math.max(.85, Math.min(1.12, L2 / 54));
      // Jambes (gauche/droite)
      [-.085, .085].forEach(z => {
        if (!(q.k && q.a)) return;
        limb(G.thigh, p2, q.k, z, z, MAT.skin, 5.7);
        seg(G.sthigh, MAT.shorts, V(p2, z), V([p2[0] + (q.k[0] - p2[0]) * .42, p2[1] + (q.k[1] - p2[1]) * .42], z));
        limb(G.shin, q.k, q.a, z, z, MAT.skin, 3.6);
        if (q.t) { const a3 = V(q.a, z), t3 = V(q.t, z), d = t3.clone().sub(a3), L = d.length(); const kd = V(q.k, z).sub(a3).normalize(); const along = d.clone().normalize(); const upn = kd.clone().sub(along.clone().multiplyScalar(kd.dot(along))).normalize(); const c = a3.clone().add(along.clone().multiplyScalar(L * .45)).add(upn.clone().multiplyScalar(-1.2 * S)); const bq = basisQ(along, upn, Z); add("box", MAT.shoe, c.clone().add(upn.clone().multiplyScalar(1 * S)), bq, new THREE.Vector3(L + 9 * S, 9 * S, 8.4 * S)); add("sph", MAT.shoe, c.clone().add(along.clone().multiplyScalar(L * .5 + 1 * S)).add(upn.clone().multiplyScalar(1 * S)), bq, new THREE.Vector3(5 * S, 4 * S, 4.2 * S)); add("box", MAT.sole, c.clone().add(upn.clone().multiplyScalar(-4.4 * S)), bq, new THREE.Vector3(L + 12 * S, 2.4 * S, 9 * S)); }
      });
      // Tronc en volumes
      const tz = (t, o, z) => V(T(t, o * sc), z);
      sph(MAT.skin, tz(.26, -1, 0), 1, [11 * S * sc, 19 * S * sc, 17.5 * S], TQ); // cage thoracique
      sph(MAT.skin, tz(.6, -.5, 0), 1, [8.6 * S * sc, 16 * S * sc, 12.5 * S], TQ); // abdomen
      sph(MAT.shorts, tz(.93, -.5, 0), 1, [12 * S * sc, 11 * S * sc, 15 * S], TQ); // bassin (short)
      [-1, 1].forEach(sd => {
        sph(MAT.skin, tz(.2, 6, sd * .062), 1, [5 * S, 8 * S, 7.4 * S], TQ); // pectoraux
        sph(MAT.skin, tz(.36, -5, sd * .12), 1, [6 * S, 14 * S, 5.5 * S], TQ); // dorsaux
        [.47, .58, .69].forEach(t => sph(MAT.skin, tz(t, 7.2, sd * .026), 1, [2.4 * S, 3.8 * S, 3 * S], TQ)); // abdos
        sph(MAT.shorts, tz(.97, -6.5, sd * .055), 1, [7.5 * S, 7.5 * S, 7 * S], TQ); // fessiers
        sph(MAT.skin, tz(.04, -1, sd * .1), 1, [5 * S, 4.5 * S, 7.5 * S], TQ); // trapèzes
      });
      // Bras (loin puis près)
      const arm = (e, w, z, zw) => { const sh = V(T(.06, -1), z); const e3 = V(e, z * EZ / .19), w3 = V(w, zw); seg(G.upper, MAT.skin, sh, e3); sph(MAT.skin, e3, 4.6 * S); seg(G.fore, MAT.skin, e3, w3); sph(MAT.skin, w3, 4.6 * S, [1.1, 1.15, .85]); sph(MAT.skin, sh, 7.6 * S, [1.05, 1.05, .95]); };
      if (q.e && q.w) {
        let e2 = q.e2, w2 = q.w2;
        if (!e2 || !w2) { if (uni) { e2 = T(.5, -1.5); w2 = T(.95, 2.5); } else { e2 = q.e; w2 = q.w; } }
        arm(e2, w2, -.19, -WZ);
        arm(q.e, q.w, .19, WZ);
      }
      // Cou + tête
      if (q.h) {
        const up = [q.h[0] - n2[0], q.h[1] - n2[1]], Lh = Math.hypot(up[0], up[1]) || 1, uv = [up[0] / Lh, up[1] / Lh];
        seg(G.neck, MAT.skin, V([n2[0] + uv[0] * 2, n2[1] + uv[1] * 2]), V([q.h[0] - uv[0] * 6, q.h[1] - uv[1] * 6]));
        const up3 = new THREE.Vector3(uv[0], -uv[1], 0), fr2 = [-uv[1], uv[0]];
        head(V(q.h), up3, new THREE.Vector3(fr2[0], -fr2[1], 0));
      }
    } else if (front) {
      const { sl, sr, hl, hr, n, p } = q;
      const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      [[hl, q.kl, q.al], [hr, q.kr, q.ar]].forEach(([hp, kn, an]) => {
        limb(G.thigh, hp, kn, 0, 0, MAT.skin, 5.7); seg(G.sthigh, MAT.shorts, V(hp), V(mid(hp, kn, .42))); limb(G.shin, kn, an, 0, 0, MAT.skin, 3.6);
        add("box", MAT.shoe, V([an[0], an[1] + 2], .04), null, new THREE.Vector3(9 * S, 7.5 * S, 20 * S)); add("box", MAT.sole, V([an[0], an[1] + 5.8], .04), null, new THREE.Vector3(9.6 * S, 2.2 * S, 21 * S));
      });
      const cx = n[0], half = (sr[0] - sl[0]) / 2;
      sph(MAT.skin, V([cx, sl[1] + 13], -.01), 1, [(half + 6) * S, 18 * S, 9.5 * S]);
      sph(MAT.skin, V([cx, sl[1] + 34], -.005), 1, [(half - 4) * S, 15 * S, 7.6 * S]);
      sph(MAT.shorts, V([cx, hl[1] + 1], 0), 1, [(half + 1) * S, 11 * S, 11 * S]);
      [-1, 1].forEach(sd => {
        sph(MAT.skin, V([cx + sd * 7.2, sl[1] + 9], .052), 1, [8 * S, 6 * S, 4.4 * S]);
        [24, 31, 38].forEach(dy => sph(MAT.skin, V([cx + sd * 3.1, sl[1] + dy + 2], .058), 1, [3.1 * S, 3 * S, 2.3 * S]));
        sph(MAT.skin, V([cx + sd * 8, n[1] - 1], -.01), 1, [8 * S, 4.6 * S, 5.5 * S]);
      });
      [[sl, q.el, q.wl], [sr, q.er, q.wr]].forEach(([s0, e, w]) => { const s3 = V(s0), e3 = V(e), w3 = V(w); seg(G.upper, MAT.skin, s3, e3); sph(MAT.skin, e3, 4.6 * S); seg(G.fore, MAT.skin, e3, w3); sph(MAT.skin, w3, 4.6 * S); sph(MAT.skin, s3, 7.8 * S); });
      seg(G.neck, MAT.skin, V([n[0], n[1] + 2]), V([q.h[0], q.h[1] + 6]));
      head(V(q.h), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1));
    }

    // ===== Matériel =====
    const near = (pt, ref, tol) => ref && pt && Math.hypot(pt[0] - ref[0], pt[1] - ref[1]) < (tol || 13);
    const zR = opts.zR != null ? opts.zR : WZ, zL = opts.zL != null ? opts.zL : -WZ;
    const handZ = (pt) => { if (front) return null; if (near(pt, q.w2, 6) && !near(pt, q.w, 3)) return [zL]; if (near(pt, q.w)) return uni ? [zR] : [zR, zL]; return null; };
    const pr = A.props ? A.props(q, k) : [];
    const towerDraw = (x, y1, y2, pulley, lift) => {
      add("box", MAT.frame, V([x, (y1 + y2) / 2]), null, new THREE.Vector3(16 * S, (y2 - y1) * S, .16));
      add("box", MAT.frame, V([x, y2 - 1]), null, new THREE.Vector3(34 * S, 4 * S, .34));
      add("box", MAT.frame, V([x, y1 + 2]), null, new THREE.Vector3(24 * S, 5 * S, .2));
      stackDraw(x, y2 - 4, lift, 9, 0);
      add("box", MAT.frame, V([(x + pulley[0]) / 2, pulley[1]]), null, new THREE.Vector3(Math.abs(pulley[0] - x) * S + .02, 4 * S, .05));
      add("cyl", MAT.chrome, V(pulley), new THREE.Quaternion().setFromUnitVectors(Y, Z), new THREE.Vector3(6 * S, .035, 6 * S));
      add("box", MAT.frame, V(pulley, .025), null, new THREE.Vector3(9 * S, 16 * S, .015));
      add("box", MAT.frame, V(pulley, -.025), null, new THREE.Vector3(9 * S, 16 * S, .015));
      cyl(MAT.cable, V([x, y2 - 64 - lift]), V([x, pulley[1]]), .006);
    };
    function stackDraw(x, yb, lift, n, z) {
      const top = yb - 6 - n * 6;
      for (let i = 0; i < n; i++) { const up = i < 4 ? lift : 0; add("box", MAT.iron, V([x, top + i * 6 - up + 2.6], z), null, new THREE.Vector3(23 * S, 5.2 * S, .2)); add("box", MAT.white, V([x + 7, top + i * 6 - up + 2.6], z + .101), null, new THREE.Vector3(5 * S, 2 * S, .002), true); }
      add("box", MAT.chromeD, V([x, top - 3.5 - lift], z), null, new THREE.Vector3(23 * S, 4.5 * S, .2));
      [-.07, .07].forEach(dz => cyl(MAT.chrome, V([x, top - 28], z + dz), V([x, yb], z + dz), .006));
      add("sph", MAT.orange, V([x, top + 20.6 - lift], z + .12), null, new THREE.Vector3(.018, .018, .018));
      cyl(MAT.chrome, V([x, top + 20.6 - lift], z + .02), V([x, top + 20.6 - lift], z + .12), .005);
      add("box", MAT.glass, V([x, (top - 28 + yb) / 2], z), null, new THREE.Vector3(30 * S, (yb - top + 28) * S, .26), true);
    }
    const barbell = (c3, r, span, single) => {
      if (single) { add("cyl", MAT.iron, c3, new THREE.Quaternion().setFromUnitVectors(Y, Z), new THREE.Vector3(r * S, .045, r * S)); add("cyl", MAT.chrome, c3, new THREE.Quaternion().setFromUnitVectors(Y, Z), new THREE.Vector3(2.4 * S, .14, 2.4 * S)); return; }
      cyl(MAT.chrome, c3.clone().add(new THREE.Vector3(0, 0, -span - .1)), c3.clone().add(new THREE.Vector3(0, 0, span + .1)), 1.6 * S);
      [-1, 1].forEach(sd => { const pc = c3.clone().add(new THREE.Vector3(0, 0, sd * span)); add("cyl", MAT.iron, pc, new THREE.Quaternion().setFromUnitVectors(Y, Z), new THREE.Vector3(r * S, .05, r * S)); add("cyl", MAT.chromeD, pc.clone().add(new THREE.Vector3(0, 0, sd * .04)), new THREE.Quaternion().setFromUnitVectors(Y, Z), new THREE.Vector3(2.2 * S, .03, 2.2 * S)); });
    };
    const dumbbell3 = (c3, vert) => {
      const axis = vert ? Y : Z, qd = new THREE.Quaternion().setFromUnitVectors(Y, axis);
      add("cyl", MAT.chrome, c3, qd, new THREE.Vector3(1.5 * S, .15, 1.5 * S));
      [-1, 1].forEach(sd => add("hex", MAT.rubber, c3.clone().add(axis.clone().multiplyScalar(sd * .088)), qd, new THREE.Vector3(5.2 * S, .06, 5.2 * S)));
    };
    pr.forEach(el => {
      if (!el) return;
      const d = el.$$typeof ? META.get(el) : el;
      if (!d) {
        // éléments SVG bruts
        const t = el.type, p = el.props || {};
        if (t === "rect") add("box", p.fill === BPV._C.pad ? MAT.pad : MAT.frame, V([p.x + p.width / 2, p.y + p.height / 2]), null, new THREE.Vector3(p.width * S, p.height * S, p.width > 30 ? .42 : .14));
        else if (t === "circle" && p.r >= 12) barbell(V([p.cx, p.cy]), p.r, .3);
        else if (t === "circle" && p.r >= 6) add("cyl", MAT.pad, V([p.cx, p.cy]), new THREE.Quaternion().setFromUnitVectors(Y, Z), new THREE.Vector3(p.r * S, .34, p.r * S));
        else if (t === "circle" && p.r >= 3.5) add("cyl", MAT.chrome, V([p.cx, p.cy]), new THREE.Quaternion().setFromUnitVectors(Y, Z), new THREE.Vector3(p.r * S, .2, p.r * S));
        else if (t === "polygon") { const pts = p.points.split(" ").map(s => s.split(",").map(Number)); const a = pts[0], b = pts[1], c2 = pts[2]; const cc = [(a[0] + c2[0]) / 2, (a[1] + c2[1]) / 2]; obox(MAT.frame, V(cc), V(b).sub(V(a)), Math.hypot(b[0] - a[0], b[1] - a[1]) * S, 8 * S, .44); }
        else if (t === "path" && p["data-bar"]) { const w3 = V(q.w); cyl(MAT.chromeD, w3.clone().add(new THREE.Vector3(0, 0, -.42)), w3.clone().add(new THREE.Vector3(0, 0, .42)), 1.8 * S); [-1, 1].forEach(sd => cyl(MAT.chromeD, w3.clone().add(new THREE.Vector3(0, 0, sd * .42)), w3.clone().add(new THREE.Vector3(0, -.05, sd * .5)), 1.8 * S)); [-1, 1].forEach(sd => cyl(MAT.rubber, w3.clone().add(new THREE.Vector3(0, 0, sd * .25)), w3.clone().add(new THREE.Vector3(0, 0, sd * .38)), 2.4 * S)); }
        return;
      }
      switch (d.t) {
        case "tube": {
          const za = handZ(d.a), zb = handZ(d.b), zs = za || zb || [0];
          const mat = d.col === BPV._C.chrome ? MAT.chrome : d.col === BPV._C.rubber ? MAT.rubber : MAT.frame;
          zs.forEach(z => cyl(mat, V(d.a, z), V(d.b, z), d.w / 2 * S));
          if (!za && !zb && d.w >= 6 && Math.abs(d.a[1] - d.b[1]) > 60) {} // montant central
          break;
        }
        case "pad": { const a3 = V(d.a), b3 = V(d.b), c3 = a3.clone().add(b3).multiplyScalar(.5), dir = b3.clone().sub(a3); const L = dir.length() + d.th * S; obox(MAT.pad, c3, dir, L, d.th * S, .34); obox(MAT.frame, c3.clone().add(new THREE.Vector3(0, 0, 0)), dir, L * .92, d.th * S * .35, .36); break; }
        case "knob": add("sph", MAT.orange, V(d.c, .13), null, new THREE.Vector3(.022, .022, .022)); break;
        case "grip": { const zs = handZ(d.c) || [0]; zs.forEach(z => { const c3 = V(d.c, z); const dir = d.vert ? Y : X; cyl(MAT.rubber, c3.clone().add(dir.clone().multiplyScalar(-.08)), c3.clone().add(dir.clone().multiplyScalar(.08)), 2.8 * S); }); break; }
        case "disc": { const single = animKey === "row"; barbell(V(d.c), d.r, animKey === "legPress" ? .3 : .44, single); if (single) { const c3 = V(q.w); cyl(MAT.rubber, c3.clone().add(new THREE.Vector3(0, 0, -.12)), c3.clone().add(new THREE.Vector3(0, 0, .12)), 2.6 * S); } break; }
        case "stack": stackDraw(d.x, d.yb, d.lift, d.n, 0); break;
        case "base": [-.22, .22].forEach(z => cyl(MAT.frame, V([d.x1, 178], z), V([d.x2, 178], z), 3 * S)); [d.x1 + 6, d.x2 - 6].forEach(x => cyl(MAT.frame, V([x, 178], -.22), V([x, 178], .22), 3 * S)); break;
        case "tower": towerDraw(d.x + d.off, d.y1, d.y2, d.pulley, d.lift); break;
        case "cab": {
          const zs = handZ(d.b) || [0], p3 = V(d.a);
          if (d.handle === "rope") { const e3 = V(d.b); cyl(MAT.cable, p3, e3, .006); [-1, 1].forEach(sd => { const h3 = V([d.b[0], d.b[1] + 9], sd > 0 ? zR : zL); cyl(MAT.rope, e3, h3, 2 * S); sph(MAT.rubber, h3, 2.8 * S); }); }
          else zs.forEach(z => { const e3 = V(d.b, z); cyl(MAT.cable, p3, e3, .006); if (d.handle === "d") { add("tor", MAT.chrome, e3.clone().add(new THREE.Vector3(0, 3 * S, 0)), new THREE.Quaternion().setFromUnitVectors(Z, new THREE.Vector3(0, 0, 1)), new THREE.Vector3(.04, .04, .04)); cyl(MAT.rubber, e3.clone().add(new THREE.Vector3(0, 0, -.04)), e3.clone().add(new THREE.Vector3(0, 0, .04)), 2.6 * S); } });
          break;
        }
        case "db": { const zs = front ? [0] : (handZ(d.c) || [0]); zs.forEach(z => dumbbell3(V(d.c, z), d.vert)); break; }
        case "l": { const a3 = V(d.a), b3 = V(d.b); if (d.kind === "bench") { const c3 = a3.clone().add(b3).multiplyScalar(.5); if (front) { c3.z = -.2; c3.y -= .02; } obox(MAT.pad, c3, b3.clone().sub(a3), front ? .36 : b3.distanceTo(a3) + .08, ((d.w || 7) + 2) * S, front ? .34 : .3); if (front) [-.12, .12].forEach(x => cyl(MAT.frame, new THREE.Vector3(c3.x + x, c3.y, -.2), new THREE.Vector3(c3.x + x, 0, -.2), .012)); } else cyl(d.kind === "bar" ? MAT.chrome : MAT.frame, a3, b3, (d.w || 4) / 2 * S); break; }
        case "r": add("rbox", MAT.pad, V([d.x + d.w / 2, d.y + d.h / 2]), null, new THREE.Vector3(d.w * S, d.h * S, .6)); break;
        case "c": if (d.plate) barbell(V(d.c), d.r + 3, .44); else add("cyl", MAT.pad, V(d.c), new THREE.Quaternion().setFromUnitVectors(Y, Z), new THREE.Vector3(d.r * S, .34, d.r * S)); break;
      }
    });
    return out;
  }

  // Points clés 2D -> cibles 3D du squelette réaliste, puis repositionne le matériel sur ses vraies mains
  function poseMan(THREE, man, A, q, animKey) {
    const V = (p, z) => new THREE.Vector3((p[0] - 100) * S, (181 - p[1]) * S, z || 0);
    const scale = .7 / man.legLen;
    const front = !!q.sl, [EZ, WZ] = ARMZ[animKey] || [.19, .17], uni = !!UNI[animKey];
    const T = { scale };
    if (front) {
      T.yaw = 0; T.P = V(q.p); T.N = V(q.n); T.H = V(q.h);
      T.ER = V(q.el); T.WR = V(q.wl); T.EL = V(q.er); T.WL = V(q.wr);
      T.KR = V(q.kl); T.AR = V(q.al); T.KL = V(q.kr); T.AL = V(q.ar);
      T.TR = V([q.al[0], q.al[1] + 2], .2); T.TL = V([q.ar[0], q.ar[1] + 2], .2);
    } else {
      const hz = .09;
      T.yaw = Math.PI / 2; T.P = V(q.p); T.N = V(q.n); T.H = V(q.h);
      T.ER = V(q.e, EZ); T.WR = V(q.w, WZ);
      const du = [q.p[0] - q.n[0], q.p[1] - q.n[1]], f = [du[1] / 54, -du[0] / 54];
      let e2 = q.e2, w2 = q.w2;
      if (!e2) { if (uni) { e2 = [q.n[0] + du[0] * .5 - f[0] * 2, q.n[1] + du[1] * .5 - f[1] * 2]; w2 = [q.n[0] + du[0] * .95 + f[0] * 3, q.n[1] + du[1] * .95 + f[1] * 3]; } else { e2 = q.e; w2 = q.w; } }
      T.EL = V(e2, -EZ); T.WL = V(w2, -WZ);
      ["R", "L"].forEach(sd => { const z = sd === "R" ? hz : -hz; T["K" + sd] = V(q.k, z); T["A" + sd] = V(q.a, z); T["T" + sd] = V(q.t, z); });
      if (animKey === "calf") { T.ER = V([q.n[0] + 10, q.n[1] + 24], .22); T.WR = V([q.n[0] + 8, q.n[1] - 3], .17); T.EL = V([q.n[0] + 10, q.n[1] + 24], -.22); T.WL = V([q.n[0] + 8, q.n[1] - 3], -.17); }
    }
    man.pose(T);
    const J = man.joints(), to2 = v => [v.x / S + 100, 181 - v.y / S];
    const hand = (W, E) => W.clone().add(W.clone().sub(E).normalize().multiplyScalar(.06));
    const HR = hand(J.WR, J.ER), HL = hand(J.WL, J.EL);
    const o = Object.assign({}, q);
    if (front) { o.wl = to2(HR); o.wr = to2(HL); }
    else {
      o.w = to2(HR); if (q.w2) o.w2 = to2(HL); o.e = to2(J.ER); o.n = to2(J.N); o.p = to2(J.P); o.k = to2(J.KR);
      const na = to2(J.AR); o.t = [q.t[0] + na[0] - q.a[0], q.t[1] + na[1] - q.a[1]]; o.a = na;
    }
    return { q: o, zR: HR.z, zL: HL.z };
  }

  function ThreeAnim({ anim, playing = true }) {
    const ref = React.useRef(null);
    const [fail, setFail] = React.useState(false);
    React.useEffect(() => {
      const THREE = window.THREE, host = ref.current; if (!host) return;
      let renderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch (e) { setFail(true); return; }
      const { MAT, G } = build(THREE);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
      host.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(30, 1, .1, 50);
      let envRT = null;
      try {
        const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.background = new THREE.Color(0x9aa3b2);
        const panel = (w, hh, c, pos, look) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(...look); es.add(m); };
        panel(6, 3, 0xffffff, [3, 4, 4], [0, 0, 0]); panel(4, 4, 0xdfe8ff, [-5, 2, -2], [0, 0, 0]); panel(10, 10, 0xf4f6fa, [0, 6, 0], [0, 0, 0]); panel(20, 20, 0x5d6470, [0, -2, 0], [0, 0, 0]);
        envRT = pm.fromScene(es, .03); scene.environment = envRT.texture; pm.dispose();
      } catch (e) { }
      scene.add(new THREE.HemisphereLight(0xf4f8ff, 0x8a7a6a, .35));
      const key = new THREE.DirectionalLight(0xfff4e8, 1.25); key.position.set(2.2, 4, 3); key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 2.2, bottom: -.4, near: .5, far: 12 }); key.shadow.bias = -.0006; key.shadow.radius = 3;
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x9fc0ff, .55); rim.position.set(-3, 2.5, -2.5); scene.add(rim);
      const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), MAT.floor); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
      const group = new THREE.Group(); scene.add(group);
      let man = null, manFailed = false;
      if (window.BPMan) window.BPMan.load().then(D => { if (disposed) return; man = window.BPMan.create(THREE, D); scene.add(man.root); man.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); if (!running) draw(curK); }).catch(() => { manFailed = true; if (!running) draw(curK); });
      let disposed = false;
      const pool = [];
      const A = ANIMS[anim] || ANIMS.curl;
      const isFront = !!A.A.sl;
      let az = isFront ? .42 : .62, el = .2, drag = null;
      const fit = () => { const w = host.clientWidth || 300, hh = host.clientHeight || w; renderer.setSize(w, hh, false); renderer.domElement.style.width = "100%"; renderer.domElement.style.height = "100%"; cam.aspect = w / hh; cam.updateProjectionMatrix(); };
      const place = () => { const R = 4.1; cam.position.set(Math.sin(az) * Math.cos(el) * R, .9 + Math.sin(el) * R, Math.cos(az) * Math.cos(el) * R); cam.lookAt(0, .82, 0); };
      fit(); place();
      const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; if (ro) ro.observe(host);
      const down = e => { drag = { x: e.clientX, y: e.clientY, az, el }; host.setPointerCapture && host.setPointerCapture(e.pointerId); };
      const move = e => { if (!drag) return; az = drag.az - (e.clientX - drag.x) * .01; el = Math.max(-.05, Math.min(.9, drag.el + (e.clientY - drag.y) * .006)); place(); if (!running) draw(curK); };
      const up = () => { drag = null; };
      host.addEventListener("pointerdown", down); host.addEventListener("pointermove", move); host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);
      const geoOf = g => typeof g === "string" ? G[g] : g;
      let curK = 0;
      function draw(kk) {
        curK = kk;
        let q = lerp(A.A, A.B, kk), opts = { noBody: !manFailed };
        if (man) { const r = poseMan(THREE, man, A, q, anim); q = r.q; opts.zR = r.zR; opts.zL = r.zL; }
        const specs = makeSpecs(THREE, A, q, kk, anim, MAT, G, opts);
        // recentrage horizontal
        for (let i = 0; i < specs.length; i++) {
          const s = specs[i]; let m = pool[i];
          const g = geoOf(s.geo);
          if (!m) { m = new THREE.Mesh(g, s.mat); m.castShadow = true; m.receiveShadow = true; pool[i] = m; group.add(m); }
          if (m.geometry !== g) m.geometry = g; if (m.material !== s.mat) m.material = s.mat;
          m.visible = true; m.castShadow = s.cast; m.position.copy(s.pos); m.quaternion.copy(s.quat); if (s.scale) m.scale.copy(s.scale); else m.scale.set(1, 1, 1);
        }
        for (let i = specs.length; i < pool.length; i++) pool[i].visible = false;
        renderer.render(scene, cam);
      }
      const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let raf, running = playing && !reduce, t0 = performance.now();
      const loop = t => { const ph = ((t - t0) / 2600) % 1; draw(ease(ph < .5 ? ph * 2 : 2 - ph * 2)); raf = requestAnimationFrame(loop); };
      if (running) raf = requestAnimationFrame(loop); else draw(reduce ? .5 : 0);
      return () => {
        cancelAnimationFrame(raf); if (ro) ro.disconnect();
        host.removeEventListener("pointerdown", down); host.removeEventListener("pointermove", move); host.removeEventListener("pointerup", up); host.removeEventListener("pointercancel", up);
        disposed = true; if (man) man.dispose();
        Object.values(G).forEach(g => g.dispose()); Object.values(MAT).forEach(m => m.dispose()); floor.geometry.dispose();
        if (envRT) envRT.dispose(); renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) {}
        if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      };
    }, [anim, playing]);
    if (fail) return h(SVGAnim, { anim, playing });
    return h("div", { ref, className: "anim anim3d", role: "img", "aria-label": "Animation 3D du mouvement (glisser pour tourner la vue)", style: { position: "relative", width: "100%", aspectRatio: "1 / 1", touchAction: "none", cursor: "grab" } });
  }

  function ExerciseAnim(props) {
    if (props.size && props.size < 140) return h(SVGAnim, props);
    if (!canGL()) return h(SVGAnim, props);
    return h(ThreeAnim, props);
  }
  BPV.ExerciseAnim = ExerciseAnim;
  BPV.ExerciseAnim2D = SVGAnim;
})();
