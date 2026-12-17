// Wires the Etalase page: the studio and the cart in three.js on a canvas fixed under the page,
// the six scenes' words over it, and one gerak engine that moves both. The motion itself is in
// motion.js; this file builds the scene, maps the module's node names to objects and feeds it
// the scroll and the screen's shape.
import * as THREE from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { createEngine } from "gerak";
import {
  composeWriters,
  createDomWriter,
  createFrameClock,
  isDomNode,
  ready,
  reducedMotion,
  routeWriters,
  scrollValue,
  splitText,
} from "gerak/dom";
import { createThreeWriter, renderOnce } from "gerak/three";
import { KINDS, PIECE_LIFT, PLATE, SCENES, STUDIO, WHEEL_R } from "./content.js";
import motion, { calmMotion } from "./motion.js";

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
// Where the models are. In the repo they sit in /models next to etalase/; a test page can carry
// them as base64 JSON (data-packed), for hosts that do not serve .glb or .hdr files.
const MODELS = root.dataset.models ?? "../models/";
const PACKED = root.dataset.packed === "1";
const query = new URLSearchParams(location.search);
if (query.has("grid")) root.classList.add("show-grid");
// Less motion when the system asks for it, or with ?calm in the address to see that version.
const calm = query.has("calm") || reducedMotion();
root.classList.toggle("calm", calm);
// A phone: a lighter canvas and shadow, so the scroll stays smooth.
const small = Math.min(window.innerWidth, window.innerHeight) < 600;

// --- The words: one section per scene, built from content.js. A scene `screens` tall keeps its
// words pinned (position: sticky) while it scrolls.
const scenesEl = $("scenes");
const nameEls = [];
const labelEls = [];
for (const [i, s] of SCENES.entries()) {
  const sec = document.createElement("section");
  sec.className = "scene";
  sec.id = s.id;
  sec.style.setProperty("--screens", String(s.screens ?? 1));
  const h = i === 0 ? "h1" : "h2";
  sec.innerHTML = `<div class="pin"><div class="copy"><p class="kicker"></p><${h} class="title"></${h}><p class="body"></p></div></div>`;
  const num = document.createElement("span");
  num.className = "num";
  num.textContent = String(i + 1).padStart(2, "0");
  sec.querySelector(".kicker").append(num, ` ${s.kicker}`);
  sec.querySelector(".title").textContent = s.title;
  sec.querySelector(".body").textContent = s.body;
  if (s.names) {
    // the six kinds, in the order of the trays, as a list under the words
    const list = document.createElement("ol");
    list.className = "names";
    for (const [k, kind] of KINDS.entries()) {
      const li = document.createElement("li");
      const n = document.createElement("span");
      n.className = "num";
      n.textContent = String(k + 1).padStart(2, "0");
      li.append(n, ` ${kind.name}`);
      list.append(li);
      nameEls.push(li);
    }
    sec.querySelector(".copy").append(list);
  }
  if (s.pieces) {
    // one line per kind, stacked in the same place; the one on the plate shows
    const box = document.createElement("div");
    box.className = "pieces";
    for (const [k, kind] of KINDS.entries()) {
      const p = document.createElement("p");
      p.className = "piece";
      p.innerHTML = '<span class="num"></span><span class="pname"></span><span class="price"></span>';
      p.querySelector(".num").textContent = `${String(k + 1).padStart(2, "0")} / 06`;
      p.querySelector(".pname").textContent = kind.name;
      p.querySelector(".price").textContent = `Contoh harga ${kind.price} sebiji`;
      box.append(p);
      labelEls.push(p);
    }
    sec.querySelector(".copy").append(box);
  }
  if (s.outro) {
    // the name, big, and a button back to the top; both wait unseen until the cart has gone
    const end = document.createElement("div");
    end.className = "outro";
    end.innerHTML = '<p class="outro-word"></p><button type="button" class="outro-button" tabindex="-1"></button>';
    end.querySelector(".outro-word").textContent = s.outro.word;
    end.querySelector(".outro-button").textContent = `${s.outro.button} \u2191`;
    sec.querySelector(".pin").append(end);
  }
  scenesEl.append(sec);
}
const opening = scenesEl.firstElementChild;
opening.querySelector(".title").tabIndex = -1; // the back-to-top button lands focus here
// Tutup's three lines, which the cart sweeps away, and the name and button that follow
const closingEl = $("tutup");
const closingLines = [".kicker", ".title", ".body"].map((q) => closingEl.querySelector(`.copy ${q}`));
const outroEl = closingEl.querySelector(".outro");
const outroLetters = splitText(outroEl.querySelector(".outro-word"));
const outroButton = outroEl.querySelector(".outro-button");
const openingLetters = splitText(opening.querySelector(".title"));
const openingAround = [opening.querySelector(".kicker"), opening.querySelector(".body")];

