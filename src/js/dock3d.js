// Real-time dock scene: lake, sky, and a dock that assembles from progress 0..1.
// Units are feet. The shore is at z = 0 and the dock runs out along -z.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

const { MathUtils: M } = THREE;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ss = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const rand = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };

export const DEFAULT = { length: 70, width: 5, platform: 'small', slip: 'covered', lift: true, deck: 'pine', roof: 'galvalume', rail: false };
export const ROOFS = { galvalume: '#c9d2d6', green: '#2f5d47', red: '#8c2f27', blue: '#2b5877', bronze: '#4b3d33' };
const SLIP = { w: 12, len: 28, finger: 3 };
const PLAT = { none: [0, 0], small: [12, 16], large: [16, 24] };
const DECK_Y = 3.4, WATER = 0, BEAM_Y = 13, LAWN = 2.7;

/** Square feet over water, counting roof cover the way Florida DEP does. */
export function area(c) {
  const [pw, pd] = PLAT[c.platform];
  let a = c.length * c.width + pw * pd;
  if (c.slip === 'covered') a += (c.width + SLIP.w + SLIP.finger + 1.6) * (SLIP.len + 5);
  else if (c.slip === 'open') a += c.width * SLIP.len + SLIP.w * 4 + SLIP.finger * (SLIP.len + 4);
  return Math.round(a);
}

// Scroll windows for each stage, [start, end] in overall progress.
export const STAGES = { wall: [0.07, 0.2], piles: [0.21, 0.37], deck: [0.38, 0.55], roof: [0.56, 0.73], lift: [0.74, 0.91] };

// Sky keyframes: dawn, morning, midday, dusk.
const SKY = [
  { t: 0.0, top: '#0a3a5e', hor: '#f3a27a', sun: '#ff9250', az: 11, el: 0.7, sunI: 0.9, hemi: 0.85, ground: '#1d2a30', exp: 1.0, cloud: 0.62, glow: 0.36 },
  { t: 0.22, top: '#2f6b9e', hor: '#f3d3b0', sun: '#ffd0a0', az: -44, el: 15, sunI: 2.5, hemi: 1.0, ground: '#4b4a3e', exp: 0.92, cloud: 0.6, glow: 0.55 },
  { t: 0.52, top: '#1f6ab4', hor: '#c4dde9', sun: '#fff3df', az: -100, el: 46, sunI: 3.3, hemi: 1.1, ground: '#6b6a58', exp: 0.88, cloud: 0.6, glow: 0.5 },
  { t: 0.78, top: '#2f6ca8', hor: '#f0d9b4', sun: '#ffdfae', az: 62, el: 20, sunI: 3.0, hemi: 1.0, ground: '#5d5340', exp: 0.9, cloud: 0.65, glow: 0.55 },
  { t: 1.0, top: '#173c63', hor: '#ff9450', sun: '#ffa35c', az: 27, el: 4.2, sunI: 2.5, hemi: 0.95, ground: '#40322b', exp: 1.02, cloud: 0.9, glow: 0.6 },
];

const SKY_GLSL = /* glsl */`
uniform vec3 uTop,uHor,uSunCol,uSunDir; uniform float uTime,uCloud,uGlow;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}
vec3 skyBase(vec3 d){
  float h=max(d.y,0.); vec3 c=mix(uHor,uTop,1.-exp(-h*7.5));
  vec3 sd=normalize(vec3(uSunDir.x,max(uSunDir.y,.0),uSunDir.z));
  float away=.5+.5*dot(normalize(vec3(d.x,0.,d.z)+1e-4),normalize(vec3(sd.x,0.,sd.z)));
  c=mix(c,mix(uTop,uHor,.45),(1.-away)*exp(-h*4.)*.55);
  float s=max(dot(d,sd),0.); c+=uSunCol*(pow(s,64.)*.5+pow(s,9.)*.2)*uGlow*exp(-h*2.2);
  return c;
}
vec3 skyFull(vec3 d){
  vec3 c=skyBase(d); float s=max(dot(d,normalize(uSunDir)),0.);
  c+=uSunCol*smoothstep(.99955,.99985,s)*9.;
  if(d.y>.004){ vec2 q=d.xz/(d.y+.16); float n=fbm(q*vec2(.85,1.9)+vec2(uTime*.004,3.)); float w=smoothstep(.5,.9,n)*smoothstep(.0,.16,d.y)*uCloud;
    vec3 cc=mix(uTop*1.25+.05,uHor*1.12+uSunCol*.12,smoothstep(.35,.95,n)*.75+.25*pow(s,3.)); c=mix(c,cc,w*.8); }
  return c;
}`;

function normalTexture(size = 256) {
  const r = rand(11), waves = [];
  for (let i = 0; i < 46; i++) { const k = 1 + Math.floor(r() * 15), a = r() * Math.PI * 2; waves.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k * 1.35), r() * 6.283, 1 / (1.6 + k * 0.8)]); }
  const d = new Uint8Array(size * size * 4), T = (Math.PI * 2) / size;
  // the waves repeat on whole cycles, so one lookup table each replaces millions of cos() calls
  const tab = waves.map(([, , ph, a]) => Float32Array.from({ length: size }, (_, i) => Math.cos(i * T + ph) * a)), n = waves.length, m = size - 1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let gx = 0, gy = 0;
    for (let q = 0; q < n; q++) { const w = waves[q], c = tab[q][(w[0] * x + w[1] * y) & m]; gx += c * w[0]; gy += c * w[1]; }
    const i = (y * size + x) * 4; d[i] = 127.5 + clampS(gx * 0.075) * 127; d[i + 1] = 127.5 + clampS(gy * 0.075) * 127; d[i + 2] = 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const clampS = (v) => Math.max(-1, Math.min(1, v));

function ribTexture() { // standing-seam metal: one raised rib per tile
  const w = 64, d = new Uint8Array(w * 4 * 4);
  for (let y = 0; y < 4; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; const n = x > 2 && x < 7 ? -0.75 : x > 9 && x < 14 ? 0.75 : 0; d[i] = 127.5 + n * 127; d[i + 1] = 127; d[i + 2] = 255 - Math.abs(n) * 60; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, w, 4); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}

