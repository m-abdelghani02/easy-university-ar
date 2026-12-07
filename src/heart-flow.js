import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const SEGMENTS = 28;
const CHEVRONS_PER_SIDE = 4;
const PARTICLES_PER_SIDE = 10;

export const DEFAULT_FLOW_CONFIG = {
  right: {
    filling: [
      { id: 'inflow', label: 'Ostium veineux', anchor: 'atrium', offset: [0.45, 0.63, -0.71] },
      { id: 'atriumCenter', label: 'Oreillette droite', anchor: 'atrium', offset: [0.4, -0.28, -0.1] },
      { id: 'valve', label: 'Valve tricuspide', anchor: 'av', offset: [0, 0, 0] },
      { id: 'ventricleMid', label: 'Ventricule (haut)', anchor: 'av', offset: [0.19, -0.35, -0.03] },
      { id: 'ventricleDeep', label: 'Apex ventriculaire', anchor: 'av', offset: [0.32, -0.54, -0.02] }
    ],
    ejection: [
      { id: 'ventricleDeep', label: 'Ventricule (départ)', anchor: 'av', offset: [0.4, -0.54, -0.02] },
      { id: 'outflowMid', label: 'Chambre de chasse', anchor: 'outlet', offset: [0.06, -0.32, -0.02] },
      { id: 'valve', label: 'Valve pulmonaire', anchor: 'outlet', offset: [0, 0, 0] },
      { id: 'vesselExit', label: 'Tronc pulmonaire', anchor: 'outlet', offset: [0.38, 0.9, -0.04] }
    ],
    relaxation: [
      { id: 'inflow', label: 'Ostium veineux', anchor: 'atrium', offset: [0.45, 0.63, -0.71] },
      { id: 'atriumCenter', label: 'Oreillette droite', anchor: 'atrium', offset: [0.4, -0.28, -0.1] },
      { id: 'valve', label: 'Valve tricuspide', anchor: 'av', offset: [0, 0, 0] },
      { id: 'ventricleMid', label: 'Ventricule (haut)', anchor: 'av', offset: [0.19, -0.35, -0.03] },
      { id: 'ventricleDeep', label: 'Apex ventriculaire', anchor: 'av', offset: [0.32, -0.54, -0.02] }
    ]
  },
  left: {
    filling: [
      { id: 'inflow', label: 'Veine pulmonaire', anchor: 'atrium', offset: [0.13, 0.01, -0.56] },
      { id: 'atriumCenter', label: 'Oreillette gauche', anchor: 'atrium', offset: [-0.15, -0.31, -0.47] },
      { id: 'valve', label: 'Valve mitrale', anchor: 'av', offset: [0, 0, 0] },
      { id: 'ventricleMid', label: 'Ventricule (haut)', anchor: 'av', offset: [0.05, -0.29, -0.03] },
      { id: 'ventricleDeep', label: 'Apex ventriculaire', anchor: 'av', offset: [0.06, -0.52, -0.02] }
    ],
    ejection: [
      { id: 'ventricleDeep', label: 'Ventricule (départ)', anchor: 'av', offset: [0.06, -0.52, -0.02] },
      { id: 'outflowMid', label: 'Chambre de chasse', anchor: 'outlet', offset: [0.19, -0.27, -0.02] },
      { id: 'valve', label: 'Valve aortique', anchor: 'outlet', offset: [0, 0, 0] },
      { id: 'vesselExit', label: 'Aorte ascendante', anchor: 'outlet', offset: [-0.06, 0.48, -0.04] }
    ],
    relaxation: [
      { id: 'inflow', label: 'Veine pulmonaire', anchor: 'atrium', offset: [0.13, 0.01, -0.56] },
      { id: 'atriumCenter', label: 'Oreillette gauche', anchor: 'atrium', offset: [-0.15, -0.31, -0.47] },
      { id: 'valve', label: 'Valve mitrale', anchor: 'av', offset: [0, 0, 0] },
      { id: 'ventricleMid', label: 'Ventricule (haut)', anchor: 'av', offset: [0.05, -0.29, -0.03] },
      { id: 'ventricleDeep', label: 'Apex ventriculaire', anchor: 'av', offset: [0.06, -0.52, -0.02] }
    ]
  }
};

export function cloneFlowConfig(cfg = DEFAULT_FLOW_CONFIG) {
  return JSON.parse(JSON.stringify(cfg));
}

function createDartGeometry() {
  const pts = [
    new THREE.Vector2(0.0, 0.13),
    new THREE.Vector2(0.028, 0.08),
    new THREE.Vector2(0.068, -0.02),
    new THREE.Vector2(0.062, -0.045),
    new THREE.Vector2(0.024, -0.022),
    new THREE.Vector2(0.022, -0.095),
    new THREE.Vector2(0.0, -0.105)
  ];
  const geo = new THREE.LatheGeometry(pts, 16);
  geo.computeVertexNormals();
  return geo;
}