// --- The renderer, the studio and its light.
const canvas = $("stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.75 : 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#F4F1EA");
scene.environmentIntensity = 0.55;

const key = new THREE.DirectionalLight("#fff4e6", 2.2);
key.position.set(-2.2, 3.6, 2.6);
key.castShadow = true;
key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
Object.assign(key.shadow.camera, { left: -1.4, right: 1.4, top: 1.4, bottom: -1.4, near: 0.5, far: 9 });
key.shadow.radius = 5;
key.shadow.bias = -0.0004;
scene.add(key);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.12 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// --- The camera on its rig (motion.js says how the three parts move).
const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.05, 80);
camera.filmGauge = 36; // Blender's sensor, so a lens in mm frames as it does in the stills
const rig = new THREE.Group();
const tilt = new THREE.Group();
rig.name = "rig";
tilt.name = "tilt";
camera.name = "camera";
scene.add(rig);
rig.add(tilt);
tilt.add(camera);
let lens = SCENES[0].camera.lens;
camera.setFocalLength(lens);

// The cart and the lamp's light live in groups made now, so the engine has them from the start;
// the models go inside once they load.
const cartGroup = new THREE.Group();
cartGroup.name = "cart";
scene.add(cartGroup);
const lampGroup = new THREE.Group();
lampGroup.name = "lamp";
scene.add(lampGroup);
// The front glass slides aside along the case and fades as it goes; the engine's `open` runs 0 to 1.
const glassGroup = new THREE.Group();
glassGroup.name = "glass";
scene.add(glassGroup);
let opening01 = 0;
let frontGlass = null; // { mesh, material, x } once the cart has loaded
const setOpen = (k) => {
  opening01 = k;
  if (!frontGlass) return;
  const { mesh, material, x, fade } = frontGlass;
  mesh.position.x = x + k * 0.85;
  const t = Math.min(1, Math.max(0, (k - 0.55) / 0.45));
  material.opacity = fade * (1 - t * t * (3 - 2 * t));
  mesh.visible = k < 0.999;
};
// The plate stands on the floor in front of the cart; a spin group on it holds the six pieces.
const fromBlender = (b) => new THREE.Vector3(b[0], b[2], -b[1]);
const plateGroup = new THREE.Group();
plateGroup.name = "plate";
plateGroup.position.copy(fromBlender(PLATE));
plateGroup.visible = false;
scene.add(plateGroup);
const spinGroup = new THREE.Group();
spinGroup.name = "spin";
spinGroup.position.y = PIECE_LIFT;
plateGroup.add(spinGroup);
const pieceGroups = KINDS.map((k) => {
  const g = new THREE.Group();
  g.name = `piece-${k.id}`;
  spinGroup.add(g);
  return g;
});
let plateShow = 0;
let plateMats = [];
const setPlate = (k) => {
  plateShow = k;
  plateGroup.visible = k > 0.001;
  for (const m of plateMats) {
    m.opacity = k;
    m.transparent = k < 1;
  }
};
// The studio washes in the tint of the piece on the plate, and the key light moves over to it so
// the plate gets a sharp shadow.
const tints = KINDS.map((k) => new THREE.Color(k.tint));
const studioColor = new THREE.Color(STUDIO);
const studioNode = new THREE.Object3D();
studioNode.name = "studio";
const keyHome = key.position.clone();
scene.add(key.target);
let tint = 0;
let wash = 0;
let rollX = 0;
const setStudio = () => {
  const i = Math.max(0, Math.min(tints.length - 1, Math.floor(tint)));
  const j = Math.min(tints.length - 1, i + 1);
  const mixed = tints[i].clone().lerp(tints[j], tint - i);
  scene.background.copy(studioColor).lerp(mixed, wash).lerp(DUSK, dusk);
  key.target.position.copy(plateGroup.position).multiplyScalar(wash);
  key.target.position.x += rollX; // the shadow goes along with the cart as it rolls off
  key.position.copy(keyHome).add(key.target.position);
};
// Evening at closing time: the studio warms and dims a little, so the lamp going out reads.
const DUSK = new THREE.Color("#DDD0BF");
const KEY_LIGHT = key.intensity;
const ENVIRONMENT = scene.environmentIntensity;
let dusk = 0;
const setDusk = (k) => {
  dusk = k;
  setStudio();
  key.intensity = KEY_LIGHT * (1 - 0.35 * k);
  scene.environmentIntensity = ENVIRONMENT * (1 - 0.3 * k);
};
let glow = 0;
let lampParts = null; // { material, light } once the cart has loaded
const setGlow = (k) => {
  glow = k;
  if (!lampParts) return;
  lampParts.material.emissiveIntensity = k;
  lampParts.light.intensity = 1.6 * k;
};

