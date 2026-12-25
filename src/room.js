import * as THREE from "three";

// The living room: fireplace, fire, mantel, stockings, bows, chairs, rug
export function buildRoom({ V, rand, mat, mesh, box, group, garland, gift, brass }) {
  const velvet = new THREE.MeshPhysicalMaterial({ color: "#8e0d1c", roughness: 0.8, sheen: 1, sheenColor: "#ff5a66", side: THREE.DoubleSide });
  const cream = mat({ color: "#eee4cf", roughness: 0.95 });
  const black = mat({ color: "#100c0a", roughness: 0.9 });
  const X = -0.4;

  // FIREPLACE: stone bricks
  const fp = group(0, X, 0, -2.9);
  const stones = ["#cbc1b2", "#b3a999", "#ddd4c6", "#a89c8c"].map((color) => mat({ color, roughness: 1 }));
  for (let row = 0; row < 17; row++) {
    const y = 0.065 + row * 0.125;
    for (let x = -1.3; x < 1.29; ) {
      const w = Math.min(rand(0.2, 0.42), 1.3 - x);
      if (!(y < 1.55 && x + w > -0.78 && x < 0.78))
        mesh(box(w - 0.012, 0.113, 0.5 + rand(0, 0.07), 0.015), stones[(Math.random() * 4) | 0], x + w / 2, y, 0, fp);
      x += w;
    }
  }
  // narrow filler stones beside the opening
  [-0.83, 0.83].forEach((x) => mesh(box(0.14, 1.55, 0.48), stones[1], x, 0.78, -0.02, fp));
  mesh(box(1.52, 1.55, 0.05), black, 0, 0.78, -0.24, fp);
  [-0.76, 0.76].forEach((x) => mesh(box(0.07, 1.55, 0.6), black, x, 0.78, 0.02, fp));
  mesh(box(1.6, 0.09, 0.6), black, 0, 1.53, 0.02, fp);
  mesh(box(2.75, 0.2, 0.75), stones[2], 0, 0.1, 0.18, fp);
  mesh(box(3, 0.13, 0.8), mat({ color: "#d8ccba", roughness: 0.6 }), 0, 2.19, 0.14, fp);

  // FIRE: logs, glowing embers and moving flames
  const bark = mat({ color: "#2a160b", roughness: 1, emissive: "#ff4a00", emissiveIntensity: 0.15 });
  [[0, 0.3, 0.1, 0.12], [-0.2, 0.42, 0, -0.35], [0.22, 0.43, 0.02, 0.4]].forEach(([x, y, z, tilt]) => {
    mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.85, 10), bark, x, y, z, fp).rotation.z = Math.PI / 2 + tilt;
  });
  const ember = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.8, 0.1) });
  for (let i = 0; i < 90; i++) mesh(new THREE.DodecahedronGeometry(rand(0.012, 0.035)), ember, rand(-0.55, 0.55), rand(0.21, 0.3), rand(0, 0.28), fp);
  const time = { value: 0 };
  const flames = new THREE.ShaderMaterial({
    uniforms: { time },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 v; uniform float time;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+1.),f.x), f.y); }
      void main(){
        vec2 p=vec2(v.x*6., v.y*3.5-time*2.6);
        float f=n(p)*.6+n(p*2.1)*.3+n(p*4.3)*.1;
        float a=smoothstep(.05,.55, f*1.5 - v.y*1.25 - pow(abs(v.x-.5)*2.,2.)*.8);
        vec3 c=mix(vec3(1.6,.15,0.), vec3(3.,1.7,.35), smoothstep(.25,.9,f-v.y*.5));
        gl_FragColor=vec4(c, a);
      }`,
  });
  [[0, 0.16], [0.08, 0.24]].forEach(([x, z]) => mesh(new THREE.PlaneGeometry(1.3, 1.05), flames, x, 0.77, z, fp).castShadow = false);
  const glow = new THREE.PointLight("#ff7a20", 5, 6);
  glow.position.set(0, 0.7, 0.55);
  fp.add(glow);

  // tea lights on the hearth
  for (let i = 0; i < 7; i++) {
    const x = -0.6 + i * 0.2;
    mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 16), cream, x, 0.23, 0.48, fp);
    mesh(new THREE.SphereGeometry(0.018, 8, 8), ember, x, 0.29, 0.48, fp).scale.y = 1.8;
  }

  // big velvet bows with white-edged tails
  function bigBow(x, y, z, s, parent) {
    const bow = new THREE.Group();
    bow.position.set(x, y, z);
    bow.scale.setScalar(s);
    parent.add(bow);
    [-0.45, 0, 0.45, Math.PI - 0.45, Math.PI, Math.PI + 0.45].forEach((a) => {
      const loop = mesh(new THREE.TorusGeometry(0.14, 0.055, 8, 28), velvet, Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0, bow);
      loop.scale.set(1.15, 0.55, 1.3);
      loop.rotation.z = a;
    });
    [-1, 1].forEach((side) => {
      const tail = new THREE.Group();
      tail.rotation.z = side * 0.25;
      bow.add(tail);
      mesh(box(0.17, 0.75, 0.025, 0.008), velvet, 0, -0.4, -0.03, tail);
      [-0.07, 0.07].forEach((e) => mesh(box(0.012, 0.75, 0.01, 0.003), cream, e, -0.4, -0.01, tail));
    });
    mesh(new THREE.SphereGeometry(0.09, 20, 14), velvet, 0, 0, 0.06, bow);
  }

  // MANTEL: snowy garland, bows, stockings, ornaments
  const top = group(0.5, X, 0, -2.45);
  const path = new THREE.CatmullRomCurve3([V(-1.55, 1.95, 0), V(-0.8, 2.13, 0.14), V(0, 2.07, 0.16), V(0.8, 2.13, 0.14), V(1.55, 1.95, 0)]);
  garland(path, top, 5000, 0.13);
  const snow = mat({ color: "#f4f7ff", roughness: 1 });
  for (let i = 0; i < 350; i++) {
    const p = path.getPointAt(Math.random());
    mesh(new THREE.IcosahedronGeometry(rand(0.008, 0.022)), snow, p.x + rand(-0.1, 0.1), p.y + rand(0, 0.14), p.z + rand(0, 0.14), top);
  }
  bigBow(-1.3, 2.08, 0.38, 0.9, top);
  bigBow(1.3, 2.08, 0.38, 0.9, top);

  const sock = new THREE.Shape();
  sock.moveTo(-0.11, 0); sock.lineTo(0.11, 0); sock.lineTo(0.11, -0.4);
  sock.quadraticCurveTo(0.13, -0.62, -0.08, -0.65); sock.quadraticCurveTo(-0.27, -0.62, -0.23, -0.5);
  sock.quadraticCurveTo(-0.2, -0.44, -0.11, -0.4);
  const sockGeo = new THREE.ExtrudeGeometry(sock, { depth: 0.07, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 4 });
  [-0.55, 0, 0.55].forEach((x, i) => {
    mesh(sockGeo, i === 1 ? cream : velvet, x, 1.91, 0.22, top);
    mesh(box(0.3, 0.16, 0.18, 0.05), i === 1 ? velvet : cream, x, 1.9, 0.26, top);
  });

  const ring = new THREE.CatmullRomCurve3([...Array(14)].map((_, i) =>
    V(Math.cos(i * 0.449) * 0.36, 2.72 + Math.sin(i * 0.449) * 0.36, -0.35)), true);
  garland(ring, top, 1400, 0.07);
  bigBow(0, 3.06, -0.22, 0.4, top);
  // picture frame
  mesh(box(0.5, 0.64, 0.05), mat({ color: "#4a2a16" }), 0.98, 2.58, -0.2, top);
  mesh(box(0.38, 0.52, 0.03), cream, 0.98, 2.58, -0.17, top);
  mesh(new THREE.ConeGeometry(0.11, 0.3, 16), mat({ color: "#1d5c34" }), 0.98, 2.57, -0.14, top).scale.z = 0.15;
  // brass clock and lantern
  mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 32), brass, 0.62, 2.45, -0.1, top).rotation.x = Math.PI / 2;
  mesh(new THREE.CircleGeometry(0.13, 32), cream, 0.62, 2.45, -0.05, top);
  mesh(box(0.012, 0.09, 0.01, 0.002), black, 0.62, 2.48, -0.04, top);
  mesh(box(0.24, 0.34, 0.24), cream, -1.2, 2.43, -0.15, top);
  mesh(box(0.12, 0.2, 0.02), ember, -1.2, 2.43, -0.02, top);
  mesh(new THREE.ConeGeometry(0.19, 0.18, 8), brass, -1.2, 2.7, -0.15, top);
  // little Santa
  mesh(new THREE.ConeGeometry(0.17, 0.36, 24), velvet, -0.75, 2.43, -0.1, top);
  mesh(new THREE.SphereGeometry(0.09, 20, 14), mat({ color: "#e8b48f" }), -0.75, 2.65, -0.1, top);
  mesh(new THREE.SphereGeometry(0.08, 16, 12), snow, -0.75, 2.59, -0.04, top);
  mesh(new THREE.ConeGeometry(0.085, 0.2, 20), velvet, -0.75, 2.8, -0.1, top);
  mesh(new THREE.SphereGeometry(0.03, 8, 8), snow, -0.75, 2.91, -0.1, top);

  // bows on the tree
  const treeBows = group(1.2, 1.5, 0, -0.45);
  bigBow(-0.15, 3.3, -0.55, 0.75, treeBows);
  bigBow(-0.3, 1.75, 0.15, 0.85, treeBows);

  // ARMCHAIRS
  function chair(x, turn) {
    const c = group(1, x, 0, 0.7);
    c.rotation.y = turn;
    mesh(box(1, 0.32, 0.85, 0.12), velvet, 0, 0.4, 0, c);
    mesh(box(0.78, 0.18, 0.7, 0.09), velvet, 0, 0.62, 0.07, c);
    mesh(box(0.82, 1.05, 0.25, 0.12), velvet, 0, 1.1, -0.36, c).rotation.x = -0.1;
    [-0.47, 0.47].forEach((s) => {
      mesh(box(0.18, 0.4, 0.8, 0.07), velvet, s, 0.68, 0, c);
      mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.82, 24), velvet, s, 0.89, 0, c).rotation.x = Math.PI / 2;
      mesh(box(0.14, 0.55, 0.2, 0.06), velvet, s * 0.87, 1.3, -0.3, c);
      [-0.32, 0.32].forEach((z) => mesh(new THREE.CylinderGeometry(0.045, 0.028, 0.24, 12), bark, s * 0.9, 0.12, z, c));
    });
  }
  chair(-1.5, 0.6);
  chair(1.5, -0.6);

  // red gift sack and gold presents
  const sack = group(1.3, -0.75, 0, -1.2);
  const profile = [[0, 0], [0.26, 0.02], [0.3, 0.2], [0.24, 0.45], [0.09, 0.6], [0.16, 0.72]].map((p) => new THREE.Vector2(...p));
  mesh(new THREE.LatheGeometry(profile, 28), velvet, 0, 0, 0, sack);
  bigBow(0, 0.6, 0.18, 0.45, sack);
  gift(1.4, 0.3, -1.25, 0.42, 0.85, "#b8892e", "#d8ad52", "#8e0d1c", 0.25);
  gift(1.6, 0.72, -0.6, 0.45, 0.55, "#b8892e", "#e0b960", "#8e0d1c", -0.2);
  gift(1.8, 1.05, -1.1, 0.38, 0.35, "#5b0d14", "#8e1a22", "#d8ad52", 0.5);

  // fluffy rug
  const rug = new THREE.InstancedMesh(new THREE.ConeGeometry(0.018, 0.09, 4), cream, 7000);
  const d = new THREE.Object3D();
  for (let i = 0; i < 7000; i++) {
    d.position.set(rand(-1.9, 1.9), 0.05, rand(-1.8, 2));
    d.rotation.set(rand(-0.9, 0.9), rand(0, 6), rand(-0.9, 0.9));
    d.updateMatrix();
    rug.setMatrixAt(i, d.matrix);
  }
  rug.receiveShadow = true;
  group(0.2, 0, 0, 0).add(rug);

  return (t) => {
    time.value = t;
    glow.intensity = 5 + Math.sin(t * 11) + Math.sin(t * 17) * 0.6;
  };
}
