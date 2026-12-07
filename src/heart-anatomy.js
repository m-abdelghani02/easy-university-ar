import './heart-anatomy.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const $ = id => document.getElementById(id);
const stage = $('stage');

const renderer = new THREE.WebGLRenderer({ canvas: $('heart'), antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.01, 100);
camera.position.set(0, 0.25, 9.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 3.5;
controls.maxDistance = 18;
controls.autoRotateSpeed = 1.5;

// Rich 3-point medical studio lighting
scene.add(new THREE.HemisphereLight(0xc8e4ff, 0x1a283b, 2.2));
const key = new THREE.DirectionalLight(0xffe6d8, 3.4);
key.position.set(-3.5, 5.5, 4.5);
scene.add(key);
const rim = new THREE.DirectionalLight(0x5eb8ff, 3.6);
rim.position.set(4, 1.5, -3.5);
scene.add(rim);
const fill = new THREE.DirectionalLight(0xff9eb5, 1.4);
fill.position.set(0, -4, 3);
scene.add(fill);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();

// Subtle depth particles matching the main Easy University 3D viewer
const starGeo = new THREE.BufferGeometry();
const starPts = [];
for (let i = 0; i < 80; i++) {
  starPts.push((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 13, -4 - Math.random() * 8);
}
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPts, 3));
const stars = new THREE.Points(
  starGeo,
  new THREE.PointsMaterial({ color: 0x64b5d9, size: 0.035, transparent: true, opacity: 0.32, depthWrite: false })
);
scene.add(stars);

const parts = {
  'right-atrium': {
    name: 'Oreillette droite',
    cat: 'Désoxygéné',
    desc: 'Reçoit le sang pauvre en oxygène des veines caves et le transmet au ventricule droit.',
    move: [-1.18, 0.22, -0.14],
    rot: [0.08, -0.26, 0.14],
    stagger: 0.06,
    color: 0xc46b7d,
    roughness: 0.36
  },
  'left-atrium': {
    name: 'Oreillette gauche',
    cat: 'Oxygéné',
    desc: 'Reçoit le sang oxygéné des veines pulmonaires et alimente le ventricule gauche.',
    move: [1.18, 0.24, -0.22],
    rot: [0.08, 0.28, -0.14],
    stagger: 0.06,
    color: 0xd67c7e,
    roughness: 0.36
  },
  'ventricular-wall': {
    name: 'Paroi ventriculaire',
    cat: 'Myocarde',
    desc: 'Muscle cardiaque épais qui se contracte pour propulser le sang dans les deux circulations.',
    move: [0, -0.88, 0.04],
    rot: [0.12, 0, 0],
    stagger: 0.0,
    color: 0xb8444b,
    roughness: 0.40
  },
  'right-ventricle': {
    name: 'Cavité ventriculaire droite',
    cat: 'Cavité',
    desc: 'Volume interne propulsant le sang désoxygéné vers le tronc pulmonaire.',
    move: [-0.66, -0.24, 0.78],
    rot: [0.06, -0.18, 0.08],
    stagger: 0.10,
    color: 0x5c8fd6,
    roughness: 0.28
  },
  'left-ventricle': {
    name: 'Cavité ventriculaire gauche',
    cat: 'Cavité',
    desc: 'Volume interne à paroi épaisse propulsant le sang oxygéné dans l’aorte.',
    move: [0.66, -0.24, 0.78],
    rot: [0.06, 0.18, -0.08],
    stagger: 0.10,
    color: 0xe6957a,
    roughness: 0.28
  },
  'ascending-aorta': {
    name: 'Aorte ascendante',
    cat: 'Oxygéné',
    desc: 'Premier segment de l’aorte sortant du ventricule gauche ; donne naissance aux coronaires.',
    move: [0.34, 0.62, 0.28],
    rot: [-0.08, 0.14, -0.10],
    stagger: 0.08,
    color: 0xe04a3f,
    roughness: 0.33
  },
  'aortic-arch': {
    name: 'Crosse aortique',
    cat: 'Oxygéné',
    desc: 'Courbure de l’aorte distribuant le sang oxygéné vers la tête et les membres supérieurs.',
    move: [0.56, 1.38, -0.16],
    rot: [-0.16, 0.20, -0.12],
    stagger: 0.14,
    color: 0xe85a48,
    roughness: 0.33
  },
  'pulmonary-trunk': {
    name: 'Tronc pulmonaire',
    cat: 'Désoxygéné',
    desc: 'Achemine le sang désoxygéné du ventricule droit vers les artères pulmonaires.',
    move: [-0.46, 1.18, 0.38],
    rot: [-0.14, -0.18, 0.12],
    stagger: 0.12,
    color: 0x4f72d4,
    roughness: 0.34
  },
  'superior-vena-cava': {
    name: 'Veine cave supérieure',
    cat: 'Désoxygéné',
    desc: 'Ramène le sang veineux de la moitié supérieure du corps vers l’oreillette droite.',
    move: [-1.26, 1.08, -0.22],
    rot: [-0.10, -0.22, 0.18],
    stagger: 0.14,
    color: 0x5c85db,
    roughness: 0.34
  },
  'left-coronary': {
    name: 'Artère coronaire gauche',
    cat: 'Vascularisation',
    desc: 'Irrigue le ventricule gauche, l’oreillette gauche et la majeure partie du septum.',
    move: [0.96, -0.34, 0.68],
    rot: [0.14, 0.28, -0.16],
    stagger: 0.18,
    color: 0xf4a86c,
    roughness: 0.26
  },
  'right-coronary': {
    name: 'Artère coronaire droite',
    cat: 'Vascularisation',
    desc: 'Irrigue l’oreillette droite, le ventricule droit et les nœuds de conduction.',
    move: [-0.96, -0.34, 0.68],
    rot: [0.14, -0.28, 0.16],
    stagger: 0.18,
    color: 0xf7b277,
    roughness: 0.26
  }
};

// Mark cavities explicitly
parts['right-ventricle'].cavity = true;
parts['left-ventricle'].cavity = true;

let objects = [];
let target = 0;
let amount = 0;
let showCavities = false;
let labelsOn = false;
let isolateMode = false;
let selectedObj = null;
let hoveredObj = null;
let scale = 1;
let camAnim = null;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const boxHelper = new THREE.Box3();
const centerHelper = new THREE.Vector3();

function easeOutBack(t) {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

new GLTFLoader().load(
  import.meta.env.BASE_URL + 'models/heart-parts.glb',
  gltf => {
    const model = gltf.scene;
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    scale = 3.65 / Math.max(size.x, size.y, size.z);
    model.position.sub(center);

    const mount = new THREE.Group();
    mount.scale.setScalar(scale);
    mount.add(model);
    scene.add(mount);

    model.traverse(o => {
      if (!o.isMesh || !parts[o.name]) return;
      const info = parts[o.name];
      o.material = new THREE.MeshPhysicalMaterial({
        color: info.color,
        roughness: info.roughness ?? 0.36,
        metalness: 0.02,
        clearcoat: 0.38,
        clearcoatRoughness: 0.32,
        sheen: 0.25,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color(0xffd6dc),
        envMapIntensity: 1.15,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1
      });
      o.frustumCulled = false;
      o.visible = !info.cavity;

      const entry = {
        mesh: o,
        key: o.name,
        info,
        base: o.position.clone(),
        baseRot: o.rotation.clone(),
        shown: true
      };
      objects.push(entry);

      const row = document.createElement('div');
      row.className = 'part-row';
      if (info.cavity) row.hidden = true;

      const selBtn = document.createElement('button');
      selBtn.className = 'part-sel';
      selBtn.textContent = info.name;
      selBtn.onclick = () => selectPart(entry);

      const eyeBtn = document.createElement('button');
      eyeBtn.className = 'part-eye';
      eyeBtn.textContent = '👁';
      eyeBtn.setAttribute('aria-pressed', 'true');
      eyeBtn.title = 'Afficher ou masquer';
      eyeBtn.onclick = () => {
        entry.shown = !entry.shown;
        eyeBtn.setAttribute('aria-pressed', String(entry.shown));
        if (!entry.shown && selectedObj === entry) selectPart(null);
      };

      const pin = document.createElement('button');
      pin.className = 'label-pin';
      pin.textContent = info.name;
      pin.onclick = () => selectPart(entry);
      $('labels-layer').append(pin);

      row.append(selBtn, eyeBtn);
      $('parts').append(row);
      entry.row = row;
      entry.selBtn = selBtn;
      entry.eyeBtn = eyeBtn;
      entry.pin = pin;
    });

    $('status').hidden = true;
    updateUI();
  },
  undefined,
  e => {
    $('status').textContent = 'Le modèle n’a pas pu être chargé. Réessayez.';
    console.error(e);
  }
);

function selectPart(entry) {
  if (selectedObj === entry) entry = null;
  selectedObj = entry;
  if (!entry) isolateMode = false;

  objects.forEach(x => {
    const isSel = x === selectedObj;
    x.selBtn.classList.toggle('selected', isSel);
    x.pin.classList.toggle('selected', isSel);
  });

  if (selectedObj) {
    $('part-cat').textContent = selectedObj.info.cat;
    $('part-name').textContent = selectedObj.info.name;
    $('part-desc').textContent = selectedObj.info.desc;
    $('part-isolate').setAttribute('aria-pressed', String(isolateMode));
    $('part-card').hidden = false;
  } else {
    $('part-card').hidden = true;
  }
}

function updateUI() {
  const n = Math.round(target * 100);
  $('separation').value = n;
  $('amount').textContent = n + ' %';
  $('state').textContent = n ? 'Structures séparées' : 'Cœur assemblé';
  $('toggle').textContent = n ? '↶' : '▶';
  $('toggle').setAttribute('aria-label', n ? 'Réassembler les structures' : 'Séparer les structures');
}

function setCameraView(pos) {
  camAnim = { from: camera.position.clone(), to: new THREE.Vector3(...pos), t: 0 };
}

$('separation').oninput = e => {
  target = +e.target.value / 100;
  updateUI();
};
$('toggle').onclick = () => {
  target = target > 0.05 ? 0 : 1;
  updateUI();
};
$('labels-btn').onclick = () => {
  labelsOn = !labelsOn;
  $('labels-btn').setAttribute('aria-pressed', String(labelsOn));
  $('labels-layer').hidden = !labelsOn;
};
$('rotate-btn').onclick = () => {
  controls.autoRotate = !controls.autoRotate;
  $('rotate-btn').setAttribute('aria-pressed', String(controls.autoRotate));
};
$('part-close').onclick = () => selectPart(null);
$('part-isolate').onclick = () => {
  isolateMode = !isolateMode;
  $('part-isolate').setAttribute('aria-pressed', String(isolateMode));
};
$('part-hide').onclick = () => {
  if (!selectedObj) return;
  selectedObj.shown = false;
  selectedObj.eyeBtn.setAttribute('aria-pressed', 'false');
  selectPart(null);
};

$('reset').onclick = () => {
  target = 0;
  showCavities = false;
  isolateMode = false;
  controls.autoRotate = false;
  $('rotate-btn').setAttribute('aria-pressed', 'false');
  $('cavities').setAttribute('aria-pressed', 'false');
  objects.forEach(x => {
    x.shown = true;
    x.eyeBtn.setAttribute('aria-pressed', 'true');
    if (x.info.cavity) x.row.hidden = true;
  });
  selectPart(null);
  setCameraView([0, 0.25, 9.2]);
  updateUI();
};

$('cavities').onclick = () => {
  showCavities = !showCavities;
  $('cavities').setAttribute('aria-pressed', String(showCavities));
  objects.forEach(x => {
    if (x.info.cavity) x.row.hidden = !showCavities;
  });
  if (!showCavities && selectedObj?.info.cavity) selectPart(null);
};

$('recenter').onclick = () => setCameraView([0, 0.25, 9.2]);

document.querySelector('.view-presets').addEventListener('click', e => {
  const btn = e.target.closest('button[data-view]');
  if (!btn) return;
  const v = btn.dataset.view;
  if (v === 'front') setCameraView([0, 0.25, 9.2]);
  else if (v === 'back') setCameraView([0, 0.25, -9.2]);
  else if (v === 'top') setCameraView([0, 9.2, 0.6]);
});

const setSettings = open => {
  $('settings-panel').hidden = !open;
  $('settings-toggle').setAttribute('aria-expanded', String(open));
  if (!open) $('settings-toggle').focus({ preventScroll: true });
};
$('settings-toggle').onclick = () => setSettings($('settings-panel').hidden);
$('settings-close').onclick = () => setSettings(false);
$('fullscreen').onclick = async () => {
  const el = document.querySelector('.viewer');
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await el.requestFullscreen();
  } catch {
    document.body.classList.toggle('expanded');
  }
};

let downPos = null;
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', e => {
  downPos = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointermove', e => {
  if (!objects.length) return;
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const visibleMeshes = objects.filter(o => o.mesh.visible).map(o => o.mesh);
  const hits = raycaster.intersectObjects(visibleMeshes, false);
  hoveredObj = hits.length ? objects.find(o => o.mesh === hits[0].object) : null;
  canvas.style.cursor = hoveredObj ? 'pointer' : 'grab';
});
canvas.addEventListener('pointerup', e => {
  if (!downPos) return;
  const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  downPos = null;
  if (dist > 5) return;
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const visibleMeshes = objects.filter(o => o.mesh.visible).map(o => o.mesh);
  const hits = raycaster.intersectObjects(visibleMeshes, false);
  if (hits.length) {
    const hitEntry = objects.find(o => o.mesh === hits[0].object);
    if (hitEntry) selectPart(hitEntry);
  }
});

