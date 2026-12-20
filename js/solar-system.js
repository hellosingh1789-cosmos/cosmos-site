/* ═══════════════════════════════════════════════════════════
       Galactic — Solar System  |  script
       ═══════════════════════════════════════════════════════════ */

    // ─── Planet Data ─────────────────────────────────────────────
    const PLANETS = [
      {
        name: "Mercury", img: "https://images-assets.nasa.gov/image/PIA15160/PIA15160~thumb.jpg", type: "Terrestrial Planet",
        color: "#b5b5b0", glowColor: "#b5b5b0",
        radius: 5, orbitRadius: 103, speed: 0.048,
        desc: "<p>The swiftest world — scorched by day, frozen by night. Its 88-day year is the shortest in the solar system.</p>",
        stats: [{ val:"88 days",label:"Orbit Period"},{val:"4,879 km",label:"Diameter"},{val:"0",label:"Moons"},{val:"430°C",label:"Max Temp"}],
      },
      {
        name: "Venus", img: "https://images-assets.nasa.gov/image/PIA00104/PIA00104~thumb.jpg", type: "Terrestrial Planet",
        color: "#e8cda0", glowColor: "#e8cda0",
        radius: 8, orbitRadius: 134, speed: 0.035,
        desc: "<p>A hellish world shrouded in thick sulfuric acid clouds. The hottest planet despite not being closest to the Sun.</p>",
        stats: [{ val:"225 days",label:"Orbit Period"},{val:"12,104 km",label:"Diameter"},{val:"0",label:"Moons"},{val:"465°C",label:"Avg Temp"}],
      },
      {
        name: "Earth", img: "https://images-assets.nasa.gov/image/as17-148-22727/as17-148-22727~thumb.jpg", type: "Terrestrial Planet",
        color: "#4f9be8", glowColor: "#4f9be8",
        radius: 8.5, orbitRadius: 153, speed: 0.029,
        desc: "<p>Our pale blue dot — the only known world harboring life. A thin atmospheric shell stands between us and the void.</p>",
        stats: [{ val:"365 days",label:"Orbit Period"},{val:"12,742 km",label:"Diameter"},{val:"1",label:"Moons"},{val:"15°C",label:"Avg Temp"}],
      },
      {
        name: "Mars", img: "https://images-assets.nasa.gov/image/PIA02653/PIA02653~thumb.jpg", type: "Terrestrial Planet",
        color: "#c1440e", glowColor: "#c1440e",
        radius: 6, orbitRadius: 183, speed: 0.024,
        desc: "<p>The Red Planet — a cold desert world with the solar system's tallest volcano and a canyon that dwarfs the Grand Canyon.</p>",
        stats: [{ val:"687 days",label:"Orbit Period"},{val:"6,779 km",label:"Diameter"},{val:"2",label:"Moons"},{val:"-60°C",label:"Avg Temp"}],
      },
      {
        name: "Jupiter", img: "https://images-assets.nasa.gov/image/PIA21775/PIA21775~thumb.jpg", type: "Gas Giant",
        color: "#c88b3a", glowColor: "#c88b3a",
        radius: 26, orbitRadius: 306, speed: 0.013,
        desc: "<p>King of the planets. Its Great Red Spot — a storm larger than Earth — has raged for over 350 years.</p>",
        stats: [{ val:"11.9 yrs",label:"Orbit Period"},{val:"139,820 km",label:"Diameter"},{val:"115",label:"Moons"},{val:"-110°C",label:"Cloud Temp"}],
      },
      {
        name: "Saturn", img: "https://images-assets.nasa.gov/image/PIA17172/PIA17172~thumb.jpg", type: "Gas Giant",
        color: "#e4d191", glowColor: "#e4d191",
        radius: 22, orbitRadius: 396, speed: 0.0096, hasRings: true,
        desc: "<p>The jewel of the solar system. Saturn's iconic rings are made of ice and rock, stretching 282,000 km but only metres thick.</p>",
        stats: [{ val:"29.5 yrs",label:"Orbit Period"},{val:"116,460 km",label:"Diameter"},{val:"293",label:"Moons"},{val:"-140°C",label:"Cloud Temp"}],
      },
      {
        name: "Uranus", img: "https://images-assets.nasa.gov/image/PIA18182/PIA18182~thumb.jpg", type: "Ice Giant",
        color: "#7de8e8", glowColor: "#7de8e8",
        radius: 14, orbitRadius: 530, speed: 0.0068,
        desc: "<p>The tilted giant — Uranus rotates on its side at 98°, essentially rolling around the Sun like a bowling ball.</p>",
        stats: [{ val:"84 yrs",label:"Orbit Period"},{val:"50,724 km",label:"Diameter"},{val:"29",label:"Moons"},{val:"-195°C",label:"Avg Temp"}],
      },
      {
        name: "Neptune", img: "https://images-assets.nasa.gov/image/PIA01492/PIA01492~thumb.jpg", type: "Ice Giant",
        color: "#3f54ba", glowColor: "#4f64ca",
        radius: 13, orbitRadius: 640, speed: 0.0054,
        desc: "<p>The windiest world — Neptune's storms reach 2,100 km/h. Its moon Triton orbits backwards and is slowly spiraling inward.</p>",
        stats: [{ val:"165 yrs",label:"Orbit Period"},{val:"49,244 km",label:"Diameter"},{val:"16",label:"Moons"},{val:"-200°C",label:"Avg Temp"}],
      },
    ];

    // ─── State ────────────────────────────────────────────────────
    let angles    = PLANETS.map((_, i) => (i / PLANETS.length) * Math.PI * 2);
    const TRAIL_LEN = 22; // trimmed for perf
    const trails  = PLANETS.map(() => []);
    let paused    = false, speedMult = 1;
    let selectedPlanet = null, hoveredPlanet = null;
    let cx = 0, cy = 0;

    // Cached per-frame values — recalculated once per frame, not inside every draw call
    let cachedScale = 1;
    let cachedPositions = PLANETS.map(() => ({ x: 0, y: 0, r: 0 }));

    // ── Intro state ──────────────────────────────────────────────
    let introComplete = false;
    const planetAlpha = PLANETS.map(() => 0);
    let introProgress = 0;
    let sunIntroAlpha = 0;

    // Touch drag state
    let touchDrag     = false;
    let touchStartX   = 0, touchStartY = 0;
    let viewOffX      = 0, viewOffY    = 0;   // current view offset
    let dragOffX      = 0, dragOffY    = 0;   // in-progress drag delta
    const MAX_DRAG    = 80;                    // clamp so planets stay mostly centred

    // ─── Canvas Setup ─────────────────────────────────────────────
    const canvas = document.getElementById('solar-canvas');
    const ctx    = canvas.getContext('2d'); // transparent canvas so starfield shows through
    const DPR    = Math.min(window.devicePixelRatio || 1, 2);  // cap at 2× — no need for 3×

    function resize() {
      const W = window.innerWidth, H = window.innerHeight;
      canvas.width  = W * DPR;
      canvas.height = H * DPR;
      canvas.style.width  = W + 'px';
      canvas.style.height = H + 'px';
      ctx.scale(DPR, DPR);          // scale once after resize
      cx = W / 2;
      cy = H / 2;
      // Recompute scale cache immediately so next frame is correct
      cachedScale = computeOrbitScale();
    }

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 120); // debounce — avoids thrashing during resize drag
    });
    resize();

    // ─── Starfield (rich, layered) ─────────────────────────────────
    const sfCanvas = document.getElementById('starfield');
    const sfCtx    = sfCanvas.getContext('2d');
    let stars = [];

    // ─── Nebula state (animated) ──────────────────────────────────
    const NEBULAS = [
      { x: 0.15, y: 0.20, r: 0.26, col: '60,40,130',  speed: 0.00018, phase: 0.0  },
      { x: 0.82, y: 0.75, r: 0.20, col: '20,65,110',  speed: 0.00022, phase: 1.8  },
      { x: 0.60, y: 0.12, r: 0.16, col: '90,20,90',   speed: 0.00015, phase: 3.4  },
      { x: 0.35, y: 0.82, r: 0.18, col: '15,50,90',   speed: 0.00019, phase: 0.9  },
      { x: 0.88, y: 0.28, r: 0.13, col: '70,30,100',  speed: 0.00025, phase: 2.2  },
    ];

    // ─── Milky Way image ──────────────────────────────────────────
    const mwImage = new Image();
    mwImage.src = 'milkyway.jpg';

    // ─── Comet pool ───────────────────────────────────────────────
    const MAX_COMETS = 3;
    let comets = [];
    let nextCometIn = 3 + Math.random() * 5; // seconds until first comet

    function spawnComet() {
      const W = sfCanvas.width, H = sfCanvas.height;
      // Always enter from an edge, aimed to cross the full screen diagonally
      const edge = Math.floor(Math.random() * 4);
      let x, y, angle;
      if (edge === 0) {
        // Top edge → aim toward bottom half
        x = Math.random() * W;
        y = -20;
        angle = (Math.PI * 0.25) + Math.random() * (Math.PI * 0.5);
      } else if (edge === 1) {
        // Right edge → aim toward left half
        x = W + 20;
        y = Math.random() * H;
        angle = Math.PI * 0.75 + Math.random() * (Math.PI * 0.5);
      } else if (edge === 2) {
        // Bottom edge → aim toward top half
        x = Math.random() * W;
        y = H + 20;
        angle = Math.PI * 1.25 + Math.random() * (Math.PI * 0.5);
      } else {
        // Left edge → aim toward right half
        x = -20;
        y = Math.random() * H;
        angle = -Math.PI * 0.25 + Math.random() * (Math.PI * 0.5);
      }
      const speed = 7.5 + Math.random() * 5.0;
      comets.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len:  110 + Math.random() * 140,
        r:    1.2 + Math.random() * 1.0,
        life: 0.0,
      });
    }

    function initStars() {
      sfCanvas.width  = window.innerWidth;
      sfCanvas.height = window.innerHeight;
      stars = [];
      // 4 layers: dust (tiny/dim), distant, mid, foreground bright
      const counts = [280, 180, 90, 30]; // dust, distant, mid, bright
      counts.forEach((count, layer) => {
        for (let i = 0; i < count; i++) {
          // Colour variety: 12% tinted, rest cool white
          const tintRoll = Math.random();
          const tint = tintRoll < 0.05 ? [180, 210, 255]   // blue-white (hot stars)
                     : tintRoll < 0.09 ? [255, 220, 170]   // warm amber (cool stars)
                     : tintRoll < 0.11 ? [200, 255, 200]   // pale green (rare)
                     :                   [230, 232, 248];  // neutral white

          stars.push({
            x:     Math.random() * sfCanvas.width,
            y:     Math.random() * sfCanvas.height,
            r:     layer === 0 ? Math.random() * 0.45 + 0.1   // dust
                 : layer === 1 ? Math.random() * 0.65 + 0.35  // distant
                 : layer === 2 ? Math.random() * 0.9  + 0.6   // mid
                 :               Math.random() * 1.2  + 1.1,  // bright
            baseA: layer === 0 ? Math.random() * 0.3  + 0.08
                 : layer === 1 ? Math.random() * 0.38 + 0.22
                 : layer === 2 ? Math.random() * 0.45 + 0.3
                 :               Math.random() * 0.35 + 0.6,
            // Brighter stars twinkle faster and more
            twinkleSpeed: layer >= 2 ? Math.random() * 0.0035 + 0.001
                                     : Math.random() * 0.0015 + 0.0003,
            twinkleAmp:   layer >= 2 ? Math.random() * 0.45 + 0.2
                                     : Math.random() * 0.18 + 0.05,
            phase: Math.random() * Math.PI * 2,
            layer,
            tint,
          });
        }
      });
    }

    function drawBackground(t) {
      // Richer base gradient: deep blue-black core with a subtle purple edge
      const bg = sfCtx.createRadialGradient(
        sfCanvas.width*0.48, sfCanvas.height*0.52, 0,
        sfCanvas.width*0.5,  sfCanvas.height*0.5,  sfCanvas.width * 0.9
      );
      bg.addColorStop(0,    '#07091a');
      bg.addColorStop(0.3,  '#050710');
      bg.addColorStop(0.65, '#03040c');
      bg.addColorStop(0.88, '#020308');
      bg.addColorStop(1,    '#010105');
      sfCtx.fillStyle = bg;
      sfCtx.fillRect(0, 0, sfCanvas.width, sfCanvas.height);

      // ── Milky Way image ──────────────────────────────────────
      if (mwImage && mwImage.complete && mwImage.naturalWidth > 0) {
        const W = sfCanvas.width, H = sfCanvas.height;
        // Slow gentle drift
        const driftX = Math.sin(t * 0.004) * W * 0.012;
        const driftY = Math.cos(t * 0.003) * H * 0.008;
        // Draw image stretched across full canvas, slightly oversized to allow drift
        const imgW = W * 1.08, imgH = H * 1.08;
        const imgX = (W - imgW) / 2 + driftX;
        const imgY = (H - imgH) / 2 + driftY;
        sfCtx.globalAlpha = 0.28;
        sfCtx.drawImage(mwImage, imgX, imgY, imgW, imgH);
        sfCtx.globalAlpha = 1;
      }

      // Animated nebula clouds — each one slowly pulses and drifts
      NEBULAS.forEach(n => {
        const pulse = 0.65 + 0.35 * Math.sin(t * n.speed * 1000 + n.phase);
        const dx = Math.sin(t * n.speed * 600 + n.phase) * sfCanvas.width  * 0.014;
        const dy = Math.cos(t * n.speed * 500 + n.phase) * sfCanvas.height * 0.012;
        const nx = n.x * sfCanvas.width  + dx;
        const ny = n.y * sfCanvas.height + dy;
        const nr = n.r * sfCanvas.width;
        const ng = sfCtx.createRadialGradient(nx, ny, nr * 0.1, nx, ny, nr);
        ng.addColorStop(0,   `rgba(${n.col},${0.07 * pulse})`);
        ng.addColorStop(0.35,`rgba(${n.col},${0.038 * pulse})`);
        ng.addColorStop(0.7, `rgba(${n.col},${0.012 * pulse})`);
        ng.addColorStop(1,   `rgba(${n.col},0)`);
        sfCtx.fillStyle = ng;
        sfCtx.fillRect(0, 0, sfCanvas.width, sfCanvas.height);
      });
    }

    function drawComets(dt) {
      // Spawn timer
      nextCometIn -= dt;
      if (nextCometIn <= 0 && comets.length < MAX_COMETS) {
        spawnComet();
        nextCometIn = 10 + Math.random() * 5;
      }

      const W = sfCanvas.width, H = sfCanvas.height;
      comets = comets.filter(c => {
        // Move
        c.x += c.vx;
        c.y += c.vy;

        // Fade in quickly, then fade out only when fully off screen
        const offScreen = c.x < -c.len || c.x > W+c.len || c.y < -c.len || c.y > H+c.len;
        if (offScreen) c.life -= 0.08;
        else c.life = Math.min(c.life + 0.05, 1.0);

        if (c.life <= 0) return false;

        // Draw tail
        const speed = Math.hypot(c.vx, c.vy);
        const tx = -c.vx / speed;
        const ty = -c.vy / speed;
        const grad = sfCtx.createLinearGradient(
          c.x, c.y,
          c.x + tx * c.len, c.y + ty * c.len
        );
        grad.addColorStop(0,   `rgba(220,235,255,${0.9  * c.life})`);
        grad.addColorStop(0.08,`rgba(180,210,255,${0.55 * c.life})`);
        grad.addColorStop(0.35,`rgba(140,185,255,${0.18 * c.life})`);
        grad.addColorStop(1,   'rgba(100,160,255,0)');

        sfCtx.save();
        sfCtx.strokeStyle = grad;
        sfCtx.lineWidth = c.r * 1.8 * c.life;
        sfCtx.lineCap = 'round';
        sfCtx.beginPath();
        sfCtx.moveTo(c.x, c.y);
        sfCtx.lineTo(c.x + tx * c.len, c.y + ty * c.len);
        sfCtx.stroke();

        // Comet head glow
        const hg = sfCtx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r * 4);
        hg.addColorStop(0,   `rgba(240,248,255,${0.95 * c.life})`);
        hg.addColorStop(0.3, `rgba(180,220,255,${0.4  * c.life})`);
        hg.addColorStop(1,   'rgba(120,180,255,0)');
        sfCtx.fillStyle = hg;
        sfCtx.beginPath();
        sfCtx.arc(c.x, c.y, c.r * 4, 0, Math.PI * 2);
        sfCtx.fill();

        sfCtx.restore();
        return true;
      });
    }

    function drawStars(t, dt) {
      sfCtx.clearRect(0, 0, sfCanvas.width, sfCanvas.height);
      drawBackground(t);

      stars.forEach(s => {
        const twinkle = 1 - s.twinkleAmp + s.twinkleAmp * Math.sin(t * s.twinkleSpeed * 1000 + s.phase);
        const a = s.baseA * twinkle;
        const [r,g,b] = s.tint;

        // Foreground bright stars: soft bloom halo for depth
        if (s.layer === 3) {
          const bloomR = s.r * 3.5;
          const bloom = sfCtx.createRadialGradient(s.x, s.y, 0, s.x, s.y, bloomR);
          bloom.addColorStop(0,   `rgba(${r},${g},${b},${a * 0.18})`);
          bloom.addColorStop(0.5, `rgba(${r},${g},${b},${a * 0.06})`);
          bloom.addColorStop(1,   `rgba(${r},${g},${b},0)`);
          sfCtx.beginPath();
          sfCtx.arc(s.x, s.y, bloomR, 0, Math.PI * 2);
          sfCtx.fillStyle = bloom;
          sfCtx.fill();

          // Diffraction cross on very bright stars
          sfCtx.strokeStyle = `rgba(${r},${g},${b},${a * 0.22})`;
          sfCtx.lineWidth = 0.6;
          sfCtx.beginPath();
          sfCtx.moveTo(s.x - s.r*3.2, s.y); sfCtx.lineTo(s.x + s.r*3.2, s.y);
          sfCtx.moveTo(s.x, s.y - s.r*3.2); sfCtx.lineTo(s.x, s.y + s.r*3.2);
          sfCtx.stroke();
        }

        // Mid layer: subtle cross spike
        if (s.layer === 2 && s.r > 1.1) {
          sfCtx.strokeStyle = `rgba(${r},${g},${b},${a * 0.14})`;
          sfCtx.lineWidth = 0.4;
          sfCtx.beginPath();
          sfCtx.moveTo(s.x - s.r*2.2, s.y); sfCtx.lineTo(s.x + s.r*2.2, s.y);
          sfCtx.moveTo(s.x, s.y - s.r*2.2); sfCtx.lineTo(s.x, s.y + s.r*2.2);
          sfCtx.stroke();
        }

        // Star core
        sfCtx.beginPath();
        sfCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        sfCtx.fillStyle = `rgba(${r},${g},${b},${a})`;
        sfCtx.fill();
      });

      drawComets(dt);
    }

    window.addEventListener('resize', initStars);
    initStars();

    // ─── Colour Utilities ─────────────────────────────────────────
    function hexToRgb(hex) {
      return [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16)];
    }
    function lighten(hex, amt) {
      const [r,g,b] = hexToRgb(hex);
      return `rgb(${Math.min(r+amt,255)},${Math.min(g+amt,255)},${Math.min(b+amt,255)})`;
    }
    function darken(hex, amt) {
      const [r,g,b] = hexToRgb(hex);
      return `rgb(${Math.max(r-amt,0)},${Math.max(g-amt,0)},${Math.max(b-amt,0)})`;
    }

    // Computed once per frame into cachedScale — never called inside draw loops
    function computeOrbitScale() {
      const maxOrbit  = PLANETS[PLANETS.length - 1].orbitRadius;
      const shortEdge = Math.min(window.innerWidth, window.innerHeight);
      const available = shortEdge / 2 * (shortEdge < 500 ? 0.92 : 0.88); // tighter on mobile
      return Math.min(1, available / maxOrbit);
    }

    // Planet visual radius, scaled down on small screens
    function planetRadius(p) {
      const shortEdge = Math.min(window.innerWidth, window.innerHeight);
      const mobScale  = shortEdge < 500 ? 0.78 : shortEdge < 720 ? 0.9 : 1.0;
      return p.radius * Math.min(cachedScale + 0.3, 1.2) * mobScale;
    }

    // ─── Drawing ──────────────────────────────────────────────────
    function drawSun(t) {
      const pulse = 1 + 0.018 * Math.sin(t * 0.6);
      const sx = cx + viewOffX, sy = cy + viewOffY; // centre with view offset

      // Corona — wide soft outer glow
      const gc = ctx.createRadialGradient(sx,sy,0,sx,sy,140*pulse);
      gc.addColorStop(0,   'rgba(255,200,60,0.13)');
      gc.addColorStop(0.3, 'rgba(255,140,20,0.07)');
      gc.addColorStop(0.65,'rgba(200,60,0,0.025)');
      gc.addColorStop(1,   'rgba(180,40,0,0)');
      ctx.beginPath(); ctx.arc(sx,sy,140*pulse,0,Math.PI*2);
      ctx.fillStyle = gc; ctx.fill();

      // Mid glow
      const gm = ctx.createRadialGradient(sx,sy,0,sx,sy,70*pulse);
      gm.addColorStop(0,   'rgba(255,230,100,0.28)');
      gm.addColorStop(0.4, 'rgba(255,160,30,0.14)');
      gm.addColorStop(1,   'rgba(200,80,0,0)');
      ctx.beginPath(); ctx.arc(sx,sy,70*pulse,0,Math.PI*2);
      ctx.fillStyle = gm; ctx.fill();

      // Sun body
      const gs = ctx.createRadialGradient(sx-8,sy-8,2,sx,sy,32*pulse);
      gs.addColorStop(0,    '#fffbe8');
      gs.addColorStop(0.18, '#fff0a0');
      gs.addColorStop(0.45, '#f0c040');
      gs.addColorStop(0.72, '#e07000');
      gs.addColorStop(1,    'rgba(180,50,0,0)');
      ctx.beginPath(); ctx.arc(sx,sy,32*pulse,0,Math.PI*2);
      ctx.fillStyle = gs; ctx.fill();

      // Lens flare spikes
      const spikeAlpha = 0.06 + 0.025 * Math.sin(t*0.4);
      [0, Math.PI/2, Math.PI/4, -Math.PI/4].forEach(angle => {
        const len = (80 + 30 * Math.sin(t*0.3 + angle)) * pulse;
        const gf = ctx.createLinearGradient(
          sx + Math.cos(angle)*5, sy + Math.sin(angle)*5,
          sx + Math.cos(angle)*len, sy + Math.sin(angle)*len
        );
        gf.addColorStop(0,   `rgba(255,220,100,${spikeAlpha})`);
        gf.addColorStop(1,   'rgba(255,200,80,0)');
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(angle);
        ctx.fillStyle = gf;
        ctx.fillRect(-1.5, 0, 3, len);
        ctx.restore();
      });
    }

    function drawOrbit(planet) {
      const i = PLANETS.indexOf(planet);
      const a = introComplete ? 1 : (cachedPositions[i] ? cachedPositions[i].alpha : 0);
      if (a <= 0) return;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(cx + viewOffX, cy + viewOffY, planet.orbitRadius * cachedScale, 0, Math.PI * 2);
      const [or, og, ob] = hexToRgb(planet.color);
      ctx.strokeStyle = hoveredPlanet === planet
        ? `rgba(${or},${og},${ob},0.85)`
        : `rgba(${or},${og},${ob},0.5)`;
      ctx.lineWidth = hoveredPlanet === planet ? 2 : 1.5;
      ctx.setLineDash([3, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    function drawTrail(planet, i) {
      const trail = trails[i];
      if (trail.length < 2) return;
      const [or, og, ob] = hexToRgb(planet.color);
      const r = cachedPositions[i].r;
      // Draw as a single path per trail for fewer draw calls
      for (let j = 1; j < trail.length; j++) {
        const t0 = trail[j-1], t1 = trail[j];
        const prog = j / trail.length;
        ctx.beginPath();
        ctx.moveTo(t0.x, t0.y);
        ctx.lineTo(t1.x, t1.y);
        ctx.strokeStyle = `rgba(${or},${og},${ob},${prog * prog * 0.42})`;
        ctx.lineWidth = Math.max(prog * r * 0.55, 0.5);
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }

    function drawPlanet(planet, angle, i) {
      // Use pre-cached position — no trig recalculation
      const { x, y, r, alpha } = cachedPositions[i];
      if (alpha <= 0) return;
      ctx.globalAlpha = alpha;
      const isSelected = selectedPlanet === planet;
      const isHovered  = hoveredPlanet  === planet;

      if (planet.hasRings) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, 0.35);
        const rg = ctx.createRadialGradient(0,0,r*1.4,0,0,r*2.3);
        rg.addColorStop(0,  'rgba(228,209,145,0.5)');
        rg.addColorStop(0.5,'rgba(228,209,145,0.25)');
        rg.addColorStop(1,  'rgba(228,209,145,0)');
        ctx.beginPath(); ctx.arc(0,0,r*2.3,0,Math.PI*2);
        ctx.fillStyle = rg; ctx.fill();
        ctx.restore();
      }

      // Soft always-on ambient glow for depth
      {
        const [pr,pg,pb] = hexToRgb(planet.glowColor);
        const ambR = r * 2.2;
        const ag = ctx.createRadialGradient(x, y, r * 0.9, x, y, ambR);
        ag.addColorStop(0,  `rgba(${pr},${pg},${pb},0.10)`);
        ag.addColorStop(1,  `rgba(${pr},${pg},${pb},0)`);
        ctx.beginPath(); ctx.arc(x, y, ambR, 0, Math.PI*2);
        ctx.fillStyle = ag; ctx.fill();
      }
      // Stronger glow on hover / select
      if (isSelected || isHovered) {
        const [pr,pg,pb] = hexToRgb(planet.glowColor);
        const glowR = r * (isSelected ? 3.8 : 2.8);
        const gg = ctx.createRadialGradient(x, y, r * 0.5, x, y, glowR);
        gg.addColorStop(0,   `rgba(${pr},${pg},${pb},${isSelected ? 0.5 : 0.32})`);
        gg.addColorStop(0.5, `rgba(${pr},${pg},${pb},${isSelected ? 0.15 : 0.08})`);
        gg.addColorStop(1,   `rgba(${pr},${pg},${pb},0)`);
        ctx.beginPath(); ctx.arc(x, y, glowR, 0, Math.PI*2);
        ctx.fillStyle = gg; ctx.fill();
      }

      // Draw planet with detailed per-planet appearance
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.clip();
      drawPlanetTexture(ctx, planet.name, x, y, r, planet.color);
      ctx.restore();

      if (isSelected) {
        ctx.beginPath(); ctx.arc(x,y,r+4,0,Math.PI*2);
        ctx.strokeStyle = planet.color + 'cc';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.globalAlpha = 1; // reset after per-planet alpha
    }

    // ─── Planet Texture Painter ──────────────────────────────────────
    function drawPlanetTexture(ctx, name, x, y, r, baseColor) {
      let g;
      switch(name) {
        case 'Mercury': {
          g = ctx.createRadialGradient(x-r*0.3,y-r*0.3,r*0.05,x,y,r);
          g.addColorStop(0,'#d4d4ce'); g.addColorStop(0.4,'#9e9e96');
          g.addColorStop(0.75,'#6e6e68'); g.addColorStop(1,'#3a3a38');
          ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
          // craters
          [[0.3,0.2,0.18],[-0.4,0.35,0.12],[0.1,-0.45,0.15],[-0.2,-0.2,0.1],[0.45,-0.1,0.08]].forEach(([dx,dy,cr])=>{
            const cx2=x+dx*r, cy2=y+dy*r, cr2=cr*r;
            const cg=ctx.createRadialGradient(cx2-cr2*0.3,cy2-cr2*0.3,cr2*0.1,cx2,cy2,cr2);
            cg.addColorStop(0,'rgba(80,80,78,0.7)'); cg.addColorStop(1,'rgba(60,60,58,0)');
            ctx.beginPath(); ctx.arc(cx2,cy2,cr2,0,Math.PI*2); ctx.fillStyle=cg; ctx.fill();
          });
          break;
        }
        case 'Venus': {
          g = ctx.createRadialGradient(x-r*0.2,y-r*0.2,r*0.05,x,y,r);
          g.addColorStop(0,'#f5e4a0'); g.addColorStop(0.3,'#e8c870');
          g.addColorStop(0.65,'#c8963c'); g.addColorStop(1,'#7a4a10');
          ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
          // cloud bands
          for(let i=0;i<4;i++){
            const by=y-r*0.6+i*r*0.4;
            const bg=ctx.createLinearGradient(x-r,by-r*0.08,x+r,by+r*0.08);
            bg.addColorStop(0,'rgba(255,240,180,0)');
            bg.addColorStop(0.5,'rgba(255,240,180,0.18)');
            bg.addColorStop(1,'rgba(255,240,180,0)');
            ctx.fillStyle=bg; ctx.fillRect(x-r,by-r*0.08,r*2,r*0.16);
          }
          break;
        }
        case 'Earth': {
          // ocean base
          g = ctx.createRadialGradient(x-r*0.3,y-r*0.3,r*0.05,x,y,r);
          g.addColorStop(0,'#5baee8'); g.addColorStop(0.5,'#1a6fad');
          g.addColorStop(0.85,'#0d4a7a'); g.addColorStop(1,'#061e33');
          ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
          // continents
          const continents=[
            [0.05,-0.1,r*0.38,r*0.28,'#3a8a3a'],   // Americas-ish
            [0.42,0.05,r*0.28,r*0.32,'#4a9a3a'],    // Europe/Africa
            [0.55,-0.25,r*0.22,r*0.18,'#5aaa4a'],   // Asia top
            [-0.3,0.35,r*0.2,r*0.14,'#6ab44a'],     // Australia
          ];
          continents.forEach(([dx,dy,w,h,col])=>{
            ctx.beginPath();
            ctx.ellipse(x+dx*r,y+dy*r,w*0.5,h*0.5,dx*0.5,0,Math.PI*2);
            ctx.fillStyle=col; ctx.fill();
          });
          // cloud wisps
          [[0.0,-0.5,0.5],[-0.3,0.1,0.35],[0.3,0.3,0.4]].forEach(([dx,dy,w])=>{
            const cg=ctx.createRadialGradient(x+dx*r,y+dy*r,0,x+dx*r,y+dy*r,w*r);
            cg.addColorStop(0,'rgba(255,255,255,0.45)');
            cg.addColorStop(1,'rgba(255,255,255,0)');
            ctx.beginPath(); ctx.arc(x+dx*r,y+dy*r,w*r,0,Math.PI*2);
            ctx.fillStyle=cg; ctx.fill();
          });
          break;
        }
        case 'Mars': {
          g = ctx.createRadialGradient(x-r*0.3,y-r*0.25,r*0.05,x,y,r);
          g.addColorStop(0,'#e8714a'); g.addColorStop(0.4,'#c1440e');
          g.addColorStop(0.75,'#8a2800'); g.addColorStop(1,'#3a0f00');
          ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
          // polar ice cap
          const pg2=ctx.createRadialGradient(x,y-r*0.88,0,x,y-r*0.88,r*0.25);
          pg2.addColorStop(0,'rgba(240,235,225,0.9)'); pg2.addColorStop(1,'rgba(240,235,225,0)');
          ctx.beginPath(); ctx.arc(x,y-r*0.88,r*0.25,0,Math.PI*2);
          ctx.fillStyle=pg2; ctx.fill();
          // surface variation
          const mg=ctx.createRadialGradient(x+r*0.2,y+r*0.1,0,x+r*0.2,y+r*0.1,r*0.45);
          mg.addColorStop(0,'rgba(100,30,0,0.35)'); mg.addColorStop(1,'rgba(100,30,0,0)');
          ctx.beginPath(); ctx.arc(x+r*0.2,y+r*0.1,r*0.45,0,Math.PI*2);
          ctx.fillStyle=mg; ctx.fill();
          break;
        }
        case 'Jupiter': {
          // base orange-tan
          ctx.fillStyle='#c9924a';
          ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
          // bands
          const bands=[
            [-0.75,'#e8c47a',0.22],[-0.45,'#b87030',0.18],[-0.15,'#e0a858',0.2],
            [0.15,'#a05820',0.2],[0.45,'#d4904a',0.18],[0.72,'#c07038',0.22],
          ];
          bands.forEach(([dy,col,h])=>{
            const bg=ctx.createLinearGradient(x-r,y+dy*r,x+r,y+dy*r);
            bg.addColorStop(0,col+'00'); bg.addColorStop(0.15,col);
            bg.addColorStop(0.85,col); bg.addColorStop(1,col+'00');
            ctx.fillStyle=bg; ctx.fillRect(x-r,y+dy*r-h*r*0.5,r*2,h*r);
          });
          // Great Red Spot
          const grs=ctx.createRadialGradient(x+r*0.25,y+r*0.2,0,x+r*0.25,y+r*0.2,r*0.18);
          grs.addColorStop(0,'#c03020'); grs.addColorStop(0.5,'#a02818');
          grs.addColorStop(1,'rgba(140,30,15,0)');
          ctx.beginPath(); ctx.ellipse(x+r*0.25,y+r*0.2,r*0.18,r*0.12,0.2,0,Math.PI*2);
          ctx.fillStyle=grs; ctx.fill();
          break;
        }
        case 'Saturn': {
          g = ctx.createRadialGradient(x-r*0.25,y-r*0.25,r*0.05,x,y,r);
          g.addColorStop(0,'#f0e0a0'); g.addColorStop(0.4,'#d4b060');
          g.addColorStop(0.75,'#a07830'); g.addColorStop(1,'#4a3010');
          ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
          // subtle bands
          [[-0.3,'rgba(255,220,120,0.2)',0.2],[0.2,'rgba(180,130,50,0.2)',0.18]].forEach(([dy,col,h])=>{
            ctx.fillStyle=col; ctx.fillRect(x-r,y+dy*r-h*r*0.5,r*2,h*r);
          });
          break;
        }
        case 'Uranus': {
          g = ctx.createRadialGradient(x-r*0.3,y-r*0.3,r*0.05,x,y,r);
          g.addColorStop(0,'#b0f0f0'); g.addColorStop(0.4,'#6dd8d8');
          g.addColorStop(0.75,'#30a0b0'); g.addColorStop(1,'#104858');
          ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
          // faint bands
          [[-0.2,'rgba(160,240,240,0.15)',0.35],[0.3,'rgba(40,140,160,0.12)',0.3]].forEach(([dy,col,h])=>{
            ctx.fillStyle=col; ctx.fillRect(x-r,y+dy*r-h*r*0.5,r*2,h*r);
          });
          break;
        }
        case 'Neptune': {
          g = ctx.createRadialGradient(x-r*0.3,y-r*0.3,r*0.05,x,y,r);
          g.addColorStop(0,'#6080e8'); g.addColorStop(0.35,'#3050c8');
          g.addColorStop(0.7,'#1828a0'); g.addColorStop(1,'#080c40');
          ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
          // Great Dark Spot
          const ds=ctx.createRadialGradient(x-r*0.2,y-r*0.1,0,x-r*0.2,y-r*0.1,r*0.22);
          ds.addColorStop(0,'rgba(5,10,60,0.7)'); ds.addColorStop(1,'rgba(5,10,60,0)');
          ctx.beginPath(); ctx.ellipse(x-r*0.2,y-r*0.1,r*0.22,r*0.14,0.3,0,Math.PI*2);
          ctx.fillStyle=ds; ctx.fill();
          // bright cloud streak
          const cs=ctx.createRadialGradient(x+r*0.1,y-r*0.3,0,x+r*0.1,y-r*0.3,r*0.18);
          cs.addColorStop(0,'rgba(180,200,255,0.5)'); cs.addColorStop(1,'rgba(180,200,255,0)');
          ctx.beginPath(); ctx.arc(x+r*0.1,y-r*0.3,r*0.18,0,Math.PI*2);
          ctx.fillStyle=cs; ctx.fill();
          break;
        }
        default: {
          g = ctx.createRadialGradient(x-r*0.3,y-r*0.3,r*0.1,x,y,r);
          g.addColorStop(0,lighten(baseColor,40)); g.addColorStop(0.6,baseColor);
          g.addColorStop(1,darken(baseColor,40));
          ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
        }
      }
      // Universal edge vignette for spherical look
      const vg = ctx.createRadialGradient(x,y,r*0.55,x,y,r);
      vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,0.6)');
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle=vg; ctx.fill();
      // Light source highlight
      const lg = ctx.createRadialGradient(x-r*0.38,y-r*0.38,0,x-r*0.38,y-r*0.38,r*0.7);
      lg.addColorStop(0,'rgba(255,255,255,0.18)'); lg.addColorStop(1,'rgba(255,255,255,0)');
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle=lg; ctx.fill();
    }

    // ─── Intro Helpers ────────────────────────────────────────────
    function easeInOut(t) { return t < 0.5 ? 2*t*t : -1+(4-2*t)*t; }

    function updateIntro(t) { /* no-op — handled by CSS + setTimeout sequencer */ }

    // ── Intro sequencer ──────────────────────────────────────────
    function runIntroSequence() {
      // Step 1: Fade in starfield over 800ms
      const RAMP_MS = 800, RAMP_STEPS = 40;
      let step = 0;
      const starsRamp = setInterval(() => {
        introProgress = easeInOut(Math.min(++step / RAMP_STEPS, 1));
        if (step >= RAMP_STEPS) clearInterval(starsRamp);
      }, RAMP_MS / RAMP_STEPS);

      // Step 2 (900ms): Fade in sun over 700ms
      setTimeout(() => {
        const SUN_STEPS = 35;
        let s = 0;
        const sunRamp = setInterval(() => {
          sunIntroAlpha = easeInOut(Math.min(++s / SUN_STEPS, 1));
          if (s >= SUN_STEPS) clearInterval(sunRamp);
        }, 700 / SUN_STEPS);
      }, 600);

      // Step 3 (1700ms): Reveal planets one by one
      PLANETS.forEach((_, i) => {
        setTimeout(() => {
          const P_STEPS = 20;
          let p = 0;
          const pRamp = setInterval(() => {
            planetAlpha[i] = easeInOut(Math.min(++p / P_STEPS, 1));
            if (p >= P_STEPS) { clearInterval(pRamp); }
          }, 380 / P_STEPS);
        }, 1700 + i * 180);
      });

      // Step 4: Mark complete after last planet finishes
      const lastDone = 1700 + (PLANETS.length - 1) * 180 + 400;
      setTimeout(() => { introComplete = true; }, lastDone);
    }

    setTimeout(runIntroSequence, 50);

    // ─── Main Loop ────────────────────────────────────────────────
    let lastTime = 0;
    function loop(ts) {
      const dt = Math.min(ts - lastTime, 50);
      lastTime = ts;
      const t  = ts * 0.001;

      // ── Intro sequence ────────────────────────────────────────
      updateIntro(t);

      // ── Update cached scale once per frame ───────────────────
      cachedScale = computeOrbitScale();

      // ── Smooth view offset toward drag target ────────────────
      viewOffX += (dragOffX - viewOffX) * 0.12;
      viewOffY += (dragOffY - viewOffY) * 0.12;

      // ── Advance angles & update position cache ────────────────
      if (!paused) {
        PLANETS.forEach((p, i) => {
          if (p !== selectedPlanet) angles[i] += p.speed * speedMult * (dt / 16.67);
        });
      }

      // Cache positions — computed once, reused everywhere
      PLANETS.forEach((p, i) => {
        // During intro, planets slide in from slightly outside their orbit
        const alpha   = introComplete ? 1 : planetAlpha[i];
        const slideIn = introComplete ? 1 : (0.7 + 0.3 * alpha); // 0.7→1.0 scale approach
        const px = cx + viewOffX + Math.cos(angles[i]) * p.orbitRadius * cachedScale * slideIn;
        const py = cy + viewOffY + Math.sin(angles[i]) * p.orbitRadius * cachedScale * slideIn;
        cachedPositions[i] = { x: px, y: py, r: planetRadius(p), alpha };
        // Only record trail once planet is fully visible
        if (!paused && alpha >= 1) {
          trails[i].push({ x: px, y: py });
          if (trails[i].length > TRAIL_LEN) trails[i].shift();
        }
      });

      // ── Background (gated by intro starfield alpha) ───────────
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.globalAlpha = introComplete ? 1 : introProgress;
      drawStars(t, dt * 0.001);
      ctx.globalAlpha = 1;

      // ── Draw scene ───────────────────────────────────────────
      PLANETS.forEach(p     => drawOrbit(p));
      PLANETS.forEach((p,i) => drawTrail(p, i));

      // Sun with intro alpha
      ctx.globalAlpha = introComplete ? 1 : sunIntroAlpha;
      drawSun(t);
      ctx.globalAlpha = 1;

      // Planets with per-planet intro alpha
      PLANETS.forEach((p,i) => drawPlanet(p, angles[i], i));

      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    // ─── Interaction ──────────────────────────────────────────────
    const label      = document.getElementById('planet-label');
    const panel      = document.getElementById('info-panel');
    const panelTag   = document.getElementById('panel-tag');
    const panelName  = document.getElementById('panel-name');
    const panelType  = document.getElementById('panel-type');
    const panelDesc  = document.getElementById('panel-desc');
    const panelStats   = document.getElementById('panel-stats');
    const panelSphere  = document.getElementById('panel-sphere');
    const panelBullets = document.getElementById('panel-bullets');

    const SUN = {
      name: "The Sun", img: "https://images-assets.nasa.gov/image/GSFC_20171208_Archive_e001386/GSFC_20171208_Archive_e001386~thumb.jpg",
      type: "G-Type Main-Sequence Star",
      color: "#f0c040",
      glowColor: "#f0c040",
      bullets: [
        "Contains 99.86% of all the mass in the solar system — over 1.3 million Earths could fit inside it.",
        "Surface temperature of ~5,500°C, but the corona (outer atmosphere) mysteriously reaches over 1,000,000°C.",
        "Every second, the Sun converts 600 million tonnes of hydrogen into helium through nuclear fusion."
      ],
      desc: "<p>The Sun is the beating heart of our solar system — a colossal sphere of superheated plasma held together by its own immense gravity. At its core, temperatures exceed 15 million °C, where nuclear fusion fuses hydrogen nuclei into helium, releasing the energy that has lit our sky for 4.6 billion years. That energy takes around 100,000 years to travel from the core to the surface, then just 8 minutes to reach Earth.</p><p style='margin-top:1rem;'>The Sun is currently halfway through its life. In roughly 5 billion years it will expand into a red giant, engulfing Mercury, Venus, and possibly Earth, before shedding its outer layers as a planetary nebula and leaving behind a cooling white dwarf. For now, its solar wind — a constant stream of charged particles — fills the entire solar system, shaping planetary magnetospheres and painting auroras on worlds billions of kilometres away.</p>",
      stats: [
        { val: "4.6 Gyr",     label: "Age" },
        { val: "1,392,700 km",label: "Diameter" },
        { val: "15,000,000°C",label: "Core Temp" },
        { val: "~5 Gyr",      label: "Life Remaining" },
      ]
    };

    // Uses cachedPositions — no trig, instant lookup
    function getPlanetPos(i) { return cachedPositions[i]; }

    function hitTest(mx, my) {
      for (let i = PLANETS.length - 1; i >= 0; i--) {
        const { x, y, r } = cachedPositions[i];
        if (Math.hypot(mx - x, my - y) <= r + 8) return i; // +8 for easier touch tapping
      }
      const sunR = Math.min(window.innerWidth, window.innerHeight) < 500 ? 28 : 34;
      if (Math.hypot(mx - (cx + viewOffX), my - (cy + viewOffY)) <= sunR) return 'sun';
      return -1;
    }

    function openPanel(planet) {
      selectedPlanet = planet;
      panelTag.textContent  = 'Solar System — ' + planet.type;
      panelName.textContent = planet.name;
      panelType.textContent = planet.type;
      // Bullets
      if (planet.bullets && planet.bullets.length) {
        panelBullets.innerHTML = planet.bullets.map(b => `<li>${b}</li>`).join('');
        panelBullets.style.display = 'flex';
      } else {
        panelBullets.innerHTML = '';
        panelBullets.style.display = 'none';
      }
      // Desc — support plain text or HTML
      panelDesc.innerHTML = planet.desc || '';
      // Draw planet texture to offscreen canvas and use as panel sphere image
      const sz = 80;
      const offscreen = document.createElement('canvas');
      offscreen.width = sz; offscreen.height = sz;
      const offCtx = offscreen.getContext('2d');
      const cr = sz / 2;
      offCtx.save();
      offCtx.beginPath();
      offCtx.arc(cr, cr, cr, 0, Math.PI * 2);
      offCtx.clip();
      drawPlanetTexture(offCtx, planet.name, cr, cr, cr, planet.color);
      offCtx.restore();
      const dataUrl = offscreen.toDataURL();
      panelSphere.style.cssText = `width:${sz}px;height:${sz}px;border-radius:50%;box-shadow:0 0 40px 8px ${planet.glowColor};background:url('${dataUrl}') center/cover;`;
      panelStats.innerHTML = planet.stats.map(s =>
        `<div class="stat-item"><span class="stat-val">${s.val}</span><span class="stat-label">${s.label}</span></div>`
      ).join('');
      panel.classList.add('open');
    }

    function closePanel() {
      if (!panel.classList.contains('open')) return;
      selectedPlanet = null;
      panel.classList.remove('open');
      panel.classList.add('closing');
      panel.addEventListener('animationend', () => {
        panel.classList.remove('closing');
      }, { once: true });
    }

    document.getElementById('panel-close').addEventListener('click', closePanel);

    function getEventPos(e) {
      const rect = canvas.getBoundingClientRect();
      if (e.touches) return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top };
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    canvas.addEventListener('mousemove', e => {
      const { x, y } = getEventPos(e);
      const idx = hitTest(x, y);
      hoveredPlanet = (idx >= 0 && idx !== 'sun') ? PLANETS[idx] : null;
      canvas.style.cursor = idx !== -1 ? 'pointer' : 'crosshair';
      if (idx === 'sun') {
        label.textContent = 'The Sun';
        label.style.left  = (cx + 36) + 'px';
        label.style.top   = (cy - 14) + 'px';
        label.classList.add('visible');
      } else if (idx >= 0) {
        const pos = getPlanetPos(idx);
        label.textContent = PLANETS[idx].name;
        label.style.left  = (pos.x + 14) + 'px';
        label.style.top   = (pos.y - 14) + 'px';
        label.classList.add('visible');
      } else {
        label.classList.remove('visible');
      }
    });

    canvas.addEventListener('mouseleave', () => {
      hoveredPlanet = null;
      label.classList.remove('visible');
    });

    canvas.addEventListener('click', e => {
      const { x, y } = getEventPos(e);
      const idx = hitTest(x, y);
      if (idx === 'sun') openPanel(SUN);
      else if (idx >= 0) openPanel(PLANETS[idx]);
      else closePanel();
    });

    // Touch: tap to open panel, drag to pan view
    let touchMoved = false;
    canvas.addEventListener('touchstart', e => {
      const { x, y } = getEventPos(e);
      touchStartX  = x;
      touchStartY  = y;
      touchMoved   = false;
      touchDrag    = true;
    }, { passive: true });

    canvas.addEventListener('touchmove', e => {
      if (!touchDrag) return;
      const { x, y } = getEventPos(e);
      const dx = x - touchStartX;
      const dy = y - touchStartY;
      if (Math.hypot(dx, dy) > 6) touchMoved = true;
      // Clamp drag so planets stay mostly in view
      dragOffX = Math.max(-MAX_DRAG, Math.min(MAX_DRAG, dx));
      dragOffY = Math.max(-MAX_DRAG, Math.min(MAX_DRAG, dy));
      e.preventDefault();
    }, { passive: false });

    canvas.addEventListener('touchend', e => {
      touchDrag = false;
      if (!touchMoved) {
        // It was a tap — check for planet/sun hit
        const { x, y } = getEventPos(e);
        const idx = hitTest(x, y);
        if (idx === 'sun') openPanel(SUN);
        else if (idx >= 0) openPanel(PLANETS[idx]);
      } else {
        // Drag ended — snap offset back to centre smoothly (handled in loop via lerp)
        dragOffX = 0;
        dragOffY = 0;
      }
    }, { passive: true });

    // ─── Speed Control ────────────────────────────────────────────
    const slider   = document.getElementById('speed-slider');
    const speedVal = document.getElementById('speed-val');
    const pauseBtn = document.getElementById('pause-btn');

    slider.addEventListener('input', () => {
      speedMult = parseFloat(slider.value);
      speedVal.textContent = speedMult.toFixed(1) + 'x';
    });

    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      pauseBtn.textContent = paused ? 'RESUME' : 'PAUSE';
    });