// The wheels turn about their axles (Blender's y, three's z) as the cart rolls at closing.
let wheels = [];
let wheelTurn = 0;
const setWheels = (deg) => {
  wheelTurn = deg;
  for (const w of wheels) w.mesh.rotation.z = w.rest + THREE.MathUtils.degToRad(deg);
  // the wheels turn for the distance, so the turn says how far the cart has rolled
  rollX = -THREE.MathUtils.degToRad(deg) * WHEEL_R;
  setStudio();
};

// Steam over the wok: soft sprites spread over one count of `rise`, each going up, widening and
// fading as it goes; `puff` says how much shows. They sit in a group on the wok, so they leave with the cart.
// The engine writes `steam` (it keeps the place it had at its first write), so the sprites go in
// `steamAt`, which the page moves onto the wok once the props load.
const steamGroup = new THREE.Group();
steamGroup.name = "steam";
const steamAt = new THREE.Group();
steamGroup.add(steamAt);
cartGroup.add(steamGroup);
const STEAM_SPRITES = 9;
const steamSprites = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.45, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return Array.from({ length: STEAM_SPRITES }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: "#ffffff", transparent: true, depthWrite: false, opacity: 0 }));
    s.visible = false;
    steamAt.add(s);
    return s;
  });
})();
// the engine turns this hand (never drawn); a full turn carries each sprite once from the oil to the top
const steamClock = new THREE.Object3D();
steamClock.name = "steamClock";
let puff = 0;
const setSteam = (_k, v) => {
  puff = v;
  drawSteam();
};
const drawSteam = () => {
  const rise = steamClock.rotation.z / (2 * Math.PI);
  steamSprites.forEach((s, i) => {
    const phase = (((rise + i / STEAM_SPRITES) % 1) + 1) % 1;
    const a = puff * 0.42 * Math.pow(Math.sin(Math.PI * phase), 1.5);
    s.visible = a > 0.002;
    s.material.opacity = a;
    const drift = Math.sin(phase * 3.1 + i * 1.7) * 0.035 + (i % 3 - 1) * 0.02;
    s.position.set(drift, 0.02 + phase * 0.34, (i % 2 ? 1 : -1) * 0.02);
    s.scale.setScalar(0.06 + 0.16 * phase);
  });
};

const draw = () => {
  drawSteam();
  renderer.render(scene, camera);
};

// --- One engine: the DOM writer for the words, the three.js writer for the scene, one render a tick.
const frame = renderOnce(draw);
const three = createThreeWriter({
  render: frame.mark,
  view: { camera, canvas },
  custom: {
    glow: (_lamp, k) => setGlow(k),
    wheel: (_cart, deg) => setWheels(deg),
    dusk: (_studio, k) => setDusk(k),
    puff: (_steam, k) => setSteam("puff", k),
    open: (_glass, k) => setOpen(k),
    show: (_plate, k) => setPlate(k),
    ny: (pile, k) => setPile(pile, "ny", k),
    nt: (pile, k) => setPile(pile, "nt", k),
    size: (pile, k) => setPile(pile, "size", k),
    tint: (_studio, k) => {
      tint = k;
      setStudio();
    },
    wash: (_studio, k) => {
      wash = k;
      setStudio();
    },
    lens: (cam, mm) => {
      lens = mm;
      cam.setFocalLength(mm);
    },
  },
});
const writer = composeWriters(routeWriters(isDomNode, createDomWriter(), three), frame);
const engine = createEngine({ clock: createFrameClock(), writer });