function createSideSystem(primaryHex, glowHex, coreHex) {
  const group = new THREE.Group();

  const tubeMat = new THREE.MeshBasicMaterial({
    color: glowHex,
    transparent: true,
    opacity: 0.24,
    depthTest: true,
    depthWrite: false,
    toneMapped: false
  });
  const tube = new THREE.Mesh(new THREE.BufferGeometry(), tubeMat);
  tube.renderOrder = 2;
  group.add(tube);

  const coreTubeMat = new THREE.MeshBasicMaterial({
    color: coreHex,
    transparent: true,
    opacity: 0.45,
    depthTest: true,
    depthWrite: false,
    toneMapped: false
  });
  const coreTube = new THREE.Mesh(new THREE.BufferGeometry(), coreTubeMat);
  coreTube.renderOrder = 3;
  group.add(coreTube);

  const dartGeo = createDartGeometry();
  const chevrons = [];
  for (let i = 0; i < CHEVRONS_PER_SIDE; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: primaryHex,
      emissive: primaryHex,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.05,
      transparent: true,
      opacity: 0.96,
      depthTest: true,
      depthWrite: true
    });
    const mesh = new THREE.Mesh(dartGeo, mat);
    mesh.renderOrder = 4;
    group.add(mesh);
    chevrons.push({ mesh, mat });
  }

  const beadGeo = new THREE.SphereGeometry(0.022, 10, 10);
  const particles = [];
  for (let i = 0; i < PARTICLES_PER_SIDE; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: coreHex,
      transparent: true,
      opacity: 0.8,
      depthTest: true,
      depthWrite: false,
      toneMapped: false
    });
    const mesh = new THREE.Mesh(beadGeo, mat);
    mesh.renderOrder = 3;
    group.add(mesh);
    particles.push({ mesh, mat });
  }

  const ringGeo = new THREE.RingGeometry(0.08, 0.13, 28);
  const ringMat = new THREE.MeshBasicMaterial({
    color: primaryHex,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthTest: true,
    depthWrite: false,
    toneMapped: false
  });
  const pulseRing = new THREE.Mesh(ringGeo, ringMat);
  pulseRing.renderOrder = 4;
  pulseRing.visible = false;
  group.add(pulseRing);

  return { group, tube, tubeMat, coreTube, coreTubeMat, chevrons, particles, pulseRing, ringMat, dartGeo, beadGeo, ringGeo };
}

export class HeartFlow {
  constructor(parent) {
    this.root = new THREE.Group();
    this.root.visible = false;
    parent.add(this.root);

    this.config = cloneFlowConfig(DEFAULT_FLOW_CONFIG);
    this.right = createSideSystem(0x38d9ff, 0x0ea5e9, 0xcffafe);
    this.left = createSideSystem(0xff5247, 0xef4444, 0xffe4e1);
    this.root.add(this.right.group, this.left.group);

    // Optional editor control-point markers
    this.markerGroup = new THREE.Group();
    this.markerGeo = new THREE.SphereGeometry(0.042, 12, 12);
    this.markers = [];
    this.editorState = null; // { side: 'right'|'left', phaseKey: 'filling'|'ejection'|'relaxation', index: 0 }
    this.root.add(this.markerGroup);

    this.flowClock = 0;
  }

  _midpoint(localPos, names) {
    const pts = names.map(localPos).filter(Boolean);
    if (!pts.length) return null;
    const sum = new THREE.Vector3();
    for (const p of pts) sum.add(p);
    return sum.multiplyScalar(1 / pts.length);
  }

  _anchors(rightSide, localPos) {
    const atrium = localPos(rightSide ? 'right_atrium_jnt' : 'left_atrium_jnt');
    const av = this._midpoint(
      localPos,
      rightSide
        ? ['left_tricuspid_valve_jnt', 'right_tricuspid_valve_jnt']
        : ['left_mitral_valve_jnt', 'right_mitral_valve_jnt']
    );
    const outlet = this._midpoint(
      localPos,
      rightSide
        ? ['left_pulmonary_valve_jnt', 'right_pulmonary_valve_jnt']
        : ['aortic_valve_01_jnt', 'aortic_valve_02_jnt', 'aortic_valve_03_jnt']
    );
    if (!atrium || !av || !outlet) return null;
    return { atrium, av, outlet };
  }

  _buildCurveByKey(rightSide, phaseKey, localPos) {
    const anchors = this._anchors(rightSide, localPos);
    if (!anchors) return null;
    const sideKey = rightSide ? 'right' : 'left';
    const specs = this.config[sideKey][phaseKey];
    return specs.map(spec => anchors[spec.anchor].clone().add(new THREE.Vector3(...spec.offset)));
  }

