import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ─── Stage 2 Configuration ───────────────────────────────────
const SUN_RADIUS = 4.2;
const DEFAULT_CAM_POS = new THREE.Vector3(0, 38, 92);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);
const MIN_ZOOM_DIST = 9.8;
const MAX_ZOOM_DIST = 240;
const MILKY_WAY_TILT_X = THREE.MathUtils.degToRad(34);
const MILKY_WAY_TILT_Z = THREE.MathUtils.degToRad(-18);

// Balanced, visually legible Solar System orbital table (clear of Sun wisps & Saturn rings)
const PLANET_DATA = [
  {
    id: 'mercury',
    name: 'Mercury',
    texture: 'textures/mercury.jpg',
    radius: 0.42,
    a: 9.5,
    ecc: 0.06,
    incDeg: 3.4,
    ascNodeDeg: 48,
    tiltDeg: 0.03,
    orbitSpeed: 0.56,
    spinSpeed: 0.05,
    angle: 0.85,
    orbitColor: '#b8b3aa',
    roughness: 0.94,
    atmo: null,
    ring: null,
  },
  {
    id: 'venus',
    name: 'Venus',
    texture: 'textures/venus.jpg',
    radius: 0.78,
    a: 13.8,
    ecc: 0.01,
    incDeg: 1.8,
    ascNodeDeg: 76,
    tiltDeg: 177.4,
    orbitSpeed: 0.41,
    spinSpeed: -0.025,
    angle: 2.35,
    orbitColor: '#f0cb8b',
    roughness: 0.86,
    atmo: { color: '#ffd492', scale: 1.09, intensity: 0.55 },
    ring: null,
  },
  {
    id: 'earth',
    name: 'Earth',
    texture: 'textures/earth.jpg',
    cloudsTexture: 'textures/earth_clouds.jpg',
    radius: 0.84,
    a: 18.8,
    ecc: 0.017,
    incDeg: 0.0,
    ascNodeDeg: 0,
    tiltDeg: 23.4,
    orbitSpeed: 0.31,
    spinSpeed: 0.36,
    angle: -0.62,
    orbitColor: '#68c4ff',
    roughness: 0.78,
    atmo: { color: '#6ec8ff', scale: 1.11, intensity: 0.72 },
    ring: null,
  },
  {
    id: 'mars',
    name: 'Mars',
    texture: 'textures/mars.jpg',
    radius: 0.58,
    a: 24.0,
    ecc: 0.045,
    incDeg: 1.85,
    ascNodeDeg: 129,
    tiltDeg: 25.2,
    orbitSpeed: 0.24,
    spinSpeed: 0.34,
    angle: 1.25,
    orbitColor: '#df7c52',
    roughness: 0.92,
    atmo: { color: '#e88c5e', scale: 1.08, intensity: 0.42 },
    ring: null,
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    texture: 'textures/jupiter.jpg',
    radius: 2.45,
    a: 34.5,
    ecc: 0.025,
    incDeg: 1.3,
    ascNodeDeg: 100,
    tiltDeg: 3.1,
    orbitSpeed: 0.125,
    spinSpeed: 0.72,
    angle: -2.18,
    orbitColor: '#d8b48b',
    roughness: 0.88,
    atmo: { color: '#e8d0ad', scale: 1.06, intensity: 0.34 },
    ring: null,
  },
  {
    id: 'saturn',
    name: 'Saturn',
    texture: 'textures/saturn.jpg',
    radius: 2.05,
    a: 47.0,
    ecc: 0.028,
    incDeg: 2.48,
    ascNodeDeg: 113,
    tiltDeg: 26.7,
    orbitSpeed: 0.088,
    spinSpeed: 0.66,
    angle: 0.52,
    orbitColor: '#e7d2a4',
    roughness: 0.86,
    atmo: { color: '#eadab2', scale: 1.065, intensity: 0.36 },
    ring: { kind: 'saturn', inner: 2.65, outer: 5.05 },
  },
  {
    id: 'uranus',
    name: 'Uranus',
    texture: 'textures/uranus.jpg',
    radius: 1.32,
    a: 59.5,
    ecc: 0.02,
    incDeg: 0.77,
    ascNodeDeg: 74,
    tiltDeg: 97.8,
    orbitSpeed: 0.061,
    spinSpeed: -0.44,
    angle: 2.65,
    orbitColor: '#9de6f0',
    roughness: 0.84,
    atmo: { color: '#8ee6f2', scale: 1.08, intensity: 0.45 },
    ring: { kind: 'uranus', inner: 1.85, outer: 2.55 },
  },
  {
    id: 'neptune',
    name: 'Neptune',
    texture: 'textures/neptune.jpg',
    radius: 1.28,
    a: 70.5,
    ecc: 0.009,
    incDeg: 1.77,
    ascNodeDeg: 131,
    tiltDeg: 28.3,
    orbitSpeed: 0.046,
    spinSpeed: 0.46,
    angle: -1.25,
    orbitColor: '#5d9aff',
    roughness: 0.82,
    atmo: { color: '#4f9bff', scale: 1.09, intensity: 0.58 },
    ring: null,
  },
];

// Pre-allocated helpers to avoid per-frame allocations
const _tempTarget = new THREE.Vector3();
const _tempVec = new THREE.Vector3();
const _tempColor = new THREE.Color();
const _tempQuat = new THREE.Quaternion();
const _tempEuler = new THREE.Euler(MILKY_WAY_TILT_X, 0, MILKY_WAY_TILT_Z, 'XYZ');

// Shared 3D simplex-free smooth value noise + FBM (fast & crisp across GPUs)
const GLSL_NOISE = /* glsl */ `
  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);
    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);
    return mix(nxy0, nxy1, f.z);
  }

  float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p = p * 2.04 + vec3(17.1, 31.7, 11.3);
      a *= 0.5;
    }
    return v;
  }
`;

