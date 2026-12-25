import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ─── Stage 3 Configuration (Visual & True AU Scale Modes) ───
const SUN_RADIUS = 4.2;
const TRUE_AU_BASE = 5.5;
const TRUE_AU_UNIT = 8.6;
const MIN_ZOOM_DIST = 9.8;
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);
const SCALE_PRESETS = {
  visual: {
    meta: 'VISUAL SCALE',
    camPos: new THREE.Vector3(0, 74, 198),
    maxZoom: 480,
    fadeStart: 265,
    fadeEnd: 335,
  },
  true: {
    meta: 'TRUE AU SCALE',
    camPos: new THREE.Vector3(0, 148, 372),
    maxZoom: 760,
    fadeStart: 470,
    fadeEnd: 590,
  },
};
const MILKY_WAY_TILT_X = THREE.MathUtils.degToRad(34);
const MILKY_WAY_TILT_Z = THREE.MathUtils.degToRad(-18);

// Sun metadata for Stage 3 label & info pop-up card
const SUN_META = {
  id: 'sun',
  kind: 'sun',
  kicker: 'G-Type Main-Sequence Star',
  name: 'The Sun',
  accent: '#f0c040',
  href: 'solar-system-guide.html',
  ctaLabel: 'Explore Solar System Guide',
  description:
    'A blazing sphere of hot plasma containing 99.86% of the Solar System’s mass. Its gravity binds every planet and moon in orbit while nuclear fusion in its core lights the cosmos.',
  summary:
    'Takeaway: Roughly 1.3 million Earths could fit inside the Sun, and its light takes about 8 minutes to reach us.',
  stats: [
    { label: 'Diameter', value: '1.39M km' },
    { label: 'Surface', value: '5,500 °C' },
    { label: 'Mass', value: '99.86%' },
  ],
  radius: SUN_RADIUS,
  focusDist: 17.5,
  labelLift: SUN_RADIUS + 1.55,
};