const nodes = {
  rig,
  tilt,
  camera,
  cart: cartGroup,
  lamp: lampGroup,
  glass: glassGroup,
  plate: plateGroup,
  spin: spinGroup,
  studio: studioNode,
  steam: steamGroup,
  steamClock,
};
const node = (name, props = {}) => {
  if (name === "letter") return openingLetters[props.i];
  if (name === "intro") return openingAround[props.i];
  if (name === "name") return nameEls[props.i];
  if (name === "label") return labelEls[props.i];
  if (name === "piece") return pieceGroups[props.i];
  if (name === "pile") return pileList[props.i];
  if (name === "bag") return $("bag");
  if (name === "closing") return closingLines[props.i];
  if (name === "outroLetter") return outroLetters[props.i];
  if (name === "outroButton") return outroButton;
  if (name === "flyer") return makeFlyer(props.i);
  const found = nodes[name];
  if (!found) throw new Error(`no node named ${name}`);
  return found;
};
const m = (calm ? calmMotion : motion)({ engine, node });
// calm: the page's own colour dips over each camera cut and fades off, so a cut reads softly
m.onCut(() => {
  $("veil").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: "cubic-bezier(0.33, 1, 0.68, 1)" });
});
m.outroWord(outroLetters.length);
m.onOutro((on) => {
  outroEl.classList.toggle("on", on);
  outroButton.tabIndex = on ? 0 : -1;
});
// Back to the top: a smooth scroll, so the whole page plays back on the way up; in the calm
// version a jump, straight to the opening.
outroButton.addEventListener("click", () => {
  if (calm) {
    window.scrollTo({ top: 0, behavior: "instant" });
    m.jump(0);
  } else window.scrollTo({ top: 0, behavior: "smooth" });
  opening.querySelector(".title").focus({ preventScroll: true });
});
m.layout(window.innerWidth / window.innerHeight);
m.title(openingLetters.length);

const scroll = scrollValue(engine);
engine.watch(scroll.value, (n) => m.progress(n));
m.jump(scroll.value.current);

window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.setFocalLength(lens); // the field of view follows the new shape
  m.layout(w / h);
  draw(); // a resize clears the canvas without a pose change
});

// --- The models.
const draco = new DRACOLoader();
draco.setDecoderPath(new URL("../vendor/draco/", import.meta.url).href);
const loader = new GLTFLoader();
loader.setDRACOLoader(draco);
const bytesOf = (url) =>
  PACKED
    ? fetch(`${url}.json`)
        .then((r) => r.json())
        .then((j) => Uint8Array.from(atob(j.data), (c) => c.charCodeAt(0)).buffer)
    : fetch(url).then((r) => {
        if (!r.ok) throw new Error(`${url}: ${r.status}`);
        return r.arrayBuffer();
      });
const glb = (name) => bytesOf(`${MODELS}${name}.glb`).then((b) => loader.parseAsync(b, ""));
const shadows = (o) =>
  o.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = !m.name.startsWith("glass");
      m.receiveShadow = true;
    }
  });

const pmrem = new THREE.PMREMGenerator(renderer);
const light = bytesOf(`${MODELS}studio.hdr`)
  .then((b) => {
    const url = URL.createObjectURL(new Blob([b]));
    return new RGBELoader().loadAsync(url).finally(() => URL.revokeObjectURL(url));
  })
  .then((tex) => {
    tex.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = pmrem.fromEquirectangular(tex).texture;
    tex.dispose();
  });

// Trays 1 to 3 are the front row, 4 to 6 the back; one kind in each.
const PILE_KINDS = KINDS.map((k) => k.id);

/** Fills each tray with the pile Blender's rigid-body drop left there (models/piles.json). */
// Each piece in the trays gets a stand-in object for the engine; its custom keys hop (`ny`, in
// metres), tip (`nt`, degrees) and shrink (`size`) that one instance.
const pileList = [];
const pileByHit = new Map();
const pileOffset = new THREE.Matrix4();
const pileQ = new THREE.Quaternion();
const pileEuler = new THREE.Euler();
const pileV = new THREE.Vector3();
const pileS = new THREE.Vector3();
function makePile(mesh, index, base, kind) {
  const proxy = new THREE.Object3D();
  proxy.name = `pile-${PILE_KINDS[kind]}`;
  proxy.userData = { mesh, index, base: base.clone(), kind, ny: 0, nt: 0, size: 1 };
  pileByHit.set(`${mesh.uuid}:${index}`, pileList.length);
  return proxy;
}
function setPile(proxy, key, value) {
  const d = proxy.userData;
  d[key] = value;
  pileEuler.set(0, 0, (d.nt * Math.PI) / 180);
  pileQ.setFromEuler(pileEuler);
  pileV.set(0, d.ny, 0);
  const k = Math.max(0, d.size);
  pileS.set(k, k, k);
  pileOffset.compose(pileV, pileQ, pileS);
  d.mesh.setMatrixAt(d.index, pileOffset.premultiply(d.base));
  d.mesh.instanceMatrix.needsUpdate = true;
}

