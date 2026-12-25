import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => v * v * (3 - 2 * v);
const pop = (v) => 1 + 2.7 * Math.pow(v - 1, 3) + 1.7 * Math.pow(v - 1, 2);

function texture(draw, rx = 1, ry = 1) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  draw(c.getContext("2d"));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}
const wood = (base, rx, ry) => texture((g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 500; i++) {
    g.strokeStyle = `rgba(${Math.random() < 0.5 ? "20,8,2" : "210,150,90"},${rand(0.04, 0.2)})`;
    g.lineWidth = rand(1, 4);
    const y = rand(0, 512);
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + rand(-9, 9), 340, y + rand(-9, 9), 512, y); g.stroke();
  }
  g.fillStyle = "#1b0c05";
  for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 2, 512);
}, rx, ry);

export function createScene(host, onChange) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#05070f");
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.18;
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 80);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.55, 0.5, 0.9));
  composer.addPass(new OutputPass());

  const mat = (o) => new THREE.MeshStandardMaterial(o);
  function mesh(geo, material, x, y, z, parent = scene) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const box = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, r);
  const reveals = [];
  function group(delay, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(0.001);
    scene.add(g);
    reveals.push({ g, delay });
    return g;
  }

  // room
  mesh(new THREE.PlaneGeometry(30, 30), mat({ map: wood("#5a3319", 6, 6), roughness: 0.5 }), 0, 0, 0).rotation.x = -Math.PI / 2;
  mesh(new THREE.PlaneGeometry(30, 16), mat({ color: "#4a1f24", roughness: 0.95 }), 0, 8, -3.2);
  mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.03, 64), mat({ color: "#7d1523", roughness: 1 }), 0, 0.02, 0);
  scene.add(new THREE.HemisphereLight("#8fa8ff", "#2a140a", 0.35));
  const moon = new THREE.DirectionalLight("#b8c8ff", 0.8);
  moon.position.set(-4, 7, 5);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -5, right: 5, top: 6, bottom: -3 });
  moon.shadow.bias = -0.001;
  scene.add(moon);

  // window and snow
  const sky = texture((g) => {
    const s = g.createLinearGradient(0, 0, 0, 512);
    s.addColorStop(0, "#071233"); s.addColorStop(1, "#365a94");
    g.fillStyle = s; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#fff8dc"; g.beginPath(); g.arc(380, 110, 42, 0, 7); g.fill();
    g.fillStyle = "#dbe6f7"; g.beginPath(); g.moveTo(0, 420);
    g.quadraticCurveTo(150, 320, 300, 430); g.quadraticCurveTo(420, 370, 512, 410);
    g.lineTo(512, 512); g.lineTo(0, 512); g.fill();
  });
  const win = group(0, -1.15, 3.1, -3.12);
  mesh(new THREE.PlaneGeometry(1.5, 1.8), new THREE.MeshBasicMaterial({ map: sky }), 0, 0, 0, win);
  const trim = mat({ color: "#e9dfca", roughness: 0.4 });
  [[0, 0.93, 1.7, 0.12], [0, -0.93, 1.8, 0.14], [-0.78, 0, 0.12, 1.9], [0.78, 0, 0.12, 1.9], [0, 0, 0.05, 1.8], [0, 0, 1.5, 0.05]]
    .forEach(([x, y, w, h]) => mesh(box(w, h, 0.14), trim, x, y, 0.05, win));
  const snowPos = new Float32Array(300 * 3).map((_, i) => [rand(-0.73, 0.73), rand(-0.88, 0.88), 0.02][i % 3]);
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  win.add(new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: "#fff", size: 0.025 })));

  // tree
  const tree = group(0.4, 0.75, 0, -1.4);
  mesh(new THREE.CylinderGeometry(0.1, 0.18, 3.6, 12), mat({ color: "#3b2414", roughness: 1 }), 0, 1.8, 0, tree);
  const COUNT = 190, PER = 60;
  const needles = new THREE.InstancedMesh(new THREE.ConeGeometry(0.012, 0.17, 3), mat({ roughness: 0.75 }), COUNT * PER);
  const dummy = new THREE.Object3D(), color = new THREE.Color(), up = V(0, 1, 0);
  const tips = [];
  for (let b = 0; b < COUNT; b++) {
    const t = b / COUNT, a = b * 2.39996, len = (1 - t) * 1.35 + 0.12;
    const start = V(0, 0.55 + t * 3.25, 0);
    const dir = V(Math.cos(a), 0, Math.sin(a));
    const end = start.clone().addScaledVector(dir, len * rand(0.85, 1.1));
    end.y -= len * 0.22;
    tips.push(end);
    for (let n = 0; n < PER; n++) {
      const s = rand(0.15, 1.05);
      dummy.position.lerpVectors(start, end, s).add(V(rand(-0.07, 0.07), rand(-0.05, 0.05), rand(-0.07, 0.07)));
      dummy.quaternion.setFromUnitVectors(up, V(dir.x + rand(-1, 1), rand(-0.5, 0.8), dir.z + rand(-1, 1)).normalize());
      dummy.updateMatrix();
      needles.setMatrixAt(b * PER + n, dummy.matrix);
      needles.setColorAt(b * PER + n, color.setHSL(rand(0.34, 0.42), rand(0.45, 0.7), 0.07 + s * 0.14));
    }
  }
  needles.castShadow = needles.receiveShadow = true;
  tree.add(needles);
  const baubles = ["#c3142d", "#d9a62e", "#dfe6ee"].map((c) => mat({ color: c, metalness: 1, roughness: 0.18, envMap: scene.environment, envMapIntensity: 0.9 }));
  tips.filter((_, i) => i % 5 === 2).forEach((p, i) =>
    mesh(new THREE.SphereGeometry(rand(0.065, 0.095), 24, 16), baubles[i % 3], p.x, p.y - 0.06, p.z, tree));
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial(), 220);
  for (let i = 0; i < 220; i++) {
    const t = i / 220, a = t * Math.PI * 17, r = (1 - t) * 1.3 + 0.1;
    dummy.position.set(Math.cos(a) * r, 0.45 + t * 3.25 + Math.sin(i) * 0.03, Math.sin(a) * r);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
    bulbs.setColorAt(i, color.set("#000"));
  }
  tree.add(bulbs);
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 + Math.PI / 2, r = i % 2 ? 0.1 : 0.25;
    star[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  mesh(new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelSize: 0.015, bevelThickness: 0.015 }),
    mat({ color: "#ffd56a", emissive: "#ffb52e", emissiveIntensity: 2.5 }), 0, 4, 0, tree);
  const treeGlow = new THREE.PointLight("#ffb35c", 0, 6);
  treeGlow.position.set(0.75, 2, 0.1);
  scene.add(treeGlow);

  // gifts: patterned paper, satin ribbon, looped bow
  function gift(delay, x, z, w, h, paper, ink, ribbon, turn) {
    const g = group(delay, x, 0, z);
    g.rotation.y = turn;
    const print = texture((c) => {
      c.fillStyle = paper; c.fillRect(0, 0, 512, 512);
      c.fillStyle = ink;
      for (let i = 0; i < 64; i++) {
        c.beginPath();
        c.arc((i % 8) * 64 + (Math.floor(i / 8) % 2) * 32 + 16, Math.floor(i / 8) * 64 + 32, 7, 0, 7);
        c.fill();
      }
    });
    const wrap = mat({ map: print, roughness: 0.35, metalness: 0.15 });
    const satin = new THREE.MeshPhysicalMaterial({ color: ribbon, roughness: 0.3, metalness: 0.5, clearcoat: 1 });
    mesh(box(w, h, w), wrap, 0, h / 2, 0, g);
    mesh(box(w + 0.04, h * 0.18, w + 0.04), wrap, 0, h * 0.91, 0, g);
    mesh(box(w * 0.16, h + 0.03, w + 0.055), satin, 0, h / 2, 0, g);
    mesh(box(w + 0.055, h + 0.03, w * 0.16), satin, 0, h / 2, 0, g);
    [-1, 1].forEach((s) => {
      const loop = mesh(new THREE.TorusGeometry(w * 0.14, w * 0.04, 10, 32), satin, s * w * 0.13, h + w * 0.1, 0, g);
      loop.scale.set(1, 0.65, 1.8);
      loop.rotation.z = s * -0.45;
    });
    mesh(new THREE.SphereGeometry(w * 0.07, 16, 12), satin, 0, h + 0.05, 0, g);
  }
  gift(0.9, 1.25, 0.2, 0.7, 0.52, "#a50f26", "#f2d68a", "#e8bd55", 0.35);
  gift(1.1, 0.35, -0.1, 0.52, 0.7, "#0f5a42", "#e9e2cc", "#c9142f", -0.3);
  gift(1.3, 0.9, 0.85, 0.42, 0.34, "#e9e2cc", "#a50f26", "#12684a", 0.6);

  gift(1.4, -1.15, -1.2, 0.6, 0.6, "#1c3f8f", "#dfe6ee", "#dfe6ee", 0.2);
  gift(1.5, 1.6, -0.7, 0.46, 0.5, "#d9a62e", "#fff3cf", "#a50f26", -0.5);
  gift(1.6, 0.1, -0.75, 0.4, 0.36, "#6d1f6b", "#f2d68a", "#e8bd55", 0.7);
  gift(1.7, 0.3, 0.9, 0.34, 0.26, "#1c3f8f", "#ffffff", "#c9142f", -0.4);
  gift(1.8, 1.25, 1.1, 0.46, 0.36, "#0f5a42", "#f2d68a", "#e8bd55", 0.15);
  gift(1.9, -0.25, 1.75, 0.32, 0.3, "#a50f26", "#ffffff", "#e9e2cc", 0.5);
  gift(2.0, -1.05, 1.7, 0.4, 0.28, "#d9a62e", "#a50f26", "#12684a", -0.25);

  // table and candles
  const table = group(0.7, -0.85, 0, 0.5);
  const oak = mat({ map: wood("#7a4a24", 1, 1), roughness: 0.3 });
  mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.09, 64), oak, 0, 1, 0, table);
  mesh(new THREE.CylinderGeometry(0.07, 0.11, 1, 24), oak, 0, 0.5, 0, table);
  mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.07, 48), oak, 0, 0.04, 0, table);
  const brass = mat({ color: "#c79a45", metalness: 1, roughness: 0.25, envMap: scene.environment, envMapIntensity: 0.7 });
  const flameGeo = new THREE.LatheGeometry(
    [[0, 0], [0.035, 0.02], [0.048, 0.06], [0.032, 0.12], [0.012, 0.18], [0, 0.22]].map((p) => new THREE.Vector2(...p)), 24);
  const candles = [[-0.42, 0.62, 0.05], [0, 0.88, -0.15], [0.4, 0.46, 0.12]].map(([x, h, z]) => {
    mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.05, 32), brass, x, 1.07, z, table);
    mesh(new THREE.CylinderGeometry(0.1, 0.105, h, 32),
      new THREE.MeshPhysicalMaterial({ color: "#f4e8cc", roughness: 0.45, clearcoat: 0.3, emissive: "#ff8a2a", emissiveIntensity: 0 }),
      x, 1.09 + h / 2, z, table);
    const wax = table.children[table.children.length - 1];
    mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8), mat({ color: "#1a100a" }), x, 1.12 + h, z, table);
    const flame = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.2, 0.5), transparent: true, opacity: 0.95 }));
    flame.position.set(x, 1.13 + h, z);
    const light = new THREE.PointLight("#ff9a3c", 0, 9);
    light.position.set(x, 1.3 + h, z + 0.1);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.38, h + 0.6, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(x, 1.25 + h / 2, z);
    table.add(flame, light, hit);
    return { wax, flame, light, hit, level: 0 };
  });

  // front door
  const door = new THREE.Group();
  scene.add(door);
  const dark = mat({ map: wood("#5a1a14", 1, 1), roughness: 0.32 });
  const wallMat = mat({ color: "#141a2b", roughness: 1 });
  [[-5.9, 0, 10, 20], [5.9, 0, 10, 20], [0, 6.9, 1.8, 10], [0, -6.9, 1.8, 10]]
    .forEach(([x, y, w, h]) => mesh(new THREE.PlaneGeometry(w, h), wallMat, x, y, 0, door));
  const hinge = new THREE.Group();
  hinge.position.x = -0.9;
  door.add(hinge);
  mesh(box(1.8, 3.8, 0.12), dark, 0.9, 0, 0, hinge);
  [[0.48, 0.9], [1.32, 0.9], [0.48, -0.95], [1.32, -0.95]].forEach(([x, y]) => {
    mesh(box(0.54, 1.3, 0.05), dark, x, y, 0.07, hinge);
    [-0.32, 0.32].forEach((dx) => mesh(box(0.06, 1.46, 0.09), dark, x + dx, y, 0.08, hinge));
    [-0.7, 0.7].forEach((dy) => mesh(box(0.7, 0.06, 0.09), dark, x, y + dy, 0.08, hinge));
  });
  mesh(new THREE.SphereGeometry(0.07, 24, 16), brass, 1.6, -0.15, 0.18, hinge);
  mesh(new THREE.TorusGeometry(0.11, 0.022, 12, 32), brass, 0.9, -0.12, 0.16, hinge);
  [-1, 1].forEach((x) => mesh(box(0.1, 3.95, 0.2), trim, x * 0.97, 0, 0.02, door));
  mesh(box(2.04, 0.1, 0.2), trim, 0, 1.96, 0.02, door);

  const glows = ["#ffb545", "#ff4d4d", "#ffe9b0"].map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.5) }));
  const bulbGeo = new THREE.SphereGeometry(0.018, 8, 8), ballGeo = new THREE.SphereGeometry(0.055, 20, 14);
  // fir garland along any path, with lights and baubles
  function garland(curve, parent, count, thick) {
    const fir = new THREE.InstancedMesh(new THREE.ConeGeometry(0.008, 0.13, 3), mat({ roughness: 0.75 }), count);
    for (let i = 0; i < count; i++) {
      dummy.position.copy(curve.getPointAt(i / count)).add(V(rand(-thick, thick), rand(-thick, thick), rand(-thick, thick)));
      dummy.quaternion.setFromUnitVectors(up, V(rand(-1, 1), rand(-1, 1), rand(-0.4, 1)).normalize());
      dummy.updateMatrix();
      fir.setMatrixAt(i, dummy.matrix);
      fir.setColorAt(i, color.setHSL(rand(0.34, 0.41), 0.6, rand(0.08, 0.22)));
    }
    parent.add(fir);
    const n = Math.round(curve.getLength() * 9);
    for (let i = 0; i < n; i++) {
      const at = curve.getPointAt((i + 0.5) / n);
      mesh(bulbGeo, glows[i % 3], at.x + rand(-0.05, 0.05), at.y + rand(-0.05, 0.05), at.z + thick + 0.03, parent);
      if (i % 3 === 0) mesh(ballGeo, baubles[(i / 3) % 2], at.x, at.y, at.z + thick, parent);
    }
  }
  function bow(x, y, z, parent) {
    const red = new THREE.MeshPhysicalMaterial({ color: "#b80f2b", roughness: 0.35, clearcoat: 1 });
    [-1, 1].forEach((side) => {
      const loop = mesh(new THREE.TorusGeometry(0.11, 0.038, 10, 32), red, x + side * 0.11, y, z, parent);
      loop.scale.y = 0.6;
      loop.rotation.z = side * 0.3;
      mesh(box(0.08, 0.32, 0.02), red, x + side * 0.07, y - 0.18, z, parent).rotation.z = side * 0.35;
    });
    mesh(new THREE.SphereGeometry(0.055, 16, 12), red, x, y, z + 0.02, parent);
  }
  const frame = new THREE.CurvePath();
  const corners = [V(-0.95, -1.9, 0.16), V(-0.95, 1.9, 0.16), V(0.95, 1.9, 0.16), V(0.95, -1.9, 0.16)];
  for (let i = 0; i < 3; i++) frame.add(new THREE.LineCurve3(corners[i], corners[i + 1]));
  garland(frame, door, 4200, 0.07);
  const ring = new THREE.CatmullRomCurve3([...Array(16)].map((_, i) =>
    V(0.9 + Math.cos((i / 16) * Math.PI * 2) * 0.38, 0.75 + Math.sin((i / 16) * Math.PI * 2) * 0.38, 0.19)), true);
  garland(ring, hinge, 1800, 0.075);
  bow(0.9, 0.36, 0.34, hinge);
  bow(0, 1.86, 0.34, door);
  const porch = new THREE.PointLight("#ffc98a", 7, 7);
  porch.position.set(0.3, 1.5, 1.5);
  door.add(porch);

  // sound
  let audio;
  function tone(freq, at, length, volume, type = "sine") {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + length);
  }

  // music: "Jingle Bells" (1857, public domain). [note, beats]
  const E = 659, F = 698, G = 784, C = 523, D = 587;
  const TUNE = [[E,1],[E,1],[E,2],[E,1],[E,1],[E,2],[E,1],[G,1],[C,1.5],[D,.5],[E,4],
    [F,1],[F,1],[F,1.5],[F,.5],[F,1],[E,1],[E,1],[E,.5],[E,.5],[E,1],[D,1],[D,1],[E,1],[D,2],[G,2],
    [E,1],[E,1],[E,2],[E,1],[E,1],[E,2],[E,1],[G,1],[C,1.5],[D,.5],[E,4],
    [F,1],[F,1],[F,1.5],[F,.5],[F,1],[E,1],[E,1],[E,.5],[E,.5],[G,1],[G,1],[F,1],[D,1],[C,4]];
  const BEAT = 0.27;
  let loop, songStart = 0;
  // candles ring notes from the chord the carol is playing, on the beat
  function candleChime(i, on) {
    const length = TUNE.reduce((sum, n) => sum + n[1], 0) * BEAT + 1.5;
    const since = Math.max(0, audio.currentTime - songStart);
    const wait = audio.currentTime < songStart ? 0 : BEAT - (since % BEAT);
    let beat = ((since + wait) % length) / BEAT;
    const playing = TUNE.find((n) => (beat -= n[1]) < 0)?.[0] ?? C;
    const chord = playing === F ? [698, 880, 1047] : playing === D ? [784, 988, 1175] : [1047, 1319, 1568];
    const note = chord[i] * (on ? 1 : 0.5);
    tone(note, wait, 1.4, on ? 0.1 : 0.05);
    tone(note * 2, wait, 0.5, 0.02);
  }
  function playSong(delay) {
    songStart = audio.currentTime + delay;
    let at = delay;
    TUNE.forEach(([note, beats]) => {
      tone(note, at, beats * BEAT + 0.25, 0.09);
      tone(note * 2, at, 0.3, 0.025); // bell shimmer
      at += beats * BEAT;
    });
    loop = setTimeout(() => playSong(0), (at + 1.5) * 1000);
  }

  let distance = 10, knockedAt = null;
  const lit = [false, false, false];
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    distance = Math.max(8.5, 2 / (Math.tan(Math.PI * 25 / 180) * camera.aspect));
    door.position.set(0, 2.4, distance + 1);
  }
  resize();
  addEventListener("resize", resize);

  const ray = new THREE.Raycaster();
  function tap(e) {
    if (knockedAt === null || (performance.now() - knockedAt) / 1000 < 5) return;
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const found = ray.intersectObjects(candles.map((c) => c.hit))[0];
    if (!found) return;
    const i = candles.findIndex((c) => c.hit === found.object);
    lit[i] = !lit[i];
    candleChime(i, lit[i]);
    onChange([...lit]);
  }
  renderer.domElement.addEventListener("pointerup", tap);

  renderer.setAnimationLoop((ms) => {
    const time = ms / 1000;
    const t = knockedAt === null ? 0 : (performance.now() - knockedAt) / 1000;
    hinge.rotation.y = ease(clamp((t - 1.3) / 1.6)) * 1.9 + (t < 1.1 ? Math.max(0, Math.sin(t * 18)) * 0.012 : 0);
    camera.position.set(0, 2.6, distance + 6 * (1 - ease(clamp((t - 2) / 2.6))));
    camera.lookAt(0, 2.1, 0);
    door.visible = t < 4.6;
    reveals.forEach(({ g, delay }) => g.scale.setScalar(Math.max(0.001, pop(clamp((t - 2.6 - delay) / 0.9)))));
    const on = clamp((t - 3.8) / 2);
    for (let i = 0; i < 220; i++) {
      const k = i / 220 < on ? 1.8 + Math.sin(time * 3 + i * 1.7) * 1.2 : 0;
      bulbs.setColorAt(i, color.set(["#ffb545", "#ff4d4d", "#ffe9b0", "#5aa8ff"][i % 4]).multiplyScalar(k));
    }
    bulbs.instanceColor.needsUpdate = true;
    treeGlow.intensity = on * 2.5;
    candles.forEach((c, i) => {
      c.level += ((lit[i] ? 1 : 0) - c.level) * 0.1;
      const f = 1 + Math.sin(time * 13 + i * 2) * 0.07 + Math.sin(time * 23 + i) * 0.05;
      c.flame.visible = c.level > 0.02;
      c.flame.scale.set(c.level, c.level * f, c.level);
      c.flame.rotation.z = Math.sin(time * 5 + i) * 0.06;
      c.light.intensity = c.level * 2.8 * f;
      c.wax.material.emissiveIntensity = c.level * 0.18;
    });
    for (let i = 1; i < snowPos.length; i += 3) snowPos[i] = snowPos[i] < -0.88 ? 0.88 : snowPos[i] - 0.003;
    snowGeo.attributes.position.needsUpdate = true;
    composer.render();
  });

  return {
    knock() {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.35, 0.7].forEach((at) => { tone(110, at, 0.18, 0.7, "triangle"); tone(70, at, 0.25, 0.6); });
      knockedAt = performance.now();
      playSong(3);
    },
    dispose() {
      clearTimeout(loop);
      audio?.close();
      renderer.setAnimationLoop(null);
      removeEventListener("resize", resize);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