// Balanced, visually legible Solar System orbital table (clear of Sun wisps & Saturn rings)
const PLANET_DATA = [
  {
    id: 'mercury',
    name: 'Mercury',
    kicker: 'Terrestrial Planet',
    href: 'mercury.html',
    description:
      'The smallest and innermost planet, scarred by ancient impact craters and racing around the Sun every 88 Earth days. Without a thick atmosphere, temperatures swing violently between day and night.',
    summary:
      'Takeaway: A solar day on Mercury lasts 176 Earth days—twice as long as its entire year!',
    stats: [
      { label: 'Distance', value: '0.39 AU' },
      { label: 'Year', value: '88 days' },
      { label: 'Moons', value: '0' },
    ],
    focusDist: 3.1,
    texture: 'textures/mercury.jpg',
    radius: 0.42,
    au: 0.39,
    a: 10.2,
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
    moons: [],
  },
  {
    id: 'venus',
    name: 'Venus',
    kicker: 'Terrestrial Planet',
    href: 'venus.html',
    description:
      'Shrouded in thick sulfuric-acid clouds, Venus spins backward and traps intense heat in a runaway greenhouse effect. Its crushing surface is hotter than Mercury despite orbiting farther out.',
    summary:
      'Takeaway: Venus rotates backward so slowly that the Sun rises in the west and sets in the east.',
    stats: [
      { label: 'Distance', value: '0.72 AU' },
      { label: 'Year', value: '225 days' },
      { label: 'Moons', value: '0' },
    ],
    focusDist: 4.1,
    texture: 'textures/venus.jpg',
    radius: 0.78,
    au: 0.72,
    a: 14.0,
    ecc: 0.01,
    incDeg: 1.8,
    ascNodeDeg: 76,
    tiltDeg: 177.4,
    orbitSpeed: 0.40,
    spinSpeed: -0.025,
    angle: 2.35,
    orbitColor: '#f0cb8b',
    roughness: 0.86,
    atmo: { color: '#ffd492', scale: 1.09, intensity: 0.55 },
    ring: null,
    moons: [],
  },
  {
    id: 'earth',
    name: 'Earth',
    kicker: 'Terrestrial Planet',
    href: 'earth.html',
    description:
      'Our home world and the only known planet teeming with life, shielded by a protective magnetic field and nitrogen-oxygen atmosphere. Liquid oceans cover over 70% of its dynamic crust.',
    summary:
      'Takeaway: Earth sits in the “habitable zone,” where water remains liquid across oceans, clouds, and ice caps.',
    stats: [
      { label: 'Distance', value: '1.00 AU' },
      { label: 'Year', value: '365.2 days' },
      { label: 'Moons', value: '1' },
    ],
    focusDist: 4.8,
    texture: 'textures/earth.jpg',
    cloudsTexture: 'textures/earth_clouds.jpg',
    radius: 0.84,
    au: 1.0,
    a: 18.2,
    ecc: 0.017,
    incDeg: 0.0,
    ascNodeDeg: 0,
    tiltDeg: 23.4,
    orbitSpeed: 0.30,
    spinSpeed: 0.36,
    angle: -0.62,
    orbitColor: '#68c4ff',
    roughness: 0.78,
    atmo: { color: '#6ec8ff', scale: 1.11, intensity: 0.72 },
    ring: null,
    moons: [
      {
        id: 'moon',
        name: 'Moon',
        kind: 'cratered',
        color: '#cfccc5',
        radius: 0.22,
        orbitR: 2.05,
        speed: 1.45,
        incDeg: 5.1,
        angle: 0.65,
        equatorial: false,
        description:
          'Earth’s sole natural satellite stabilizes our planet’s axial tilt and drives ocean tides. Its cratered highlands and dark volcanic maria preserve billions of years of early Solar System history.',
        stats: [
          { label: 'Diameter', value: '3,474 km' },
          { label: 'Orbit', value: '27.3 days' },
          { label: 'Host', value: 'Earth' },
        ],
        focusDist: 1.5,
      },
    ],
  },
  {
    id: 'mars',
    name: 'Mars',
    kicker: 'Terrestrial Planet',
    href: 'mars.html',
    description:
      'Known as the Red Planet for its iron-oxide dust, Mars hosts Olympus Mons—the largest volcano in the Solar System—and deep ancient river valleys hinting at a wetter, warmer past.',
    summary:
      'Takeaway: Olympus Mons stands nearly three times taller than Mount Everest.',
    stats: [
      { label: 'Distance', value: '1.52 AU' },
      { label: 'Year', value: '687 days' },
      { label: 'Moons', value: '2' },
    ],
    focusDist: 3.6,
    texture: 'textures/mars.jpg',
    radius: 0.58,
    au: 1.52,
    a: 24.4,
    ecc: 0.045,
    incDeg: 1.85,
    ascNodeDeg: 129,
    tiltDeg: 25.2,
    orbitSpeed: 0.22,
    spinSpeed: 0.34,
    angle: 1.25,
    orbitColor: '#df7c52',
    roughness: 0.92,
    atmo: { color: '#e88c5e', scale: 1.08, intensity: 0.42 },
    ring: null,
    moons: [
      {
        id: 'phobos',
        name: 'Phobos',
        kind: 'dark',
        color: '#b09a86',
        radius: 0.075,
        orbitR: 1.08,
        speed: 2.4,
        incDeg: 1.1,
        angle: 0.9,
        equatorial: false,
        description:
          'The larger and closer of Mars’s two tiny moons, Phobos orbits so fast it rises in the west and sets in the east twice each Martian day. It is slowly spiraling inward toward the planet.',
        stats: [
          { label: 'Width', value: '22 km' },
          { label: 'Orbit', value: '7.6 hrs' },
          { label: 'Host', value: 'Mars' },
        ],
        focusDist: 0.95,
      },
      {
        id: 'deimos',
        name: 'Deimos',
        kind: 'dark',
        color: '#9e8f7e',
        radius: 0.055,
        orbitR: 1.55,
        speed: 1.55,
        incDeg: 1.8,
        angle: 3.6,
        equatorial: false,
        description:
          'Mars’s small, smooth outer moon drifts far above the red desert horizon. Its dusty, crater-softened surface likely formed from captured asteroid material or ancient impact debris.',
        stats: [
          { label: 'Width', value: '12 km' },
          { label: 'Orbit', value: '30.3 hrs' },
          { label: 'Host', value: 'Mars' },
        ],
        focusDist: 0.9,
      },
    ],
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    kicker: 'Gas Giant',
    href: 'jupiter.html',
    description:
      'The colossal king of the Solar System, more massive than all other planets combined. Swirling cloud bands and the centuries-old Great Red Spot rage atop its deep hydrogen-helium interior.',
    summary:
      'Takeaway: Jupiter spins faster than any other planet, completing a full day in under 10 hours.',
    stats: [
      { label: 'Distance', value: '5.20 AU' },
      { label: 'Year', value: '11.9 yrs' },
      { label: 'Moons', value: '95' },
    ],
    focusDist: 12.2,
    texture: 'textures/jupiter.jpg',
    radius: 2.45,
    au: 5.2,
    a: 48.0,
    ecc: 0.025,
    incDeg: 1.3,
    ascNodeDeg: 100,
    tiltDeg: 3.1,
    orbitSpeed: 0.105,
    spinSpeed: 0.72,
    angle: -2.18,
    orbitColor: '#d8b48b',
    roughness: 0.88,
    atmo: { color: '#e8d0ad', scale: 1.06, intensity: 0.34 },
    ring: null,
    moons: [
      {
        id: 'io',
        name: 'Io',
        kind: 'io',
        color: '#efd16c',
        radius: 0.21,
        orbitR: 3.55,
        speed: 1.65,
        incDeg: 0.4,
        angle: 0.4,
        equatorial: false,
        description:
          'The most volcanically active world in the Solar System, painted in yellow and orange sulfur. Intense tidal flexing from Jupiter constantly reshapes its crust with lava lakes and plumes.',
        stats: [
          { label: 'Diameter', value: '3,643 km' },
          { label: 'Orbit', value: '1.77 days' },
          { label: 'Host', value: 'Jupiter' },
        ],
        focusDist: 1.5,
      },
      {
        id: 'europa',
        name: 'Europa',
        kind: 'europa',
        color: '#d8e3ec',
        radius: 0.18,
        orbitR: 4.45,
        speed: 1.24,
        incDeg: 0.5,
        angle: 2.1,
        equatorial: false,
        description:
          'Criss-crossed by reddish fracture lines, Europa hides a global saltwater ocean beneath its bright icy shell—making it one of the strongest candidates for life beyond Earth.',
        stats: [
          { label: 'Diameter', value: '3,122 km' },
          { label: 'Orbit', value: '3.55 days' },
          { label: 'Host', value: 'Jupiter' },
        ],
        focusDist: 1.4,
      },
      {
        id: 'ganymede',
        name: 'Ganymede',
        kind: 'cratered',
        color: '#b8aa98',
        radius: 0.29,
        orbitR: 5.55,
        speed: 0.88,
        incDeg: 0.2,
        angle: 4.2,
        equatorial: false,
        description:
          'The largest moon in the Solar System—bigger than the planet Mercury. Ganymede is even the only known moon capable of generating its own intrinsic magnetic field.',
        stats: [
          { label: 'Diameter', value: '5,268 km' },
          { label: 'Orbit', value: '7.15 days' },
          { label: 'Host', value: 'Jupiter' },
        ],
        focusDist: 1.8,
      },
      {
        id: 'callisto',
        name: 'Callisto',
        kind: 'dark',
        color: '#8f857b',
        radius: 0.25,
        orbitR: 6.75,
        speed: 0.62,
        incDeg: 0.5,
        angle: 5.5,
        equatorial: false,
        description:
          'The outermost Galilean moon bears the oldest, most heavily cratered surface in the Solar System. Its dark ice-rock crust has sat largely undisturbed for four billion years.',
        stats: [
          { label: 'Diameter', value: '4,821 km' },
          { label: 'Orbit', value: '16.7 days' },
          { label: 'Host', value: 'Jupiter' },
        ],
        focusDist: 1.65,
      },
    ],
  },
  {
    id: 'saturn',
    name: 'Saturn',
    kicker: 'Gas Giant',
    href: 'saturn.html',
    description:
      'Crowned by the Solar System’s most dazzling ring system of water ice and rocky particles, Saturn is a golden gas giant so light its average density is lower than liquid water.',
    summary:
      'Takeaway: Saturn’s main rings span 282,000 km wide yet are often thinner than a football field.',
    stats: [
      { label: 'Distance', value: '9.58 AU' },
      { label: 'Year', value: '29.5 yrs' },
      { label: 'Moons', value: '146' },
    ],
    focusDist: 14.5,
    texture: 'textures/saturn.jpg',
    radius: 2.05,
    au: 9.58,
    a: 72.0,
    ecc: 0.028,
    incDeg: 2.48,
    ascNodeDeg: 113,
    tiltDeg: 26.7,
    orbitSpeed: 0.068,
    spinSpeed: 0.66,
    angle: 0.52,
    orbitColor: '#e7d2a4',
    roughness: 0.86,
    atmo: { color: '#eadab2', scale: 1.065, intensity: 0.36 },
    ring: { kind: 'saturn', inner: 2.65, outer: 5.05 },
    moons: [
      {
        id: 'enceladus',
        name: 'Enceladus',
        kind: 'europa',
        color: '#eef6ff',
        radius: 0.13,
        orbitR: 5.65,
        speed: 1.32,
        incDeg: 0.02,
        angle: 1.4,
        equatorial: true,
        description:
          'A bright, gleaming icy world just outside Saturn’s main rings. Towering plumes erupt from its south pole, venting water vapor and organic molecules from a subsurface ocean into space.',
        stats: [
          { label: 'Diameter', value: '504 km' },
          { label: 'Orbit', value: '1.37 days' },
          { label: 'Host', value: 'Saturn' },
        ],
        focusDist: 1.2,
      },
      {
        id: 'titan',
        name: 'Titan',
        kind: 'titan',
        color: '#e5a95e',
        radius: 0.31,
        orbitR: 7.35,
        speed: 0.72,
        incDeg: 0.35,
        angle: 4.1,
        equatorial: true,
        description:
          'Saturn’s largest moon is wrapped in a thick, golden nitrogen haze. Beneath the clouds lie frigid liquid methane lakes, rivers, and rain cycles eerily reminiscent of Earth.',
        stats: [
          { label: 'Diameter', value: '5,150 km' },
          { label: 'Orbit', value: '15.9 days' },
          { label: 'Host', value: 'Saturn' },
        ],
        focusDist: 1.9,
      },
    ],
  },
  {
    id: 'uranus',
    name: 'Uranus',
    kicker: 'Ice Giant',
    href: 'uranus.html',
    description:
      'An aquamarine ice giant tilted nearly sideways at 98°, rolling around the Sun with delicate vertical rings. Atmospheric methane absorbs red light, giving Uranus its serene cyan hue.',
    summary:
      'Takeaway: Its extreme tilt causes each pole to experience 42 continuous years of sunlight followed by darkness.',
    stats: [
      { label: 'Distance', value: '19.2 AU' },
      { label: 'Year', value: '84 yrs' },
      { label: 'Moons', value: '28' },
    ],
    focusDist: 7.8,
    texture: 'textures/uranus.jpg',
    radius: 1.32,
    au: 19.2,
    a: 106.0,
    ecc: 0.02,
    incDeg: 0.77,
    ascNodeDeg: 74,
    tiltDeg: 97.8,
    orbitSpeed: 0.042,
    spinSpeed: -0.44,
    angle: 2.65,
    orbitColor: '#9de6f0',
    roughness: 0.84,
    atmo: { color: '#8ee6f2', scale: 1.08, intensity: 0.45 },
    ring: { kind: 'uranus', inner: 1.85, outer: 2.55 },
    moons: [
      {
        id: 'titania',
        name: 'Titania',
        kind: 'europa',
        color: '#c5d6df',
        radius: 0.16,
        orbitR: 3.45,
        speed: 0.98,
        incDeg: 0.34,
        angle: 0.8,
        equatorial: true,
        description:
          'Uranus’s largest moon orbits in the planet’s dramatically tilted equatorial plane. Voyager 2 revealed vast icy fault canyons stretching hundreds of miles across its pale crust.',
        stats: [
          { label: 'Diameter', value: '1,578 km' },
          { label: 'Orbit', value: '8.71 days' },
          { label: 'Host', value: 'Uranus' },
        ],
        focusDist: 1.35,
      },
    ],
  },
  {
    id: 'neptune',
    name: 'Neptune',
    kicker: 'Ice Giant',
    href: 'neptune.html',
    description:
      'The farthest major planet from the Sun, whipped by supersonic winds reaching over 2,100 km/h. High-altitude methane cirrus streaks drift across its deep sapphire atmosphere.',
    summary:
      'Takeaway: Neptune was the first planet ever discovered using mathematics before being seen through a telescope.',
    stats: [
      { label: 'Distance', value: '30.1 AU' },
      { label: 'Year', value: '165 yrs' },
      { label: 'Moons', value: '16' },
    ],
    focusDist: 7.0,
    texture: 'textures/neptune.jpg',
    radius: 1.28,
    au: 30.05,
    a: 136.0,
    ecc: 0.009,
    incDeg: 1.77,
    ascNodeDeg: 131,
    tiltDeg: 28.3,
    orbitSpeed: 0.030,
    spinSpeed: 0.46,
    angle: -1.25,
    orbitColor: '#5d9aff',
    roughness: 0.82,
    atmo: { color: '#4f9bff', scale: 1.09, intensity: 0.58 },
    ring: null,
    moons: [
      {
        id: 'triton',
        name: 'Triton',
        kind: 'triton',
        color: '#dfd0d3',
        radius: 0.19,
        orbitR: 2.75,
        speed: -0.92,
        incDeg: 23,
        angle: 2.2,
        equatorial: false,
        description:
          'Neptune’s largest moon orbits backward—a telltale clue it is a captured Kuiper Belt object. Active nitrogen geysers erupt across its frosty, cantaloupe-textured surface.',
        stats: [
          { label: 'Diameter', value: '2,707 km' },
          { label: 'Orbit', value: '5.88 days' },
          { label: 'Host', value: 'Neptune' },
        ],
        focusDist: 1.45,
      },
    ],
  },
];