// Deterministic PRNG so the starfield looks balanced on every load
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Detect software WebGL strictly from renderer string (never UA)
function detectSoftwareGl() {
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
  if (!gl) return { supported: false, isSoftwareGl: true };
  let gpu = '';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    gpu = String(gl.getParameter(param) || '');
  } catch {
    gpu = '';
  }
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  return { supported: true, isSoftwareGl };
}

// Procedural smooth radial glow sprite (zero banding, zero external PNGs)
function createCoronaTexture({ size = 256, withRays = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 252, 238, 0.95)');
  grad.addColorStop(0.16, 'rgba(255, 232, 168, 0.65)');
  grad.addColorStop(0.36, 'rgba(248, 186, 84, 0.24)');
  grad.addColorStop(0.62, 'rgba(230, 132, 48, 0.06)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  if (withRays) {
    ctx.save();
    ctx.translate(half, half);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      const len = i % 2 === 0 ? half * 0.96 : half * 0.52;
      const thick = i % 2 === 0 ? size * 0.018 : size * 0.012;
      const rayGrad = ctx.createLinearGradient(-len, 0, len, 0);
      rayGrad.addColorStop(0.0, 'rgba(255, 240, 200, 0)');
      rayGrad.addColorStop(0.45, 'rgba(255, 242, 206, 0.12)');
      rayGrad.addColorStop(0.5, 'rgba(255, 252, 236, 0.42)');
      rayGrad.addColorStop(0.55, 'rgba(255, 242, 206, 0.12)');
      rayGrad.addColorStop(1.0, 'rgba(255, 240, 200, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, len, thick, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Delicate 4-point diffraction star sprite for brightest hero stars
function createHeroStarTexture(size = 64) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const core = ctx.createRadialGradient(half, half, 0, half, half, half * 0.42);
  core.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  core.addColorStop(0.35, 'rgba(255, 255, 255, 0.45)');
  core.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(half, half);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    const rg = ctx.createLinearGradient(-half, 0, half, 0);
    rg.addColorStop(0.0, 'rgba(255,255,255,0)');
    rg.addColorStop(0.5, 'rgba(255,255,255,0.62)');
    rg.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(0, 0, half * 0.96, 1.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ─── Build Deep-Space Sky (Milky Way Band + Multi-Color Stars) ─
function buildDeepSpaceSky(disposables, starTimeUniforms) {
  const skyGroup = new THREE.Group();
  skyGroup.name = 'deepSpaceSky';

  // 1. Inverted celestial dome with subtle tilted Milky Way band & dust lanes
  const mwGeo = new THREE.SphereGeometry(720, 48, 36);
  const mwMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTilt: { value: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(_tempEuler)) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform mat3 uTilt;
      varying vec3 vDir;
      ${GLSL_NOISE}

      void main() {
        // Rotate into tilted galactic plane coordinates
        vec3 g = normalize(uTilt * vDir);

        // Galactic band vertical envelope (soft diagonal sweep)
        float band = exp(-pow(abs(g.y) / 0.24, 1.55));
        float wideGlow = exp(-pow(abs(g.y) / 0.56, 1.8));

        // Cloud turbulence and subtle dark dust rift along galactic equator
        float cloud = fbm3(g * 4.2 + vec3(3.2, -1.7, 5.4));
        float fine = fbm3(g * 10.5 + vec3(-4.1, 2.3, 1.9));
        float riftNoise = fbm3(g * 6.5 + vec3(9.4, 0.5, -2.8));
        float rift = exp(-pow((g.y + (riftNoise - 0.5) * 0.085) / 0.058, 2.0));

        // Subtle warmer core density toward one galactic quadrant
        float coreDir = max(0.0, dot(normalize(vec3(g.x, g.y * 1.9, g.z)), normalize(vec3(0.76, 0.0, -0.65))));
        float coreBulge = pow(coreDir, 3.2) * exp(-pow(abs(g.y) / 0.21, 2.0));

        // Deep cosmic palette matching Galactic's #02030a void
        vec3 voidCol = vec3(0.004, 0.007, 0.022);
        vec3 outerBlue = vec3(0.030, 0.058, 0.135);
        vec3 midBand = vec3(0.082, 0.118, 0.215);
        vec3 starCloud = vec3(0.18, 0.205, 0.295);
        vec3 warmCore = vec3(0.27, 0.205, 0.175);

        vec3 col = voidCol;
        col += outerBlue * wideGlow * (0.28 + 0.35 * cloud);
        col += midBand * band * (0.34 + 0.55 * cloud);
        col += starCloud * band * smoothstep(0.36, 0.78, fine) * 0.42;
        col += warmCore * coreBulge * (0.48 + 0.45 * cloud);

        // Carve understated dark dust lane rift through center of the Milky Way
        float dustMask = rift * smoothstep(0.30, 0.72, riftNoise) * 0.62;
        col = mix(col, voidCol * 0.9, dustMask);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mwMesh = new THREE.Mesh(mwGeo, mwMat);
  mwMesh.name = 'milkyWayDome';
  skyGroup.add(mwMesh);
  disposables.geometries.push(mwGeo);
  disposables.materials.push(mwMat);

  // Spectral star color palette (O/B blue, A white, F/G cream, K gold, M amber)
  const spectralColors = [
    { color: '#9dcaff', weight: 0.14 },
    { color: '#d7e9ff', weight: 0.20 },
    { color: '#f5f7ff', weight: 0.30 },
    { color: '#fff0d1', weight: 0.18 },
    { color: '#ffd092', weight: 0.12 },
    { color: '#ffa97a', weight: 0.06 },
  ];

  function pickSpectralColor(rand) {
    let r = rand();
    for (const s of spectralColors) {
      r -= s.weight;
      if (r <= 0) return s.color;
    }
    return '#f5f7ff';
  }

  _tempQuat.setFromEuler(_tempEuler).invert();

  // Helper to build a GPU star Points layer
  function createStarLayer({ name, count, seed, minRadius, maxRadius, bandBias, sizeMin, sizeMax, alphaBase, twinkleAmt }) {
    const rand = createRng(seed);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const alphas = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const inBand = rand() < bandBias;
      const theta = rand() * Math.PI * 2;
      let y;
      if (inBand) {
        // Gaussian-like spread tightly around galactic plane
        const g = (rand() + rand() + rand()) / 3 - 0.5;
        y = g * 0.62;
      } else {
        y = rand() * 2 - 1;
      }
      const rHoriz = Math.sqrt(Math.max(0, 1 - y * y));
      const dist = minRadius + rand() * (maxRadius - minRadius);

      _tempVec.set(
        Math.cos(theta) * rHoriz * dist,
        y * dist,
        Math.sin(theta) * rHoriz * dist
      );
      if (inBand) {
        _tempVec.applyQuaternion(_tempQuat);
      }

      positions[i * 3] = _tempVec.x;
      positions[i * 3 + 1] = _tempVec.y;
      positions[i * 3 + 2] = _tempVec.z;

      _tempColor.set(pickSpectralColor(rand));
      // Slight saturation variation for natural photographic look
      const tint = 0.88 + rand() * 0.16;
      colors[i * 3] = Math.min(1, _tempColor.r * tint);
      colors[i * 3 + 1] = Math.min(1, _tempColor.g * tint);
      colors[i * 3 + 2] = Math.min(1, _tempColor.b * tint);

      const brightness = Math.pow(rand(), 3.2);
      sizes[i] = sizeMin + brightness * (sizeMax - sizeMin);
      alphas[i] = alphaBase + brightness * (1.0 - alphaBase);
      phases[i] = rand() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uTwinkle: { value: twinkleAmt },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        attribute float aAlpha;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uTwinkle;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float twinkle = 1.0 - uTwinkle + uTwinkle * (0.5 + 0.5 * sin(uTime * (0.7 + fract(aPhase) * 1.4) + aPhase * 6.2831));
          vColor = aColor;
          vAlpha = aAlpha * twinkle;
          gl_PointSize = aSize * uPixelRatio * (340.0 / max(80.0, -mvPosition.z));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.0, d);
          float spark = pow(core, 2.2);
          gl_FragColor = vec4(vColor, (core * 0.45 + spark * 0.85) * vAlpha);
        }
      `,
    });

    const pts = new THREE.Points(geo, mat);
    pts.name = name;
    pts.frustumCulled = false;
    skyGroup.add(pts);

    starTimeUniforms.push(mat.uniforms);
    disposables.geometries.push(geo);
    disposables.materials.push(mat);
    return pts;
  }

  // 2. Main dense spectral starfield (55% biased into tilted Milky Way plane)
  createStarLayer({
    name: 'spectralStarfield',
    count: 7200,
    seed: 20261224,
    minRadius: 310,
    maxRadius: 650,
    bandBias: 0.54,
    sizeMin: 1.05,
    sizeMax: 4.3,
    alphaBase: 0.28,
    twinkleAmt: 0.24,
  });

  // 3. Delicate Milky Way micro-dust star cloud layer
  createStarLayer({
    name: 'milkyWayDustStars',
    count: 2800,
    seed: 9876543,
    minRadius: 360,
    maxRadius: 680,
    bandBias: 0.96,
    sizeMin: 0.75,
    sizeMax: 1.9,
    alphaBase: 0.14,
    twinkleAmt: 0.12,
  });

  // 4. Subtle handful of crisp hero diffraction stars across the sky
  const heroTex = createHeroStarTexture(64);
  disposables.textures.push(heroTex);
  const heroRand = createRng(424242);
  const heroColors = ['#c8e4ff', '#ffffff', '#ffeac4', '#ffd098', '#e5f1ff'];
  for (let i = 0; i < 20; i++) {
    const theta = heroRand() * Math.PI * 2;
    const y = (heroRand() * 2 - 1) * 0.78;
    const rHoriz = Math.sqrt(Math.max(0, 1 - y * y));
    const dist = 420 + heroRand() * 140;
    const mat = new THREE.SpriteMaterial({
      map: heroTex,
      color: heroColors[i % heroColors.length],
      transparent: true,
      opacity: 0.5 + heroRand() * 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(
      Math.cos(theta) * rHoriz * dist,
      y * dist,
      Math.sin(theta) * rHoriz * dist
    );
    const s = 6.5 + heroRand() * 6.5;
    sprite.scale.set(s, s, 1);
    skyGroup.add(sprite);
    disposables.materials.push(mat);
  }

  return skyGroup;
}

// ─── Build the Sun (Crisp Bright Star + Subtle Solar Flare Wisps) ─
function buildSun(disposables, animatedUniforms) {
  const sunGroup = new THREE.Group();
  sunGroup.name = 'sunAssembly';

  // 1. Photosphere Core — crisp incandescent white-gold star with gentle animated granulation
  const coreGeo = new THREE.SphereGeometry(SUN_RADIUS, 64, 64);
  const coreMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vLocalPos;
      varying vec3 vViewPos;
      void main() {
        vLocalPos = normalize(position);
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vLocalPos;
      varying vec3 vViewPos;
      ${GLSL_NOISE}

      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewPos);
        float ndv = clamp(dot(n, v), 0.0, 1.0);

        // Slow, crisp multi-scale granulation in 3D space (zero UV seam)
        vec3 p = vLocalPos * 4.6;
        float t = uTime * 0.14;
        float coarse = fbm3(p + vec3(t, -t * 0.4, t * 0.6));
        float fine = fbm3(p * 3.1 + vec3(-t * 0.9, t * 0.7, -t * 0.35));
        float granules = mix(coarse, fine, 0.46);

        // Crisp star palette: incandescent cream-white center -> rich gold -> luminous amber edge
        vec3 coreWhite = vec3(1.00, 0.99, 0.91);
        vec3 brightGold = vec3(1.00, 0.84, 0.42);
        vec3 deepAmber = vec3(0.92, 0.49, 0.13);

        // Gentle limb darkening balanced so the star still reads dazzling & crisp
        float limb = pow(ndv, 0.55);
        vec3 col = mix(deepAmber, brightGold, smoothstep(0.08, 0.68, limb));
        col = mix(col, coreWhite, smoothstep(0.45, 0.98, limb * (0.86 + granules * 0.28)));

        // Subtle bright faculae shimmer without noisy blotches
        float shimmer = smoothstep(0.56, 0.82, granules) * 0.24;
        col += vec3(1.0, 0.95, 0.78) * shimmer;

        // Delicate luminous rim line for razor-sharp silhouette
        float rim = pow(1.0 - ndv, 3.2);
        col += vec3(1.0, 0.74, 0.34) * rim * 0.55;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.name = 'sunPhotosphere';
  sunGroup.add(coreMesh);
  animatedUniforms.push(coreMat.uniforms);
  disposables.geometries.push(coreGeo);
  disposables.materials.push(coreMat);

  // 2. Thin Chromosphere Glow Shell — soft golden edge wrap
  const chromoGeo = new THREE.SphereGeometry(SUN_RADIUS * 1.065, 48, 48);
  const chromoMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewPos)), 0.0, 1.0);
        float glow = pow(1.0 - ndv, 3.1) * 0.85;
        float breath = 0.94 + 0.06 * sin(uTime * 0.9);
        gl_FragColor = vec4(vec3(1.0, 0.76, 0.34) * glow * breath, glow * breath);
      }
    `,
  });
  const chromoMesh = new THREE.Mesh(chromoGeo, chromoMat);
  chromoMesh.name = 'sunChromosphere';
  sunGroup.add(chromoMesh);
  animatedUniforms.push(chromoMat.uniforms);
  disposables.geometries.push(chromoGeo);
  disposables.materials.push(chromoMat);

  // 3. Soft Volumetric Corona Wisp Shell (BackSide radial haze with subtle animated rays)
  const coronaGeo = new THREE.SphereGeometry(SUN_RADIUS * 1.58, 48, 48);
  const coronaMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vLocalDir;
      varying vec3 vViewPos;
      void main() {
        vLocalDir = normalize(position);
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vLocalDir;
      varying vec3 vViewPos;
      ${GLSL_NOISE}

      void main() {
        // On BackSide, inverted normal points inward toward camera
        float align = clamp(dot(-normalize(vNormal), normalize(vViewPos)), 0.0, 1.0);
        float halo = pow(align, 2.75);
        float wisps = fbm3(vLocalDir * 3.8 + vec3(uTime * 0.09, -uTime * 0.06, uTime * 0.05));
        float intensity = halo * (0.30 + wisps * 0.28);
        vec3 col = mix(vec3(0.95, 0.56, 0.18), vec3(1.0, 0.90, 0.64), smoothstep(0.25, 0.95, align));
        gl_FragColor = vec4(col * intensity, intensity);
      }
    `,
  });
  const coronaMesh = new THREE.Mesh(coronaGeo, coronaMat);
  coronaMesh.name = 'sunCoronaShell';
  sunGroup.add(coronaMesh);
  animatedUniforms.push(coronaMat.uniforms);
  disposables.geometries.push(coronaGeo);
  disposables.materials.push(coronaMat);

  // 4. Layered Smooth Radial Star Glow Sprites (signature 100,000 Stars clean gleam)
  const innerTex = createCoronaTexture({ size: 256, withRays: true });
  const outerTex = createCoronaTexture({ size: 256, withRays: false });
  disposables.textures.push(innerTex, outerTex);

  const innerHaloMat = new THREE.SpriteMaterial({
    map: innerTex,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerHalo = new THREE.Sprite(innerHaloMat);
  innerHalo.name = 'sunHaloInner';
  innerHalo.scale.set(SUN_RADIUS * 5.2, SUN_RADIUS * 5.2, 1);
  sunGroup.add(innerHalo);
  disposables.materials.push(innerHaloMat);

  const outerHaloMat = new THREE.SpriteMaterial({
    map: outerTex,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const outerHalo = new THREE.Sprite(outerHaloMat);
  outerHalo.name = 'sunHaloOuter';
  outerHalo.scale.set(SUN_RADIUS * 8.6, SUN_RADIUS * 8.6, 1);
  sunGroup.add(outerHalo);
  disposables.materials.push(outerHaloMat);

  // 5. Subtle Arched Solar Flare Wisps (4 delicate magnetic prominence arcs)
  const flareConfigs = [
    { lat: 0.28, lon: 0.42, span: 0.44, height: 1.05, radius: 0.14, speed: 0.65, phase: 0.0 },
    { lat: -0.22, lon: 2.35, span: 0.38, height: 0.88, radius: 0.12, speed: 0.52, phase: 1.7 },
    { lat: 0.36, lon: 4.10, span: 0.42, height: 0.96, radius: 0.13, speed: 0.58, phase: 3.1 },
    { lat: -0.14, lon: 5.55, span: 0.32, height: 0.76, radius: 0.11, speed: 0.74, phase: 4.6 },
  ];

  const flareGroup = new THREE.Group();
  flareGroup.name = 'sunFlareWisps';
  sunGroup.add(flareGroup);

  for (const cfg of flareConfigs) {
    const pts = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const lon = cfg.lon + (t - 0.5) * cfg.span;
      const lat = cfg.lat + Math.sin(t * Math.PI) * 0.08;
      const r = SUN_RADIUS * 0.97 + Math.sin(t * Math.PI) * cfg.height;
      pts.push(
        new THREE.Vector3(
          r * Math.cos(lat) * Math.cos(lon),
          r * Math.sin(lat),
          r * Math.cos(lat) * Math.sin(lon)
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 32, cfg.radius, 8, false);
    const tubeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: cfg.speed },
        uPhase: { value: cfg.phase },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uSpeed;
        uniform float uPhase;
        varying vec2 vUv;

        void main() {
          // Smooth zero-opacity taper at both anchored ends of the prominence
          float along = sin(vUv.x * 3.14159265);
          along = pow(max(0.0, along), 1.45);
          float pulse = 0.55 + 0.45 * sin(uTime * uSpeed + uPhase);
          float flow = 0.65 + 0.35 * sin(vUv.x * 9.0 - uTime * (uSpeed * 2.2) + uPhase);
          float alpha = along * pulse * flow * 0.24;
          vec3 col = mix(vec3(1.0, 0.58, 0.22), vec3(1.0, 0.92, 0.72), along);
          gl_FragColor = vec4(col * alpha, alpha);
        }
      `,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    flareGroup.add(tubeMesh);
    animatedUniforms.push(tubeMat.uniforms);
    disposables.geometries.push(tubeGeo);
    disposables.materials.push(tubeMat);
  }

  return { sunGroup, coreMesh, flareGroup };
}

// ─── Procedural Radial Ring Textures (Saturn & Uranus) ───────
function createSaturnRingTexture(width = 1024, height = 16) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rng = createRng(771122);

  for (let x = 0; x < width; x++) {
    const t = x / (width - 1); // 0 = inner edge (C ring), 1 = outer edge (F ring)
    let r = 212;
    let g = 192;
    let b = 158;
    let alpha = 0;

    // Fine concentric ringlet variation
    const micro =
      0.86 +
      0.10 * Math.sin(t * 210.0) +
      0.06 * Math.sin(t * 485.0 + 1.3) +
      (rng() - 0.5) * 0.07;

    if (t < 0.04) {
      alpha = 0;
    } else if (t < 0.21) {
      // C Ring (dusky, translucent inner crepe ring)
      const u = (t - 0.04) / 0.17;
      r = 156;
      g = 140;
      b = 118;
      alpha = (0.08 + 0.24 * Math.sin(u * Math.PI)) * micro;
    } else if (t < 0.56) {
      // B Ring (bright, dense warm cream-gold band)
      const u = (t - 0.21) / 0.35;
      r = 232 - u * 14;
      g = 214 - u * 16;
      b = 176 - u * 20;
      const edgeFade = Math.min(1, u * 12) * Math.min(1, (1 - u) * 14);
      alpha = (0.62 + 0.30 * Math.sin(u * 2.4 + 0.35)) * edgeFade * micro;
      // Subtle dense inner peak
      if (u > 0.32 && u < 0.52) alpha = Math.min(0.95, alpha * 1.12);
    } else if (t < 0.625) {
      // Cassini Division (sharp dark gap)
      r = 90;
      g = 86;
      b = 80;
      alpha = 0.045;
    } else if (t < 0.89) {
      // A Ring (cool ivory-buff outer band)
      const u = (t - 0.625) / 0.265;
      r = 204 - u * 18;
      g = 194 - u * 16;
      b = 172 - u * 14;
      alpha = (0.50 + 0.18 * Math.cos(u * 4.2)) * micro;
      // Encke Gap near outer edge of A ring
      if (t > 0.822 && t < 0.84) alpha *= 0.08;
    } else if (t > 0.925 && t < 0.96) {
      // Delicate narrow F Ring
      const u = (t - 0.925) / 0.035;
      r = 218;
      g = 208;
      b = 186;
      alpha = 0.32 * Math.sin(u * Math.PI);
    }

    ctx.fillStyle = `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
    ctx.fillRect(x, 0, 1, height);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createUranusRingTexture(width = 512, height = 8) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Subtle icy silver-cyan rings matching Voyager 2 observations
  const bands = [
    { pos: 0.18, width: 0.03, alpha: 0.14 },
    { pos: 0.30, width: 0.025, alpha: 0.18 },
    { pos: 0.44, width: 0.035, alpha: 0.22 },
    { pos: 0.59, width: 0.022, alpha: 0.16 },
    { pos: 0.72, width: 0.028, alpha: 0.24 },
    { pos: 0.88, width: 0.055, alpha: 0.42 }, // Brightest Epsilon ring
  ];

  for (let x = 0; x < width; x++) {
    const t = x / (width - 1);
    let alpha = 0.025;
    for (const b of bands) {
      const d = Math.abs(t - b.pos) / b.width;
      if (d < 1) alpha = Math.max(alpha, b.alpha * Math.cos(d * Math.PI * 0.5));
    }
    ctx.fillStyle = `rgba(176, 226, 236, ${Math.min(1, alpha).toFixed(3)})`;
    ctx.fillRect(x, 0, 1, height);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Compute exact 3D point on an inclined elliptical orbit (focus at origin Sun)
function setOrbitPosition(orbit, theta, out) {
  const { a, ecc, incRad, ascRad } = orbit;
  const r = (a * (1 - ecc * ecc)) / (1 + ecc * Math.cos(theta));
  const xOrb = r * Math.cos(theta);
  const zOrb = r * Math.sin(theta);

  // Tilt by inclination around local X, then rotate by ascending node around global Y
  const cosI = Math.cos(incRad);
  const sinI = Math.sin(incRad);
  const yInc = zOrb * sinI;
  const zInc = zOrb * cosI;

  const cosO = Math.cos(ascRad);
  const sinO = Math.sin(ascRad);
  out.set(
    xOrb * cosO - zInc * sinO,
    yInc,
    xOrb * sinO + zInc * cosO
  );
  return out;
}

// Sun-aware Fresnel atmospheric rim glow (bright on sunlit limb, dim on nightside)
function buildPlanetAtmosphere(radius, atmoCfg, disposables) {
  const geo = new THREE.SphereGeometry(radius * atmoCfg.scale, 36, 28);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(atmoCfg.color) },
      uIntensity: { value: atmoCfg.intensity },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 n = normalize(vWorldNormal);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        // BackSide normal points outward from planet center; invert against view for soft halo
        float rim = pow(clamp(dot(-n, viewDir), 0.0, 1.0), 3.1);
        vec3 toSun = normalize(-vWorldPos);
        float daySide = smoothstep(-0.32, 0.52, dot(n, toSun));
        float alpha = rim * uIntensity * (0.14 + 0.86 * daySide);
        gl_FragColor = vec4(uColor * alpha, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  disposables.geometries.push(geo);
  disposables.materials.push(mat);
  return mesh;
}

// Radial-UV ring mesh with analytic crisp planetary shadow opposite the Sun
function buildPlanetaryRing(data, ringTextures, disposables) {
  const { inner, outer, kind } = data.ring;
  const geo = new THREE.RingGeometry(inner, outer, 128, 1);

  // Remap UVs radially so 1D ring texture wraps cleanly 360° from inner -> outer
  const posAttr = geo.attributes.position;
  const uvAttr = geo.attributes.uv;
  const span = outer - inner;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const dist = Math.hypot(x, y);
    uvAttr.setXY(i, (dist - inner) / span, 0.5);
  }
  uvAttr.needsUpdate = true;

  const ringTex = kind === 'saturn' ? ringTextures.saturn : ringTextures.uranus;
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: ringTex },
      uPlanetPos: { value: new THREE.Vector3() },
      uPlanetRadius: { value: data.radius * 0.99 },
      uOpacity: { value: kind === 'saturn' ? 0.96 : 0.72 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uPlanetPos;
      uniform float uPlanetRadius;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vec4 tex = texture2D(uMap, vUv);
        if (tex.a < 0.015) discard;

        // Analytic ray-sphere umbra/penumbra shadow cast by the planet opposite the Sun (0,0,0)
        vec3 sunDir = normalize(-uPlanetPos);
        vec3 rel = vWorldPos - uPlanetPos;
        float proj = dot(rel, sunDir);
        float shadow = 1.0;
        if (proj < 0.0) {
          float perp = length(rel - sunDir * proj);
          shadow = mix(0.14, 1.0, smoothstep(uPlanetRadius * 0.94, uPlanetRadius * 1.06, perp));
        }

        // Gentle warm sunlight attenuation
        vec3 col = tex.rgb * (0.94 * shadow);
        gl_FragColor = vec4(col, tex.a * uOpacity);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.name = `${data.id}Rings`;
  disposables.geometries.push(geo);
  disposables.materials.push(mat);
  return { mesh, uniforms: mat.uniforms };
}

// ─── Build All 8 Planets + Real Textures + Elliptical Orbits ─
function buildSolarSystemPlanets(systemGroup, maxAnisotropy, disposables) {
  const texLoader = new THREE.TextureLoader();
  const ringTextures = {
    saturn: createSaturnRingTexture(1024, 16),
    uranus: createUranusRingTexture(512, 8),
  };
  disposables.textures.push(ringTextures.saturn, ringTextures.uranus);

  const orbitsGroup = new THREE.Group();
  orbitsGroup.name = 'orbitLines';
  systemGroup.add(orbitsGroup);

  const planets = [];
  const tempPoint = new THREE.Vector3();
  const ORBIT_SEGMENTS = 192;

  for (const data of PLANET_DATA) {
    const orbit = {
      a: data.a,
      ecc: data.ecc,
      incRad: THREE.MathUtils.degToRad(data.incDeg),
      ascRad: THREE.MathUtils.degToRad(data.ascNodeDeg),
    };

    // 1. Crisp translucent inclined elliptical orbit path
    const orbitPts = new Float32Array(ORBIT_SEGMENTS * 3);
    for (let i = 0; i < ORBIT_SEGMENTS; i++) {
      const th = (i / ORBIT_SEGMENTS) * Math.PI * 2;
      setOrbitPosition(orbit, th, tempPoint);
      orbitPts[i * 3] = tempPoint.x;
      orbitPts[i * 3 + 1] = tempPoint.y;
      orbitPts[i * 3 + 2] = tempPoint.z;
    }
    const orbitGeo = new THREE.BufferGeometry();
    orbitGeo.setAttribute('position', new THREE.BufferAttribute(orbitPts, 3));
    const orbitMat = new THREE.LineBasicMaterial({
      color: data.orbitColor,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const orbitLine = new THREE.LineLoop(orbitGeo, orbitMat);
    orbitLine.name = `${data.id}Orbit`;
    orbitsGroup.add(orbitLine);
    disposables.geometries.push(orbitGeo);
    disposables.materials.push(orbitMat);

    // 2. Orbital pivot & axial-tilt anchor (clean hierarchy for Stage 3 labels & moons)
    const orbitPivot = new THREE.Group();
    orbitPivot.name = `${data.id}Pivot`;
    setOrbitPosition(orbit, data.angle, orbitPivot.position);
    systemGroup.add(orbitPivot);

    const tiltGroup = new THREE.Group();
    tiltGroup.name = `${data.id}Tilt`;
    tiltGroup.rotation.z = THREE.MathUtils.degToRad(data.tiltDeg);
    orbitPivot.add(tiltGroup);

    // 3. Textured planet sphere (real compressed equirectangular map)
    const map = texLoader.load(data.texture);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    map.anisotropy = maxAnisotropy;
    disposables.textures.push(map);

    const geo = new THREE.SphereGeometry(data.radius, 48, 36);
    const mat = new THREE.MeshStandardMaterial({
      map,
      color: 0xffffff,
      roughness: data.roughness,
      metalness: 0.0,
      envMapIntensity: 0.08,
    });
    const spinMesh = new THREE.Mesh(geo, mat);
    spinMesh.name = `${data.id}Mesh`;
    spinMesh.userData.planetId = data.id;
    tiltGroup.add(spinMesh);
    disposables.geometries.push(geo);
    disposables.materials.push(mat);

    // 4. Earth rotating cloud layer (grayscale alpha map kept in linear space)
    let cloudMesh = null;
    if (data.cloudsTexture) {
      const cloudMap = texLoader.load(data.cloudsTexture);
      cloudMap.wrapS = THREE.RepeatWrapping;
      cloudMap.wrapT = THREE.ClampToEdgeWrapping;
      cloudMap.anisotropy = maxAnisotropy;
      disposables.textures.push(cloudMap);

      const cloudGeo = new THREE.SphereGeometry(data.radius * 1.022, 48, 36);
      const cloudMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        alphaMap: cloudMap,
        transparent: true,
        opacity: 0.72,
        roughness: 0.92,
        metalness: 0.0,
        envMapIntensity: 0.04,
        depthWrite: false,
      });
      cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
      cloudMesh.name = `${data.id}Clouds`;
      tiltGroup.add(cloudMesh);
      disposables.geometries.push(cloudGeo);
      disposables.materials.push(cloudMat);
    }

    // 5. Sun-direction aware Fresnel atmosphere glow rim
    if (data.atmo) {
      const atmoMesh = buildPlanetAtmosphere(data.radius, data.atmo, disposables);
      atmoMesh.name = `${data.id}Atmosphere`;
      orbitPivot.add(atmoMesh);
    }

    // 6. Planetary rings with analytic umbra shadow (Saturn & Uranus)
    let ringUniforms = null;
    if (data.ring) {
      const ring = buildPlanetaryRing(data, ringTextures, disposables);
      ring.uniforms.uPlanetPos.value.copy(orbitPivot.position);
      tiltGroup.add(ring.mesh);
      ringUniforms = ring.uniforms;
    }

    planets.push({
      id: data.id,
      name: data.name,
      data,
      orbit,
      angle: data.angle,
      orbitPivot,
      tiltGroup,
      spinMesh,
      cloudMesh,
      orbitLine,
      ringUniforms,
    });
  }

  return { planets, orbitsGroup };
}

// ─── Initialize Scene ────────────────────────────────────────
function initSolarSystem() {
  const stageEl = document.getElementById('solar-stage');
  const fallbackEl = document.getElementById('webgl-fallback');
  const resetBtn = document.getElementById('reset-btn');
  const pauseBtn = document.getElementById('pause-btn');
  const pauseIcon = document.getElementById('pause-icon');
  const pauseLabel = document.getElementById('pause-label');
  const orbitsBtn = document.getElementById('orbits-btn');
  const speedSlider = document.getElementById('speed-slider');
  const speedVal = document.getElementById('speed-val');
  const dockWrap = document.getElementById('hud-dock-wrap');
  const dockToggle = document.getElementById('dock-toggle');
  const toggleCaret = document.getElementById('toggle-caret');
  const toggleLabel = document.getElementById('toggle-label');

  if (!stageEl) return;

  const { supported, isSoftwareGl } = detectSoftwareGl();
  if (!supported) {
    if (fallbackEl) fallbackEl.hidden = false;
    return;
  }

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x02030a, 1);
  stageEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02030a);

  // Studio environment reflection ready for Stage 2 PBR worlds & moons
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(
    46,
    window.innerWidth / window.innerHeight,
    0.2,
    1800
  );
  camera.position.copy(DEFAULT_CAM_POS);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(DEFAULT_TARGET);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = MIN_ZOOM_DIST;
  controls.maxDistance = MAX_ZOOM_DIST;
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.92;
  controls.update();

  // Track GPU resources for clean disposal
  const disposables = {
    geometries: [],
    materials: [],
    textures: [envTex],
  };
  const animatedUniforms = [];

  // Lighting rig tuned for crisp sunlit daysides and subtle cool nightsides
  const lightingRig = new THREE.Group();
  lightingRig.name = 'lightingRig';
  const sunLight = new THREE.PointLight(0xfff3dc, 3.2, 0, 0);
  sunLight.position.set(0, 0, 0);
  const cosmicFill = new THREE.HemisphereLight(0x4568ab, 0x080d1d, 0.22);
  lightingRig.add(sunLight, cosmicFill);
  scene.add(lightingRig);

  // Deep-space backdrop
  const skyGroup = buildDeepSpaceSky(disposables, animatedUniforms);
  scene.add(skyGroup);

  // Sun assembly
  const { sunGroup, coreMesh, flareGroup } = buildSun(disposables, animatedUniforms);
  scene.add(sunGroup);

  // Stage 2: All 8 real-textured planets, rings, clouds, atmospheres & elliptical orbits
  const systemGroup = new THREE.Group();
  systemGroup.name = 'planetsAndOrbits';
  scene.add(systemGroup);

  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  const { planets, orbitsGroup } = buildSolarSystemPlanets(systemGroup, maxAnisotropy, disposables);

  // Pre-warm shaders on real GPUs to avoid first-frame stutter
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // ─── Motion, Controls & Smooth Camera Reset ────────────────
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let isPaused = prefersReducedMotion;
  let isResetting = false;
  let showOrbits = true;
  let speedMultiplier = speedSlider ? parseFloat(speedSlider.value) || 1.0 : 1.0;
  let dockCollapsed = false;
  let simTime = 0;
  let lastPerf = performance.now();
  let frameId = 0;
  let disposed = false;

  function syncPauseUi() {
    if (!pauseBtn || !pauseIcon || !pauseLabel) return;
    pauseBtn.setAttribute('aria-pressed', String(isPaused));
    pauseIcon.innerHTML = isPaused ? '&#9654;' : '&#10074;&#10074;';
    pauseLabel.textContent = isPaused ? 'Play' : 'Pause';
  }

  function syncOrbitsUi() {
    orbitsGroup.visible = showOrbits;
    if (orbitsBtn) {
      orbitsBtn.setAttribute('aria-pressed', String(showOrbits));
    }
  }

  function syncSpeedUi() {
    if (speedVal) {
      speedVal.textContent = `${speedMultiplier.toFixed(1)}\u00d7`;
    }
  }

  function syncDockUi() {
    if (!dockWrap || !dockToggle || !toggleCaret || !toggleLabel) return;
    dockWrap.classList.toggle('is-collapsed', dockCollapsed);
    dockToggle.setAttribute('aria-expanded', String(!dockCollapsed));
    toggleCaret.innerHTML = dockCollapsed ? '&#9652;' : '&#9662;';
    toggleLabel.textContent = dockCollapsed ? 'Show Controls' : 'Hide Controls';
  }

  function togglePause() {
    isPaused = !isPaused;
    syncPauseUi();
  }

  function toggleOrbits() {
    showOrbits = !showOrbits;
    syncOrbitsUi();
  }

  function onSpeedInput() {
    if (!speedSlider) return;
    speedMultiplier = Math.max(0.2, Math.min(4.0, parseFloat(speedSlider.value) || 1.0));
    syncSpeedUi();
  }

  function triggerResetView() {
    isResetting = true;
  }

  function toggleDock() {
    dockCollapsed = !dockCollapsed;
    syncDockUi();
  }

  // Cancel scripted camera reset immediately whenever the user grabs the controls
  controls.addEventListener('start', () => {
    isResetting = false;
  });

  resetBtn?.addEventListener('click', triggerResetView);
  pauseBtn?.addEventListener('click', togglePause);
  orbitsBtn?.addEventListener('click', toggleOrbits);
  speedSlider?.addEventListener('input', onSpeedInput);
  dockToggle?.addEventListener('click', toggleDock);

  function onKeyDown(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      togglePause();
    } else if (e.key === 'o' || e.key === 'O') {
      toggleOrbits();
    } else if (e.key === 'r' || e.key === 'R') {
      triggerResetView();
    } else if (e.key === 'h' || e.key === 'H') {
      toggleDock();
    }
  }
  window.addEventListener('keydown', onKeyDown);

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    for (const u of animatedUniforms) {
      if (u.uPixelRatio) u.uPixelRatio.value = dpr;
    }
  }
  window.addEventListener('resize', onResize, { passive: true });

  // Sync UI state initially
  syncPauseUi();
  syncOrbitsUi();
  syncSpeedUi();
  syncDockUi();

  // ─── Software-WebGL Paced Render Loop ──────────────────────
  function afterDraw(cb) {
    const gl = renderer.getContext();
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    if (!sync) {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const poll = () => {
      if (disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastPerf) / 1000));
    lastPerf = now;

    if (!isPaused) {
      simTime += dt;
      for (const u of animatedUniforms) {
        if (u.uTime) u.uTime.value = simTime;
      }
      // Subtle slow solar axial rotation & flare drift
      coreMesh.rotation.y += dt * 0.045;
      flareGroup.rotation.y += dt * 0.025;
      // Whisper-gentle sky drift so space feels subtly alive
      skyGroup.rotation.y += dt * 0.0022;

      // Advance all 8 planets along their inclined elliptical orbits
      const scaledDt = dt * speedMultiplier;
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i];
        p.angle += p.data.orbitSpeed * scaledDt;
        setOrbitPosition(p.orbit, p.angle, p.orbitPivot.position);
        p.spinMesh.rotation.y += p.data.spinSpeed * scaledDt;
        if (p.cloudMesh) {
          p.cloudMesh.rotation.y += (p.data.spinSpeed * 1.24) * scaledDt;
        }
        if (p.ringUniforms) {
          p.ringUniforms.uPlanetPos.value.copy(p.orbitPivot.position);
        }
      }
    }

    if (isResetting) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, DEFAULT_CAM_POS.x, 5.2, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, DEFAULT_CAM_POS.y, 5.2, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, DEFAULT_CAM_POS.z, 5.2, dt);
      _tempTarget.copy(controls.target);
      controls.target.x = THREE.MathUtils.damp(_tempTarget.x, DEFAULT_TARGET.x, 5.2, dt);
      controls.target.y = THREE.MathUtils.damp(_tempTarget.y, DEFAULT_TARGET.y, 5.2, dt);
      controls.target.z = THREE.MathUtils.damp(_tempTarget.z, DEFAULT_TARGET.z, 5.2, dt);

      if (
        camera.position.distanceTo(DEFAULT_CAM_POS) < 0.06 &&
        controls.target.distanceTo(DEFAULT_TARGET) < 0.02
      ) {
        camera.position.copy(DEFAULT_CAM_POS);
        controls.target.copy(DEFAULT_TARGET);
        isResetting = false;
      }
    }

    controls.update();
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }
  }

  // Clean up GPU resources on page leave
  function dispose() {
    if (disposed) return;
    disposed = true;
    window.cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', onResize);
    speedSlider?.removeEventListener('input', onSpeedInput);
    orbitsBtn?.removeEventListener('click', toggleOrbits);
    resetBtn?.removeEventListener('click', triggerResetView);
    pauseBtn?.removeEventListener('click', togglePause);
    dockToggle?.removeEventListener('click', toggleDock);
    controls.dispose();
    for (const g of disposables.geometries) g.dispose();
    for (const m of disposables.materials) m.dispose();
    for (const t of disposables.textures) t.dispose();
    renderer.dispose();
  }
  window.addEventListener('pagehide', dispose);

  tick();
}

initSolarSystem();
