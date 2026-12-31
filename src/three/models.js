import * as THREE from 'three';
import { labelCanvas } from './label.js';
import { buildStudioEnvironment, condensationData, metalBrushMaps } from './canTextures.js';
import { FLAVOURS } from '../../shared.js';

const CAN_R = 0.94;
const LABEL_BOTTOM = -1.44;
const LABEL_TOP = 1.28;
const SHOULDER_TOP = 1.66;
const NECK_R = 0.785;

const textures = {};
export function labelTexture(id) {
  if (!textures[id]) {
    const t = new THREE.CanvasTexture(labelCanvas(FLAVOURS.find((f) => f.id === id)));
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; textures[id] = t;
  }
  return textures[id];
}

// A bottle is slimmer and longer around than the art, so pad the sides to avoid stretching it.
const bottles = {};
function bottleTexture(id) {
  if (!bottles[id]) {
    const art = labelTexture(id).image, c = document.createElement('canvas');
    c.width = 3150; c.height = 1024;
    const g = c.getContext('2d');
    g.drawImage(art, 0, 0, 8, 1024, 0, 0, 3150, 1024);
    g.drawImage(art, (3150 - art.width) / 2, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; bottles[id] = t;
  }
  return bottles[id];
}

const lathe = (pts, mat, segs = 96) =>
  new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs), mat);

const sleeve = (r, h, y, map, extra) => {
  // thetaStart = PI puts the middle of the label (u = 0.5) facing the camera.
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, h, 96, 1, true, Math.PI, Math.PI * 2),
    new THREE.MeshStandardMaterial({ map, roughness: 0.32, metalness: 0.25, ...extra }),
  );
  m.position.y = y; m.name = 'label'; return m;
};

function shoulderAt(t) {
  const s = t * t * (3 - 2 * t);
  const r = CAN_R - (CAN_R - NECK_R) * s;
  const y = LABEL_TOP + (SHOULDER_TOP - LABEL_TOP) * t;
  const drdt = -(CAN_R - NECK_R) * 6 * t * (1 - t);
  const dydt = SHOULDER_TOP - LABEL_TOP;
  const len = Math.hypot(dydt, -drdt);
  return { r, y, nr: dydt / len, ny: -drdt / len };
}

let metalMatCache = null;
function brushedAluminum() {
  if (metalMatCache) return metalMatCache;
  const { roughnessMap, bumpMap } = metalBrushMaps();
  metalMatCache = new THREE.MeshPhysicalMaterial({
    color: '#e0e4ea',
    metalness: 0.96,
    roughness: 0.68,
    roughnessMap,
    bumpMap,
    bumpScale: 0.0018,
    clearcoat: 0.18,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.4,
    side: THREE.DoubleSide,
  });
  return metalMatCache;
}

let tabGeoCache = null;
function pullTabGeometry() {
  if (tabGeoCache) return tabGeoCache;
  const outer = new THREE.Shape();
  // Pivot at (0, 0); +Y becomes +Z (finger ring lifts when rotation.x < 0)
  outer.moveTo(-0.095, -0.06);
  outer.bezierCurveTo(-0.095, -0.155, -0.055, -0.175, 0, -0.175);
  outer.bezierCurveTo(0.055, -0.175, 0.095, -0.155, 0.095, -0.06);
  outer.lineTo(0.122, 0.20);
  outer.bezierCurveTo(0.126, 0.305, 0.07, 0.345, 0, 0.345);
  outer.bezierCurveTo(-0.07, 0.345, -0.126, 0.305, -0.122, 0.20);
  outer.closePath();

  const fingerHole = new THREE.Path();
  fingerHole.absellipse(0, 0.205, 0.068, 0.082, 0, Math.PI * 2, true);
  outer.holes.push(fingerHole);

  const leverHole = new THREE.Path();
  leverHole.absellipse(0, -0.08, 0.042, 0.042, 0, Math.PI * 2, true);
  outer.holes.push(leverHole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 3,
    curveSegments: 24,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.012, 0);
  tabGeoCache = geo;
  return tabGeoCache;
}