// Pre-allocated helpers to avoid per-frame allocations
const _tempTarget = new THREE.Vector3();
const _tempVec = new THREE.Vector3();
const _tempVec2 = new THREE.Vector3();
const _tempDelta = new THREE.Vector3();
const _tempDesiredCam = new THREE.Vector3();
const _tempProj = new THREE.Vector3();
const _tempColor = new THREE.Color();
const _tempQuat = new THREE.Quaternion();
const _tempEuler = new THREE.Euler(MILKY_WAY_TILT_X, 0, MILKY_WAY_TILT_Z, 'XYZ');
const _pointerNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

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
  const mwGeo = new THREE.SphereGeometry(1550, 48, 36);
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
    minRadius: 840,
    maxRadius: 1420,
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
    minRadius: 900,
    maxRadius: 1480,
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
    const dist = 960 + heroRand() * 360;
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

// ─── Procedural Crisp Moon Surface Textures (Zero Extra Downloads) ─
function createMoonTexture(kind, seed) {
  const width = 256;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rng = createRng(seed);

  const palettes = {
    cratered: { base: '#b9b4aa', shade: '#8d877e', light: '#dad6ce', accent: '#6d6963' },
    dark: { base: '#7f766c', shade: '#595149', light: '#a2988d', accent: '#443d36' },
    io: { base: '#e6c656', shade: '#c88d2c', light: '#f6e892', accent: '#5a3a18' },
    europa: { base: '#d8e0e6', shade: '#b5c4cf', light: '#eef5f8', accent: '#9d7c6b' },
    titan: { base: '#dda052', shade: '#bd7c35', light: '#f0c47e', accent: '#a86728' },
    triton: { base: '#d8c8cb', shade: '#b6a0a5', light: '#ede3e4', accent: '#8c767c' },
  };
  const pal = palettes[kind] || palettes.cratered;

  ctx.fillStyle = pal.base;
  ctx.fillRect(0, 0, width, height);

  if (kind === 'titan') {
    for (let y = 0; y < height; y++) {
      const band = Math.sin(y * 0.14) * 0.5 + 0.5;
      ctx.fillStyle = band > 0.5 ? pal.light : pal.shade;
      ctx.globalAlpha = 0.08 + band * 0.1;
      ctx.fillRect(0, y, width, 1);
    }
    ctx.globalAlpha = 1;
  } else {
    for (let i = 0; i < 36; i++) {
      const cx = rng() * width;
      const cy = rng() * height;
      const rx = 8 + rng() * 26;
      const ry = 6 + rng() * 18;
      ctx.fillStyle = i % 3 === 0 ? pal.light : pal.shade;
      ctx.globalAlpha = 0.14 + rng() * 0.18;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    if (kind === 'europa') {
      ctx.strokeStyle = pal.accent;
      ctx.globalAlpha = 0.34;
      for (let i = 0; i < 22; i++) {
        ctx.lineWidth = 0.6 + rng() * 1.1;
        ctx.beginPath();
        const sx = rng() * width;
        const sy = rng() * height;
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(
          sx + (rng() - 0.5) * 90,
          sy + (rng() - 0.5) * 50,
          sx + (rng() - 0.5) * 140,
          sy + (rng() - 0.5) * 65
        );
        ctx.stroke();
      }
    } else if (kind === 'io') {
      for (let i = 0; i < 30; i++) {
        const cx = rng() * width;
        const cy = rng() * height;
        const r = 1.5 + rng() * 4.5;
        ctx.fillStyle = i % 2 === 0 ? pal.accent : pal.light;
        ctx.globalAlpha = 0.48;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const craterCount = kind === 'dark' ? 85 : 60;
      for (let i = 0; i < craterCount; i++) {
        const cx = rng() * width;
        const cy = 6 + rng() * (height - 12);
        const r = 1.2 + rng() * 5.2;
        ctx.globalAlpha = 0.38;
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = pal.light;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.arc(cx - 0.4, cy - 0.4, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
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

    // 7. Invisible generous hit-sphere for effortless clicking on small planets & moons
    const hitGeo = new THREE.SphereGeometry(Math.max(data.radius * 1.45, 0.92), 14, 12);
    const hitMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
    });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.name = `${data.id}Hit`;
    hitMesh.userData.bodyId = data.id;
    orbitPivot.add(hitMesh);
    disposables.geometries.push(hitGeo);
    disposables.materials.push(hitMat);

    // 8. Major moons with procedural surface maps and subtle close-up orbit rings
    const moonEntries = [];
    const moonList = data.moons || [];
    for (let mIdx = 0; mIdx < moonList.length; mIdx++) {
      const mData = moonList[mIdx];
      const hostGroup = mData.equatorial ? tiltGroup : orbitPivot;

      const moonPlane = new THREE.Group();
      moonPlane.name = `${mData.id}Plane`;
      moonPlane.rotation.z = THREE.MathUtils.degToRad(mData.incDeg || 0);
      hostGroup.add(moonPlane);

      // Subtle hairline moon orbit ring (fades up when zoomed near parent or selected)
      const mSegs = 64;
      const mPts = new Float32Array(mSegs * 3);
      for (let s = 0; s < mSegs; s++) {
        const th = (s / mSegs) * Math.PI * 2;
        mPts[s * 3] = Math.cos(th) * mData.orbitR;
        mPts[s * 3 + 1] = 0;
        mPts[s * 3 + 2] = Math.sin(th) * mData.orbitR;
      }
      const mOrbitGeo = new THREE.BufferGeometry();
      mOrbitGeo.setAttribute('position', new THREE.BufferAttribute(mPts, 3));
      const mOrbitMat = new THREE.LineBasicMaterial({
        color: mData.color,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const mOrbitLine = new THREE.LineLoop(mOrbitGeo, mOrbitMat);
      mOrbitLine.name = `${mData.id}Orbit`;
      moonPlane.add(mOrbitLine);
      disposables.geometries.push(mOrbitGeo);
      disposables.materials.push(mOrbitMat);

      const mPivot = new THREE.Group();
      mPivot.name = `${mData.id}Pivot`;
      mPivot.position.set(
        Math.cos(mData.angle) * mData.orbitR,
        0,
        Math.sin(mData.angle) * mData.orbitR
      );
      moonPlane.add(mPivot);

      const mTex = createMoonTexture(mData.kind, 4100 + mIdx * 97 + data.a * 13);
      disposables.textures.push(mTex);

      const mGeo = new THREE.SphereGeometry(mData.radius, 24, 18);
      const mMat = new THREE.MeshStandardMaterial({
        map: mTex,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.0,
        envMapIntensity: 0.08,
      });
      const mMesh = new THREE.Mesh(mGeo, mMat);
      mMesh.name = `${mData.id}Mesh`;
      mPivot.add(mMesh);
      disposables.geometries.push(mGeo);
      disposables.materials.push(mMat);

      // Soft amber atmosphere halo for Titan
      if (mData.id === 'titan') {
        const tAtmo = buildPlanetAtmosphere(
          mData.radius,
          { color: '#f0b65c', scale: 1.13, intensity: 0.52 },
          disposables
        );
        tAtmo.name = 'titanAtmosphere';
        mPivot.add(tAtmo);
      }

      const mHitGeo = new THREE.SphereGeometry(Math.max(mData.radius * 2.5, 0.42), 10, 8);
      const mHitMesh = new THREE.Mesh(mHitGeo, hitMat);
      mHitMesh.name = `${mData.id}Hit`;
      mHitMesh.userData.bodyId = mData.id;
      mPivot.add(mHitMesh);
      disposables.geometries.push(mHitGeo);

      moonEntries.push({
        id: mData.id,
        kind: 'moon',
        name: mData.name,
        kicker: `Moon of ${data.name}`,
        accent: mData.color,
        href: data.href,
        ctaLabel: `Explore ${data.name} Page`,
        description: mData.description,
        stats: mData.stats,
        parentId: data.id,
        parentName: data.name,
        radius: mData.radius,
        focusDist: mData.focusDist,
        labelLift: mData.radius + 0.24,
        orbitR: mData.orbitR,
        speed: mData.speed,
        angle: mData.angle,
        pivot: mPivot,
        mesh: mMesh,
        orbitMat: mOrbitMat,
        hitMesh: mHitMesh,
        prevWorldPos: new THREE.Vector3(),
      });
    }

    planets.push({
      id: data.id,
      kind: 'planet',
      name: data.name,
      kicker: data.kicker,
      accent: data.orbitColor,
      href: data.href,
      ctaLabel: `Explore ${data.name} Page`,
      description: data.description,
      summary: data.summary || '',
      stats: data.stats,
      radius: data.radius,
      focusDist: data.focusDist,
      labelLift: data.radius + (data.ring ? 1.15 : 0.65),
      data,
      visualA: data.a,
      trueA: TRUE_AU_BASE + data.au * TRUE_AU_UNIT,
      orbit,
      orbitGeo,
      angle: data.angle,
      orbitPivot,
      tiltGroup,
      spinMesh,
      cloudMesh,
      orbitLine,
      ringUniforms,
      hitMesh,
      moons: moonEntries,
      prevWorldPos: new THREE.Vector3(),
    });
  }

  return { planets, orbitsGroup };
}

// ─── Initialize Scene ────────────────────────────────────────
function initSolarSystem() {
  const stageEl = document.getElementById('solar-stage');
  const fallbackEl = document.getElementById('webgl-fallback');
  const labelsLayer = document.getElementById('labels-layer');
  const infoCard = document.getElementById('info-card');
  const infoKicker = document.getElementById('info-kicker');
  const infoClose = document.getElementById('info-close');
  const infoSwatch = document.getElementById('info-swatch');
  const infoTitle = document.getElementById('info-title');
  const infoDesc = document.getElementById('info-desc');
  const infoStats = document.getElementById('info-stats');
  const infoMoons = document.getElementById('info-moons');
  const infoMoonsLabel = document.getElementById('info-moons-label');
  const infoMoonsList = document.getElementById('info-moons-list');
  const infoBlurb = document.getElementById('info-blurb');
  const infoCta = document.getElementById('info-cta');
  const infoParentBtn = document.getElementById('info-parent-btn');
  const infoStepper = document.getElementById('info-stepper');
  const prevPlanetBtn = document.getElementById('prev-planet-btn');
  const nextPlanetBtn = document.getElementById('next-planet-btn');
  const stepIndexEl = document.getElementById('step-index');
  const headerHint = document.getElementById('header-hint');
  const stageMeta = document.getElementById('stage-meta');
  const scaleBtn = document.getElementById('scale-btn');
  const scaleLabel = document.getElementById('scale-label');
  const labelsBtn = document.getElementById('labels-btn');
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

  function showWebglFallback() {
    document.body.classList.add('webgl-unavailable');
    if (fallbackEl) fallbackEl.hidden = false;
    if (dockWrap) dockWrap.hidden = true;
    if (labelsLayer) labelsLayer.hidden = true;
    if (infoCard) infoCard.hidden = true;
    if (headerHint) headerHint.hidden = true;
  }

  const { supported, isSoftwareGl } = detectSoftwareGl();
  if (!supported) {
    showWebglFallback();
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
  } catch {
    showWebglFallback();
    return;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x02030a, 1);
  stageEl.appendChild(renderer.domElement);

  const onContextLost = (e) => {
    e.preventDefault();
    showWebglFallback();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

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
    3600
  );
  camera.position.copy(SCALE_PRESETS.visual.camPos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(DEFAULT_TARGET);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = MIN_ZOOM_DIST;
  controls.maxDistance = SCALE_PRESETS.visual.maxZoom;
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

  // Add invisible click hit-sphere to the Sun
  const sunHitGeo = new THREE.SphereGeometry(SUN_RADIUS * 1.15, 16, 12);
  const sunHitMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const sunHitMesh = new THREE.Mesh(sunHitGeo, sunHitMat);
  sunHitMesh.name = 'sunHit';
  sunHitMesh.userData.bodyId = 'sun';
  sunGroup.add(sunHitMesh);
  disposables.geometries.push(sunHitGeo);
  disposables.materials.push(sunHitMat);

  // Build unified lookup registry of Sun + 8 planets + 11 moons
  const sunBody = {
    ...SUN_META,
    anchor: sunGroup,
    hitMesh: sunHitMesh,
    prevWorldPos: new THREE.Vector3(),
  };
  const bodyById = new Map();
  const allBodies = [sunBody];
  const hitMeshes = [sunHitMesh];
  bodyById.set('sun', sunBody);

  for (const p of planets) {
    p.anchor = p.orbitPivot;
    bodyById.set(p.id, p);
    allBodies.push(p);
    hitMeshes.push(p.hitMesh);
    for (const m of p.moons) {
      m.anchor = m.pivot;
      bodyById.set(m.id, m);
      allBodies.push(m);
      hitMeshes.push(m.hitMesh);
    }
  }

  // Create crisp GPU-projected floating HTML labels once (zero DOM churn per frame)
  const labelEntries = [];
  const labelCleanup = [];
  if (labelsLayer) {
    for (const body of allBodies) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'body-label';
      if (body.kind === 'sun') btn.classList.add('is-sun');
      if (body.kind === 'moon') btn.classList.add('is-moon');
      btn.setAttribute('aria-label', `Focus ${body.name}`);

      const dot = document.createElement('span');
      dot.className = 'label-dot';
      dot.style.backgroundColor = body.accent;

      const text = document.createElement('span');
      text.textContent = body.name;

      btn.appendChild(dot);
      btn.appendChild(text);
      labelsLayer.appendChild(btn);

      const onLabelClick = (e) => {
        e.stopPropagation();
        selectBody(body);
      };
      const onLabelEnter = () => setHoveredBody(body);
      const onLabelLeave = () => {
        if (hoveredBody === body) setHoveredBody(null);
      };
      btn.addEventListener('click', onLabelClick);
      btn.addEventListener('pointerenter', onLabelEnter);
      btn.addEventListener('pointerleave', onLabelLeave);
      labelCleanup.push(() => {
        btn.removeEventListener('click', onLabelClick);
        btn.removeEventListener('pointerenter', onLabelEnter);
        btn.removeEventListener('pointerleave', onLabelLeave);
      });

      body.labelEl = btn;
      labelEntries.push({ body, el: btn, lastOpacity: -1 });
    }
  }

  // Ultimate macro label shown when zoomed far out beyond the outer system
  let systemLabelEl = null;
  let lastSystemLabelOpacity = -1;
  const onSystemLabelClick = (e) => {
    e.stopPropagation();
    clearSelection({ resetCamera: true });
  };
  if (labelsLayer) {
    systemLabelEl = document.createElement('button');
    systemLabelEl.type = 'button';
    systemLabelEl.className = 'body-label is-system';
    systemLabelEl.setAttribute('aria-label', 'Zoom in to The Solar System overview');
    systemLabelEl.textContent = 'The Solar System';
    systemLabelEl.style.opacity = '0';
    systemLabelEl.style.pointerEvents = 'none';
    systemLabelEl.addEventListener('click', onSystemLabelClick);
    labelsLayer.appendChild(systemLabelEl);
  }

  // Pre-warm shaders on real GPUs to avoid first-frame stutter
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // ─── Motion, Selection, Tracking & UI State ────────────────
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let isPaused = prefersReducedMotion;
  let isResetting = false;
  let isFocusing = false;
  let showOrbits = true;
  let showLabels = true;
  let scaleMode = 'visual';
  let isScalingOrbits = false;
  let speedMultiplier = speedSlider ? parseFloat(speedSlider.value) || 1.0 : 1.0;
  let dockCollapsed = window.innerWidth <= 720;
  let selectedBody = null;
  let hoveredBody = null;
  let simTime = 0;
  let lastPerf = performance.now();
  let frameId = 0;
  let disposed = false;
  let pointerDownX = 0;
  let pointerDownY = 0;
  let pointerDownActive = false;
  let viewWidth = window.innerWidth;
  let viewHeight = window.innerHeight;
  const focusOffset = new THREE.Vector3();
  const touchQuery = window.matchMedia ? window.matchMedia('(pointer: coarse)') : null;

  function activePreset() {
    return SCALE_PRESETS[scaleMode];
  }

  function syncHeaderHint() {
    if (!headerHint) return;
    const isTouch = Boolean((touchQuery && touchQuery.matches) || navigator.maxTouchPoints > 0);
    headerHint.textContent = isTouch
      ? 'Tap any world \u00b7 Drag to orbit \u00b7 Pinch to zoom'
      : 'Click any world \u00b7 Drag to orbit \u00b7 Scroll to zoom';
  }

  function syncScaleUi() {
    const isTrue = scaleMode === 'true';
    const preset = activePreset();
    controls.maxDistance = preset.maxZoom;
    if (scaleBtn) {
      scaleBtn.setAttribute('aria-pressed', String(isTrue));
    }
    if (scaleLabel) {
      scaleLabel.textContent = isTrue ? 'Visual Scale' : 'True Scale';
    }
    if (stageMeta) {
      stageMeta.textContent = `${preset.meta} \u00b7 8 WORLDS \u00b7 11 MOONS`;
    }
  }

  function rebuildOrbitLine(planet) {
    const attr = planet.orbitGeo.attributes.position;
    const count = attr.count;
    for (let i = 0; i < count; i++) {
      const th = (i / count) * Math.PI * 2;
      setOrbitPosition(planet.orbit, th, _tempVec);
      attr.setXYZ(i, _tempVec.x, _tempVec.y, _tempVec.z);
    }
    attr.needsUpdate = true;
    planet.orbitGeo.computeBoundingSphere();
  }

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

  function syncLabelsUi() {
    if (labelsLayer) {
      labelsLayer.classList.toggle('is-hidden', !showLabels);
    }
    if (labelsBtn) {
      labelsBtn.setAttribute('aria-pressed', String(showLabels));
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

  function setHoveredBody(body) {
    if (hoveredBody === body) return;
    if (hoveredBody && hoveredBody.labelEl) {
      hoveredBody.labelEl.classList.remove('is-hovered');
    }
    hoveredBody = body;
    if (hoveredBody && hoveredBody.labelEl) {
      hoveredBody.labelEl.classList.add('is-hovered');
    }
    stageEl.style.cursor = hoveredBody ? 'pointer' : '';
  }

  function populateInfoCard(body) {
    if (!infoCard || !body) return;
    if (infoKicker) infoKicker.textContent = body.kicker;
    if (infoSwatch) infoSwatch.style.backgroundColor = body.accent;
    if (infoTitle) infoTitle.textContent = body.name;
    if (infoDesc) infoDesc.textContent = body.description;
    if (infoBlurb) {
      if (body.summary) {
        infoBlurb.textContent = body.summary;
        infoBlurb.hidden = false;
      } else {
        infoBlurb.hidden = true;
      }
    }
    if (infoCta) {
      infoCta.href = body.href;
      infoCta.textContent = `${body.ctaLabel} \u2197`;
    }
    if (infoStats) {
      infoStats.replaceChildren();
      for (const s of body.stats) {
        const wrap = document.createElement('div');
        wrap.className = 'stat-item';
        const dtEl = document.createElement('dt');
        dtEl.className = 'stat-label';
        dtEl.textContent = s.label;
        const ddEl = document.createElement('dd');
        ddEl.className = 'stat-value';
        ddEl.textContent = s.value;
        wrap.append(dtEl, ddEl);
        infoStats.appendChild(wrap);
      }
    }
    if (infoMoons && infoMoonsList && infoMoonsLabel) {
      let moonGroup = [];
      if (body.kind === 'planet' && body.moons && body.moons.length) {
        moonGroup = body.moons;
        infoMoonsLabel.textContent = moonGroup.length === 1 ? 'Moon' : 'Major Moons';
      } else if (body.kind === 'moon' && body.parentId) {
        const parent = bodyById.get(body.parentId);
        if (parent && parent.moons && parent.moons.length) {
          moonGroup = parent.moons;
          infoMoonsLabel.textContent = `${parent.name} Moons`;
        }
      }

      infoMoonsList.replaceChildren();
      if (moonGroup.length) {
        infoMoons.hidden = false;
        for (const m of moonGroup) {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'moon-chip';
          if (body.id === m.id) chip.classList.add('is-active');
          chip.setAttribute('aria-label', `Focus ${m.name}`);

          const dot = document.createElement('span');
          dot.className = 'moon-chip-dot';
          dot.style.backgroundColor = m.accent;

          const nameSpan = document.createElement('span');
          nameSpan.textContent = m.name;

          chip.append(dot, nameSpan);
          chip.addEventListener('click', () => selectBody(m));
          infoMoonsList.appendChild(chip);
        }
      } else {
        infoMoons.hidden = true;
      }
    }
    if (infoParentBtn) {
      if (body.kind === 'moon' && body.parentId) {
        infoParentBtn.hidden = false;
        infoParentBtn.textContent = `\u2190 Back to ${body.parentName}`;
      } else {
        infoParentBtn.hidden = true;
      }
    }
    if (infoStepper && stepIndexEl) {
      if (body.kind === 'planet') {
        const idx = planets.findIndex((p) => p.id === body.id);
        infoStepper.hidden = false;
        stepIndexEl.textContent = `${idx + 1} / ${planets.length}`;
      } else {
        infoStepper.hidden = false;
        stepIndexEl.textContent = body.kind === 'sun' ? 'Sun' : body.parentName;
      }
    }
    infoCard.hidden = false;
  }

  function computeSunlitFocusOffset(body, out) {
    body.anchor.getWorldPosition(_tempVec);
    if (body.kind === 'sun') {
      out.set(0, body.focusDist * 0.34, body.focusDist * 0.94);
      return out;
    }
    // Direction pointing toward the Sun so the camera lands on the dramatic sunlit 3/4 side
    _tempVec2.copy(_tempVec).negate();
    if (_tempVec2.lengthSq() < 0.001) {
      _tempVec2.set(0, 0, 1);
    } else {
      _tempVec2.normalize();
    }
    // Rotate laterally ~34 deg for gorgeous crescent relief + ring angle
    const angle = 0.58;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const rx = _tempVec2.x * cosA - _tempVec2.z * sinA;
    const rz = _tempVec2.x * sinA + _tempVec2.z * cosA;
    out.set(rx, 0.38, rz).normalize().multiplyScalar(body.focusDist);
    return out;
  }

  function selectBody(body) {
    if (!body) return;
    if (selectedBody && selectedBody.labelEl) {
      selectedBody.labelEl.classList.remove('is-selected');
    }
    selectedBody = body;
    if (selectedBody.labelEl) {
      selectedBody.labelEl.classList.add('is-selected');
    }
    isResetting = false;
    isFocusing = true;
    controls.minDistance = body.kind === 'sun' ? MIN_ZOOM_DIST : Math.max(0.65, body.radius * 2.1);
    computeSunlitFocusOffset(body, focusOffset);
    populateInfoCard(body);
  }

  function clearSelection({ resetCamera = false } = {}) {
    if (selectedBody && selectedBody.labelEl) {
      selectedBody.labelEl.classList.remove('is-selected');
    }
    selectedBody = null;
    isFocusing = false;
    controls.minDistance = MIN_ZOOM_DIST;
    if (infoCard) infoCard.hidden = true;
    if (resetCamera) {
      isResetting = true;
    }
  }

  function stepPlanet(dir) {
    if (!planets.length) return;
    if (!selectedBody || selectedBody.kind === 'sun') {
      selectBody(dir > 0 ? planets[0] : planets[planets.length - 1]);
      return;
    }
    const refId = selectedBody.kind === 'moon' ? selectedBody.parentId : selectedBody.id;
    const idx = planets.findIndex((p) => p.id === refId);
    const nextIdx = (idx + dir + planets.length) % planets.length;
    selectBody(planets[nextIdx]);
  }

  function toggleScaleMode() {
    scaleMode = scaleMode === 'visual' ? 'true' : 'visual';
    isScalingOrbits = true;
    syncScaleUi();
    // Glide overview camera smoothly to frame the newly chosen scale if no body is selected
    if (!selectedBody) {
      isResetting = true;
    }
  }

  function togglePause() {
    isPaused = !isPaused;
    syncPauseUi();
  }

  function toggleOrbits() {
    showOrbits = !showOrbits;
    syncOrbitsUi();
  }

  function toggleLabels() {
    showLabels = !showLabels;
    syncLabelsUi();
  }

  function onSpeedInput() {
    if (!speedSlider) return;
    speedMultiplier = Math.max(0.2, Math.min(4.0, parseFloat(speedSlider.value) || 1.0));
    syncSpeedUi();
  }

  function triggerResetView() {
    clearSelection({ resetCamera: true });
  }

  function toggleDock() {
    dockCollapsed = !dockCollapsed;
    syncDockUi();
  }

  function onInfoClose() {
    clearSelection({ resetCamera: false });
  }

  function onFocusParent() {
    if (selectedBody && selectedBody.parentId) {
      const parent = bodyById.get(selectedBody.parentId);
      if (parent) selectBody(parent);
    }
  }

  function onPrevPlanet() {
    stepPlanet(-1);
  }

  function onNextPlanet() {
    stepPlanet(1);
  }

  // Raycast helper for hover & click
  function pickBodyAt(clientX, clientY) {
    _pointerNdc.x = (clientX / viewWidth) * 2 - 1;
    _pointerNdc.y = -(clientY / viewHeight) * 2 + 1;
    _raycaster.setFromCamera(_pointerNdc, camera);
    const hits = _raycaster.intersectObjects(hitMeshes, false);
    if (!hits.length) return null;
    const id = hits[0].object.userData.bodyId;
    return bodyById.get(id) || null;
  }

  function onPointerDown(e) {
    pointerDownActive = true;
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
  }

  function onPointerMove(e) {
    if (pointerDownActive) return;
    const hit = pickBodyAt(e.clientX, e.clientY);
    setHoveredBody(hit);
  }

  function onPointerUp(e) {
    if (!pointerDownActive) return;
    pointerDownActive = false;
    const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
    if (moved < 6) {
      const hit = pickBodyAt(e.clientX, e.clientY);
      if (hit) {
        selectBody(hit);
      }
    }
  }

  // Cancel scripted glides whenever the user grabs the controls (keep follow-tracking active!)
  controls.addEventListener('start', () => {
    isResetting = false;
    isFocusing = false;
  });

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  scaleBtn?.addEventListener('click', toggleScaleMode);
  labelsBtn?.addEventListener('click', toggleLabels);
  resetBtn?.addEventListener('click', triggerResetView);
  pauseBtn?.addEventListener('click', togglePause);
  orbitsBtn?.addEventListener('click', toggleOrbits);
  speedSlider?.addEventListener('input', onSpeedInput);
  dockToggle?.addEventListener('click', toggleDock);
  infoClose?.addEventListener('click', onInfoClose);
  infoParentBtn?.addEventListener('click', onFocusParent);
  prevPlanetBtn?.addEventListener('click', onPrevPlanet);
  nextPlanetBtn?.addEventListener('click', onNextPlanet);
  touchQuery?.addEventListener('change', syncHeaderHint);

  function onKeyDown(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      togglePause();
    } else if (e.key === 's' || e.key === 'S') {
      toggleScaleMode();
    } else if (e.key === 'l' || e.key === 'L') {
      toggleLabels();
    } else if (e.key === 'o' || e.key === 'O') {
      toggleOrbits();
    } else if (e.key === 'r' || e.key === 'R') {
      triggerResetView();
    } else if (e.key === 'h' || e.key === 'H') {
      toggleDock();
    } else if (e.key === 'Escape' && selectedBody) {
      clearSelection({ resetCamera: false });
    } else if (e.key === 'ArrowRight' && selectedBody) {
      stepPlanet(1);
    } else if (e.key === 'ArrowLeft' && selectedBody) {
      stepPlanet(-1);
    }
  }
  window.addEventListener('keydown', onKeyDown);

  function onResize() {
    viewWidth = window.innerWidth;
    viewHeight = window.innerHeight;
    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    camera.aspect = viewWidth / viewHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(viewWidth, viewHeight);
    for (const u of animatedUniforms) {
      if (u.uPixelRatio) u.uPixelRatio.value = dpr;
    }
  }
  window.addEventListener('resize', onResize, { passive: true });

  // Sync UI state initially
  syncHeaderHint();
  syncScaleUi();
  syncPauseUi();
  syncLabelsUi();
  syncOrbitsUi();
  syncSpeedUi();
  syncDockUi();

  // ─── Project Floating HTML Labels & Fade Moon Orbits ───────
  function updateLabelsAndMoonOrbits() {
    // Smoothly fade moon orbit rings based on proximity to parent planet or selection
    for (let i = 0; i < planets.length; i++) {
      const p = planets[i];
      if (!p.moons.length) continue;
      const distToParent = camera.position.distanceTo(p.orbitPivot.position);
      const isParentFocused =
        selectedBody &&
        (selectedBody.id === p.id || selectedBody.parentId === p.id);
      const threshold = p.focusDist * 2.9;
      const prox = THREE.MathUtils.clamp(1 - (distToParent - p.focusDist * 1.1) / threshold, 0, 1);
      const targetOrbitAlpha = showOrbits
        ? (isParentFocused ? 0.28 : prox * 0.24)
        : 0;
      for (let m = 0; m < p.moons.length; m++) {
        p.moons[m].orbitMat.opacity = targetOrbitAlpha;
      }
    }

    if (!showLabels || !labelEntries.length) return;

    const halfW = viewWidth * 0.5;
    const halfH = viewHeight * 0.5;

    // Cross-fade individual labels out into "The Solar System" ultimate label when zoomed far out
    const preset = activePreset();
    const originDist = camera.position.length();
    const systemFade = THREE.MathUtils.clamp(
      (originDist - preset.fadeStart) / (preset.fadeEnd - preset.fadeStart),
      0,
      1
    );
    const individualFade = selectedBody ? 1 : 1 - systemFade;

    if (systemLabelEl) {
      const sysAlpha = selectedBody ? 0 : systemFade;
      _tempProj.set(0, 0, 0).project(camera);
      const inFront = _tempProj.z >= -1 && _tempProj.z <= 1;
      const sx = _tempProj.x * halfW + halfW;
      const sy = -_tempProj.y * halfH + halfH;
      const roundedSys = Math.round(sysAlpha * 50) / 50;
      if (!inFront || roundedSys < 0.04) {
        if (lastSystemLabelOpacity !== 0) {
          systemLabelEl.style.opacity = '0';
          systemLabelEl.style.pointerEvents = 'none';
          lastSystemLabelOpacity = 0;
        }
      } else {
        systemLabelEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
        if (roundedSys !== lastSystemLabelOpacity) {
          systemLabelEl.style.opacity = String(roundedSys);
          systemLabelEl.style.pointerEvents = roundedSys > 0.35 ? 'auto' : 'none';
          lastSystemLabelOpacity = roundedSys;
        }
      }
    }

    for (let i = 0; i < labelEntries.length; i++) {
      const entry = labelEntries[i];
      const body = entry.body;
      const el = entry.el;

      body.anchor.getWorldPosition(_tempProj);
      _tempProj.y += body.labelLift;

      // Determine visibility opacity (moon labels appear cleanly when close or focused)
      let alpha = 0.92;
      if (body.kind === 'moon') {
        const parent = bodyById.get(body.parentId);
        const distToParent = parent ? camera.position.distanceTo(parent.orbitPivot.position) : 999;
        const isFamilyFocused =
          selectedBody &&
          (selectedBody.id === body.parentId || selectedBody.parentId === body.parentId);
        const showDist = parent ? parent.focusDist * 2.8 : 16;
        alpha = isFamilyFocused
          ? 0.94
          : parent
            ? THREE.MathUtils.clamp(1 - (distToParent - parent.focusDist * 1.05) / showDist, 0, 1) * 0.88
            : 0;
      }

      if (selectedBody && selectedBody.id === body.id) {
        alpha = 1.0;
      } else {
        alpha *= individualFade;
      }

      _tempProj.project(camera);
      const inFront = _tempProj.z >= -1 && _tempProj.z <= 1;
      const x = _tempProj.x * halfW + halfW;
      const y = -_tempProj.y * halfH + halfH;
      const inBounds = x > -40 && x < viewWidth + 40 && y > -20 && y < viewHeight + 20;

      if (!inFront || !inBounds || alpha < 0.04) {
        if (entry.lastOpacity !== 0) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          entry.lastOpacity = 0;
        }
        continue;
      }

      const roundedAlpha = Math.round(alpha * 50) / 50;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      if (roundedAlpha !== entry.lastOpacity) {
        el.style.opacity = String(roundedAlpha);
        el.style.pointerEvents = roundedAlpha > 0.25 ? 'auto' : 'none';
        entry.lastOpacity = roundedAlpha;
      }
    }
  }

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

    // Save selected body world position before advancing orbits for seamless follow-tracking
    if (selectedBody) {
      selectedBody.anchor.getWorldPosition(selectedBody.prevWorldPos);
    }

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

      // Advance all 8 planets & 11 major moons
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
        for (let m = 0; m < p.moons.length; m++) {
          const moon = p.moons[m];
          moon.angle += moon.speed * scaledDt;
          moon.pivot.position.set(
            Math.cos(moon.angle) * moon.orbitR,
            0,
            Math.sin(moon.angle) * moon.orbitR
          );
          moon.mesh.rotation.y += 0.25 * scaledDt;
        }
      }
      scene.updateMatrixWorld(true);
    }

    // Smoothly transition semi-major axes when toggling Visual Scale <-> True AU Scale
    if (isScalingOrbits) {
      let stillMoving = false;
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i];
        const targetA = scaleMode === 'true' ? p.trueA : p.visualA;
        const nextA = THREE.MathUtils.damp(p.orbit.a, targetA, 5.2, dt);
        if (Math.abs(nextA - targetA) > 0.03) {
          p.orbit.a = nextA;
          stillMoving = true;
        } else {
          p.orbit.a = targetA;
        }
        rebuildOrbitLine(p);
        setOrbitPosition(p.orbit, p.angle, p.orbitPivot.position);
        if (p.ringUniforms) {
          p.ringUniforms.uPlanetPos.value.copy(p.orbitPivot.position);
        }
      }
      if (!stillMoving) {
        isScalingOrbits = false;
      }
      scene.updateMatrixWorld(true);
    }

    // Apply moving-planet displacement delta to both target & camera so orbiting feels anchored
    if (selectedBody) {
      selectedBody.anchor.getWorldPosition(_tempVec);
      _tempDelta.subVectors(_tempVec, selectedBody.prevWorldPos);
      if (!isFocusing) {
        controls.target.add(_tempDelta);
        camera.position.add(_tempDelta);
      } else {
        _tempDesiredCam.copy(_tempVec).add(focusOffset);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _tempDesiredCam.x, 4.6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _tempDesiredCam.y, 4.6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _tempDesiredCam.z, 4.6, dt);
        _tempTarget.copy(controls.target);
        controls.target.x = THREE.MathUtils.damp(_tempTarget.x, _tempVec.x, 5.4, dt);
        controls.target.y = THREE.MathUtils.damp(_tempTarget.y, _tempVec.y, 5.4, dt);
        controls.target.z = THREE.MathUtils.damp(_tempTarget.z, _tempVec.z, 5.4, dt);

        if (
          camera.position.distanceTo(_tempDesiredCam) < 0.08 &&
          controls.target.distanceTo(_tempVec) < 0.04
        ) {
          camera.position.copy(_tempDesiredCam);
          controls.target.copy(_tempVec);
          isFocusing = false;
        }
      }
    }

    if (isResetting) {
      const targetCamPos = activePreset().camPos;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.x, 5.2, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.y, 5.2, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.z, 5.2, dt);
      _tempTarget.copy(controls.target);
      controls.target.x = THREE.MathUtils.damp(_tempTarget.x, DEFAULT_TARGET.x, 5.2, dt);
      controls.target.y = THREE.MathUtils.damp(_tempTarget.y, DEFAULT_TARGET.y, 5.2, dt);
      controls.target.z = THREE.MathUtils.damp(_tempTarget.z, DEFAULT_TARGET.z, 5.2, dt);

      if (
        camera.position.distanceTo(targetCamPos) < 0.08 &&
        controls.target.distanceTo(DEFAULT_TARGET) < 0.03
      ) {
        camera.position.copy(targetCamPos);
        controls.target.copy(DEFAULT_TARGET);
        isResetting = false;
      }
    }

    controls.update();
    renderer.render(scene, camera);
    updateLabelsAndMoonOrbits();

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }
  }

  // Clean up GPU resources & DOM listeners on page leave
  function dispose() {
    if (disposed) return;
    disposed = true;
    window.cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', onResize);
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointermove', onPointerMove);
    renderer.domElement.removeEventListener('pointerup', onPointerUp);
    scaleBtn?.removeEventListener('click', toggleScaleMode);
    labelsBtn?.removeEventListener('click', toggleLabels);
    speedSlider?.removeEventListener('input', onSpeedInput);
    orbitsBtn?.removeEventListener('click', toggleOrbits);
    resetBtn?.removeEventListener('click', triggerResetView);
    pauseBtn?.removeEventListener('click', togglePause);
    dockToggle?.removeEventListener('click', toggleDock);
    infoClose?.removeEventListener('click', onInfoClose);
    infoParentBtn?.removeEventListener('click', onFocusParent);
    prevPlanetBtn?.removeEventListener('click', onPrevPlanet);
    nextPlanetBtn?.removeEventListener('click', onNextPlanet);
    touchQuery?.removeEventListener('change', syncHeaderHint);
    for (const cleanup of labelCleanup) cleanup();
    systemLabelEl?.removeEventListener('click', onSystemLabelClick);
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
