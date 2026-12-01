/** Rickshaw Run — Three.js engine. Framework-free: the React shell creates
 *  it, feeds it input and listens for events.
 *
 *  Driving model: smoothed analog steering and throttle, speed-dependent
 *  steering authority, a touch of drift (velocity trails heading), and
 *  walls you slide along instead of sticking to. Chase camera with speed
 *  FOV and impact shake. Keyboard, gamepad and touch-stick input.
 *  Rendering scales itself: merged static geometry, bloom, shadows and
 *  resolution switch between quality levels based on measured frame time. */

import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  BLOCK,
  GRID,
  HALF,
  ROAD,
  STOPS,
  blockCenter,
  isLandmark,
  RIDER,
  roadAt,
  toBanglaDigits,
  stopZone,
  type Stop,
  type StopId,
} from "./world";
import {
  backPanelTexture,
  glowTexture,
  hoodTexture,
  riderPanelTexture,
  signTexture,
  windowsTexture,
} from "./textures";
import { sfx } from "./sound";

export type Quality = "auto" | "high" | "medium" | "low";
export type QualityLevel = Exclude<Quality, "auto">;
export type CameraMode = "chase" | "top";

export type GameEvents = {
  onArrive: (id: StopId) => void;
  onTick: (s: { kmh: number; dist: number | null; reverse: boolean }) => void;
  /** Esc / P / gamepad Start pressed while driving. */
  onPauseRequest?: () => void;
  /** Rendering quality changed (picked by the user or by auto-scaling). */
  onQuality?: (level: QualityLevel) => void;
  onCamera?: (mode: CameraMode) => void;
};

/** Analog touch input: steer -1 (right) ... 1 (left), throttle -1 ... 1. */
export type TouchInput = { steer: number; throttle: number };

export type GameApi = {
  setTarget: (id: StopId | null) => void;
  setPaused: (paused: boolean) => void;
  setTouch: (t: Partial<TouchInput>) => void;
  setQuality: (q: Quality) => void;
  setCamera: (m: CameraMode) => void;
  toggleCamera: () => CameraMode;
  ring: () => void;
  reset: () => void;
  dispose: () => void;
};

const PLAYER_R = 1.45;
const PLAYER_SCALE = 1.4;
const MAX_V = 14; // m/s, about 50 km/h
const MAX_REV = -4.5;
const ACCEL = 8.5;
const BRAKE = 20;
const FRICTION = 1.4; // constant rolling resistance
const ROLL = 0.25; // speed-proportional drag
const TURN = 1.75; // max yaw rate, rad/s
const ARRIVE_R = 4.5;
const BG = 0x0a0b14;
const FOG = 0x1a1530;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

type Vehicle = {
  mesh: THREE.Group;
  axis: "x" | "z";
  line: number; // fixed coordinate (road centre + lane offset)
  dir: 1 | -1;
  s: number; // position along axis
  v: number;
  cruise: number;
  half: number; // half length
  honkCd: number;
};

/* ------------------------------------------------------------------ */
/* Builders                                                            */
/* ------------------------------------------------------------------ */

const lam = (color: THREE.ColorRepresentation, extra: THREE.MeshLambertMaterialParameters = {}) =>
  new THREE.MeshLambertMaterial({ color, ...extra });
const basic = (color: THREE.ColorRepresentation, extra: THREE.MeshBasicMaterialParameters = {}) =>
  new THREE.MeshBasicMaterial({ color, ...extra });

function box(w: number, h: number, d: number, mat: THREE.Material) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
}

/** Box with UVs scaled to metres so a repeating facade tiles evenly. */
function facadeBox(w: number, h: number, d: number, mat: THREE.Material, tile = 6) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // Box faces: +x, -x, +y, -y, +z, -z — 4 verts each.
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const [fu, fv] = dims[f];
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * fu) / tile, (uv.getY(i) * fv) / tile);
    }
  }
  return new THREE.Mesh(g, mat);
}