  _buildCurvePoints(rightSide, phase, localPos) {
    const anchors = this._anchors(rightSide, localPos);
    if (!anchors) return null;

    const sideKey = rightSide ? 'right' : 'left';
    if (phase === 1) {
      const pts = this.config[sideKey].filling;
      const deep = anchors[pts[4].anchor].clone().add(new THREE.Vector3(...pts[4].offset));
      const mid = anchors[pts[3].anchor].clone().add(new THREE.Vector3(...pts[3].offset));
      return { center: mid.lerp(deep, 0.35) };
    }

    const phaseKey = phase === 0 ? 'filling' : phase === 2 ? 'ejection' : 'relaxation';
    return this._buildCurveByKey(rightSide, phaseKey, localPos);
  }

  _morphCurves(ptsA, ptsB, alpha) {
    const curveA = new THREE.CatmullRomCurve3(ptsA, false, 'catmullrom', 0.45);
    const curveB = new THREE.CatmullRomCurve3(ptsB, false, 'catmullrom', 0.45);
    const samples = 16;
    const out = [];
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      out.push(curveA.getPointAt(u).lerp(curveB.getPointAt(u), alpha));
    }
    return out;
  }

  _updateMarkers(phase, localPos) {
    if (!this.editorState || phase === 1) {
      this.markerGroup.visible = false;
      return;
    }
    const { side, phaseKey, index } = this.editorState;
    const activePhaseKey = phase === 0 ? 'filling' : phase === 2 ? 'ejection' : 'relaxation';
    if (activePhaseKey !== phaseKey) {
      this.markerGroup.visible = false;
      return;
    }
    const pts = this._buildCurvePoints(side === 'right', phase, localPos);
    if (!Array.isArray(pts)) {
      this.markerGroup.visible = false;
      return;
    }
    this.markerGroup.visible = true;
    while (this.markers.length < pts.length) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfacc15, depthTest: false, depthWrite: false, toneMapped: false });
      const mesh = new THREE.Mesh(this.markerGeo, mat);
      mesh.renderOrder = 200;
      this.markerGroup.add(mesh);
      this.markers.push({ mesh, mat });
    }
    this.markers.forEach((m, i) => {
      if (i < pts.length) {
        m.mesh.visible = true;
        m.mesh.position.copy(pts[i]);
        const selected = i === index;
        m.mesh.scale.setScalar(selected ? 1.45 : 0.85);
        m.mat.color.setHex(selected ? 0xfacc15 : 0xffffff);
        m.mat.opacity = selected ? 1 : 0.65;
      } else {
        m.mesh.visible = false;
      }
    });
  }

  _updateSide(side, rightSide, phase, progress, playing, localPos) {
    const fillingPts = this._buildCurveByKey(rightSide, 'filling', localPos);
    const ejectionPts = this._buildCurveByKey(rightSide, 'ejection', localPos);
    const relaxationPts = this._buildCurveByKey(rightSide, 'relaxation', localPos);
    if (!fillingPts || !ejectionPts || !relaxationPts) {
      side.group.visible = false;
      return;
    }
    side.group.visible = true;

    let curvePts = null;
    let streamOpacity = 1;
    let pulseOpacity = 0;
    let pulseProgress = 0;
    let isStrong = phase === 0 || phase === 2;
    let speed = phase === 2 ? 1.55 : phase === 0 ? 1.15 : 0.75;

    if (playing) {
      if (progress >= 0.90 || progress < 0.44) {
        // Relaxation (0.90->1.00) -> Filling (0.00->0.50): both share the exact same path,
        // so it fades in smoothly after S2 and flows continuously into diastole with zero seam.
        curvePts = fillingPts;
        isStrong = progress < 0.50;
        speed = progress < 0.50 ? 1.15 : 0.85;
        streamOpacity = progress >= 0.90 ? THREE.MathUtils.smoothstep(progress, 0.90, 0.95) : 1;
      } else if (progress < 0.52) {
        // Filling tapers out smoothly as AV valves close (S1)
        curvePts = fillingPts;
        isStrong = true;
        speed = 1.15;
        streamOpacity = 1 - THREE.MathUtils.smoothstep(progress, 0.44, 0.51);
      } else if (progress < 0.58) {
        // Isovolumetric Contraction: valves closed, gentle ventricular pressure pulse
        const u = (progress - 0.50) / 0.10;
        pulseOpacity = Math.sin(Math.PI * u) * 0.72;
        pulseProgress = u;
        streamOpacity = 0;
      } else if (progress < 0.90) {
        // Ejection: fades in smoothly as semilunar valves open, tapers out as S2 closes
        curvePts = ejectionPts;
        isStrong = true;
        speed = 1.55;
        const fadeIn = THREE.MathUtils.smoothstep(progress, 0.58, 0.65);
        const fadeOut = 1 - THREE.MathUtils.smoothstep(progress, 0.84, 0.90);
        streamOpacity = fadeIn * fadeOut;
        if (progress <= 0.60) {
          const u = (progress - 0.50) / 0.10;
          pulseOpacity = Math.sin(Math.PI * u) * 0.72;
          pulseProgress = u;
        }
      }
    } else {
      // Paused / scrubbing / editor mode: show exact phase cleanly
      if (phase === 1) {
        streamOpacity = 0;
        pulseProgress = (this.flowClock * 1.2) % 1;
        pulseOpacity = Math.sin(Math.PI * pulseProgress) * 0.72;
      } else {
        curvePts = phase === 0 ? fillingPts : phase === 2 ? ejectionPts : relaxationPts;
      }
    }

    if (pulseOpacity > 0.01) {
      const center = fillingPts[3].clone().lerp(fillingPts[4], 0.35);
      side.pulseRing.visible = true;
      side.pulseRing.position.copy(center);
      const s = 0.68 + pulseProgress * 0.85;
      side.pulseRing.scale.setScalar(s);
      side.ringMat.opacity = pulseOpacity;
    } else {
      side.pulseRing.visible = false;
    }

    if (!curvePts) {
      side.tube.visible = false;
      side.coreTube.visible = false;
      for (const c of side.chevrons) c.mesh.visible = false;
      for (const p of side.particles) p.mesh.visible = false;
      return;
    }

    const curve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.45);

    side.tube.visible = true;
    side.coreTube.visible = true;
    side.tube.geometry.dispose();
    side.coreTube.geometry.dispose();
    const tubeRadius = isStrong ? 0.042 : 0.028;
    side.tube.geometry = new THREE.TubeGeometry(curve, SEGMENTS, tubeRadius, 8, false);
    side.coreTube.geometry = new THREE.TubeGeometry(curve, SEGMENTS, tubeRadius * 0.36, 6, false);

    const strength = isStrong ? 1 : 0.72;
    side.tubeMat.opacity = 0.24 * strength * streamOpacity;
    side.coreTubeMat.opacity = 0.45 * strength * streamOpacity;

    const stream = (this.flowClock * speed) % 1;

    const tangent = new THREE.Vector3();
    const quat = new THREE.Quaternion();

    for (let i = 0; i < side.chevrons.length; i++) {
      const c = side.chevrons[i];
      const t = (stream + i / side.chevrons.length) % 1;
      const edgeFade = THREE.MathUtils.smoothstep(t, 0, 0.16) * (1 - THREE.MathUtils.smoothstep(t, 0.84, 1));
      const scale = (isStrong ? 0.95 : 0.72) * (0.65 + 0.45 * edgeFade);

      curve.getPointAt(t, c.mesh.position);
      curve.getTangentAt(t, tangent).normalize();
      quat.setFromUnitVectors(UP, tangent);
      c.mesh.quaternion.copy(quat);
      c.mesh.scale.setScalar(scale);
      c.mesh.visible = streamOpacity > 0.01;
      c.mat.opacity = 0.96 * edgeFade * streamOpacity * strength;
    }

    for (let i = 0; i < side.particles.length; i++) {
      const p = side.particles[i];
      const t = (stream * 1.35 + i / side.particles.length) % 1;
      const edgeFade = THREE.MathUtils.smoothstep(t, 0, 0.14) * (1 - THREE.MathUtils.smoothstep(t, 0.86, 1));
      curve.getPointAt(t, p.mesh.position);
      const jitter = Math.sin(i * 2.7 + this.flowClock * 6) * 0.015;
      p.mesh.position.x += jitter;
      p.mesh.scale.setScalar((isStrong ? 0.88 : 0.65) * (0.5 + 0.5 * edgeFade));
      p.mesh.visible = streamOpacity > 0.01;
      p.mat.opacity = 0.75 * edgeFade * streamOpacity * strength;
    }
  }

  update(visible, phase, progress, playing, dt, localPos) {
    this.root.visible = visible;
    if (!visible) return;
    this.flowClock += dt;
    this._updateSide(this.right, true, phase, progress, playing, localPos);
    this._updateSide(this.left, false, phase, progress, playing, localPos);
    this._updateMarkers(phase, localPos);
  }

  dispose() {
    for (const side of [this.right, this.left]) {
      side.tube.geometry.dispose();
      side.tubeMat.dispose();
      side.coreTube.geometry.dispose();
      side.coreTubeMat.dispose();
      side.dartGeo.dispose();
      side.beadGeo.dispose();
      side.ringGeo.dispose();
      side.ringMat.dispose();
      for (const c of side.chevrons) c.mat.dispose();
      for (const p of side.particles) p.mat.dispose();
    }
    this.markerGeo.dispose();
    for (const m of this.markers) m.mat.dispose();
    this.root.removeFromParent();
  }
}
