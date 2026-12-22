/* The TV: one procedural 3D model, positioned in CSS pixels so the page layout decides where it stands. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const BODY = { w: 3.1, h: 1.86, legs: 0.2 };

const roundRect = (Type, w, h, r) => {
  const s = new Type(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
};

export function createTV(canvas, screenCanvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(0, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  const key = new THREE.DirectionalLight(0xfff1dc, 2.1); key.position.set(-0.6, 1.1, 1.2);
  const rim = new THREE.DirectionalLight(0xbcd0ff, 1.1); rim.position.set(1.4, 0.4, -0.2);
  scene.add(key, rim);
  const camera = new THREE.PerspectiveCamera(26, 1, 10, 8000);

  const mat = (color, roughness, extra) => new THREE.MeshPhysicalMaterial({ color, roughness, ...extra });
  const shell = mat("#ea3a1a", 0.34, { clearcoat: 0.9, clearcoatRoughness: 0.14 });
  const face = mat("#1a141e", 0.5);
  const gloss = mat("#0b080d", 0.22, { clearcoat: 1, clearcoatRoughness: 0.08 });
  const cream = mat("#f1e8d6", 0.36, { clearcoat: 0.4 });
  const chrome = mat("#e9e6e2", 0.18, { metalness: 1 });
  const dark = mat("#0d0a0f", 0.7);

  const tv = new THREE.Group();
  const add = (geo, m, x = 0, y = 0, z = 0, parent = tv) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };

  add(new RoundedBoxGeometry(BODY.w, BODY.h, 1.05, 6, 0.24), shell, 0, 0, -0.52);
  add(new RoundedBoxGeometry(2.3, 1.36, 0.6, 5, 0.22), dark, 0, 0, -1.14);
  const plate = (w, h, r, d, b, hole) => {
    const s = roundRect(THREE.Shape, w, h, r);
    if (hole) s.holes.push(roundRect(THREE.Path, ...hole));
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 14 });
  };
  add(plate(2.78, 1.54, 0.15, 0.03, 0.02), face, 0, 0, 0);

  /* screen */
  const SX = -0.32, SW = 2.16, SH = 1.29;
  add(plate(SW + 0.1, SH + 0.1, 0.17, 0.05, 0.025, [SW - 0.03, SH - 0.03, 0.13]), gloss, SX, 0, 0.05);
  const glass = new THREE.PlaneGeometry(SW, SH, 48, 32);
  const p = glass.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (SW / 2), v = p.getY(i) / (SH / 2);
    p.setZ(i, 0.085 * (1 - u * u * 0.5 - v * v * 0.5));
  }
  glass.computeVertexNormals();
  const map = new THREE.CanvasTexture(screenCanvas);
  map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  const u = { map: { value: map }, t: { value: 0 }, noise: { value: 1 }, zoom: { value: 1 } };
  const screenMat = new THREE.ShaderMaterial({
    uniforms: u, toneMapped: false,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      uniform sampler2D map; uniform float t, noise, zoom;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      void main(){
        vec2 uv=vUv;
        uv.x+=noise*(h(vec2(floor(uv.y*70.),floor(t*30.)))-.5)*.3;
        uv.y=fract(uv.y+noise*noise*.4);
        vec2 c=(uv-.5)/zoom+.5;
        float ab=.0011+noise*.012;
        vec3 col=vec3(texture2D(map,c+vec2(ab,0.)).r,texture2D(map,c).g,texture2D(map,c-vec2(ab,0.)).b);
        float n=h(floor(vUv*vec2(300.,180.))+floor(t*36.)*.37);
        col=mix(col,vec3(n*n*.85),smoothstep(.12,.8,noise));
        col+=(n-.5)*.018;
        float lines=vUv.y*230.;
        col*=1.-.13*smoothstep(.9,.35,fwidth(lines))*(.5+.5*sin(lines*6.2831));
        vec2 q=vUv*2.-1.;
        col*=1.12-.42*pow(max(abs(q.x),abs(q.y)),5.)-.12*dot(q,q)*.5;
        vec3 r=reflect(-vV,normalize(vN));
        float sheen=smoothstep(.02,.5,r.y-r.x*.55)*smoothstep(1.1,.2,length(q-vec2(-.55,.75)));
        col+=vec3(.95,.97,1.)*sheen*.075;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  add(glass, screenMat, SX, 0, 0.065);

  /* control panel */
  const PX = 1.1;
  const knobs = [0.46, 0.05].map((y, i) => {
    const g = new THREE.Group(); g.position.set(PX, y, 0.06); g.rotation.x = Math.PI / 2; tv.add(g);
    add(new THREE.CylinderGeometry(0.185, 0.19, 0.04, 40), chrome, 0, 0, 0, g);
    const k = new THREE.Group(); g.add(k);
    const s = new THREE.Shape(); const N = 180;
    for (let j = 0; j <= N; j++) { const a = j / N * Math.PI * 2, r = 0.142 + 0.004 * Math.cos(a * 22); s[j ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
    const kn = add(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.016, bevelSegments: 3 }), cream, 0, 0.02, 0, k);
    kn.rotation.x = -Math.PI / 2;
    add(new THREE.BoxGeometry(0.026, 0.012, 0.1), i ? dark : shell, 0, 0.14, -0.075, k);
    return k;
  });
  for (let i = 0; i < 6; i++) add(new RoundedBoxGeometry(0.4, 0.026, 0.02, 2, 0.01), dark, PX, -0.24 - i * 0.066, 0.052);
  const led = add(new THREE.SphereGeometry(0.022, 16, 12), new THREE.MeshBasicMaterial({ color: "#ff5a3c", toneMapped: false }), PX, -0.68, 0.055);

  /* legs and antenna */
  for (const [x, z] of [[-1.05, -0.18], [1.05, -0.18], [-1.05, -0.86], [1.05, -0.86]]) {
    const leg = add(new THREE.CylinderGeometry(0.05, 0.032, 0.3, 16), chrome, x + Math.sign(x) * 0.03, -BODY.h / 2 - 0.08, z);
    leg.rotation.z = Math.sign(x) * 0.26;
  }
  const mast = new THREE.Group(); mast.position.set(0, BODY.h / 2 - 0.02, -0.5); tv.add(mast);
  add(new THREE.SphereGeometry(0.17, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), gloss, 0, 0, 0, mast);
  const rods = [[-0.62, 1.02], [0.5, 0.86]].map(([a, len]) => {
    const r = new THREE.Group(); r.position.y = 0.1; r.rotation.z = -a; r.userData.a = -a; mast.add(r);
    add(new THREE.CylinderGeometry(0.009, 0.015, len, 10), chrome, 0, len / 2, 0, r);
    add(new THREE.SphereGeometry(0.032, 16, 12), chrome, 0, len, 0, r);
    return r;
  });
  scene.add(tv);

  /* soft shadow under the set */
  const sc = document.createElement("canvas"); sc.width = sc.height = 128;
  const g2 = sc.getContext("2d"), gr = g2.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, "rgba(16,12,18,.6)"); gr.addColorStop(0.55, "rgba(16,12,18,.22)"); gr.addColorStop(1, "rgba(16,12,18,0)");
  g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  shadow.renderOrder = -1; scene.add(shadow);

  let vw = 1, vh = 1, sharp = 1.75, lastX = 0, lastV = 0, sway = 0, swayV = 0, turn = 0, spin = 0;
  const bodyColor = new THREE.Color("#ea3a1a");

  return {
    resize() {
      vw = innerWidth; vh = innerHeight;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, sharp));
      renderer.setSize(vw, vh, false);
      camera.aspect = vw / vh;
      const d = vh / 2 / Math.tan(THREE.MathUtils.degToRad(13));
      camera.position.z = d; camera.near = d * 0.3; camera.far = d * 2.2;
      camera.updateProjectionMatrix();
    },
    lite() { sharp = 1; this.resize(); },
    refresh() { map.needsUpdate = true; },
    burst(n) { u.noise.value = Math.max(u.noise.value, n); turn += Math.PI / 6; },
    paint(hex) { bodyColor.set(hex); },
    clear() { renderer.clear(); },
    render(pose, dt, t, real) {
      u.t.value = t % 100;
      u.noise.value = Math.max(0, u.noise.value - real * 2.3);
      u.zoom.value = pose.zoom;
      shell.color.lerp(bodyColor, 1 - Math.exp(-dt * 14));
      tv.position.set(pose.x - vw / 2, vh / 2 - pose.y, 0);
      tv.scale.setScalar(pose.s);
      tv.rotation.set(pose.pitch, pose.yaw, -pose.tip * Math.PI / 2, "XYZ");
      spin += (turn - spin) * (1 - Math.exp(-dt * 12)); knobs[0].rotation.y = -spin; knobs[1].rotation.y = 0.8 + spin * 0.15;
      led.material.color.set(Math.sin(t * 3) > -0.4 ? "#ff5a3c" : "#7a2415");

      const v = (pose.x - lastX) / Math.max(dt, 0.001) / 900; lastX = pose.x;
      swayV += (-sway * 190 - swayV * 7 - (v - lastV) * 9) * dt; lastV = v;
      sway = Math.max(-0.5, Math.min(0.5, sway + swayV * dt));
      rods.forEach((r, i) => { r.rotation.z = r.userData.a + sway * (i ? 1.15 : 1); });

      const half = (BODY.h / 2 + BODY.legs) * (1 - pose.tip) + (BODY.w / 2) * pose.tip, wide = BODY.w * (1 - pose.tip) + BODY.h * pose.tip;
      shadow.position.set(pose.x - vw / 2, vh / 2 - pose.y - half * pose.s, 0);
      shadow.scale.set(wide * pose.s * 1.18, pose.s * 0.3, 1);
      renderer.render(scene, camera);
    }
  };
}