function fillTrays(parts, piles, kinds) {
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const mtx = new THREE.Matrix4();
  kinds.forEach((gltf, i) => {
    const tray = parts[`tray-${i + 1}`];
    const versions = [];
    gltf.scene.traverse((o) => {
      if (o.isMesh) versions.push(o);
    });
    versions.sort((a, b) => a.name.localeCompare(b.name));
    const rows = piles[`tray-${i + 1}`].pieces;
    versions.forEach((mesh, vi) => {
      const mine = rows.filter((r) => r[0] === vi);
      if (!mine.length) return;
      const inst = new THREE.InstancedMesh(mesh.geometry, mesh.material, mine.length);
      inst.name = `${PILE_KINDS[i]}-pile-${vi}`;
      mine.forEach((r, n) => {
        v.set(r[1], r[2], r[3]);
        q.set(r[4], r[5], r[6], r[7]);
        inst.setMatrixAt(n, mtx.compose(v, q, one));
        pileList.push(makePile(inst, n, mtx, i));
      });
      inst.castShadow = true;
      inst.receiveShadow = true;
      tray.add(inst);
    });
  });
}

const cartReady = Promise.all([
  glb("gerobak"),
  glb("props"),
  bytesOf(`${MODELS}piles.json`).then((b) => JSON.parse(new TextDecoder().decode(b))),
  ...PILE_KINDS.map((k) => glb(`${k}-pile`)),
]).then(([cartGltf, propsGltf, piles, ...kinds]) => {
  const cart = cartGltf.scene;
  cart.name = "gerobak";
  const parts = {};
  cart.traverse((o) => {
    parts[o.name] = o;
  });
  shadows(cart);
  shadows(propsGltf.scene);
  cart.add(propsGltf.scene);
  cartGroup.add(cart);
  // the hanging lamp glows and lights the case a little; the engine's `glow` sets both
  const bulb = parts.lamp;
  if (bulb) {
    const light = new THREE.PointLight("#ffc872", 0, 2.2, 1.6);
    light.position.copy(bulb.position).add(new THREE.Vector3(0, -0.03, 0));
    bulb.parent.add(light);
    lampParts = { material: bulb.material, light };
    setGlow(glow);
  }
  // the front pane gets its own copy of the glass, so it can fade without the other panes
  const front = parts["glass-front"];
  if (front) {
    const material = front.material.clone();
    material.transparent = true;
    frontGlass = { mesh: front, material, x: front.position.x, fade: material.opacity };
    front.material = material;
    setOpen(opening01);
  }
  // the wheels, for the roll at closing time
  wheels = ["wheel-l", "wheel-r"].filter((n) => parts[n]).map((n) => ({ mesh: parts[n], rest: parts[n].rotation.z }));
  setWheels(wheelTurn);
  // the steam sits over the middle of the wok's oil
  const oil = propsGltf.scene.getObjectByName("wok-oil");
  if (oil) {
    cartGroup.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(oil);
    const top = box.getCenter(new THREE.Vector3());
    top.y = box.max.y;
    cartGroup.worldToLocal(top);
    steamAt.position.copy(top);
  }
  fillTrays(parts, piles, kinds);
  cart.updateMatrixWorld(true);
  for (const d of pileList.map((p) => p.userData)) d.mesh.computeBoundingSphere();
  m.piles(pileList.length);
});

// The plate and the six whole pieces load alongside; the page opens without waiting for them.
Promise.all([glb("plate"), ...KINDS.map((k) => glb(k.id))]).then(([plateGltf, ...pieceGltfs]) => {
  const p = plateGltf.scene;
  shadows(p);
  p.traverse((o) => {
    if (o.isMesh) {
      o.material = o.material.clone();
      plateMats.push(o.material);
    }
  });
  plateGroup.add(p);
  setPlate(plateShow);
  pieceGltfs.forEach((g, i) => {
    shadows(g.scene);
    pieceGroups[i].add(g.scene);
  });
  frame.mark();
});