export async function createDock(canvas, { base = new URL('../tex/', import.meta.url).href, mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  let maxDpr = mobile ? 1.5 : 1.75, dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 3000);

  const loader = new THREE.TextureLoader();
  const load = (n, srgb = true) => loader.loadAsync(base + n).then((t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t; });
  const rest = () => new Promise((r) => setTimeout(r)); // hand the page back between steps so scrolling never stalls
  const [wood, pileTex, trees] = await Promise.all([load('wood.webp'), load('pile.webp'), load('trees.webp')]);
  pileTex.wrapT = THREE.RepeatWrapping;

  // ---------- sky ----------
  const U = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 0, -1) }, uTime: { value: 0 }, uCloud: { value: 0.6 }, uGlow: { value: 0.5 } };
  const skyMat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD;void main(){vD=(modelMatrix*vec4(position,0.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: SKY_GLSL + 'varying vec3 vD;void main(){gl_FragColor=vec4(skyFull(normalize(vD)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 20), skyMat); sky.frustumCulled = false; scene.add(sky);
  const envScene = new THREE.Scene(); const envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat); envScene.add(envSky);
  const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null, envT = -9;

  const sun = new THREE.DirectionalLight('#fff', 2); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.12; sun.shadow.radius = 3;
  scene.add(sun, sun.target); const hemi = new THREE.HemisphereLight('#fff', '#444', 0.8); scene.add(hemi);
  scene.fog = new THREE.FogExp2('#fff', 0.0009);

  await rest();
  // ---------- water ----------
  const rings = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)); let ringI = 0;
  const water = new Reflector(new THREE.PlaneGeometry(4800, 4800), {
    textureWidth: 512, textureHeight: 512, clipBias: 0.002, multisample: 0,
    shader: { name: 'Lake',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, nMap: { value: null }, rings: { value: rings }, uTop: { value: null }, uHor: { value: null }, uSunCol: { value: null }, uSunDir: { value: null }, uTime: { value: 0 }, uCloud: { value: 0 }, uGlow: { value: 0 }, deep: { value: new THREE.Color('#0b1a1c') } },
      vertexShader: 'uniform mat4 textureMatrix;varying vec4 vR;varying vec3 vW;void main(){vR=textureMatrix*vec4(position,1.);vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: SKY_GLSL + /* glsl */`
        uniform sampler2D tDiffuse,nMap; uniform vec4 rings[8]; uniform vec3 deep; varying vec4 vR; varying vec3 vW;
        void main(){
          vec3 e=cameraPosition-vW; float dist=length(e); vec3 V=e/dist; vec2 p=vW.xz;
          vec2 n=(texture2D(nMap,p*.021+uTime*vec2(.006,.011)).xy+texture2D(nMap,p*.055-uTime*vec2(.013,-.009)).xy*.8+texture2D(nMap,p*.0047+uTime*vec2(-.0018,.003)).xy*1.1)*2.-2.9;
          float calm=.55+.45*vn(p*.012+uTime*.02);
          n*=calm*mix(1.,.35,smoothstep(40.,500.,dist));
          for(int i=0;i<8;i++){ float a=uTime-rings[i].z; if(a<0.||a>4.)continue; vec2 d=p-rings[i].xy; float r=length(d)+.001; float x=r-a*6.; n+=d/r*sin(x*2.6)*exp(-x*x*.22)*exp(-a*1.1)*rings[i].w; }
          vec3 N=normalize(vec3(n.x*.16,1.,n.y*.16));
          vec4 uv=vR; uv.xy+=n*vec2(.018,.05)*uv.w;
          vec3 R=reflect(-V,N); R.y=abs(R.y);
          vec3 refl=texture2DProj(tDiffuse,uv).rgb;
          float F=.045+.955*pow(1.-max(dot(N,V),0.),4.2);
          vec3 body=deep*(.55+uHor*.9);
          refl=mix(vec3(dot(refl,vec3(.3,.5,.2))),refl,.8)*.94; vec3 c=mix(body,refl,clamp(F*1.02,0.,1.));
          vec3 H=normalize(normalize(uSunDir)+V); float sp=pow(max(dot(normalize(vec3(n.x*.34,1.,n.y*.34)),H),0.),420.);
          c+=uSunCol*sp*2.2;
          float f=1.-exp(-pow(dist*.00105,2.)); c=mix(c,skyBase(normalize(vec3(-V.x,.002,-V.z))),f);
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` } });
  water.rotation.x = -Math.PI / 2; water.position.y = WATER;
  const wu = water.material.uniforms; wu.nMap.value = normalTexture(); wu.rings.value = rings; for (const k in U) wu[k] = U[k]; scene.add(water);
  const splash = (x, z, a = 1) => { rings[ringI].set(x, z, U.uTime.value, a); ringI = (ringI + 1) % 8; };

  await rest();
  // ---------- treeline, cut out of a real D.Will job photo ----------
  const treeMat = new THREE.ShaderMaterial({ uniforms: { ...U, map: { value: trees }, uLight: { value: new THREE.Color() } }, side: THREE.DoubleSide, transparent: false,
    vertexShader: 'attribute vec2 aS;varying vec2 vUv;varying vec3 vW;varying vec2 vS;void main(){vUv=uv;vS=aS;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: SKY_GLSL + 'uniform sampler2D map;uniform vec3 uLight;varying vec2 vUv;varying vec3 vW;varying vec2 vS;void main(){vec4 t=texture2D(map,vUv);if(t.a<.45)discard;vec3 e=vW-cameraPosition;float d=length(e);vec3 c=t.rgb*uLight*vS.x*(.35+.65*smoothstep(0.,.5,vUv.y));float f=1.-exp(-pow(d*vS.y,1.35));c=mix(c,skyBase(normalize(vec3(e.x,8.,e.z))),f);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  { const pos = [], uv = [], aS = [], idx = []; const r = rand(5);
    const quad = (x0, z0, x1, z1, h, y, flip, s, fog) => { const b = pos.length / 3; pos.push(x0, y, z0, x1, y, z1, x1, y + h, z1, x0, y + h, z0); const a = flip ? 1 : 0, c = 1 - a; uv.push(a, 0, c, 0, c, 1, a, 1); for (let i = 0; i < 4; i++) aS.push(s, fog); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    const line = (x0, z0, x1, z1, w, h, s, fog) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / w); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1.7) / n, j = (r() - 0.5) * w * 0.12, hh = h * (0.82 + r() * 0.36); quad(x0 + (x1 - x0) * a, z0 + (z1 - z0) * a + j, x0 + (x1 - x0) * b, z0 + (z1 - z0) * b + j, hh, -1.5, r() > 0.5, s * (0.9 + r() * 0.2), fog); } };
    line(-1500, -1150, 1500, -1050, 170, 62, 0.8, 0.00115);
    line(-900, -760, -240, -960, 130, 58, 0.8, 0.00125);
    line(-210, 60, -330, -430, 120, 64, 0.95, 0.0011); line(-330, -430, -640, -840, 130, 62, 0.85, 0.0012);
    line(330, -330, 1100, -900, 140, 60, 0.85, 0.0012); line(300, 60, 340, -330, 120, 62, 0.95, 0.0011);
    line(-260, 170, 320, 170, 90, 66, 0.9, 0.0009);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, treeMat); m.frustumCulled = false; scene.add(m); }

  await rest();
  // ---------- shore ----------
  const GX = 110, GZ = 46; const groundG = new THREE.PlaneGeometry(520, 150, GX, GZ); groundG.rotateX(-Math.PI / 2); groundG.translate(0, 0, 52);
  { const p = groundG.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = (z + 23) / 150; p.setZ(i, -23 + Math.pow(k, 1.9) * 150); } }
  const gn = (x, z) => Math.sin(x * 0.21 + z * 0.13) * 0.35 + Math.sin(x * 0.07 - z * 0.31 + 2) * 0.4 + Math.sin(x * 0.53 + z * 0.47) * 0.12;
  groundG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(groundG.attributes.position.count * 3), 3));
  const grainT = (() => { const n = 128, d = new Uint8Array(n * n * 4), r = rand(3); for (let i = 0; i < n * n; i++) { const v = 150 + r() * 105; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(90, 26); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
  const ground = new THREE.Mesh(groundG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: grainT, bumpMap: grainT, bumpScale: 1.5 })); ground.receiveShadow = true; scene.add(ground);
  const cSand = new THREE.Color('#cdb98f'), cWet = new THREE.Color('#6e5c40'), cGrass = new THREE.Color('#5f7038'), cc = new THREE.Color();
  const eroded = (x, z) => M.lerp(-4.5, LAWN, ss(-14, 17 + gn(x, 0) * 3, z)) + gn(x, z) * 0.35 * ss(-2, 8, z);
  const filled = (x, z) => (z > 0.4 ? LAWN - 0.08 + gn(x, z) * 0.05 : M.lerp(-4.5, -1.6, ss(-20, 0, z)));
  let wallK = -1;
  function shapeGround(k) { if (Math.abs(k - wallK) < 0.002) return; wallK = k; const p = groundG.attributes.position, c = groundG.attributes.color;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), kk = ss(0, 1, k * 1.6 - Math.abs(x) / 220); const y = M.lerp(eroded(x, z), Math.max(filled(x, z), z > 0.4 ? eroded(x, z) : -9), kk); p.setY(i, y);
      const lawn = ss(13, 21, z + gn(x, z) * 5) * (1 - 0.0); cc.copy(cWet).lerp(cSand, ss(-0.1, 1.5, y)).lerp(cGrass, lawn); c.setXYZ(i, cc.r, cc.g, cc.b); }
    p.needsUpdate = c.needsUpdate = true; groundG.computeVertexNormals(); }

  // grass on the lawn, reeds in the shallows
  const bladeG = new THREE.BufferGeometry(); bladeG.setAttribute('position', new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, 0.035, 0.55, 0.03, -0.035, 0.55, 0.03, 0, 1, 0.12], 3)); bladeG.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]); bladeG.computeVertexNormals();
  const bladeMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 });
  bladeMat.onBeforeCompile = (s) => { s.uniforms.uTime = U.uTime; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*.35+instanceMatrix[3].z*.2;transformed.x+=sin(uTime*1.3+ph)*.16*position.y*position.y;transformed.z+=cos(uTime*.9+ph)*.1*position.y*position.y;'); };
  { const nG = mobile ? 2600 : 6500, nR = mobile ? 700 : 1500; const blades = new THREE.InstancedMesh(bladeG, bladeMat, nG + nR); const r = rand(21), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3(), col = new THREE.Color();
    for (let i = 0; i < nG + nR; i++) { let x, y, z, h, w = 1;
      if (i < nG) { x = (r() - 0.5) * 120; z = 15 + Math.pow(r(), 1.6) * 34 + gn(x, 0) * 2; if (Math.abs(x) < 3.6 && z < 22) x += 8; y = LAWN - 0.1; h = 0.35 + r() * 0.6; w = 1; col.setHSL(0.2 + r() * 0.05, 0.36, 0.2 + r() * 0.13); }
      else { const cl = [[-21, -7], [-31, -11], [-44, -6], [27, -8], [41, -12], [-60, -14], [58, -7]][Math.floor(r() * 7)]; const a = r() * 6.28, rr = Math.sqrt(r()); x = cl[0] + Math.cos(a) * rr * 8; z = cl[1] + Math.sin(a) * rr * 4.5; y = -1; h = 2.6 + r() * 2.4; w = 1.5; col.setHSL(0.16 + r() * 0.07, 0.34, 0.24 + r() * 0.14); }
      e.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, s.set(w, h, w)); blades.setMatrixAt(i, m4); blades.setColorAt(i, col); }
    blades.receiveShadow = true; blades.frustumCulled = false; scene.add(blades); }

  await rest();
  // ---------- parts: everything structural is instanced ----------
  const lumberMat = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.78, bumpMap: wood, bumpScale: 1.2 });
  lumberMat.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec3 aM;varying float vGrey;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2(uv.x*aM.y+aM.x*.37,(floor(aM.x*8.)+.04+uv.y*.92)/8.);vBumpMapUv=vMapUv;vGrey=aM.z;');
    s.fragmentShader = 'varying float vGrey;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif(vGrey>.5){float l=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=vec3(.40,.395,.38)*(.72+l*.75);}');
  };
  const pileMat = new THREE.MeshStandardMaterial({ map: pileTex, roughness: 0.9, bumpMap: pileTex, bumpScale: 2 });
  pileMat.onBeforeCompile = (s) => { s.vertexShader = 'varying float vWy;varying float vTop;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWy=(modelMatrix*instanceMatrix*vec4(position,1.)).y;vTop=step(.5,normal.y);').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2(uv.x+instanceMatrix[3].z*.173,uv.y*.9+instanceMatrix[3].x*.31);vBumpMapUv=vMapUv;');
    s.fragmentShader = 'varying float vWy;varying float vTop;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat wet=1.-smoothstep(.35,1.5,vWy);diffuseColor.rgb*=mix(1.,.34,wet);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.40,.23),vTop*.7);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.35,1.-smoothstep(.35,1.5,vWy));'); };
  const alumMat = new THREE.MeshStandardMaterial({ color: '#c6ced2', metalness: 0.85, roughness: 0.34 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#24282a', roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: ROOFS.galvalume, metalness: 0.62, roughness: 0.36, normalMap: ribTexture(), side: THREE.DoubleSide }); roofMat.normalScale.set(0.9, 0.9);
  const reveal = { value: 1 }; roofMat.onBeforeCompile = (s) => { s.uniforms.uRev = reveal; s.vertexShader = 'attribute float aP;varying float vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=aP;'); s.fragmentShader = 'uniform float uRev;varying float vP;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(floor(vP*26.)/26.>=uRev)discard;'); };
  const boxG = new THREE.BoxGeometry(1, 1, 1), cylG = new THREE.CylinderGeometry(1, 1.04, 1, 14, 1); cylG.translate(0, 0.5, 0);

  let group = null, parts = null, cfg = null, lift = null, boat = null;
  const X = new THREE.Vector3(1, 0, 0), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _e = new THREE.Euler();

  function build(c) {
    cfg = { ...c }; if (group) { scene.remove(group); group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && o.geometry !== boxG && o.geometry !== cylG) o.geometry.dispose(); }); }
    group = new THREE.Group(); scene.add(group); const r = rand(42);
    const L = { lumber: [], pile: [], alum: [] };
    const half = c.width / 2, zE = -c.length, zF = zE - SLIP.len, slip = c.slip !== 'none', cover = c.slip === 'covered', [pw, pd] = PLAT[c.platform];
    const beam = (list, a, b, w, h, stage, t, o = {}) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(X, d.normalize()); L[list].push({ p: A.add(B).multiplyScalar(0.5), q, s: new THREE.Vector3(len, h, w), stage, t, dur: o.dur || 0.1, mode: o.mode || 'drop', grey: o.grey ? 1 : 0, tint: o.tint || 1, r: r() }); };
    const pile = (x, z, top, stage, t, rad = 0.42) => L.pile.push({ p: new THREE.Vector3(x, -7, z), h: top + 7, s: rad * (0.92 + r() * 0.16), stage, t, dur: 0.12, mode: 'drive', r: r(), lean: (r() - 0.5) * 0.012 });

    // bulkhead: vertical boards, a cap, and pilings in front
    for (let x = -96; x < 96; x += 0.98) { if (x > 240) break; const t = Math.abs(x) / 96 * 0.72; beam('lumber', [x + 0.48, -2.4, 0.2], [x + 0.48, LAWN - 0.1, 0.2], 0.2, 0.94, 'wall', t, { mode: 'press', dur: 0.12, tint: 0.92 }); }
    for (let x = -96; x < 96; x += 8) { pile(x + 4, -0.55, LAWN - 0.15, 'wall', Math.abs(x + 4) / 96 * 0.72 + 0.04, 0.36); beam('lumber', [x, LAWN, -0.1], [x + 8, LAWN, -0.1], 1.25, 0.16, 'wall', Math.abs(x + 4) / 96 * 0.72 + 0.14); beam('lumber', [x, 1.1, -0.02], [x + 8, 1.1, -0.02], 0.28, 0.6, 'wall', Math.abs(x + 4) / 96 * 0.7 + 0.1); }

    // pilings
    const px = half + 0.36, zs = []; for (let z = -5; z > zE + 3; z -= 9.5) zs.push(z);
    const total = c.length + (slip ? SLIP.len : pd); const tz = (z) => clamp01(-z / total) * 0.82;
    zs.forEach((z) => { pile(-px, z, DECK_Y + (c.rail ? 3.2 : 1.7 + r() * 0.35), 'piles', tz(z)); pile(px, z, DECK_Y + (c.rail ? 3.2 : 1.7 + r() * 0.35), 'piles', tz(z) + 0.03); });
    const yS = DECK_Y - 0.62; // stringer line
    const run = (x, z0, z1, t0, t1) => { const n = Math.max(1, Math.round(Math.abs(z1 - z0) / 12)); for (let i = 0; i < n; i++) beam('lumber', [x, yS, M.lerp(z0, z1, i / n)], [x, yS, M.lerp(z0, z1, (i + 1) / n)], 0.17, 0.92, 'deck', M.lerp(t0, t1, i / n) * 0.42, { dur: 0.08, tint: 0.9 }); };
    const cap = (x0, x1, z, t) => { beam('lumber', [x0, yS - 0.25, z - 0.46], [x1, yS - 0.25, z - 0.46], 0.17, 0.92, 'deck', t * 0.42, { dur: 0.08, tint: 0.86 }); };
    const grey = c.deck === 'composite';
    const boards = (x0, x1, z0, z1, t0, t1) => { const n = Math.floor(Math.abs(z1 - z0) / 0.485); for (let i = 0; i < n; i++) { const z = z0 - (i + 0.5) * 0.485; beam('lumber', [x0 + (r() - 0.5) * 0.05, DECK_Y - 0.07, z], [x1 + (r() - 0.5) * 0.05, DECK_Y - 0.07, z], 0.463, 0.125, 'deck', 0.34 + M.lerp(t0, t1, i / n) * 0.58, { dur: 0.055, grey, tint: 0.9 + r() * 0.2, mode: 'flip' }); } };
    zs.forEach((z) => cap(-px - 0.4, px + 0.4, z, tz(z)));
    const w1 = c.length / total; run(-half + 0.35, 3, zE, 0, w1); run(half - 0.35, 3, zE, 0, w1); run(0, 3, zE, 0, w1); boards(-half - 0.1, half + 0.1, 3, zE, 0, w1);
    const deckRect = (x0, x1, z0, z1) => { const n = Math.max(2, Math.round((x1 - x0) / 2.6)); for (let i = 0; i <= n; i++) run(M.lerp(x0 + 0.25, x1 - 0.25, i / n), z0, z1, w1, 1); boards(x0, x1, z0, z1, w1, 1); };

    if (slip) {
      deckRect(-half - 0.1, half + 0.1, zE, zF); deckRect(half + 0.1, half + SLIP.w, zE + 4, zE); deckRect(half + SLIP.w, half + SLIP.w + SLIP.finger, zE + 4, zF);
      const topY = cover ? BEAM_Y : DECK_Y + 2.2, xs = [-half - 0.35, half + 0.45, half + SLIP.w - 0.4, half + SLIP.w + SLIP.finger + 0.3], zz = [zE + 3.6, zE - 5.5, zE - 15, zF + 0.4];
      zz.forEach((z, i) => xs.forEach((x, j) => { if ((j === 1 || j === 2) && !cover && !c.lift && i % 2) return; pile(x, z, (j === 1 || j === 2) && c.lift && !cover ? BEAM_Y - 1.5 : topY, 'piles', 0.62 + i * 0.07 + j * 0.02, 0.46); }));
      zz.forEach((z, i) => { cap(xs[0] - 0.4, xs[1] + 0.4, z, 0.8 + i * 0.05); cap(xs[2] - 0.4, xs[3] + 0.4, z, 0.8 + i * 0.05); });
      if (cover) roof(xs[0] - 1.4, xs[3] + 1.4, zz[0] + 1.6, zz[3] - 1.6, xs, zz, beam);
      if (c.lift) buildLift(half + 0.45, half + SLIP.w - 0.4, zz, cover, L, beam);
    }
    if (pw) { const x1 = slip ? -half - 0.1 : pw / 2, x0 = x1 - pw, z1 = slip ? zF : zE - pd, z0 = z1 + pd; deckRect(x0, x1, z0, z1); [x0 - 0.2, (x0 + x1) / 2, ...(slip ? [] : [x1 + 0.2])].forEach((x, i) => [z0 - 0.6, (z0 + z1) / 2, z1 - 0.2].forEach((z, j) => { if (i === 1 && j === 1) return; pile(x, z, DECK_Y + 1.8, 'piles', 0.74 + j * 0.05 + i * 0.03); })); }
    if (c.rail) for (const s of [-1, 1]) for (let i = 0; i < zs.length - 1; i++) { const x = s * px, a = zs[i], b = zs[i + 1], t = 0.9 + (i / zs.length) * 0.03; beam('lumber', [x, DECK_Y + 3.1, a], [x, DECK_Y + 3.1, b], 0.46, 0.13, 'deck', t, { dur: 0.05 }); for (let k = 0; k < 5; k++) beam('alum', [x, DECK_Y + 0.5 + k * 0.5, a], [x, DECK_Y + 0.5 + k * 0.5, b], 0.03, 0.03, 'deck', t, { dur: 0.05, mode: 'grow' }); }

    const mk = (geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m); return m; };
    const lg = boxG.clone(), am = new Float32Array(L.lumber.length * 3), col = new THREE.Color();
    L.lumber.forEach((o, i) => { am[i * 3] = o.r; am[i * 3 + 1] = Math.max(0.25, o.s.x / 9); am[i * 3 + 2] = o.grey; }); lg.setAttribute('aM', new THREE.InstancedBufferAttribute(am, 3));
    parts = { lumber: { list: L.lumber, mesh: mk(lg, lumberMat, L.lumber) }, pile: { list: L.pile, mesh: mk(cylG, pileMat, L.pile) }, alum: { list: L.alum, mesh: mk(boxG, alumMat, L.alum) } };
    L.lumber.forEach((o, i) => parts.lumber.mesh.setColorAt(i, col.setScalar(o.tint * (0.95 + o.r * 0.1))));
    for (const k in parts) parts[k].last = new Float32Array(parts[k].list.length).fill(-1);
    roofMat.color.set(ROOFS[c.roof] || ROOFS.galvalume);
    buildBoat(half, zE);
    const d = 0.5 * (c.length + 40); sun.target.position.set(4, 0, -d); const sc = sun.shadow.camera; sc.left = -Math.max(50, d + 8); sc.right = -sc.left; sc.top = 48; sc.bottom = -48; sc.near = 1; sc.far = 500; sc.updateProjectionMatrix();
    dirty = true;
  }

  function roof(x0, x1, z0, z1, xs, zz, beam) {
    const e = BEAM_Y + 0.55, hw = (x1 - x0) / 2, rise = hw * 0.42, cx = (x0 + x1) / 2, ry = e + rise, rz0 = z0 - hw, rz1 = z1 + hw;
    // beams on the posts
    xs.forEach((x, i) => { if (i === 1) return; beam('lumber', [x, BEAM_Y - 0.1, z0 - 0.8], [x, BEAM_Y - 0.1, z1 + 0.8], 0.5, 0.95, 'roof', 0.02 + i * 0.05, { tint: 0.95 }); });
    [zz[0], zz[1], zz[2], zz[3]].forEach((z, i) => beam('lumber', [x0 + 0.9, BEAM_Y - 0.05, z], [x1 - 0.9, BEAM_Y - 0.05, z], 0.4, 0.8, 'roof', 0.12 + i * 0.03, { tint: 0.92 }));
    beam('lumber', [cx, ry - 0.3, rz0], [cx, ry - 0.3, rz1], 0.2, 0.8, 'roof', 0.26);
    const y = -0.28; let k = 0; const n = Math.max(3, Math.round((rz0 - rz1) / 2));
    for (let i = 0; i <= n; i++) { const z = M.lerp(rz0, rz1, i / n); for (const x of [x0, x1]) beam('lumber', [cx, ry + y, z], [x, e + y, z], 0.17, 0.5, 'roof', 0.3 + (i / n) * 0.2, { dur: 0.07 }); }
    for (const [z, rz] of [[z0, rz0], [z1, rz1]]) { for (const x of [x0, x1]) beam('lumber', [cx, ry + y, rz], [x, e + y, z], 0.17, 0.55, 'roof', 0.5 + 0.02 * k++, { dur: 0.07 });
      for (let i = 1; i < 8; i++) { const f = i / 8, x = M.lerp(x0, x1, f), g = 1 - Math.abs(f - 0.5) * 2; beam('lumber', [x, e + y + rise * g, M.lerp(z, rz, g)], [x, e + y, z], 0.15, 0.45, 'roof', 0.52 + i * 0.008, { dur: 0.06 }); }
      for (const x of [x0, x1]) for (let i = 1; i < 4; i++) { const g = i / 4, zz2 = M.lerp(z, rz, g); beam('lumber', [M.lerp(x, cx, g), e + y + rise * g, zz2], [x, e + y, zz2], 0.15, 0.45, 'roof', 0.54 + i * 0.008, { dur: 0.06 }); } }
    for (const x of [x0, x1]) beam('lumber', [x, e - 0.28, z0], [x, e - 0.28, z1], 0.12, 0.72, 'roof', 0.6);
    for (const z of [z0, z1]) beam('lumber', [x0, e - 0.28, z], [x1, e - 0.28, z], 0.12, 0.72, 'roof', 0.62);
    // metal: four hip faces; uv.x runs along the eave so ribs run up-slope
    const o = 0.35, X0 = x0 - o, X1 = x1 + o, Z0 = z0 + o, Z1 = z1 - o, E = e - 0.05 - o * 0.4 + 0.12, R = ry + 0.16, pos = [], uv = [], ap = [];
    const tri = (...v) => v.forEach(([x, yy, z, u, w, a]) => { pos.push(x, yy, z); uv.push(u, w); ap.push(a); }); const zl = Z0 - Z1, pz = (z) => (Z0 - z) / zl;
    for (const [x, s] of [[X0, 1], [X1, -1]]) { const A = [x, E, Z0, 0, 0, pz(Z0)], B = [x, E, Z1, zl, 0, pz(Z1)], C = [cx, R, rz1, Z0 - rz1, 1, pz(rz1)], D = [cx, R, rz0, Z0 - rz0, 1, pz(rz0)]; s > 0 ? tri(A, D, B, B, D, C) : tri(A, B, D, B, C, D); }
    for (const [z, rz, s, a] of [[Z0, rz0, 1, 0.02], [Z1, rz1, -1, 0.9]]) { const A = [X0, E, z, 0, 0, a], B = [X1, E, z, X1 - X0, 0, a + 0.06], C = [cx, R, rz, cx - X0, 1, a + 0.03]; s > 0 ? tri(A, B, C) : tri(A, C, B); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.map((v, i) => (i % 2 ? v : v / 1.35)), 2)); g.setAttribute('aP', new THREE.Float32BufferAttribute(ap, 1)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, roofMat); m.castShadow = m.receiveShadow = true; m.name = 'roof'; group.add(m);
    for (const x of [x0, x1]) for (const [z, rz] of [[z0, rz0], [z1, rz1]]) beam('alum', [x, E + 0.1, z], [cx, R + 0.06, rz], 0.5, 0.06, 'roof', 0.93, { mode: 'grow', dur: 0.05 }); beam('alum', [cx, R + 0.08, rz0], [cx, R + 0.08, rz1], 0.7, 0.07, 'roof', 0.94, { mode: 'grow', dur: 0.05 });
  }

  function buildLift(xa, xb, zz, cover, L, beam) {
    const top = cover ? BEAM_Y - 0.95 : BEAM_Y - 1.4, zA = zz[1], zB = zz[2] - 2.5; lift = { group: new THREE.Group(), cables: [], top, y: 0 };
    for (const [i, z] of [zA, zB].entries()) { beam('alum', [xa - 0.6, top, z], [xb + 0.6, top, z], 0.36, 0.7, 'lift', 0.02 + i * 0.05); beam('alum', [xa - 0.1, top + 0.45, z], [xa + 1.3, top + 0.45, z], 0.8, 0.7, 'lift', 0.1 + i * 0.05); }
    const mk = (g, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; lift.group.add(o); return o; }; const cx = (xa + xb) / 2;
    for (const z of [zA, zB]) { mk(boxG, alumMat, cx, 0, z, xb - xa - 1, 0.62, 0.34); for (const x of [xa + 0.9, xb - 0.9]) { const c = new THREE.Mesh(boxG, alumMat); c.position.set(x, 0, z); c.scale.set(0.05, 1, 0.05); group.add(c); lift.cables.push(c); } }
    for (const x of [cx - 2.9, cx + 2.9]) { mk(boxG, alumMat, x, 0.48, (zA + zB) / 2, 0.3, 0.3, zA - zB + 5); mk(boxG, darkMat, x, 0.72, (zA + zB) / 2, 0.42, 0.18, zA - zB + 5); }
    group.add(lift.group);
  }

  const white = new THREE.MeshStandardMaterial({ color: '#eef1f0', roughness: 0.35, metalness: 0.05 }), navy = new THREE.MeshStandardMaterial({ color: '#17394d', roughness: 0.4, metalness: 0.2 }), seat = new THREE.MeshStandardMaterial({ color: '#d8d2c4', roughness: 0.8 }), canvasM = new THREE.MeshStandardMaterial({ color: '#17394d', roughness: 0.95, side: THREE.DoubleSide }), chrome = new THREE.MeshStandardMaterial({ color: '#dfe5e8', metalness: 1, roughness: 0.18 });
  function buildBoat(half, zE) {
    if (cfg.slip === 'none') { boat = null; lift = null; return; } if (!cfg.lift) lift = null;
    const b = new THREE.Group(), add = (g, m, x, y, z, s = [1, 1, 1], ro = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(...s); o.rotation.set(...ro); o.castShadow = o.receiveShadow = true; b.add(o); return o; };
    const tube = new THREE.CylinderGeometry(1, 1, 17, 22), nose = new THREE.ConeGeometry(1, 2.6, 22), cap = new THREE.SphereGeometry(1, 18, 10), pipe = new THREE.CylinderGeometry(1, 1, 1, 8);
    for (const x of [-2.9, 2.9]) { add(tube, chrome, x, 0.35, 0, [1, 1, 1], [Math.PI / 2, 0, 0]); add(nose, chrome, x, 0.35, 9.8, [1, 1, 1], [Math.PI / 2, 0, 0]); add(cap, chrome, x, 0.35, -8.5, [1, 1, 0.35]); }
    add(boxG, alumMat, 0, 1.42, 0, [8.1, 0.26, 20]); add(boxG, seat, 0, 1.58, 0, [7.9, 0.06, 19.6]);
    for (const s of [-1, 1]) { add(boxG, white, s * 3.98, 2.75, 1.2, [0.08, 2, 16.6]); add(boxG, navy, s * 4.03, 2.5, 1.2, [0.05, 0.7, 16.6]); add(boxG, chrome, s * 3.98, 3.82, 1.2, [0.16, 0.13, 16.8]); }
    add(boxG, white, -2.35, 2.75, 9.5, [3.3, 2, 0.08]); add(boxG, white, 2.35, 2.75, 9.5, [3.3, 2, 0.08]); add(boxG, chrome, 0, 3.82, 9.5, [8, 0.13, 0.16]); add(boxG, navy, 0, 2.5, 9.56, [8, 0.7, 0.04]);
    for (const x of [-2.8, 2.8]) { add(boxG, seat, x, 2.1, 5.6, [2, 1, 6.6]); add(boxG, seat, x * 1.27, 2.95, 5.6, [0.5, 1, 6.6]); }
    add(boxG, seat, 0, 2.1, -5.4, [7, 1, 2.4]); add(boxG, seat, 0, 3, -6.5, [7, 1.1, 0.5]); add(boxG, navy, 2, 2.8, -0.4, [2.3, 2.5, 1.5]); add(boxG, darkMat, 2, 4.2, 0, [2, 0.7, 0.06], [-0.5, 0, 0]); add(boxG, seat, 2, 2.6, -2.5, [1.7, 0.4, 1.6]); add(boxG, seat, 2, 3.5, -3.2, [1.7, 1.7, 0.35]);
    const top = new THREE.CylinderGeometry(9, 9, 8.6, 18, 1, true, -0.47, 0.94); add(top, canvasM, 0, -0.4, -2.6, [1, 1, 1], [0, Math.PI / 2, Math.PI / 2]).rotation.set(Math.PI / 2, Math.PI, 0); const tp = b.children[b.children.length - 1]; tp.geometry.computeBoundingBox();
    for (const x of [-3.95, 3.95]) for (const [z0, z1] of [[-2.6, 1.6], [-2.6, -2.6], [-2.6, -6.8]]) { const a = new THREE.Vector3(x, 3.8, z0), e = new THREE.Vector3(x, 7.65, z1), o = add(pipe, chrome, 0, 0, 0, [0.06, a.distanceTo(e), 0.06]); o.position.copy(a).lerp(e, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), e.sub(a).normalize()); }
    add(boxG, darkMat, 0, 3.1, -10.7, [1.5, 1.7, 2]); add(boxG, darkMat, 0, 1.2, -10.6, [0.5, 3, 0.9]); add(boxG, darkMat, 0, -0.5, -10.9, [0.3, 1.3, 1.5]);
    b.userData = { x: half + SLIP.w / 2, z: zE - 11.5 }; group.add(b); boat = b;
  }

  await rest();
  // ---------- animate ----------
  let dirty = true, prog = -1, time = -1; const stageT = (n, p) => { const [a, b] = STAGES[n]; return clamp01((p - a) / (b - a)); };
  function setBuild(p) {
    if (!dirty && Math.abs(p - prog) < 1e-5) return; const forward = p > prog && !dirty; const was = dirty; dirty = false; prog = p;
    shapeGround(stageT('wall', p)); const st = {}; for (const k in STAGES) st[k] = stageT(k, p);
    for (const k in parts) { const { list, mesh, last } = parts[k]; let ch = false;
      for (let i = 0; i < list.length; i++) { const o = list[i], a = clamp01((st[o.stage] * 1.0001 - o.t) / o.dur); if (a === last[i] && !was) continue;
        if (forward && o.mode === 'drive' && last[i] < 0.55 && a >= 0.55) splash(o.p.x, o.p.z, 1.1); last[i] = a; ch = true;
        if (a <= 0) { mesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; } const e = easeOut(a);
        if (o.mode === 'drive') { const steps = a < 0.5 ? easeOut(a * 2) * 0.62 : 0.62 + 0.38 * (Math.floor((a - 0.5) * 8) + easeOut(((a - 0.5) * 8) % 1)) / 4; _p.copy(o.p); _p.y += (1 - Math.min(1, steps)) * 17; _e.set(o.lean * (1 + (1 - e) * 5), 0, o.lean); _q.setFromEuler(_e); mesh.setMatrixAt(i, _m.compose(_p, _q, _s.set(o.s, o.h, o.s))); continue; }
        _p.copy(o.p); _q.copy(o.q); _s.copy(o.s);
        if (o.mode === 'drop') { _p.y += (1 - e) * 6; _s.multiplyScalar(Math.min(1, a * 4)); }
        else if (o.mode === 'press') _p.y += (1 - e) * 5; else if (o.mode === 'grow') _s.x *= e;
        else if (o.mode === 'flip') { _p.y += (1 - e) * 5.5; _p.z += (1 - e) * 2.5; _q2.setFromAxisAngle(X, (1 - e) * (1.4 + o.r)); _q.multiply(_q2); }
        mesh.setMatrixAt(i, _m.compose(_p, _q, _s)); }
      if (ch) mesh.instanceMatrix.needsUpdate = true; }
    const rf = group.getObjectByName('roof'); reveal.value = clamp01((st.roof - 0.64) / 0.3) * 1.02; if (rf) rf.visible = reveal.value > 0;
    const l = st.lift; if (lift) { const on = ss(0.12, 0.24, l); lift.group.visible = on > 0; lift.y = M.lerp(M.lerp(6, -1.75, ss(0.14, 0.34, l)), 3.3, ss(0.72, 1, l)); lift.group.position.y = lift.y; for (const c of lift.cables) { c.visible = on > 0; c.scale.y = lift.top - lift.y; c.position.y = (lift.top + lift.y) / 2; } }
    if (boat) { const k = ss(0.3, 0.72, l); boat.visible = l > 0.02; boat.userData.k = k; boat.position.set(boat.userData.x + (1 - k) * 26 * (1 - k), 0, boat.userData.z - (1 - k) * 150); boat.rotation.y = -(1 - k) * 0.34; boat.userData.ly = lift ? Math.max(0, lift.y + 1.5) : 0; }
    renderer.shadowMap.needsUpdate = true;
  }
  const kA = {}; for (const k of ['top', 'hor', 'sun', 'ground']) kA[k] = SKY.map((s) => new THREE.Color(s[k]));
  function setTime(t) {
    if (Math.abs(t - time) < 1e-4) return; time = t; let i = 0; while (i < SKY.length - 2 && t > SKY[i + 1].t) i++; const a = SKY[i], b = SKY[i + 1], k = ss(a.t, b.t, t), n = (q) => M.lerp(a[q], b[q], k);
    U.uTop.value.lerpColors(kA.top[i], kA.top[i + 1], k); U.uHor.value.lerpColors(kA.hor[i], kA.hor[i + 1], k); U.uSunCol.value.lerpColors(kA.sun[i], kA.sun[i + 1], k); U.uCloud.value = n('cloud'); U.uGlow.value = n('glow');
    let el = n('el'); if (i === 2) el = Math.max(el, 46 * Math.sin(Math.PI * M.lerp(0.5, 0.86, k))); const az = i === 2 ? M.lerp(-100, 62 - 360 * 0, k) : n('az'); const E = el * M.DEG2RAD, A = az * M.DEG2RAD; const d = U.uSunDir.value.set(Math.sin(A) * Math.cos(E), Math.sin(E), -Math.cos(A) * Math.cos(E));
    sun.color.copy(U.uSunCol.value); sun.intensity = n('sunI'); sun.position.copy(sun.target.position).addScaledVector(_v.copy(d).setY(Math.max(d.y, 0.09)).normalize(), 220);
    hemi.color.copy(U.uTop.value).lerp(U.uHor.value, 0.45); hemi.groundColor.lerpColors(kA.ground[i], kA.ground[i + 1], k); hemi.intensity = n('hemi'); renderer.toneMappingExposure = n('exp'); scene.fog.color.copy(U.uHor.value);
    treeMat.uniforms.uLight.value.copy(U.uSunCol.value).multiplyScalar(n('sunI') * 0.16).add(cc.copy(U.uTop.value).multiplyScalar(0.55));
    if (Math.abs(t - envT) > 0.045 || t === 1 || t === 0) { envT = t; const old = envRT; envRT = pmrem.fromScene(envScene, 0, 0.1, 100); scene.environment = envRT.texture; scene.environmentIntensity = 0.55; if (old) old.dispose(); }
    renderer.shadowMap.needsUpdate = true;
  }

  // ---------- camera ----------
  const cams = () => { const L = cfg.length, a = camera.aspect < 0.8; return a ? [
    [0, -3, 9.2, 34, 3, 9, -70], [0.075, -7, 8, 20, 4, 4, -30], [0.125, -15, 7.5, -18, 0, 1.4, 6], [0.2, -22, 6.4, -15, 5, 1.6, 5], [0.3, -13, 6.4, 12, 2, 4, -50], [0.4, -1.5, 9, 15, 0.5, 3.4, -34], [0.55, -17, 14, -22, 3, 1, -L], [0.64, -30, 15, -L + 14, 7, 7, -L - 14], [0.73, 44, 25, -L + 10, 7, 9, -L - 13, 2], [0.82, 32, 7, -L - 64, 8, 6, -L - 8], [0.875, 31, 8, -L - 57, 8, 6.4, -L - 10], [1, -36, 9, -L + 34, 9, 8.5, -L - 22, 1]] : [
    [0, -11, 8.8, 31, 2, 8.4, -70], [0.075, -14, 7.4, 18, 6, 4, -30], [0.125, -19, 7, -15, 1, 1.4, 6], [0.2, -27, 5.6, -12, 14, 1.8, 5], [0.3, -15, 5.2, 7, 5, 3.4, -50], [0.4, -2.2, 8.4, 11, 0.6, 2.6, -34], [0.55, -21, 12, -28, 6, 1, -L + 2], [0.64, -26, 11, -L + 9, 9, 7.5, -L - 14], [0.73, 34, 22, -L + 8, 5, 9, -L - 13, 2], [0.82, 27, 7, -L - 60, 6, 5.6, -L - 8], [0.875, 26, 6.8, -L - 52, 7, 5.9, -L - 10], [1, -31, 7.6, -L + 25, 12, 8, -L - 20, 1]]; };
  const orbit = { on: false, th: -0.72, ph: 0.2, d: 1, tth: -0.72, tph: 0.2 };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), look = new THREE.Vector3();
  function placeCamera(p, mx, my) {
    if (orbit.on) { orbit.th += (orbit.tth - orbit.th) * 0.1; orbit.ph += (orbit.tph - orbit.ph) * 0.1; const L = cfg.length, port = camera.aspect < 1, R = (36 + L * 0.36) * (port ? 1.32 : 1); const cz = -L * 0.74 - (cfg.slip !== 'none' ? 12 : 4); look.set(5, port ? 6.5 : 5.5, cz); camera.position.set(5 + Math.sin(orbit.th) * Math.cos(orbit.ph) * R, 4.5 + Math.sin(orbit.ph) * R, cz + Math.cos(orbit.th) * Math.cos(orbit.ph) * R); camera.position.y = Math.max(3, camera.position.y); camera.lookAt(look); return; }
    const K = cams(); let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = ss(a[0], b[0], p), l = (j) => M.lerp(a[j], b[j], k);
    let x = l(1), z = l(3);
    if (b[7]) { // swing around the boathouse instead of cutting through it: 1 = behind, 2 = in front
      const cx = 9, cz = -cfg.length - 18, ta = Math.atan2(a[1] - cx, a[3] - cz), tb = Math.atan2(b[1] - cx, b[3] - cz) + (b[7] === 1 ? Math.PI * 2 : 0), t = M.lerp(ta, tb, k), r = M.lerp(Math.hypot(a[1] - cx, a[3] - cz), Math.hypot(b[1] - cx, b[3] - cz), k); x = cx + Math.sin(t) * r; z = cz + Math.cos(t) * r; }
    camera.position.set(x + mx * 1.4, l(2) - my * 0.7, z); look.set(l(4), l(5), l(6)); camera.lookAt(look);
  }

  let W = 0, H = 0; function resize(w, h) { if (!w || !h) return; W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 58 : w / h < 1.3 ? 50 : 42; camera.updateProjectionMatrix(); const s = mobile ? 0.5 : 0.62; water.getRenderTarget().setSize(Math.round(w * dpr * s), Math.round(h * dpr * s)); }
  let slow = 0, fast = 0;
  function frame(dt, { build: b, day, mx = 0, my = 0 }) {
    U.uTime.value += Math.min(dt, 0.05); setTime(day); setBuild(b); const T = U.uTime.value;
    if (boat && boat.visible) { const fl = boat.userData.ly > 0.02 ? 0 : 1; boat.position.y = boat.userData.ly + fl * Math.sin(T * 1.1) * 0.09; boat.rotation.z = fl * Math.sin(T * 0.8) * 0.012; }
    placeCamera(b, mx, my); renderer.render(scene, camera);
    if (dt > 0.03) { if (++slow > 24 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.82); slow = 0; resize(W, H); } } else slow = Math.max(0, slow - 1);
  }
  build(DEFAULT); await rest(); setTime(0); await rest(); setBuild(0);
  // compile for the reflection pass and the screen without blocking, then wait until the driver says both are ready
  renderer.setRenderTarget(water.getRenderTarget()); const c1 = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await rest();
  await Promise.all([c1, renderer.compileAsync(scene, camera)]); await rest();
  return { frame, build, resize, orbit, renderer, scene, camera, get cfg() { return cfg; } };
}
