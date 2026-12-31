import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let metalCache = null;
/** Fine circumferential brushed-aluminum roughness + bump texture. */
export function metalBrushMaps() {
  if (metalCache) return metalCache;
  const w = 512, h = 512;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h);
  const d = img.data;
  const rnd = mulberry32(4109);

  // Anisotropic-looking horizontal micro-streaks wrapped seamlessly across x.
  for (let y = 0; y < h; y++) {
    const rowBase = 48 + (rnd() - 0.5) * 26;
    const freq = 1 + Math.floor(rnd() * 3);
    const phase = rnd() * Math.PI * 2;
    for (let x = 0; x < w; x++) {
      const wave = Math.sin((x / w) * Math.PI * 2 * freq + phase) * 8;
      const grain = (rnd() - 0.5) * 10;
      const v = Math.max(18, Math.min(95, Math.round(rowBase + wave + grain)));
      const idx = (y * w + x) * 4;
      d[idx] = v;
      d[idx + 1] = v;
      d[idx + 2] = v;
      d[idx + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.anisotropy = 8;
  metalCache = { roughnessMap: tex, bumpMap: tex };
  return metalCache;
}

let condCache = null;
/**
 * Procedural chilled condensation maps (normal + roughness) plus 3D bead placements
 * for both the cylindrical body and the curved aluminum shoulder.
 */
export function condensationData() {
  if (condCache) return condCache;

  const w = 1024, h = 512;
  const nc = document.createElement('canvas'); nc.width = w; nc.height = h;
  const ng = nc.getContext('2d');
  const nImg = ng.createImageData(w, h);
  const nd = nImg.data;

  const rc = document.createElement('canvas'); rc.width = w; rc.height = h;
  const rg = rc.getContext('2d');
  const rImg = rg.createImageData(w, h);
  const rd = rImg.data;

  const rnd = mulberry32(202603);

  // Base chilled satin aluminum-ink surface + subtle horizontal brush grain
  for (let y = 0; y < h; y++) {
    const row = (rnd() - 0.5) * 10;
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const fine = (rnd() - 0.5) * 6;
      const rough = Math.max(46, Math.min(92, Math.round(70 + row + fine)));
      nd[idx] = 128;
      nd[idx + 1] = 128;
      nd[idx + 2] = 255;
      nd[idx + 3] = 255;
      rd[idx] = rough;
      rd[idx + 1] = rough;
      rd[idx + 2] = rough;
      rd[idx + 3] = 255;
    }
  }

  // Soft misty chill patches in roughness map
  for (let i = 0; i < 60; i++) {
    const cx = rnd() * w, cy = rnd() * h;
    const rx = 25 + rnd() * 55, ry = 18 + rnd() * 45;
    const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(w - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(h - 1, Math.ceil(cy + ry));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        const d2 = dx * dx + dy * dy;
        if (d2 >= 1) continue;
        const falloff = (1 - d2) * (1 - d2);
        const idx = (y * w + x) * 4;
        const val = Math.round(rd[idx] * (1 - 0.35 * falloff));
        rd[idx] = rd[idx + 1] = rd[idx + 2] = val;
      }
    }
  }

  const stampDrop = (cx, cy, rx, ry, strength = 1) => {
    const x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1);
    const y0 = Math.max(0, Math.floor(cy - ry - 1)), y1 = Math.min(h - 1, Math.ceil(cy + ry + 1));
    for (let y = y0; y <= y1; y++) {
      const dy = (y - cy) / ry;
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx;
        const r2 = dx * dx + dy * dy;
        if (r2 >= 1) continue;
        const wx = ((x % w) + w) % w;
        const idx = (y * w + wx) * 4;
        // Spherical / slightly flattened meniscus profile
        const dome = Math.sqrt(1 - r2);
        const nx = dx * strength;
        const ny = -dy * strength; // +G points up in UV space (flipY=true)
        const nz = Math.max(0.15, dome);
        const len = Math.hypot(nx, ny, nz);
        nd[idx] = Math.round(128 + (nx / len) * 127);
        nd[idx + 1] = Math.round(128 + (ny / len) * 127);
        nd[idx + 2] = Math.round(128 + (nz / len) * 127);
        // Glassy wet droplet roughness
        rd[idx] = rd[idx + 1] = rd[idx + 2] = 8;
      }
    }
  };

  // Gravity drip streak behind select larger droplets
  const stampStreak = (cx, cy, width, length) => {
    const y0 = Math.max(0, Math.floor(cy - length));
    const y1 = Math.min(h - 1, Math.ceil(cy));
    for (let y = y0; y <= y1; y++) {
      const t = (y - y0) / Math.max(1, y1 - y0); // 0 at top tail, 1 at drop
      const hw = width * (0.28 + 0.72 * t);
      const x0 = Math.floor(cx - hw), x1 = Math.ceil(cx + hw);
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / Math.max(0.5, hw);
        if (Math.abs(dx) >= 1) continue;
        const wx = ((x % w) + w) % w;
        const idx = (y * w + wx) * 4;
        const edge = Math.sqrt(1 - dx * dx);
        const nx = dx * 0.45 * t;
        const nz = Math.max(0.5, edge);
        const len = Math.hypot(nx, nz);
        nd[idx] = Math.round(128 + (nx / len) * 110);
        nd[idx + 1] = 128;
        nd[idx + 2] = Math.round(128 + (nz / len) * 110);
        rd[idx] = rd[idx + 1] = rd[idx + 2] = 14;
      }
    }
  };

  const isFrontTextZone = (x, y) => Math.abs(x - w * 0.5) < w * 0.14 && y > h * 0.14 && y < h * 0.88;

  // 1. Dense fine chilled micro-mist
  for (let i = 0; i < 1700; i++) {
    const x = rnd() * w;
    const y = 10 + rnd() * (h - 20);
    const inCenter = isFrontTextZone(x, y);
    if (inCenter && rnd() < 0.55) continue;
    const r = (inCenter ? 0.9 : 1.1) + rnd() * (inCenter ? 1.4 : 2.3);
    stampDrop(x, y, r, r * (0.95 + rnd() * 0.25), 0.72);
  }

  // 2. Medium beads (clustered denser along flanks & sides like studio chilled cans)
  for (let i = 0; i < 280; i++) {
    const x = rnd() * w;
    const y = 16 + rnd() * (h - 32);
    if (isFrontTextZone(x, y) && rnd() < 0.82) continue;
    const r = 2.8 + rnd() * 4.2;
    stampDrop(x, y, r, r * (1.05 + rnd() * 0.35), 0.95);
  }

  // 3. Occasional teardrop drips (kept out of primary front text)
  for (let i = 0; i < 28; i++) {
    const x = rnd() * w;
    const y = 60 + rnd() * (h - 90);
    if (isFrontTextZone(x, y)) continue;
    const r = 5.0 + rnd() * 3.8;
    stampStreak(x, y, r * 0.5, 20 + rnd() * 44);
    stampDrop(x, y, r, r * 1.32, 0.98);
  }

  ng.putImageData(nImg, 0, 0);
  rg.putImageData(rImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 8;

  // 3D physical droplet positions (body + shoulder) biased toward sides/edges for clean typography + crisp silhouette beads
  const beads = [];
  for (let i = 0; i < 145; i++) {
    const theta = rnd() * Math.PI * 2;
    const y = -1.32 + rnd() * 2.58;
    // Keep front-center typography zone clean; cluster droplets along sides & back
    const frontness = Math.cos(theta); // 1 at front (+Z)
    if (frontness > 0.72 && Math.abs(y + 0.08) < 1.05 && rnd() < 0.85) continue;
    const size = 0.010 + Math.pow(rnd(), 2.2) * 0.025;
    const stretch = 1.05 + rnd() * 0.45;
    beads.push({ zone: 'body', theta, y, size, stretch });
  }
  for (let i = 0; i < 40; i++) {
    const theta = rnd() * Math.PI * 2;
    const y = 1.33 + rnd() * 0.25;
    const size = 0.010 + Math.pow(rnd(), 1.9) * 0.020;
    beads.push({ zone: 'shoulder', theta, y, size, stretch: 1.1 });
  }

  condCache = { normalMap, roughnessMap, beads };
  return condCache;
}