let dropGeoCache = null, dropMatCache = null;
function makeDroplets() {
  const { beads } = condensationData();
  if (!dropGeoCache) dropGeoCache = new THREE.SphereGeometry(1, 14, 10);
  if (!dropMatCache) {
    dropMatCache = new THREE.MeshPhysicalMaterial({
      color: '#070910',
      metalness: 0.08,
      roughness: 0.015,
      clearcoat: 1,
      clearcoatRoughness: 0.015,
      ior: 1.333,
      reflectivity: 1,
      specularIntensity: 1,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      envMapIntensity: 2.8,
    });
  }
  const mesh = new THREE.InstancedMesh(dropGeoCache, dropMatCache, beads.length);
  const dummy = new THREE.Object3D();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const normal = new THREE.Vector3();

  beads.forEach((b, idx) => {
    const sx = Math.sin(b.theta), cz = Math.cos(b.theta);
    let r, y, nr, ny;
    if (b.zone === 'body') {
      r = CAN_R - 0.001;
      y = b.y;
      nr = 1; ny = 0;
    } else {
      const t = Math.min(0.95, Math.max(0.05, (b.y - LABEL_TOP) / (SHOULDER_TOP - LABEL_TOP)));
      const p = shoulderAt(t);
      r = p.r - 0.001;
      y = p.y;
      nr = p.nr;
      ny = p.ny;
    }
    normal.set(sx * nr, ny, cz * nr).normalize();
    dummy.position.set(sx * r, y, cz * r);
    dummy.quaternion.setFromUnitVectors(zAxis, normal);
    dummy.scale.set(b.size, b.size * b.stretch, b.size * 0.42);
    dummy.updateMatrix();
    mesh.setMatrixAt(idx, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

export function makeCan(id) {
  const g = new THREE.Group();
  const alu = brushedAluminum();
  const { normalMap, roughnessMap } = condensationData();

  // Printed metallic satin label sleeve with condensation normal + roughness maps
  const labelGeo = new THREE.CylinderGeometry(CAN_R + 0.0015, CAN_R + 0.0015, LABEL_TOP - LABEL_BOTTOM, 96, 1, true, Math.PI, Math.PI * 2);
  const labelMat = new THREE.MeshPhysicalMaterial({
    map: labelTexture(id),
    normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap,
    roughness: 0.72,
    metalness: 0.45,
    clearcoat: 0.92,
    clearcoatRoughness: 0.14,
    clearcoatNormalMap: normalMap,
    clearcoatNormalScale: new THREE.Vector2(0.65, 0.65),
    envMapIntensity: 1.35,
  });
  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.y = (LABEL_TOP + LABEL_BOTTOM) / 2;
  labelMesh.name = 'label';
  g.add(labelMesh);

  // Smooth bottom heel + standing chime + concave dome
  g.add(lathe([
    [0, -1.555], [0.24, -1.568], [0.44, -1.605], [0.59, -1.665], [0.675, -1.730],
    [0.710, -1.758], [0.735, -1.765], [0.760, -1.762], [0.795, -1.740],
    [0.842, -1.690], [0.888, -1.620], [0.920, -1.550], [0.936, -1.490], [CAN_R, LABEL_BOTTOM],
  ], alu));

  // Smooth top shoulder + double-seam rolled rim + countersunk lid
  const topPts = [];
  for (let i = 0; i <= 14; i++) {
    const p = shoulderAt(i / 14);
    topPts.push([p.r, p.y]);
  }
  topPts.push(
    [0.785, 1.700], [0.798, 1.735], [0.808, 1.756], [0.805, 1.772],
    [0.792, 1.780], [0.775, 1.776], [0.764, 1.760], [0.752, 1.710],
    [0.742, 1.674], [0.722, 1.668], [0.695, 1.676], [0.665, 1.686],
    [0.450, 1.685], [0, 1.684],
  );
  g.add(lathe(topPts, alu));

  // Scored opening tear-drop outline, dark cavity, and hinged aluminum flap
  const mouthShape = new THREE.Shape();
  mouthShape.moveTo(-0.085, 0);
  mouthShape.bezierCurveTo(-0.145, -0.06, -0.165, -0.20, -0.105, -0.265);
  mouthShape.bezierCurveTo(-0.055, -0.305, 0.055, -0.305, 0.105, -0.265);
  mouthShape.bezierCurveTo(0.165, -0.20, 0.145, -0.06, 0.085, 0);
  mouthShape.closePath();

  const mouthGeo = new THREE.ShapeGeometry(mouthShape, 24);
  mouthGeo.rotateX(Math.PI / 2);

  const score = new THREE.Mesh(
    new THREE.RingGeometry(0.132, 0.144, 32),
    new THREE.MeshStandardMaterial({ color: '#9ca4ae', metalness: 0.9, roughness: 0.35 }),
  );
  score.rotation.x = -Math.PI / 2;
  score.scale.set(1.06, 1.24, 1);
  score.position.set(0, 1.6865, -0.27);
  g.add(score);

  const mouth = new THREE.Mesh(
    mouthGeo,
    new THREE.MeshStandardMaterial({ color: '#09070e', roughness: 0.6, metalness: 0.15, side: THREE.DoubleSide }),
  );
  mouth.position.set(0, 1.686, -0.115);
  mouth.scale.setScalar(0.95);
  mouth.visible = false;
  mouth.name = 'mouth';
  g.add(mouth);

  const flap = new THREE.Group();
  const flapMesh = new THREE.Mesh(mouthGeo, alu);
  flap.add(flapMesh);
  flap.position.set(0, 1.6875, -0.115);
  flap.name = 'flap';
  g.add(flap);

  const spout = new THREE.Object3D();
  spout.position.set(0, 1.70, -0.26);
  spout.name = 'spout';
  g.add(spout);

  // Center rivet + realistic aluminum pull tab
  const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.022, 24), alu);
  rivet.position.y = 1.695;
  g.add(rivet);

  const tab = new THREE.Group();
  const tabMat = alu.clone();
  tabMat.color.set('#cfd5de');
  tabMat.roughness = 0.54;
  const tabMesh = new THREE.Mesh(pullTabGeometry(), tabMat);
  tab.add(tabMesh);
  tab.position.y = 1.693;
  tab.name = 'tab';
  g.add(tab);

  // 3D glossy condensation beads hugging body & shoulder
  g.add(makeDroplets());

  return g;
}

export function makeBottle(id) {
  const f = FLAVOURS.find((x) => x.id === id), g = new THREE.Group();
  const drink = new THREE.MeshPhysicalMaterial({ color: f.body, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.86, emissive: f.body, emissiveIntensity: 0.18 });
  g.add(lathe([[0, -1.9], [0.62, -1.88], [0.7, -1.75], [0.7, 0.45], [0.62, 0.8], [0.3, 1.25], [0.24, 1.45], [0.24, 1.95], [0, 1.96]], drink));
  g.add(sleeve(0.712, 1.45, -0.6, bottleTexture(id)));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.3, 0.24, 24), new THREE.MeshStandardMaterial({ color: f.accent, metalness: 0.7, roughness: 0.3 }));
  cap.position.y = 2.02; g.add(cap);
  return g;
}

