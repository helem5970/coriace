/* Personnage 3D réaliste : corps MakeHuman (CC0) avec squelette, posé à partir des
   points clés des animations. Cheveux, sourcils et baskets générés sur le maillage. */
(function () {
  let dataP = null;
  const dec = (b64, T) => { const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new T(u8.buffer); };
  function load() {
    if (!dataP) dataP = fetch("man.json").then(r => { if (!r.ok) throw new Error("man.json " + r.status); return r.json(); }).then(d => ({
      d, pos: dec(d.pos, Float32Array), si: dec(d.si, Uint8Array), sw: dec(d.sw, Float32Array), body: dec(d.body, Uint16Array), shorts: dec(d.shorts, Uint16Array),
      eyePos: dec(d.eyePos, Float32Array), eyeUV: dec(d.eyeUV, Float32Array), eyeIdx: dec(d.eyeIdx, Uint16Array)
    }));
    return dataP;
  }

  // Crée le personnage dans la scène ; renvoie { root, pose(targets), joints() }
  function create(THREE, D, opts) {
    const d = D.d, nV = D.pos.length / 3;
    const lin = c => new THREE.Color(c).convertSRGBToLinear();
    const skinMat = new THREE.MeshStandardMaterial({ color: lin(0xc08362), roughness: .5, metalness: 0, skinning: true, envMapIntensity: .55 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: lin(0x1d3a8a), roughness: .78, skinning: true, side: THREE.DoubleSide });
    const hairMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, skinning: true });
    const browMat = new THREE.MeshStandardMaterial({ color: lin(0x1a140f), roughness: .95, skinning: true });
    const shoeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, skinning: true });
    const eyeTex = new THREE.TextureLoader().load("brown_eye.png"); eyeTex.encoding = THREE.sRGBEncoding; 
    const eyeMat = new THREE.MeshStandardMaterial({ map: eyeTex, roughness: .25, skinning: true });

    // ----- géométrie du corps
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(D.pos, 3));
    const si16 = new Uint16Array(D.si.length); for (let i = 0; i < si16.length; i++) si16[i] = D.si[i];
    g.setAttribute("skinIndex", new THREE.BufferAttribute(si16, 4));
    g.setAttribute("skinWeight", new THREE.BufferAttribute(D.sw, 4));
    const idx = new Uint32Array(D.body.length + D.shorts.length); idx.set(D.body, 0); idx.set(D.shorts, D.body.length);
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.addGroup(0, D.body.length, 0); g.addGroup(D.body.length, D.shorts.length, 1);
    g.computeVertexNormals();
    // le short (couche « collant ») est gonflé un peu au-dessus de la peau
    { const pa = g.attributes.position.array, na = g.attributes.normal.array, seen = new Set(); for (let t = 0; t < D.shorts.length; t++) { const v = D.shorts[t]; if (seen.has(v)) continue; seen.add(v); for (let a = 0; a < 3; a++) pa[v * 3 + a] += na[v * 3 + a] * .045; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }
    const P = D.pos, Nn = g.attributes.normal.array;

    // ----- squelette
    const bones = d.bones.map(b => { const bo = new THREE.Bone(); bo.name = b.name; return bo; });
    d.bones.forEach((b, i) => {
      const par = b.parent >= 0 ? d.bones[b.parent] : null;
      bones[i].position.set(b.head[0] - (par ? par.head[0] : 0), b.head[1] - (par ? par.head[1] : 0), b.head[2] - (par ? par.head[2] : 0));
      if (par) bones[b.parent].add(bones[i]);
    });
    const B = {}; d.bones.forEach((b, i) => B[b.name] = i);
    const skeleton = new THREE.Skeleton(bones);
    const holder = new THREE.Group();
    const mesh = new THREE.SkinnedMesh(g, [skinMat, shortsMat]);
    mesh.add(bones[0]); mesh.castShadow = true; mesh.frustumCulled = false; mesh.receiveShadow = true;
    holder.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(skeleton);

    // ----- repères (position de repos)
    const head = n => d.bones[B[n]].head;
    let yH = -1e9; for (let i = 0; i < nV; i++) yH = Math.max(yH, P[i * 3 + 1]);
    const ep = D.eyePos; let ex = 0, ey = 0, ez = 0; const ne = ep.length / 3; for (let i = 0; i < ne; i++) { ex += ep[i * 3]; ey += ep[i * 3 + 1]; ez += Math.max(ez, 0) * 0 + ep[i * 3 + 2]; } ey /= ne; ez /= ne;
    let ezMax = -1e9; for (let i = 0; i < ne; i++) ezMax = Math.max(ezMax, ep[i * 3 + 2]);
    const neckY = head("neck03")[1], headC = head("head");
    const ankleY = head("foot.L")[1];
    const bodyIdx = D.body;

    // Coque décalée le long des normales (cheveux, sourcils, chaussures)
    function shell(pick, off, mat, colorFn) {
      const map = new Map(), pos = [], si = [], sw = [], col = [], ind = [];
      const get = i => { if (map.has(i)) return map.get(i); const k = pos.length / 3; map.set(i, k); const o = typeof off === "function" ? off(i) : off; pos.push(P[i * 3] + Nn[i * 3] * o, P[i * 3 + 1] + Nn[i * 3 + 1] * o, P[i * 3 + 2] + Nn[i * 3 + 2] * o); for (let j = 0; j < 4; j++) { si.push(si16[i * 4 + j]); sw.push(D.sw[i * 4 + j]); } if (colorFn) col.push(...colorFn(i)); return k; };
      for (let t = 0; t < bodyIdx.length; t += 3) { const a = bodyIdx[t], b = bodyIdx[t + 1], c = bodyIdx[t + 2]; if (pick(a) && pick(b) && pick(c)) ind.push(get(a), get(b), get(c)); }
      const sg = new THREE.BufferGeometry();
      sg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      sg.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
      sg.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
      if (colorFn) sg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      sg.setIndex(ind); sg.computeVertexNormals();
      const m = new THREE.SkinnedMesh(sg, mat); m.castShadow = true; m.frustumCulled = false; m.bind(skeleton, mesh.matrixWorld); holder.add(m); return m;
    }
    const span = yH - ey;
    // cheveux courts (bord dégradé)
    const hairF = i => {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (y < neckY) return 0;
      const front = z - headC[2], side = Math.abs(x - headC[0]);
      let m;
      if (front > span * .18) m = y - (ey + span * .64 - Math.max(0, side - span * .2) * .4);
      else if (side > span * .52 && front > -span * .2) m = y - (ey + span * .22);
      else m = y - (ey - span * .45 + Math.max(0, front + span * .2) * 1.6);
      return Math.max(0, Math.min(1, m / (span * .1) + .35));
    };
    const SK = [.77, .52, .4].map(c => Math.pow(c, 2.2)), HC = [.06, .045, .035].map(c => Math.pow(c, 2.2));
    shell(i => hairF(i) > 0, i => .055 * hairF(i) + .004, hairMat, i => { const f = hairF(i), k = Math.min(1, f * 1.6); return [SK[0] + (HC[0] - SK[0]) * k, SK[1] + (HC[1] - SK[1]) * k, SK[2] + (HC[2] - SK[2]) * k]; });
    // sourcils
    const eyeXs = [];
    for (let i = 0; i < ne; i++) eyeXs.push(ep[i * 3]);
    const exL = Math.max(...eyeXs) * .5 + Math.min(...eyeXs.filter(v => v > 0)) * .5 || .35;
    shell(i => { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const dx = Math.abs(Math.abs(x) - Math.abs(exL)); return z > ezMax - .25 && y > ey + span * .1 && y < ey + span * .19 && dx < span * .2; }, .022, browMat);
    // baskets
    const yMin = d.ymin;
    shell(i => P[i * 3 + 1] < ankleY + .25, i => .07 + (P[i * 3 + 1] < yMin + .18 ? .03 : 0), shoeMat, i => { const y = P[i * 3 + 1]; return y < yMin + .2 ? [.82, .84, .87] : [.004, .005, .007]; });
    // yeux
    {
      const eg = new THREE.BufferGeometry(); eg.setAttribute("position", new THREE.BufferAttribute(D.eyePos, 3)); eg.setAttribute("uv", new THREE.BufferAttribute(D.eyeUV, 2));
      const n = D.eyePos.length / 3, esi = new Uint16Array(n * 4), esw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { esi[i * 4] = d.eyeBone; esw[i * 4] = 1; }
      eg.setAttribute("skinIndex", new THREE.BufferAttribute(esi, 4)); eg.setAttribute("skinWeight", new THREE.BufferAttribute(esw, 4));
      eg.setIndex(new THREE.BufferAttribute(new Uint32Array(D.eyeIdx), 1)); eg.computeVertexNormals();
      const em = new THREE.SkinnedMesh(eg, eyeMat); em.frustumCulled = false; em.bind(skeleton, mesh.matrixWorld); holder.add(em);
    }

    // ----- pose
    const restDir = {}; d.bones.forEach(b => { restDir[b.name] = new THREE.Vector3(b.tail[0] - b.head[0], b.tail[1] - b.head[1], b.tail[2] - b.head[2]).normalize(); });
    const legLen = head("upperleg01.L")[1] - head("foot.L")[1];
    const pelvisRest = new THREE.Vector3().addVectors(new THREE.Vector3(...head("upperleg01.L")), new THREE.Vector3(...head("upperleg01.R"))).multiplyScalar(.5);
    const tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion(), tmpV = new THREE.Vector3();
    const AIM = [["spine05", "N"], ["spine04", "N"], ["spine03", "N"], ["spine02", "N"], ["spine01", "N"], ["neck01", "H"], ["neck02", "H"], ["neck03", "H"], ["head", "H"]];
    ["L", "R"].forEach(s => AIM.push([`upperarm01.${s}`, "E" + s], [`upperarm02.${s}`, "E" + s], [`lowerarm01.${s}`, "W" + s], [`lowerarm02.${s}`, "W" + s], [`wrist.${s}`, "X" + s], [`upperleg01.${s}`, "K" + s], [`upperleg02.${s}`, "K" + s], [`lowerleg01.${s}`, "A" + s], [`lowerleg02.${s}`, "A" + s], [`foot.${s}`, "T" + s]));
    const aimMap = {}; AIM.forEach(([b, t]) => aimMap[b] = t);
    const hv = (n) => new THREE.Vector3(...head(n)), tv = n => new THREE.Vector3(...d.bones[B[n]].tail);
    const curlAxis = {}, thumbAxis = {};
    ["L", "R"].forEach(sd => {
      const fd = tv(`finger3-1.${sd}`).sub(hv(`finger3-1.${sd}`)).normalize();
      const across = hv(`finger5-1.${sd}`).sub(hv(`finger2-1.${sd}`)).normalize();
      const ax = new THREE.Vector3().crossVectors(across, fd).normalize(); if (sd === "R") ax.negate();
      curlAxis[sd] = ax.multiplyScalar(window.__CURLSIGN || 1);
      const td = tv(`finger1-2.${sd}`).sub(hv(`finger1-2.${sd}`)).normalize();
      thumbAxis[sd] = new THREE.Vector3().crossVectors(td, fd).normalize().multiplyScalar(sd === "R" ? -1 : 1).multiplyScalar(window.__THUMBSIGN || 1);
    });
    // T : { scaleLeg, P (bassin), yaw, N, H, EL, ER, WL, WR, KL, KR, AL, AR, TL, TR } (Vector3 monde)
    function pose(T) {
      const s = T.scale;
      mesh.scale.setScalar(s);
      const yawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), T.yaw);
      mesh.position.copy(T.P).sub(pelvisRest.clone().multiplyScalar(s).applyQuaternion(yawQ));
      mesh.quaternion.copy(yawQ);
      bones.forEach(b => b.quaternion.identity());
      mesh.updateMatrixWorld(true);
      const T2 = Object.assign({}, T); ["L", "R"].forEach(sd => { if (T["W" + sd] && T["E" + sd]) T2["X" + sd] = T["W" + sd].clone().add(T["W" + sd].clone().sub(T["E" + sd])); });
      for (let i = 0; i < bones.length; i++) {
        const name = d.bones[i].name, tgt = aimMap[name] && T2[aimMap[name]]; if (!tgt) continue;
        const bo = bones[i];
        bo.updateMatrixWorld(true);
        const hp = bo.getWorldPosition(new THREE.Vector3());
        const want = tgt.clone().sub(hp); if (want.lengthSq() < 1e-8) continue; want.normalize();
        const rd = restDir[name].clone().applyQuaternion(yawQ);
        const W = new THREE.Quaternion().setFromUnitVectors(rd, want).multiply(yawQ);
        const parentW = bo.parent.getWorldQuaternion(tmpQ2);
        bo.quaternion.copy(parentW.invert().multiply(W));
        bo.updateMatrixWorld(true);
      }
      // doigts : prise fermée (ou main relâchée)
      ["L", "R"].forEach(sd => {
        const g = T["grip" + sd] != null ? T["grip" + sd] : 1, ax = curlAxis[sd];
        for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) {
          const bi = B[`finger${f}-${j}.${sd}`]; if (bi == null) continue;
          const ang = g * (f === 1 ? [.15, .45, .5][j - 1] : [1.25, 1.45, .95][j - 1]);
          bones[bi].quaternion.setFromAxisAngle(f === 1 ? thumbAxis[sd] : ax, ang);
        }
      });
      holder.updateMatrixWorld(true);
    }
    const wp = n => bones[B[n]].getWorldPosition(new THREE.Vector3());
    function joints() { return { WL: wp("wrist.L"), WR: wp("wrist.R"), EL: wp("lowerarm01.L"), ER: wp("lowerarm01.R"), N: wp("neck01"), P: wp("upperleg01.L").add(wp("upperleg01.R")).multiplyScalar(.5), KL: wp("lowerleg01.L"), KR: wp("lowerleg01.R"), AL: wp("foot.L"), AR: wp("foot.R"), HD: wp("head") }; }
    function dispose() { holder.traverse(o => { if (o.geometry) o.geometry.dispose(); }); [skinMat, shortsMat, hairMat, browMat, shoeMat, eyeMat].forEach(m => m.dispose()); eyeTex.dispose(); }
    return { root: holder, pose, joints, legLen, dispose };
  }
  window.BPMan = { load, create };
})();