/**
 * Builds a studio softbox lighting environment for PMREMGenerator:
 * crisp vertical softbox strips + overhead diffuser + cool rim strips
 * for photorealistic aluminum & condensation reflections.
 */
export function buildStudioEnvironment(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#090710');

  const panel = (color, intensity, w, h, pos, lookAt = [0, 0, 0]) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
    return mesh;
  };

  // Primary vertical studio strip light (front-right, creates signature sleek highlight column)
  panel('#fffcf5', 5.2, 1.8, 12, [4.6, 0.8, 5.2]);
  // Secondary soft fill strip (front-left)
  panel('#f0ecff', 2.8, 2.8, 11, [-5.6, 0.4, 4.2]);
  // Crisp thin edge rim strips for condensation beads & can silhouette
  panel('#e8f1ff', 4.4, 1.0, 12, [-5.8, 1.0, -4.0]);
  panel('#fff3e4', 4.0, 1.0, 12, [5.8, 1.0, -4.0]);
  // Overhead softbox ring/card for the brushed silver shoulder & pull tab
  panel('#ffffff', 1.85, 7, 7, [0, 8.5, 1.2]);
  // Subtle lower bounce so bottom heel isn't pitch black
  panel('#d8d2e8', 1.2, 10, 10, [0, -7.5, 2.0]);

  const pm = new THREE.PMREMGenerator(renderer);
  pm.compileEquirectangularShader();
  const envTex = pm.fromScene(envScene, 0.035).texture;
  pm.dispose();

  envScene.traverse((obj) => {
    if (obj.isMesh) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
  });

  return envTex;
}