function resize() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  if (w < 1 || h < 1) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.zoom = Math.min(1, camera.aspect / 1.05);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
resize();

let last = 0;
renderer.setAnimationLoop(time => {
  const dt = last ? Math.min(0.1, (time - last) / 1000) : 0;
  last = time;

  amount = THREE.MathUtils.damp(amount, target, 6, dt);
  camera.zoom = Math.min(1, camera.aspect / 1.05) / (1 + 0.42 * amount);
  camera.updateProjectionMatrix();

  stars.rotation.y = Math.sin(time * 0.00006) * 0.2;
  stars.rotation.z = Math.sin(time * 0.00004) * 0.04;

  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 3.2);
    const k = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.from, camAnim.to, k);
    controls.target.set(0, 0, 0);
    if (camAnim.t >= 1) camAnim = null;
  }

  const w = stage.clientWidth;
  const h = stage.clientHeight;

  objects.forEach((p, idx) => {
    const vis = p.shown && (!p.info.cavity || showCavities) && !(showCavities && p.mesh.name === 'ventricular-wall');
    p.mesh.visible = vis;

    // Staggered spring-eased explosion + subtle organic rotation
    const stagger = p.info.stagger || 0;
    const localT = THREE.MathUtils.clamp((amount - stagger * 0.45) / (1 - stagger * 0.45), 0, 1);
    const eased = localT > 0 ? easeOutBack(localT) : 0;

    // Gentle floating breath when exploded
    const floatY = amount > 0.05 ? Math.sin(time * 0.0018 + idx * 0.9) * 0.015 * amount : 0;

    p.mesh.position
      .copy(p.base)
      .addScaledVector(new THREE.Vector3(...p.info.move), eased / scale);
    p.mesh.position.y += floatY / scale;

    const rot = p.info.rot || [0, 0, 0];
    p.mesh.rotation.set(
      p.baseRot.x + rot[0] * eased,
      p.baseRot.y + rot[1] * eased,
      p.baseRot.z + rot[2] * eased
    );

    const isSel = p === selectedObj;
    const isHover = p === hoveredObj;
    const ghosted = isolateMode && selectedObj && !isSel;
    p.mesh.material.opacity = ghosted ? 0.14 : 1;
    p.mesh.material.depthWrite = !ghosted;
    p.mesh.material.emissive.setHex(isSel ? 0x2f5bff : isHover ? 0x1d3566 : 0x000000);
    p.mesh.material.emissiveIntensity = isSel ? 0.48 : isHover ? 0.25 : 0;

    if (labelsOn && vis && !ghosted) {
      boxHelper.setFromObject(p.mesh);
      boxHelper.getCenter(centerHelper).project(camera);
      const onScreen = centerHelper.z >= -1 && centerHelper.z <= 1;
      p.pin.hidden = !onScreen;
      if (onScreen) {
        p.pin.style.left = ((centerHelper.x * 0.5 + 0.5) * w) + 'px';
        p.pin.style.top = ((-centerHelper.y * 0.5 + 0.5) * h) + 'px';
      }
    } else {
      p.pin.hidden = true;
    }
  });

  controls.update();
  renderer.render(scene, camera);
});