export function makeRenderer(canvas, opts = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, ...opts });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
  const scene = new THREE.Scene();
  scene.environment = buildStudioEnvironment(r);
  scene.environmentIntensity = 1.12;

  const key = new THREE.DirectionalLight('#fff8ee', 1.45);
  key.position.set(3.2, 4.5, 5.2);
  scene.add(key);

  const rim = new THREE.DirectionalLight('#dce8ff', 1.1);
  rim.position.set(-4.5, 2.5, -3.5);
  scene.add(rim);

  const fill = new THREE.DirectionalLight('#f4efff', 0.42);
  fill.position.set(-3, -1, 4);
  scene.add(fill);

  return { r, scene };
}

// Product thumbnails: one hidden renderer draws each pack once, then we reuse the images.
let shot; const cache = {};
export function snapshot(flavour, format) {
  const key = flavour + format;
  if (cache[key]) return cache[key];
  if (!shot) {
    const canvas = document.createElement('canvas');
    shot = makeRenderer(canvas, { preserveDrawingBuffer: true });
    shot.r.setPixelRatio(1); shot.r.setSize(400, 560, false);
    shot.cam = new THREE.PerspectiveCamera(24, 400 / 560, 0.1, 50); shot.cam.position.set(0, 1.2, 11); shot.cam.lookAt(0, 0, 0);
  }
  const obj = (format === 'glass' ? makeBottle : makeCan)(flavour);
  obj.rotation.y = -0.18; if (format === 'glass') obj.scale.setScalar(0.95);
  shot.scene.add(obj); shot.r.render(shot.scene, shot.cam);
  cache[key] = shot.r.domElement.toDataURL('image/png');
  shot.scene.remove(obj);
  return cache[key];
}