/** Box stretched between two points: used for every frame tube. */
function tube(a: THREE.Vector3, b: THREE.Vector3, t: number, mat: THREE.Material) {
  const m = box(t, t, a.distanceTo(b), mat);
  m.position.copy(a).lerp(b, 0.5);
  m.lookAt(b);
  return m;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A Dhaka cycle-rickshaw, built from primitives. Faces +z.
 *  Layout (metres, before PLAYER_SCALE): front wheel at z 1.6, rider's
 *  saddle at z 0.75, passenger seat at z -0.45 under a folding hood,
 *  painted back board between the rear wheels. */
function buildRickshaw(hood: THREE.Texture, back: THREE.Texture, simple = false) {
  const g = new THREE.Group();
  const frame = lam(simple ? 0x2e86de : 0x1b998b);
  const chrome = lam(0xd5dae2);
  const dark = lam(0x1d1f27);
  const tyre = lam(0x111111);
  const red = lam(0xb3202f);
  const wood = lam(0x5a3d2b);

  /* wheels: tyre, chrome rim, hub, spokes */
  const wheel = (r: number) => {
    const w = new THREE.Group();
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 8, 22), tyre);
    t.rotation.y = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r - 0.07, 0.018, 6, 22), chrome);
    rim.rotation.y = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), chrome);
    hub.rotation.z = Math.PI / 2;
    w.add(t, rim, hub);
    const spokes = simple ? 3 : 8;
    for (let i = 0; i < spokes; i++) {
      const sp = box(0.012, (r - 0.07) * 2, 0.012, chrome);
      sp.rotation.x = (i / spokes) * Math.PI;
      w.add(sp);
    }
    return w;
  };
  const front = wheel(0.42);
  front.position.set(0, 0.42, 1.6);
  const rl = wheel(0.45);
  rl.position.set(-0.64, 0.45, -0.45);
  const rr = wheel(0.45);
  rr.position.set(0.64, 0.45, -0.45);
  g.add(front, rl, rr);

  /* frame */
  g.add(
    box(1.4, 0.06, 0.06, dark).translateY(0.45).translateZ(-0.45), // rear axle
    tube(V(-0.46, 0.6, -0.75), V(-0.46, 0.6, 0.25), 0.06, frame), // side rails
    tube(V(0.46, 0.6, -0.75), V(0.46, 0.6, 0.25), 0.06, frame),
    tube(V(-0.46, 0.6, 0.25), V(0, 0.62, 0.55), 0.06, frame),
    tube(V(0.46, 0.6, 0.25), V(0, 0.62, 0.55), 0.06, frame),
    tube(V(0, 0.62, 0.55), V(0, 1.18, 1.48), 0.07, frame), // down tube to the head
    tube(V(0, 0.62, 0.55), V(0, 1.28, 0.74), 0.06, frame), // seat post
    tube(V(0, 1.24, 0.76), V(0, 1.18, 1.46), 0.05, frame), // top tube
    tube(V(0, 0.42, 1.6), V(0, 1.28, 1.5), 0.05, chrome), // fork
    tube(V(-0.36, 1.34, 1.42), V(0.36, 1.34, 1.42), 0.04, chrome) // handlebar
  );
  for (const sx of [-1, 1]) {
    const grip = box(0.12, 0.05, 0.05, dark);
    grip.position.set(sx * 0.4, 1.34, 1.42);
    g.add(grip);
  }
  // front mudguard + headlamp
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 12, 1, true, -0.4, 1.6), frame);
  guard.rotation.z = Math.PI / 2;
  guard.position.set(0, 0.42, 1.6);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.1, 10), chrome);
  lamp.rotation.x = Math.PI / 2;
  lamp.position.set(0, 1.12, 1.6);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.065, 12), basic(0xfff3c4));
  lens.position.set(0, 1.12, 1.66);
  g.add(guard, lamp, lens);
  // crank + chain guard to the rear axle
  const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 12), chrome);
  crank.rotation.z = Math.PI / 2;
  crank.position.set(0.06, 0.62, 0.55);
  g.add(crank, tube(V(0.1, 0.6, 0.55), V(0.1, 0.47, -0.45), 0.05, dark));

  /* passenger cabin */
  const board = box(1.12, 0.05, 0.6, wood);
  board.position.set(0, 0.64, 0.05);
  const cushion = box(1.08, 0.2, 0.52, red);
  cushion.position.set(0, 0.97, -0.45);
  const piping = box(1.1, 0.03, 0.54, lam(0xfffaf0));
  piping.position.set(0, 1.08, -0.45);
  const backrest = box(1.08, 0.5, 0.1, red);
  backrest.position.set(0, 1.3, -0.7);
  const base = box(1.08, 0.3, 0.5, frame);
  base.position.set(0, 0.74, -0.45);
  g.add(board, cushion, piping, backrest, base);
  for (const sx of [-1, 1]) {
    g.add(
      tube(V(sx * 0.56, 1.12, -0.15), V(sx * 0.56, 1.12, -0.7), 0.03, chrome), // armrest
      tube(V(sx * 0.56, 0.88, -0.15), V(sx * 0.56, 1.12, -0.15), 0.03, chrome)
    );
  }

  /* painted back board between the rear wheels, in a tin frame */
  const tin = box(1.1, 0.7, 0.03, chrome);
  tin.position.set(0, 0.66, -0.76);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.64), new THREE.MeshLambertMaterial({ map: back, emissive: 0x1a1410 }));
  panel.position.set(0, 0.66, -0.78);
  panel.rotation.y = Math.PI;
  g.add(tin, panel);

  /* folding hood: an arc over the seat, axis across the rickshaw, open at
   * the front. Ribs at both sides and the middle, tassels on the front edge. */
  const HOOD_R = 0.82;
  const T0 = 1.0; // front edge angle (from straight ahead)
  const hoodGeo = new THREE.CylinderGeometry(HOOD_R, HOOD_R, 1.16, 20, 1, true, T0, Math.PI - T0 + 0.15);
  const hoodMesh = new THREE.Mesh(hoodGeo, new THREE.MeshLambertMaterial({ map: hood, side: THREE.DoubleSide }));
  hoodMesh.rotation.z = Math.PI / 2;
  hoodMesh.position.set(0, 1.2, -0.48);
  g.add(hoodMesh);
  if (!simple) {
    for (const x of [-0.58, 0, 0.58]) {
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(HOOD_R + 0.01, HOOD_R + 0.01, 0.035, 20, 1, true, T0, Math.PI - T0 + 0.15), dark);
      rib.rotation.z = Math.PI / 2;
      rib.position.set(x, 1.2, -0.48);
      g.add(rib);
    }
    // tassels hanging from the front edge of the hood
    const edgeY = 1.2 + HOOD_R * Math.sin(T0);
    const edgeZ = -0.48 + HOOD_R * Math.cos(T0);
    const colors = [0xd7263d, 0xf4c430, 0x1b998b, 0x2e86de, 0xff4f9a];
    for (let i = 0; i < 9; i++) {
      const tas = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 6), lam(colors[i % colors.length]));
      tas.rotation.x = Math.PI;
      tas.position.set(-0.52 + i * 0.13, edgeY - 0.1, edgeZ);
      g.add(tas);
    }
    // hood support struts down to the armrests
    for (const sx of [-1, 1]) g.add(tube(V(sx * 0.58, 1.12, -0.2), V(sx * 0.58, edgeY, edgeZ), 0.025, dark));
  }

  /* rider */
  const skin = lam(0x8d5a3b);
  const shirt = lam(simple ? 0x4a6fa5 : 0xf2f2f2);
  const lungi = lam(simple ? 0x2e7d5b : 0x1f6f8b);
  const saddle = box(0.2, 0.06, 0.3, dark);
  saddle.position.set(0, 1.31, 0.74);
  const torso = box(0.38, 0.56, 0.24, shirt);
  torso.position.set(0, 1.62, 0.84);
  torso.rotation.x = 0.35;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), skin);
  head.position.set(0, 2.04, 1.0);
  const gamcha = box(0.32, 0.06, 0.3, red);
  gamcha.position.set(0, 2.16, 1.0);
  g.add(saddle, torso, head, gamcha);
  for (const sx of [-1, 1]) {
    g.add(tube(V(sx * 0.2, 1.82, 0.92), V(sx * 0.37, 1.36, 1.42), 0.07, skin)); // arms to the grips
  }
  const legs: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(0.11 * side, 1.33, 0.76);
    const leg = box(0.13, 0.66, 0.14, lungi);
    leg.position.y = -0.32;
    hip.add(leg);
    g.add(hip);
    legs.push(hip);
  }

  return { group: g, wheels: [front, rl, rr], legs };
}

function buildVehicle(kind: "cng" | "bus" | "car" | "rickshaw", hood: THREE.Texture, back: THREE.Texture) {
  const g = new THREE.Group();
  let half = 1.3;
  if (kind === "rickshaw") {
    const r = buildRickshaw(hood, back, true);
    g.add(r.group);
    half = 1.3;
  } else if (kind === "cng") {
    // Dhaka's green CNG auto-rickshaw: green body, black cage roof
    const body = box(1.4, 0.9, 2.4, lam(0x1e8f4e));
    body.position.y = 0.75;
    const roof = box(1.45, 0.08, 2.2, lam(0x111111));
    roof.position.y = 1.85;
    const cage = box(1.38, 0.9, 1.4, lam(0x16181f, { transparent: true, opacity: 0.85 }));
    cage.position.set(0, 1.4, -0.3);
    const nose = box(1.0, 0.7, 0.4, lam(0x1e8f4e));
    nose.position.set(0, 0.8, 1.35);
    const lamp = box(0.18, 0.12, 0.04, basic(0xfff3c4));
    lamp.position.set(0, 1.0, 1.56);
    g.add(body, roof, cage, nose, lamp);
    half = 1.5;
  } else if (kind === "bus") {
    const palettes = [0xc0392b, 0x2e86de, 0xf39c12, 0x8e44ad];
    const col = palettes[Math.floor(Math.random() * palettes.length)];
    const body = box(2.5, 2.6, 9, lam(col));
    body.position.y = 1.6;
    const stripe = box(2.52, 0.3, 9.02, lam(0xf4f4f4));
    stripe.position.y = 1.3;
    const glass = box(2.54, 0.7, 8.4, basic(0xffd89a));
    glass.position.y = 2.25;
    const front = box(2.2, 0.8, 0.05, basic(0x9fd8ff));
    front.position.set(0, 2.2, 4.52);
    g.add(body, stripe, glass, front);
    half = 4.6;
  } else {
    const col = Math.random() > 0.5 ? 0xf1c40f : 0xe8e8e8;
    const body = box(1.8, 0.8, 4, lam(col));
    body.position.y = 0.7;
    const cabin = box(1.6, 0.6, 2.2, lam(0x1a1d2a));
    cabin.position.set(0, 1.4, -0.2);
    const lamp = box(1.4, 0.1, 0.04, basic(0xfff3c4));
    lamp.position.set(0, 0.8, 2.02);
    g.add(body, cabin, lamp);
    half = 2.1;
  }
  return { group: g, half };
}

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */

export function createGame(
  container: HTMLElement,
  minimap: HTMLCanvasElement | null,
  events: GameEvents
): GameApi {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(BG);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.touchAction = "none";
  renderer.domElement.setAttribute("aria-label", "Rickshaw Run game view");
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(FOG, 60, 190);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 700);

  const hemi = new THREE.HemisphereLight(0x8a93ff, 0x1a1420, 1.2);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xbfd0ff, 0.85);
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.left = -38;
  moon.shadow.camera.right = 38;
  moon.shadow.camera.top = 38;
  moon.shadow.camera.bottom = -38;
  moon.shadow.camera.near = 10;
  moon.shadow.camera.far = 140;
  moon.shadow.bias = -0.0008;
  scene.add(moon, moon.target);

  // night sky: gradient dome with the city's glow on the horizon, plus stars
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { top: { value: new THREE.Color(0x04050c) }, horizon: { value: new THREE.Color(0x2b1d4d) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader:
      "uniform vec3 top; uniform vec3 horizon; varying vec3 vP; void main(){ float h = clamp(vP.y, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, top, pow(h, 0.55)), 1.0); }",
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 12), skyMat);
  scene.add(sky);
  const starPos = new Float32Array(700 * 3);
  for (let i = 0; i < 700; i++) {
    const a = Math.random() * Math.PI * 2;
    const y = 0.15 + Math.random() * 0.85;
    const r = Math.sqrt(1 - y * y);
    starPos.set([Math.cos(a) * r * 480, y * 480, Math.sin(a) * r * 480], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0.75, fog: false })
  );
  scene.add(stars);

  // post-processing: bloom makes the neon, lamps and headlight glow
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.75, 0.5, 0.74);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // textures
  const hoodTex = track(hoodTexture());
  const backTex = track(backPanelTexture());
  const glowTex = track(glowTexture());
  const facades = [1, 7, 13, 29].map((s) => track(windowsTexture(s)));

  /* ---------- ground, roads, markings ---------- */
  const size = HALF * 2 + 120;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), lam(0x121320));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const sidewalkMat = lam(0x232534);
  const curbMat = lam(0x3a3d4f);
  const inner = BLOCK - ROAD;
  // static geometry is merged into a few big meshes: far fewer draw calls
  const walkGeos: THREE.BufferGeometry[] = [];
  const curbGeos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      walkGeos.push(new THREE.BoxGeometry(inner, 0.25, inner).translate(blockCenter(i), 0.125, blockCenter(j)));
      curbGeos.push(new THREE.BoxGeometry(inner + 0.4, 0.2, inner + 0.4).translate(blockCenter(i), 0.1, blockCenter(j)));
    }
  }
  const walks = new THREE.Mesh(mergeGeometries(walkGeos), sidewalkMat);
  const curbs = new THREE.Mesh(mergeGeometries(curbGeos), curbMat);
  walks.receiveShadow = curbs.receiveShadow = true;
  scene.add(curbs, walks);
  [...walkGeos, ...curbGeos].forEach((g) => g.dispose());
  ground.receiveShadow = true;

  // dashed centre lines (instanced)
  const dashGeo = new THREE.PlaneGeometry(0.25, 2.2);
  dashGeo.rotateX(-Math.PI / 2);
  const dashes: THREE.Matrix4[] = [];
  const m4 = new THREE.Matrix4();
  for (let k = 0; k <= GRID; k++) {
    for (let t = -HALF; t <= HALF; t += 5) {
      // skip intersections
      const local = ((t + HALF) % BLOCK + BLOCK) % BLOCK;
      if (local < ROAD / 2 + 1 || local > BLOCK - ROAD / 2 - 1) continue;
      dashes.push(m4.clone().makeTranslation(roadAt(k), 0.02, t));
      const r = new THREE.Matrix4().makeRotationY(Math.PI / 2);
      dashes.push(new THREE.Matrix4().makeTranslation(t, 0.02, roadAt(k)).multiply(r));
    }
  }
  const dashMesh = new THREE.InstancedMesh(dashGeo, basic(0xe9eaf2, { transparent: true, opacity: 0.28 }), dashes.length);
  dashes.forEach((m, i) => dashMesh.setMatrixAt(i, m));
  scene.add(dashMesh);

  /* ---------- street lights (instanced poles + glow pools) ---------- */
  const lampSpots: [number, number][] = [];
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const cx = blockCenter(i);
      const cz = blockCenter(j);
      const o = inner / 2 - 0.6;
      lampSpots.push([cx - o, cz - o], [cx + o, cz + o]);
    }
  }
  const poleMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.1, 5, 6), lam(0x3a3d4f), lampSpots.length);
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), basic(0xffd59a), lampSpots.length);
  const poolMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xffb860,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const poolGeo = new THREE.PlaneGeometry(14, 14);
  poolGeo.rotateX(-Math.PI / 2);
  const poolMesh = new THREE.InstancedMesh(poolGeo, poolMat, lampSpots.length);
  lampSpots.forEach(([x, z], i) => {
    poleMesh.setMatrixAt(i, m4.makeTranslation(x, 2.5, z));
    bulbMesh.setMatrixAt(i, m4.makeTranslation(x, 5.05, z));
    poolMesh.setMatrixAt(i, m4.makeTranslation(x, 0.3, z));
  });
  scene.add(poleMesh, bulbMesh, poolMesh);

  /* ---------- buildings ---------- */
  let seed = 42;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const facadeMats = facades.map((t) => lam(0xffffff, { map: t }));
  const roofMat = lam(0x1b1d29);
  const shopSigns = ["BIRYANI", "MOBILE SERVIS", "TAILOR", "PHARMACY", "ঢাকা", "CYBER CAFE", "MISHTI", "SHOES", "চা", "PRINT"];
  const signColors = ["#ff5d73", "#22d3ee", "#ffd166", "#4cc38a", "#ff9f43", "#a78bfa"];

  const addSign = (text: string, color: string, w: number, x: number, y: number, z: number, rotY: number) => {
    const tex = track(signTexture(text, color, w > 6 ? 768 : 512));
    const mat = track(new THREE.MeshBasicMaterial({ map: tex }));
    const geo = track(new THREE.PlaneGeometry(w, w / (w > 6 ? 6 : 4)));
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    scene.add(m);
    return m;
  };

  const facadeGeos: THREE.BufferGeometry[][] = facadeMats.map(() => []);
  const roofGeos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      if (isLandmark(i, j)) continue;
      const cx = blockCenter(i);
      const cz = blockCenter(j);
      const cell = (inner - 2) / 2;
      for (let a = 0; a < 2; a++) {
        for (let b = 0; b < 2; b++) {
          const w = cell - 1 - rand() * 3;
          const d = cell - 1 - rand() * 3;
          const h = 6 + rand() * rand() * 30;
          const x = cx + (a - 0.5) * cell;
          const z = cz + (b - 0.5) * cell;
          const mi = Math.floor(rand() * facadeMats.length);
          facadeGeos[mi].push(facadeBox(w, h, d, facadeMats[mi]).geometry.translate(x, h / 2 + 0.25, z));
          roofGeos.push(new THREE.BoxGeometry(w + 0.3, 0.3, d + 0.3).translate(x, h + 0.4, z));
          // occasional shop sign facing the nearest road
          if (rand() > 0.55) {
            const text = shopSigns[Math.floor(rand() * shopSigns.length)];
            const col = signColors[Math.floor(rand() * signColors.length)];
            const faceX = a === 0 ? -1 : 1;
            if (rand() > 0.5) {
              addSign(text, col, Math.min(w - 0.5, 5), x, 3.2, z + (b === 0 ? -1 : 1) * (d / 2 + 0.05), b === 0 ? Math.PI : 0);
            } else {
              addSign(text, col, Math.min(d - 0.5, 5), x + faceX * (w / 2 + 0.05), 3.2, z, faceX * Math.PI / 2);
            }
          }
        }
      }
    }
  }

  facadeGeos.forEach((gs, i) => {
    if (!gs.length) return;
    const m = new THREE.Mesh(mergeGeometries(gs), facadeMats[i]);
    m.receiveShadow = true;
    scene.add(m);
    gs.forEach((g) => g.dispose());
  });
  scene.add(new THREE.Mesh(mergeGeometries(roofGeos), roofMat));
  roofGeos.forEach((g) => g.dispose());

  /* ---------- landmarks + drop zones ---------- */
  const zoneMeshes = new Map<StopId, THREE.Mesh>();
  const ringGeo = track(new THREE.RingGeometry(ARRIVE_R - 0.6, ARRIVE_R, 40));
  ringGeo.rotateX(-Math.PI / 2);

  const faceRot: Record<Stop["side"], number> = { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 };
  const faceDir: Record<Stop["side"], [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

  for (const stop of STOPS) {
    const cx = blockCenter(stop.block[0]);
    const cz = blockCenter(stop.block[1]);
    const [fx, fz] = faceDir[stop.side];
    const color = new THREE.Color(stop.color);
    const body = lam(color.clone().multiplyScalar(0.25).add(new THREE.Color(0x1a1d2a)));
    const mat = facadeMats[0];

    const add = (m: THREE.Object3D) => (scene.add(m), m);
    /** Place something in the block's facing frame: `along` is the distance
     *  from block centre towards the road, `across` is sideways. */
    const at = (m: THREE.Object3D, along: number, across: number, y: number) => {
      m.position.set(cx + fx * along + (fz ? across : 0), y, cz + fz * along + (fx ? across : 0));
      m.rotation.y = faceRot[stop.side];
      return add(m);
    };
    /** Box whose front face sits `front` metres from block centre. */
    const front = (width: number, height: number, depth: number, frontAt: number, m: THREE.Material, y0 = 0.25, facade = true) => {
      const g = facade ? facadeBox(width, height, depth, m) : box(width, height, depth, m);
      return at(g, frontAt - depth / 2, 0, y0 + height / 2);
    };
    const sign = (text: string, w: number, frontAt: number, y: number) =>
      at(addSign(text, stop.color, w, 0, 0, 0, 0), frontAt + 0.06, 0, y);

    if (stop.id === "uap") {
      front(22, 12, 16, 6, mat);
      const portico = box(11, 0.8, 5, body);
      at(portico, 8.5, 0, 6);
      for (const o of [-4.5, -1.5, 1.5, 4.5]) at(box(0.6, 5.6, 0.6, lam(0xdedede)), 10.5, o, 3.05);
      sign("UAP · UNIVERSITY OF ASIA PACIFIC", 16, 6, 9.8);
    } else if (stop.id === "lab") {
      front(18, 10, 18, 9, mat);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xcfd6e6));
      dome.position.set(cx, 10.25, cz);
      add(dome);
      const mast = box(0.3, 6, 0.3, lam(0x9aa3b5));
      mast.position.set(cx, 17, cz);
      add(mast);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), basic(stop.color));
      tip.position.set(cx, 20.2, cz);
      add(tip);
      sign("RESEARCH LAB", 12, 9, 7.5);
    } else if (stop.id === "eutropia") {
      front(14, 34, 14, 7, lam(0x1c3b4a, { emissive: 0x0b2a2a }));
      for (let y = 3; y < 34; y += 3) {
        const band = box(14.1, 0.25, 14.1, basic(0x4cc38a, { transparent: true, opacity: 0.35 }));
        band.position.set(cx, y, cz);
        add(band);
      }
      sign("EUTROPIA", 12, 7, 30);
      sign("EUTROPIA", 8, 7, 4);
    } else if (stop.id === "bazaar") {
      const awnings = [0xd7263d, 0xf4d35e, 0x1b998b, 0x2e86de, 0xff7ab6, 0xff9f43];
      let n = 0;
      for (const along of [4, -5]) {
        for (const across of [-8, 0, 8]) {
          at(box(6, 2.4, 4, lam(0x3a2a1e)), along, across, 1.45);
          const awn = box(6.6, 0.25, 4.8, lam(awnings[n++ % awnings.length]));
          at(awn, along + 0.6, across, 2.9);
        }
      }
      // gate with the sign on top
      for (const o of [-7, 7]) at(box(0.4, 5.5, 0.4, lam(0x9aa3b5)), 11, o, 3);
      sign("PROJECT BAZAAR", 14, 11, 5.8);
    } else if (stop.id === "tong") {
      front(5, 3, 4, 10, lam(0x5a3d2b), 0.25, false);
      at(box(6, 0.2, 5.4, lam(0x8a8f9a)), 8.4, 0, 3.4);
      at(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.7, 10), lam(0xc9ced6)), 10.6, 1.4, 1.0);
      at(box(4, 0.5, 0.8, lam(0x3a2a1e)), 12, 0, 0.5);
      front(14, 14, 14, 3, facadeMats[2]);
      sign("চা · CHA", 5, 10, 4.4);
    } else {
      // GPO — long, low civic building with a clock
      front(24, 11, 16, 8, mat);
      at(new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), basic(0xf7f3e3)), 8.06, 0, 9);
      sign("DHAKA GPO", 12, 8, 6.2);
    }

    // drop zone ring
    const z = stopZone(stop);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: stop.color, transparent: true, opacity: 0.25, depthWrite: false })
    );
    ring.position.set(z.x, 0.05, z.z);
    scene.add(ring);
    zoneMeshes.set(stop.id, ring);
  }

  // target beacon — a tall soft light column
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 2.2, 60, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  beacon.visible = false;
  scene.add(beacon);

  /* ---------- player ---------- */
  const riderTex = track(riderPanelTexture(RIDER.name, RIDER.phone ? toBanglaDigits(RIDER.phone) : "ঢাকা মেট্রো · রিক্সা"));
  const player = buildRickshaw(hoodTex, riderTex);
  player.group.scale.setScalar(PLAYER_SCALE);
  player.group.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  scene.add(player.group);

  // real headlight: a spotlight that lights the road and the traffic ahead
  const headlight = new THREE.SpotLight(0xfff1c9, 90, 38, 0.6, 0.55, 1.4);
  headlight.position.set(0, 1.2, 1.7);
  headlight.target.position.set(0, 0, 14);
  player.group.add(headlight, headlight.target);

  // dust kicked up behind the wheels at speed (additive, fades by colour)
  const DUST = 70;
  const dustPos = new Float32Array(DUST * 3);
  const dustCol = new Float32Array(DUST * 3);
  const dustLife = new Float32Array(DUST);
  const dustVel = new Float32Array(DUST * 3);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute("color", new THREE.BufferAttribute(dustCol, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ size: 0.9, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  dust.frustumCulled = false;
  scene.add(dust);
  let dustNext = 0;
  const headPool = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 9),
    new THREE.MeshBasicMaterial({ map: glowTex, color: 0xfff1c9, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  headPool.rotation.x = -Math.PI / 2;
  headPool.position.set(0, 0.06, 5.5);
  player.group.add(headPool);

  // direction arrow (chevron) floating above the rickshaw
  const chevShape = new THREE.Shape();
  chevShape.moveTo(0, 1.2);
  chevShape.lineTo(0.9, -0.4);
  chevShape.lineTo(0, 0.1);
  chevShape.lineTo(-0.9, -0.4);
  chevShape.closePath();
  const chevGeo = new THREE.ShapeGeometry(chevShape);
  chevGeo.rotateX(Math.PI / 2); // tip points +z, like the rickshaw
  const arrow = new THREE.Mesh(chevGeo, basic(0xffffff, { transparent: true, opacity: 0.85, depthTest: false, side: THREE.DoubleSide }));
  arrow.renderOrder = 10;
  arrow.scale.setScalar(1.5);
  scene.add(arrow);

  const START = { x: roadAt(3), z: roadAt(3) + 6, heading: Math.PI };
  const state = {
    x: START.x,
    z: START.z,
    heading: START.heading,
    velHeading: START.heading, // direction of travel; trails heading for a little drift
    v: 0,
    steer: 0, // smoothed steering, -1..1
    yaw: 0, // smoothed yaw rate
    lean: 0,
    pedal: 0,
    target: null as StopId | null,
    arrived: false,
    paused: false,
  };
  let shake = 0;
  let bumpCd = 0;

  /* ---------- traffic ---------- */
  const vehicles: Vehicle[] = [];
  const kinds: ("cng" | "bus" | "car" | "rickshaw")[] = ["cng", "cng", "cng", "bus", "car", "rickshaw", "rickshaw", "cng", "car", "bus", "cng", "rickshaw"];
  let vk = 0;
  for (let k = 0; k <= GRID; k++) {
    for (const axis of ["x", "z"] as const) {
      if ((k + (axis === "x" ? 0 : 1)) % 2 === 1 && k !== 0 && k !== GRID) continue; // thin out
      for (const dir of [1, -1] as const) {
        const kind = kinds[vk++ % kinds.length];
        const v = buildVehicle(kind, hoodTex, backTex);
        // drive on the left, as in Bangladesh
        const lane = dir === 1 ? 3 : -3;
        const veh: Vehicle = {
          mesh: v.group,
          axis,
          line: roadAt(k) + (axis === "z" ? lane : -lane),
          dir,
          s: -HALF + rand() * HALF * 2,
          v: 0,
          cruise: kind === "bus" ? 7 : kind === "rickshaw" ? 4.5 : 8 + rand() * 3,
          half: v.half,
          honkCd: 0,
        };
        v.group.traverse((o) => ((o as THREE.Mesh).castShadow = true));
        scene.add(v.group);
        vehicles.push(veh);
      }
    }
  }

  const vehPos = (veh: Vehicle) =>
    veh.axis === "z" ? { x: veh.line, z: veh.s } : { x: veh.s, z: veh.line };

  /* ---------- input: keyboard, gamepad, touch stick ---------- */
  const keys = new Set<string>();
  const touch: TouchInput = { steer: 0, throttle: 0 };
  let camMode: CameraMode = "chase";
  const pad = { bell: false, cam: false, pause: false };

  const onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (state.paused) return;
    if (!e.repeat) {
      if (k === " ") sfx.bell();
      if (k === "c") toggleCamera();
      if (k === "p") events.onPauseRequest?.();
    }
    keys.add(k);
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  const onBlur = () => keys.clear();
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  function readInput() {
    const held = (...ks: string[]) => ks.some((k) => keys.has(k));
    let steer = (held("a", "arrowleft") ? 1 : 0) - (held("d", "arrowright") ? 1 : 0);
    let thr = (held("w", "arrowup") ? 1 : 0) - (held("s", "arrowdown") ? 1 : 0);
    let analog = false;
    if (Math.abs(touch.steer) > 0.02) {
      steer = touch.steer;
      analog = true;
    }
    if (Math.abs(touch.throttle) > 0.02) thr = touch.throttle;

    const gps = typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of gps) {
      if (!gp) continue;
      const lx = gp.axes[0] ?? 0;
      if (Math.abs(lx) > 0.12) {
        steer = -Math.sign(lx) * ((Math.abs(lx) - 0.12) / 0.88);
        analog = true;
      }
      const rt = gp.buttons[7]?.value ?? 0;
      const lt = gp.buttons[6]?.value ?? 0;
      if (rt > 0.04 || lt > 0.04) thr = rt - lt;
      else if (Math.abs(gp.axes[1] ?? 0) > 0.3) thr = -(gp.axes[1] ?? 0);
      const a = !!gp.buttons[0]?.pressed;
      if (a && !pad.bell) sfx.bell();
      pad.bell = a;
      const y = !!gp.buttons[3]?.pressed;
      if (y && !pad.cam) toggleCamera();
      pad.cam = y;
      const start = !!gp.buttons[9]?.pressed;
      if (start && !pad.pause) events.onPauseRequest?.();
      pad.pause = start;
      break;
    }
    return { steer: clamp(steer, -1, 1), thr: clamp(thr, -1, 1), analog };
  }

  /* ---------- collision: push out, then slide along the surface ---------- */
  const blockMin = (i: number) => roadAt(i) + ROAD / 2;
  const blockMax = (i: number) => roadAt(i + 1) - ROAD / 2;
  const bound = HALF + ROAD / 2 - PLAYER_R;

  /** n = unit normal pointing out of the obstacle. Removes the part of the
   *  velocity going into it and keeps the part sliding along it. */
  function resolveHit(nx: number, nz: number, loss = 0.92) {
    const vx = Math.sin(state.velHeading) * state.v;
    const vz = Math.cos(state.velHeading) * state.v;
    const into = -(vx * nx + vz * nz);
    if (into <= 0) return;
    const sx = vx + into * nx;
    const sz = vz + into * nz;
    const slide = Math.hypot(sx, sz);
    const fwd = Math.sin(state.heading) * sx + Math.cos(state.heading) * sz;
    state.v = (fwd >= 0 ? 1 : -1) * slide * loss;
    if (slide > 0.3) state.velHeading = Math.atan2(sx, sz) + (state.v < 0 ? Math.PI : 0);
    if (into > 3 && bumpCd <= 0) {
      sfx.bump();
      bumpCd = 0.35;
      shake = Math.min(1, shake + into / 9);
    }
  }

  function collideBlocks() {
    const i = Math.floor((state.x + HALF) / BLOCK);
    const j = Math.floor((state.z + HALF) / BLOCK);
    for (let a = i - 1; a <= i + 1; a++) {
      for (let b = j - 1; b <= j + 1; b++) {
        if (a < 0 || b < 0 || a >= GRID || b >= GRID) continue;
        const px = clamp(state.x, blockMin(a), blockMax(a));
        const pz = clamp(state.z, blockMin(b), blockMax(b));
        const dx = state.x - px;
        const dz = state.z - pz;
        const d2 = dx * dx + dz * dz;
        if (d2 < PLAYER_R * PLAYER_R) {
          const d = Math.sqrt(d2) || 0.001;
          state.x = px + (dx / d) * PLAYER_R;
          state.z = pz + (dz / d) * PLAYER_R;
          resolveHit(dx / d, dz / d);
        }
      }
    }
    if (state.x > bound) { state.x = bound; resolveHit(-1, 0); }
    if (state.x < -bound) { state.x = -bound; resolveHit(1, 0); }
    if (state.z > bound) { state.z = bound; resolveHit(0, -1); }
    if (state.z < -bound) { state.z = -bound; resolveHit(0, 1); }
  }

  function collideVehicles() {
    for (const veh of vehicles) {
      const p = vehPos(veh);
      let cx = p.x, cz = p.z;
      if (veh.axis === "z") cz = clamp(state.z, p.z - veh.half + 0.7, p.z + veh.half - 0.7);
      else cx = clamp(state.x, p.x - veh.half + 0.7, p.x + veh.half - 0.7);
      const dx = state.x - cx;
      const dz = state.z - cz;
      const rr = PLAYER_R + 0.9;
      const d2 = dx * dx + dz * dz;
      if (d2 < rr * rr) {
        const d = Math.sqrt(d2) || 0.001;
        state.x = cx + (dx / d) * rr;
        state.z = cz + (dz / d) * rr;
        resolveHit(dx / d, dz / d, 0.7);
        if (veh.honkCd <= 0) {
          sfx.honk(veh.half > 3 ? 180 : 420);
          veh.honkCd = 1.5;
        }
      }
    }
  }

  /* ---------- update ---------- */
  function update(dt: number, t: number) {
    bumpCd -= dt;
    const inp = readInput();

    // keyboard eases in and out; analog sticks pass through with light smoothing
    state.steer += (inp.steer - state.steer) * Math.min(1, dt * (inp.analog ? 14 : 6.5));

    const v = state.v;
    if (inp.thr > 0) {
      if (v < 0) state.v += BRAKE * inp.thr * dt;
      else state.v += ACCEL * inp.thr * (1 - v / MAX_V) * dt; // eases toward top speed
    } else if (inp.thr < 0) {
      if (v > 0) state.v += BRAKE * inp.thr * dt;
      else state.v += ACCEL * 0.7 * inp.thr * (1 - v / MAX_REV) * dt;
    } else {
      const decel = FRICTION + Math.abs(v) * ROLL;
      state.v -= Math.sign(v) * Math.min(Math.abs(v), decel * dt);
    }
    state.v = clamp(state.v, MAX_REV, MAX_V);
    const sp = Math.abs(state.v);

    // steering authority: none when stopped, full at walking-to-cycling speed,
    // easing off near top speed so the rickshaw stays stable
    const authority = Math.min(1, sp / 3.5) * (1 - 0.4 * clamp((sp - 6) / 8, 0, 1));
    const targetYaw = state.steer * TURN * authority * (state.v >= 0 ? 1 : -1);
    state.yaw += (targetYaw - state.yaw) * Math.min(1, dt * 9);
    state.heading += state.yaw * dt;

    // travel direction trails the heading a little: a light, controllable drift
    const grip = 10 - 5 * (sp / MAX_V);
    state.velHeading += angleDiff(state.heading, state.velHeading) * Math.min(1, dt * grip);
    state.x += Math.sin(state.velHeading) * state.v * dt;
    state.z += Math.cos(state.velHeading) * state.v * dt;
    collideBlocks();
    collideVehicles();

    // rickshaw pose
    player.group.position.set(state.x, 0, state.z);
    player.group.rotation.y = state.heading;
    const leanTarget = -state.steer * authority * 0.1 * Math.min(1, sp / 8);
    state.lean += (leanTarget - state.lean) * Math.min(1, dt * 6);
    player.group.rotation.z = state.lean;
    const spin = (state.v * dt) / 0.45;
    player.wheels.forEach((w) => (w.rotation.x += spin));
    player.wheels[0].rotation.y = state.steer * 0.45;
    state.pedal += Math.max(sp, inp.thr > 0 ? 2.5 : 0) * dt * 1.6;
    player.legs[0].rotation.x = Math.sin(state.pedal) * 0.6;
    player.legs[1].rotation.x = -Math.sin(state.pedal) * 0.6;

    // dust behind the rear wheels when moving fast
    dustNext -= dt;
    if (sp > 6 && dustNext <= 0 && dustVisible) {
      dustNext = 0.04;
      for (let k = 0; k < DUST; k++) {
        if (dustLife[k] > 0) continue;
        const side = Math.random() > 0.5 ? 0.85 : -0.85;
        const bx = -0.7 * PLAYER_SCALE;
        const lx = side * PLAYER_SCALE;
        const sh = Math.sin(state.heading), ch = Math.cos(state.heading);
        dustPos[k * 3] = state.x + sh * bx + ch * lx;
        dustPos[k * 3 + 1] = 0.25;
        dustPos[k * 3 + 2] = state.z + ch * bx - sh * lx;
        dustVel[k * 3] = (Math.random() - 0.5) * 0.8 - sh * sp * 0.08;
        dustVel[k * 3 + 1] = 0.5 + Math.random() * 0.6;
        dustVel[k * 3 + 2] = (Math.random() - 0.5) * 0.8 - ch * sp * 0.08;
        dustLife[k] = 0.7;
        break;
      }
    }
    for (let k = 0; k < DUST; k++) {
      if (dustLife[k] <= 0) {
        dustCol[k * 3] = dustCol[k * 3 + 1] = dustCol[k * 3 + 2] = 0;
        continue;
      }
      dustLife[k] -= dt;
      dustPos[k * 3] += dustVel[k * 3] * dt;
      dustPos[k * 3 + 1] += dustVel[k * 3 + 1] * dt;
      dustPos[k * 3 + 2] += dustVel[k * 3 + 2] * dt;
      const f = Math.max(0, dustLife[k] / 0.7) * 0.45;
      dustCol[k * 3] = 0.85 * f;
      dustCol[k * 3 + 1] = 0.75 * f;
      dustCol[k * 3 + 2] = 0.6 * f;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustGeo.attributes.color.needsUpdate = true;

    // traffic
    for (const veh of vehicles) {
      veh.honkCd -= dt;
      const p = vehPos(veh);
      // stop for the player if they're in front, in our lane
      const ahead = veh.axis === "z" ? (state.z - p.z) * veh.dir : (state.x - p.x) * veh.dir;
      const lateral = veh.axis === "z" ? Math.abs(state.x - p.x) : Math.abs(state.z - p.z);
      let want = veh.cruise;
      if (ahead > 0 && ahead < veh.half + 6 && lateral < 2.6) {
        want = 0;
        if (veh.honkCd <= 0) {
          sfx.honk(veh.half > 3 ? 180 : 420);
          veh.honkCd = 2 + Math.random() * 2;
        }
      }
      // keep distance to the vehicle ahead in the same lane
      for (const o of vehicles) {
        if (o === veh || o.axis !== veh.axis || o.line !== veh.line) continue;
        const gap = (o.s - veh.s) * veh.dir;
        if (gap > 0 && gap < veh.half + o.half + 3) want = Math.min(want, o.v * 0.8);
      }
      veh.v += Math.sign(want - veh.v) * Math.min(Math.abs(want - veh.v), 10 * dt);
      veh.s += veh.v * veh.dir * dt;
      const lim = HALF + 30;
      if (veh.s > lim) veh.s = -lim;
      if (veh.s < -lim) veh.s = lim;
      const q = vehPos(veh);
      veh.mesh.position.set(q.x, 0, q.z);
      veh.mesh.rotation.y = veh.axis === "z" ? (veh.dir === 1 ? 0 : Math.PI) : veh.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    }

    // target, beacon, arrow
    let dist: number | null = null;
    zoneMeshes.forEach((m, id) => {
      const mat = m.material as THREE.MeshBasicMaterial;
      const active = id === state.target;
      mat.opacity = active ? 0.55 + Math.sin(t * 4) * 0.2 : 0.12;
    });
    if (state.target) {
      const stop = STOPS.find((s) => s.id === state.target)!;
      const z = stopZone(stop);
      dist = Math.hypot(z.x - state.x, z.z - state.z);
      beacon.visible = true;
      beacon.position.set(z.x, 30, z.z);
      (beacon.material as THREE.MeshBasicMaterial).color.set(stop.color);
      // GPS-style chevron on the road, a few metres towards the target
      const ang = Math.atan2(z.x - state.x, z.z - state.z);
      const lead = 5 + Math.sin(t * 4) * 0.35;
      arrow.visible = dist > 10;
      arrow.position.set(state.x + Math.sin(ang) * lead, 0.35, state.z + Math.cos(ang) * lead);
      arrow.rotation.y = ang;
      (arrow.material as THREE.MeshBasicMaterial).color.set(stop.color);
      if (!state.arrived && dist < ARRIVE_R) {
        state.arrived = true;
        state.v *= 0.2;
        sfx.arrive();
        events.onArrive(stop.id);
      }
    } else {
      beacon.visible = false;
      arrow.visible = false;
    }

    // moonlight shadows follow the player
    moon.position.set(state.x - 30, 60, state.z + 22);
    moon.target.position.set(state.x, 0, state.z);

    updateCamera(dt);
    return dist;
  }

  /* ---------- camera ---------- */
  let narrow = false;
  let camHeading = START.heading;
  const camPos = new THREE.Vector3();
  const desired = new THREE.Vector3();
  const look = new THREE.Vector3();
  const lookSm = new THREE.Vector3();
  let targetFov = 58;

  /** Keep the camera out of buildings when the rickshaw hugs a corner. */
  function keepOut(p: THREE.Vector3) {
    const i = Math.floor((p.x + HALF) / BLOCK);
    const j = Math.floor((p.z + HALF) / BLOCK);
    if (i < 0 || j < 0 || i >= GRID || j >= GRID) return;
    const x0 = blockMin(i) - 0.8, x1 = blockMax(i) + 0.8, z0 = blockMin(j) - 0.8, z1 = blockMax(j) + 0.8;
    if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) {
      const opts = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z];
      const m = Math.min(...opts);
      if (m === opts[0]) p.x = x0;
      else if (m === opts[1]) p.x = x1;
      else if (m === opts[2]) p.z = z0;
      else p.z = z1;
    }
  }

  function updateCamera(dt: number, snap = false) {
    const sp = Math.abs(state.v);
    const fx = Math.sin(state.heading);
    const fz = Math.cos(state.heading);
    if (camMode === "chase") {
      // the camera follows a softened heading so turns feel weighty
      camHeading += angleDiff(state.heading, camHeading) * (snap ? 1 : Math.min(1, dt * 3.2));
      const back = (narrow ? 11.5 : 9.5) + sp * 0.22;
      const up = (narrow ? 6.8 : 5.2) + sp * 0.06;
      desired.set(state.x - Math.sin(camHeading) * back, up, state.z - Math.cos(camHeading) * back);
      keepOut(desired);
      look.set(state.x + fx * (5 + sp * 0.35), 1.4, state.z + fz * (5 + sp * 0.35));
      targetFov = (narrow ? 68 : 58) + 14 * (sp / MAX_V);
    } else {
      desired.set(state.x + fx * sp * 0.3, 34 + sp * 0.6, state.z + fz * sp * 0.3 + 22 + sp * 0.4);
      look.set(state.x + fx * sp * 0.4, 0, state.z + fz * sp * 0.4);
      targetFov = narrow ? 55 : 45;
    }
    if (snap) {
      camPos.copy(desired);
      lookSm.copy(look);
      camera.fov = targetFov;
    } else {
      camPos.lerp(desired, 1 - Math.exp(-dt * 6));
      lookSm.lerp(look, 1 - Math.exp(-dt * 10));
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 3);
    }
    camera.updateProjectionMatrix();
    shake *= Math.exp(-dt * 5);
    camera.position.set(
      camPos.x + (Math.random() - 0.5) * shake * 0.6,
      camPos.y + (Math.random() - 0.5) * shake * 0.4,
      camPos.z + (Math.random() - 0.5) * shake * 0.6
    );
    camera.lookAt(lookSm);
  }

  function setCamera(m: CameraMode) {
    camMode = m;
    camHeading = state.heading;
    updateCamera(0, true);
    events.onCamera?.(m);
  }
  function toggleCamera() {
    setCamera(camMode === "chase" ? "top" : "chase");
    return camMode;
  }

  /* ---------- minimap: heading-up in chase mode, zoomed around the player ---------- */
  const mctx = minimap?.getContext("2d") ?? null;
  const MAP_R = 75; // metres from centre to edge
  function drawMinimap() {
    if (!mctx || !minimap) return;
    const W = minimap.width;
    const c = W / 2;
    const s = c / MAP_R;
    mctx.clearRect(0, 0, W, W);
    mctx.save();
    mctx.beginPath();
    mctx.arc(c, c, c, 0, Math.PI * 2);
    mctx.clip();
    mctx.fillStyle = "#11131c";
    mctx.fillRect(0, 0, W, W);

    mctx.save();
    mctx.translate(c, c);
    if (camMode === "chase") mctx.rotate(state.heading - Math.PI);
    mctx.scale(s, s);
    mctx.translate(-state.x, -state.z);
    mctx.fillStyle = "#2a2e40";
    for (let i = 0; i < GRID; i++)
      for (let j = 0; j < GRID; j++) mctx.fillRect(blockMin(i), blockMin(j), BLOCK - ROAD, BLOCK - ROAD);
    mctx.fillStyle = "rgba(233,234,242,0.55)";
    for (const veh of vehicles) {
      const p = vehPos(veh);
      mctx.fillRect(p.x - 1.2, p.z - 1.2, 2.4, 2.4);
    }
    for (const stop of STOPS) {
      const z = stopZone(stop);
      const active = stop.id === state.target;
      mctx.fillStyle = stop.color;
      mctx.globalAlpha = active ? 1 : 0.5;
      mctx.beginPath();
      mctx.arc(z.x, z.z, active ? 5 : 3, 0, Math.PI * 2);
      mctx.fill();
    }
    mctx.globalAlpha = 1;
    mctx.restore();

    // target off the map: pin it to the edge
    if (state.target) {
      const stop = STOPS.find((st) => st.id === state.target)!;
      const z = stopZone(stop);
      let dx = z.x - state.x;
      let dz = z.z - state.z;
      if (camMode === "chase") {
        const a = state.heading - Math.PI;
        const rx = dx * Math.cos(a) - dz * Math.sin(a);
        const rz = dx * Math.sin(a) + dz * Math.cos(a);
        dx = rx;
        dz = rz;
      }
      const d = Math.hypot(dx, dz);
      if (d > MAP_R - 6) {
        const k = (MAP_R - 6) / d;
        mctx.fillStyle = stop.color;
        mctx.beginPath();
        mctx.arc(c + dx * k * s, c + dz * k * s, 6, 0, Math.PI * 2);
        mctx.fill();
      }
    }

    // player arrow at the centre
    mctx.translate(c, c);
    if (camMode === "top") mctx.rotate(-state.heading + Math.PI);
    mctx.fillStyle = "#ffffff";
    mctx.beginPath();
    mctx.moveTo(0, -8);
    mctx.lineTo(6, 7);
    mctx.lineTo(0, 3.5);
    mctx.lineTo(-6, 7);
    mctx.closePath();
    mctx.fill();
    mctx.restore();
  }

  /* ---------- quality: pick a level, then adapt to measured frame time ---------- */
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const cap: QualityLevel = coarse || window.innerWidth < 768 ? "medium" : "high";
  const order: QualityLevel[] = ["low", "medium", "high"];
  let pref: Quality = "auto";
  let level: QualityLevel = cap;
  let dustVisible = true;

  function applyLevel(l: QualityLevel) {
    level = l;
    const dpr = window.devicePixelRatio || 1;
    renderer.setPixelRatio(l === "high" ? Math.min(dpr, 1.75) : l === "medium" ? Math.min(dpr, 1.25) : Math.min(dpr, 0.85));
    const shadows = l === "high";
    if (renderer.shadowMap.enabled !== shadows) {
      renderer.shadowMap.enabled = shadows;
      moon.castShadow = shadows;
      scene.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(m)) m.forEach((x) => (x.needsUpdate = true));
        else if (m) m.needsUpdate = true;
      });
    }
    bloom.enabled = l !== "low";
    headlight.visible = l !== "low";
    headPool.visible = l === "low";
    hemi.intensity = l === "low" ? 1.5 : 1.2;
    dustVisible = l !== "low";
    stars.visible = l !== "low";
    resize();
    events.onQuality?.(l);
  }

  // frame-time sampling for auto quality
  let sampleT = 0;
  let sampleN = 0;
  let sampleAcc = 0;
  let goodWindows = 0;
  function sampleFrame(ms: number) {
    if (pref !== "auto") return;
    sampleAcc += ms;
    sampleN++;
    sampleT += ms;
    if (sampleT < 2000) return;
    const avg = sampleAcc / sampleN;
    sampleT = sampleAcc = sampleN = 0;
    const idx = order.indexOf(level);
    if (avg > 24 && idx > 0) {
      goodWindows = 0;
      applyLevel(order[idx - 1]);
    } else if (avg < 13 && idx < order.indexOf(cap)) {
      if (++goodWindows >= 3) {
        goodWindows = 0;
        applyLevel(order[idx + 1]);
      }
    } else goodWindows = 0;
  }

  /* ---------- loop ---------- */
  let last = performance.now();
  let raf = 0;
  let tickAcc = 0;
  let elapsed = 0;
  let dist: number | null = null;
  const STEP = 1 / 60;
  const render = () => (level === "low" ? renderer.render(scene, camera) : composer.render());

  const frame = () => {
    raf = requestAnimationFrame(frame);
    const now = performance.now();
    const ms = now - last;
    // simulate in fixed slices (stable physics at any frame rate), cap catch-up at 0.25 s
    let remaining = Math.min(ms / 1000, 0.25);
    last = now;
    if (state.paused) {
      render();
      tickAcc += ms / 1000;
      if (tickAcc > 0.25) {
        tickAcc = 0;
        drawMinimap();
      }
      return;
    }
    const dt = remaining;
    while (remaining > 1e-4 && !state.paused) {
      const step = Math.min(remaining, STEP);
      elapsed += step;
      dist = update(step, elapsed);
      remaining -= step;
    }
    render();
    if (elapsed > 2) sampleFrame(ms);
    tickAcc += dt;
    if (tickAcc > 0.08) {
      tickAcc = 0;
      drawMinimap();
      events.onTick({
        kmh: Math.round(Math.abs(state.v) * 3.6),
        dist: dist === null ? null : Math.round(dist),
        reverse: state.v < -0.3,
      });
    }
  };

  function resize() {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    narrow = w < 640 || w / h < 0.9;
    renderer.setSize(w, h);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    // bloom at half resolution: looks the same, costs a quarter
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  applyLevel(cap);

  const onVis = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (!raf) {
      last = performance.now();
      frame();
    }
  };
  document.addEventListener("visibilitychange", onVis);

  // initial pose + camera
  update(0, 0);
  updateCamera(0, true);
  frame();

  return {
    setTarget(id) {
      state.target = id;
      state.arrived = false;
    },
    setPaused(p) {
      state.paused = p;
      if (p) {
        keys.clear();
        touch.steer = touch.throttle = 0;
      }
      last = performance.now();
    },
    setTouch(t) {
      Object.assign(touch, t);
    },
    setQuality(q) {
      pref = q;
      sampleT = sampleAcc = sampleN = goodWindows = 0;
      applyLevel(q === "auto" ? cap : q);
    },
    setCamera,
    toggleCamera,
    ring() {
      sfx.bell();
    },
    reset() {
      state.x = START.x;
      state.z = START.z;
      state.heading = state.velHeading = START.heading;
      state.v = state.steer = state.yaw = state.lean = 0;
      state.arrived = false;
      shake = 0;
      camHeading = START.heading;
      update(0, elapsed);
      updateCamera(0, true);
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      disposables.forEach((d) => d.dispose());
      bloom.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