// --- Ambil: pieces hop as the mouse passes, and a tap tosses one into the bag.
/** A copy of tray piece `i`, standing where it stands in the world, for the toss. */
const flyMat = new THREE.Matrix4();
function makeFlyer(i) {
  const { mesh, index } = pileList[i].userData;
  const fly = new THREE.Mesh(mesh.geometry, mesh.material);
  fly.name = "flyer";
  fly.castShadow = true;
  mesh.getMatrixAt(index, flyMat);
  flyMat.premultiply(mesh.matrixWorld);
  flyMat.decompose(fly.position, fly.quaternion, fly.scale);
  scene.add(fly);
  return fly;
}
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
/** The tray piece under a point on the screen, or -1. */
function pileAt(x, y) {
  if (!pileList.length) return -1;
  ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const meshes = [...new Set(pileList.map((p) => p.userData.mesh))];
  const hit = ray.intersectObjects(meshes, false)[0];
  if (!hit || hit.instanceId === undefined) return -1;
  return pileByHit.get(`${hit.object.uuid}:${hit.instanceId}`) ?? -1;
}
/** A point in the world just under the bag on the screen, a little in front of the camera. */
function underBag() {
  const r = $("bag").getBoundingClientRect();
  ndc.set(((r.left + r.width / 2) / window.innerWidth) * 2 - 1, -((r.bottom + 10) / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.ray.at(0.32, new THREE.Vector3());
}
let hovered = -1;
let lastMouseX = 0;
let pressAt = null;
window.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || dragX !== null) return;
  const i = pileAt(e.clientX, e.clientY);
  if (i >= 0 && i !== hovered) m.nudge(i, e.clientX >= lastMouseX ? 1 : -1);
  const can = i >= 0 && m.canTake();
  if (can !== document.body.classList.contains("can-take")) document.body.classList.toggle("can-take", can);
  hovered = i;
  lastMouseX = e.clientX;
});
window.addEventListener("pointerdown", (e) => {
  pressAt = { x: e.clientX, y: e.clientY, t: e.timeStamp };
});
window.addEventListener("pointerup", (e) => {
  const p = pressAt;
  pressAt = null;
  if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8 || e.timeStamp - p.t > 400) return;
  if (e.target.closest("a, button")) return;
  const i = pileAt(e.clientX, e.clientY);
  if (i < 0) return;
  const { mesh, index } = pileList[i].userData;
  mesh.getMatrixAt(index, flyMat);
  const from = new THREE.Vector3().setFromMatrixPosition(flyMat.premultiply(mesh.matrixWorld));
  m.take(i, from, underBag());
});
let bagTotal = 0;
const rupiah = (n) => `Rp${n.toLocaleString("id-ID")}`;
const priceOf = (kind) => Number(KINDS[kind].price.replace(/\D/g, ""));
m.onCount((count, i) => {
  bagTotal += priceOf(pileList[i].userData.kind);
  $("bag").querySelector(".bag-count").textContent = String(count);
  $("bag").querySelector(".bag-total").textContent = `Contoh total ${rupiah(bagTotal)}`;
});

// Drag on the plate to spin the piece: sideways only, so the page still scrolls up and down.
let dragX = null;
let lastT = 0;
let speed = 0;
window.addEventListener("pointerdown", (e) => {
  if (m.piece() < 0 || e.button !== 0 || e.target.closest("a, button")) return;
  dragX = e.clientX;
  lastT = e.timeStamp;
  speed = 0;
});
window.addEventListener("pointermove", (e) => {
  if (dragX === null) return;
  const deg = (e.clientX - dragX) * 0.6;
  const dt = Math.max(1, e.timeStamp - lastT);
  speed = speed * 0.5 + ((deg * 1000) / dt) * 0.5;
  dragX = e.clientX;
  lastT = e.timeStamp;
  if (deg) m.drag(deg);
});
const letGo = () => {
  if (dragX === null) return;
  dragX = null;
  m.release(speed);
};
window.addEventListener("pointerup", letGo);
window.addEventListener("pointercancel", letGo);

const loaded = Promise.all([cartReady, light]).then(
  () => {
    root.classList.add("is-ready");
    draw();
    m.open();
  },
  (error) => {
    $("loading").textContent = `Gerobaknya belum bisa dimuat (${error.message}).`;
    throw error;
  },
);
ready(loaded);
draw();
