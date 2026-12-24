import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ─── Stage 1 Configuration ───────────────────────────────────
const SUN_RADIUS = 4.2;
const DEFAULT_CAM_POS = new THREE.Vector3(0, 17, 46);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);
const MIN_ZOOM_DIST = 9.8;
const MAX_ZOOM_DIST = 185;
const MILKY_WAY_TILT_X = THREE.MathUtils.degToRad(34);
const MILKY_WAY_TILT_Z = THREE.MathUtils.degToRad(-18);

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

// ─── Initialize Scene ────────────────────────────────────────
function initSolarSystem() {
  const stageEl = document.getElementById('solar-stage');
  const fallbackEl = document.getElementById('webgl-fallback');
  const resetBtn = document.getElementById('reset-btn');
  const pauseBtn = document.getElementById('pause-btn');
  const pauseIcon = document.getElementById('pause-icon');
  const pauseLabel = document.getElementById('pause-label');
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
    48,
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

  // Lighting rig prepared for Stage 2 lit planets
  const lightingRig = new THREE.Group();
  lightingRig.name = 'lightingRig';
  const sunLight = new THREE.PointLight(0xfff1d4, 2.8, 0, 0);
  sunLight.position.set(0, 0, 0);
  const cosmicFill = new THREE.HemisphereLight(0x3f5f9e, 0x090e20, 0.28);
  lightingRig.add(sunLight, cosmicFill);
  scene.add(lightingRig);

  // Deep-space backdrop
  const skyGroup = buildDeepSpaceSky(disposables, animatedUniforms);
  scene.add(skyGroup);

  // Sun assembly
  const { sunGroup, coreMesh, flareGroup } = buildSun(disposables, animatedUniforms);
  scene.add(sunGroup);

  // Empty system anchor reserved for Stage 2 planets and orbital lines
  const systemGroup = new THREE.Group();
  systemGroup.name = 'planetsAndOrbits';
  scene.add(systemGroup);

  // Pre-warm shaders on real GPUs to avoid first-frame stutter
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // ─── Motion, Controls & Smooth Camera Reset ────────────────
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let isPaused = prefersReducedMotion;
  let isResetting = false;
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
  dockToggle?.addEventListener('click', toggleDock);

  function onKeyDown(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      togglePause();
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
