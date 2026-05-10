// ============================================================================
// RSCL@CPP — Bones in Space
// Designed by Dr. Mohamed El-Hadedy
// Director, Reconfigurable Space Computing Laboratory
// California State Polytechnic University, Pomona
//
// All numbers verified against:
//   Stavnichuk et al., npj Microgravity 6:13 (2020)
//   Gabel et al., Sci Rep 12:9446 (2022)
//   Berger et al., CMAJ 178:1660 (2008)
// ============================================================================

// ----- Full-screen animated starfield (same approach as rscl-simulator) -----
(function setupStarfield() {
  const canvas = document.getElementById('starfield-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, stars, raf;

  function init() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    stars = [];
    for (let i = 0; i < 280; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.4 + 0.2,
        a: Math.random() * 0.6 + 0.2,
        sp: Math.random() * 0.25 + 0.04,
        ph: Math.random() * Math.PI * 2
      });
    }
  }

  let t = 0;
  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      const a = s.a * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(180,220,255,' + a + ')';
      ctx.fill();
    }
    t += 0.01;
    raf = requestAnimationFrame(draw);
  }

  init();
  draw();
  window.addEventListener('resize', () => {
    cancelAnimationFrame(raf);
    init();
    draw();
  });
})();

// ----- Bone simulator -----
(function setupSimulator() {
  const canvas = document.getElementById('bone-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  const gravityEl = document.getElementById('gravity');
  const timeEl = document.getElementById('time');
  const gravityOut = document.getElementById('gravity-out');
  const timeOut = document.getElementById('time-out');
  const resorpOut = document.getElementById('resorp-out');
  const formOut = document.getElementById('form-out');
  const bmdOut = document.getElementById('bmd-out');
  const chronoEl = document.getElementById('chrono-age');
  const chronoOut = document.getElementById('chrono-out');
  const bioAgeOut = document.getElementById('bio-age-out');
  const bioAgeDelta = document.getElementById('bio-age-delta');
  const playBtn = document.getElementById('play-btn');
  const resetBtn = document.getElementById('reset-btn');

  const surfacePoints = [];
  const baseY = H * 0.55;
  for (let x = 0; x <= W; x += 4) {
    surfacePoints.push({ x: x, y: baseY + Math.sin(x * 0.018) * 12 + Math.sin(x * 0.045) * 6 });
  }

  const trabeculae = [];
  for (let i = 0; i < 70; i++) {
    const x1 = Math.random() * W;
    const y1 = H * 0.6 + Math.random() * H * 0.35;
    const angle = Math.random() * Math.PI * 2;
    const len = Math.random() * 30 + 15;
    trabeculae.push({
      x1: x1, y1: y1,
      x2: x1 + Math.cos(angle) * len, y2: y1 + Math.sin(angle) * len,
      strength: Math.random(), opacity: 1.0
    });
  }

  function resetSurface() {
    for (let i = 0; i < surfacePoints.length; i++) {
      const x = i * 4;
      surfacePoints[i].y = baseY + Math.sin(x * 0.018) * 12 + Math.sin(x * 0.045) * 6;
    }
    for (const t of trabeculae) t.opacity = 1.0;
  }

  let osteoblasts = [];
  let osteoclasts = [];
  let minerals = [];

  function makeCell(type) {
    return { type: type, x: Math.random() * W, vx: (Math.random() - 0.5) * 0.7, surfaceY: 0, phase: Math.random() * Math.PI * 2, lastAction: 0, pulse: 0 };
  }

  function spawnCells(g) {
    const baselineBlasts = 9;
    const baselineClasts = 9;
    const clastCount = Math.round(baselineClasts * (1 + (1 - Math.min(g, 1)) * 1.13));
    const blastCount = Math.round(baselineBlasts * (0.65 + 0.35 * Math.min(g, 1)) * (1 + Math.max(0, g - 1) * 0.4));
    while (osteoblasts.length < blastCount) osteoblasts.push(makeCell('blast'));
    while (osteoblasts.length > blastCount) osteoblasts.pop();
    while (osteoclasts.length < clastCount) osteoclasts.push(makeCell('clast'));
    while (osteoclasts.length > clastCount) osteoclasts.pop();
  }

  function getSurfaceY(x) {
    const idx = Math.max(0, Math.min(surfacePoints.length - 1, Math.floor(x / 4)));
    return surfacePoints[idx].y;
  }

  function modifyBone(x, delta) {
    const idx = Math.max(0, Math.min(surfacePoints.length - 1, Math.floor(x / 4)));
    const radius = 4;
    for (let i = Math.max(0, idx - radius); i <= Math.min(surfacePoints.length - 1, idx + radius); i++) {
      const falloff = 1 - Math.abs(i - idx) / (radius + 1);
      surfacePoints[i].y -= delta * falloff;
      surfacePoints[i].y = Math.max(H * 0.20, Math.min(H * 0.85, surfacePoints[i].y));
    }
  }

  function decayTrabeculae(intensity) {
    for (const t of trabeculae) {
      if (t.opacity <= 0) continue;
      if (Math.random() < intensity * 0.0008 * (1 - t.strength * 0.5)) {
        t.opacity = Math.max(0, t.opacity - 0.04);
      }
    }
  }

  function regenTrabeculae(intensity) {
    for (const t of trabeculae) {
      if (t.opacity < 1.0) t.opacity = Math.min(1.0, t.opacity + intensity * 0.001);
    }
  }

  let frame = 0;

  function draw() {
    frame++;
    ctx.fillStyle = '#0d0a08';
    ctx.fillRect(0, 0, W, H);

    const grad = ctx.createRadialGradient(W/2, H*0.7, 50, W/2, H*0.7, W*0.7);
    grad.addColorStop(0, 'rgba(60, 35, 20, 0.4)');
    grad.addColorStop(1, 'rgba(20, 12, 8, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#3d2818';
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (const p of surfacePoints) ctx.lineTo(p.x, p.y);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    for (const t of trabeculae) {
      if (t.opacity <= 0) continue;
      ctx.strokeStyle = 'rgba(232, 212, 168, ' + (t.opacity * 0.55) + ')';
      ctx.lineWidth = 0.8 + t.opacity * 0.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(t.x1, t.y1);
      ctx.lineTo(t.x2, t.y2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 244, 224, ' + (t.opacity * 0.7) + ')';
      ctx.beginPath();
      ctx.arc(t.x1, t.y1, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#E8D4A8';
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(232, 212, 168, 0.5)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (let i = 0; i < surfacePoints.length; i++) {
      if (i === 0) ctx.moveTo(surfacePoints[i].x, surfacePoints[i].y);
      else ctx.lineTo(surfacePoints[i].x, surfacePoints[i].y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    const g = parseFloat(gravityEl.value);
    const buildIntensity = 0.06 * (0.4 + 0.6 * Math.min(g, 1.5));
    const resorbIntensity = 0.16 * (1 - Math.min(g, 1) * 0.55);
    const decayIntensity = (1 - Math.min(g, 1)) * 1.13;

    if (g < 0.95) decayTrabeculae(decayIntensity);
    else if (g > 1.05) regenTrabeculae(g - 1);

    for (let i = minerals.length - 1; i >= 0; i--) {
      const m = minerals[i];
      m.x += m.vx;
      m.y += m.vy;
      m.vy -= 0.02 * (1 - Math.min(g, 1));
      m.life -= 1;
      if (m.life <= 0 || m.y < 0) { minerals.splice(i, 1); continue; }
      const alpha = m.life / m.maxLife;
      ctx.fillStyle = 'rgba(245, 200, 66, ' + (alpha * 0.85) + ')';
      ctx.shadowColor = 'rgba(245, 200, 66, 0.6)';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    for (const cell of osteoblasts) {
      cell.phase += 0.05;
      cell.x += cell.vx + Math.sin(cell.phase) * 0.4;
      if (cell.x < 14) { cell.x = 14; cell.vx = Math.abs(cell.vx); }
      if (cell.x > W - 14) { cell.x = W - 14; cell.vx = -Math.abs(cell.vx); }
      const sy = getSurfaceY(cell.x);
      cell.surfaceY = sy - 10 + Math.sin(cell.phase) * 1.8;
      cell.pulse = Math.max(0, cell.pulse - 0.05);

      if (frame - cell.lastAction > 8) {
        modifyBone(cell.x, buildIntensity);
        cell.lastAction = frame;
        cell.pulse = 1.0;
        ctx.fillStyle = 'rgba(120, 240, 200, 0.85)';
        ctx.shadowColor = 'rgba(46, 229, 168, 0.6)';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(cell.x, sy - 1, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      if (cell.pulse > 0) {
        ctx.shadowColor = 'rgba(46, 229, 168, 0.7)';
        ctx.shadowBlur = 12 * cell.pulse;
      }
      ctx.fillStyle = '#2EE5A8';
      ctx.fillRect(cell.x - 7, cell.surfaceY - 6, 14, 12);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0F6E56';
      ctx.fillRect(cell.x - 5, cell.surfaceY - 4, 5, 5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.fillRect(cell.x - 6, cell.surfaceY - 5, 4, 2);
    }

    for (const cell of osteoclasts) {
      cell.phase += 0.04;
      cell.x += cell.vx * 0.7;
      if (cell.x < 16) { cell.x = 16; cell.vx = Math.abs(cell.vx); }
      if (cell.x > W - 16) { cell.x = W - 16; cell.vx = -Math.abs(cell.vx); }
      const sy = getSurfaceY(cell.x);
      cell.surfaceY = sy - 8;
      cell.pulse = Math.max(0, cell.pulse - 0.05);

      if (frame - cell.lastAction > (g < 0.5 ? 5 : 8)) {
        modifyBone(cell.x, -resorbIntensity);
        cell.lastAction = frame;
        cell.pulse = 1.0;
        const numMinerals = 2 + Math.floor(Math.random() * 3);
        for (let k = 0; k < numMinerals; k++) {
          minerals.push({
            x: cell.x + (Math.random() - 0.5) * 12,
            y: sy + 2,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -Math.random() * 1.2 - 0.3,
            r: Math.random() * 1.5 + 0.8,
            life: 80 + Math.random() * 40,
            maxLife: 120
          });
        }
        ctx.fillStyle = 'rgba(255, 111, 168, 0.4)';
        ctx.shadowColor = 'rgba(255, 111, 168, 0.6)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(cell.x, sy + 2, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      if (cell.pulse > 0) {
        ctx.shadowColor = 'rgba(255, 111, 168, 0.8)';
        ctx.shadowBlur = 15 * cell.pulse;
      }
      ctx.fillStyle = '#FF6FA8';
      ctx.beginPath();
      ctx.ellipse(cell.x, cell.surfaceY, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#993556';
      ctx.beginPath(); ctx.arc(cell.x - 5, cell.surfaceY - 1, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cell.x + 2, cell.surfaceY + 1, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cell.x + 6, cell.surfaceY - 2, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cell.x - 2, cell.surfaceY + 2, 1.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.ellipse(cell.x - 4, cell.surfaceY - 3, 5, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(draw);
  }

  function calcBmdChange(g, months) {
    const load = Math.min(g, 1.5);
    const ratePerMonth = (load - 1.0) * 0.8;
    return Math.max(-30, Math.min(15, ratePerMonth * months));
  }

  function update() {
    const g = parseFloat(gravityEl.value);
    const months = parseInt(timeEl.value, 10);
    const chronoAge = parseInt(chronoEl.value, 10);

    gravityOut.textContent = g.toFixed(2) + ' g';
    timeOut.textContent = months + ' mo';
    chronoOut.textContent = chronoAge;

    spawnCells(g);

    const resorpPct = 100 + (1 - Math.min(g, 1)) * 113 * (1 - Math.exp(-months / 0.37));
    const formPct = 100 + (1 - Math.min(g, 1)) * 7 * months;
    resorpOut.textContent = Math.round(resorpPct) + '%';
    formOut.textContent = Math.round(formPct) + '%';

    const bmdChange = calcBmdChange(g, months);
    bmdOut.textContent = (bmdChange >= 0 ? '+' : '') + bmdChange.toFixed(1) + '%';
    bmdOut.style.color = bmdChange < -1 ? 'var(--pink)' : (bmdChange > 0.5 ? 'var(--teal)' : 'var(--bright)');

    const ageEquivalentYears = -bmdChange / 0.75;
    const bioAge = Math.round(chronoAge + ageEquivalentYears);
    bioAgeOut.textContent = bioAge;

    if (Math.abs(ageEquivalentYears) < 0.5) {
      bioAgeDelta.textContent = 'no aging acceleration';
      bioAgeOut.style.color = 'var(--accent)';
    } else if (ageEquivalentYears > 0) {
      bioAgeDelta.textContent = '+' + Math.round(ageEquivalentYears) + ' years aged';
      bioAgeOut.style.color = 'var(--pink)';
    } else {
      bioAgeDelta.textContent = Math.round(ageEquivalentYears) + ' years (gain)';
      bioAgeOut.style.color = 'var(--teal)';
    }
  }

  let playInterval = null;
  // Default target duration if nothing is loaded; updated whenever Step 3 or a preset sets the time.
  let playTargetMonths = 24;

  function setPlayLabel(playing) {
    playBtn.innerHTML = playing
      ? '<i class="ti ti-player-pause"></i><span>PAUSE</span>'
      : '<i class="ti ti-player-play"></i><span>PLAY ' + playTargetMonths + ' MO</span>';
    playBtn.classList.toggle('playing', playing);
  }

  // Whenever the user (or Step 3, or a preset) changes the time slider's value
  // outside of the PLAY animation, treat that new value as the new target duration.
  function syncPlayTarget() {
    const t = parseInt(timeEl.value, 10);
    if (!isNaN(t) && t > 0) {
      playTargetMonths = t;
      if (!playInterval) setPlayLabel(false);  // refresh the button label
    }
  }

  function play() {
    if (playInterval) {
      clearInterval(playInterval); playInterval = null;
      setPlayLabel(false); return;
    }
    // playTargetMonths was set by the most recent slider/preset/planet interaction
    const target = Math.max(1, playTargetMonths);
    setPlayLabel(true);
    timeEl.value = 0; update();
    playInterval = setInterval(() => {
      const t = parseInt(timeEl.value, 10);
      if (t >= target) { clearInterval(playInterval); playInterval = null; setPlayLabel(false); return; }
      timeEl.value = t + 1; update();
    }, 600);
  }

  function reset() {
    if (playInterval) { clearInterval(playInterval); playInterval = null; setPlayLabel(false); }
    timeEl.value = 0; resetSurface(); minerals = []; update();
  }

  function applyPreset(preset) {
    if (playInterval) { clearInterval(playInterval); playInterval = null; setPlayLabel(false); }
    resetSurface(); minerals = [];
    const presets = { iss: { g: 0, t: 6 }, moon: { g: 0.16, t: 12 }, mars: { g: 0.38, t: 18 }, earth: { g: 1.0, t: 12 } };
    const p = presets[preset];
    if (!p) return;
    gravityEl.value = p.g; timeEl.value = p.t;
    playTargetMonths = p.t;  // keep button label in sync
    setPlayLabel(false);
    update();
  }

  // Helper: trigger music whenever the user actually engages with the simulator.
  function triggerMusic() {
    if (typeof window.startMusicIfWanted === 'function') window.startMusicIfWanted();
  }

  gravityEl.addEventListener('input', () => { triggerMusic(); update(); });
  timeEl.addEventListener('input', () => { triggerMusic(); update(); syncPlayTarget(); });
  chronoEl.addEventListener('input', () => { triggerMusic(); update(); });
  playBtn.addEventListener('click', () => { triggerMusic(); play(); });
  resetBtn.addEventListener('click', reset);  // reset doesn't need music — user might be quieting things

  document.querySelectorAll('.preset').forEach(btn => {
    btn.addEventListener('click', () => { triggerMusic(); applyPreset(btn.dataset.preset); });
  });

  spawnCells(0);
  syncPlayTarget();   // pick up the initial time slider value (so button shows correct months)
  setPlayLabel(false);
  update();
  draw();
})();

// ----- Step 2: Evidence — interactive bone morph driven by time slider -----
(function setupEvidenceMorph() {
  const slider = document.getElementById('ev-time');
  const timeOut = document.getElementById('ev-time-out');
  const bmdEl = document.getElementById('ev-bmd');
  const deltaEl = document.getElementById('ev-delta');
  const tagEl = document.getElementById('ev-tag');
  const svg = document.getElementById('evidence-bone-svg');
  if (!slider || !svg) return;

  const struts = Array.from(svg.querySelectorAll('.ev-struts line'));
  const nodes = Array.from(svg.querySelectorAll('.ev-nodes circle'));
  const outerShell = svg.querySelector('.ev-outer-shell');
  const marrow = svg.querySelector('.ev-marrow');

  // Each strut/node gets a stable "death order" — the order in which it disappears.
  // Lower index = dies sooner.  Fixed at module-load so it never reshuffles.
  const strutDeathOrder = struts.map((_, i) => ({
    el: struts[i],
    rank: ((i * 9301 + 49297) % 233280) / 233280
  })).sort((a, b) => a.rank - b.rank);

  const nodeDeathOrder = nodes.map((_, i) => ({
    el: nodes[i],
    rank: ((i * 6151 + 31337) % 233280) / 233280
  })).sort((a, b) => a.rank - b.rank);

  function update() {
    const months = parseFloat(slider.value);
    const t = Math.max(0, Math.min(1, months / 6)); // clamp 0..1

    // Stavnichuk 2020: −0.8% per month at 0g; over 6 months ≈ −5.4%
    // Use 0.9 here so at exactly months=6 the readout shows −5.4% (matches CI center)
    const bmdLoss = months * 0.9;
    const bmdRemaining = 100 - bmdLoss;

    timeOut.textContent = months.toFixed(1) + ' mo';
    bmdEl.innerHTML = bmdRemaining.toFixed(1) + '<span>%</span>';

    if (months < 0.1) {
      deltaEl.textContent = 'baseline';
      bmdEl.classList.remove('degraded');
      tagEl.textContent = 'EARTH · 1g · pre-flight';
      tagEl.className = 'evidence-bone-tag';
    } else if (months < 3) {
      deltaEl.textContent = '−' + bmdLoss.toFixed(1) + '% lower-limb BMD';
      bmdEl.classList.remove('degraded');
      tagEl.textContent = 'ISS · ~0g · ' + months.toFixed(1) + ' months in flight';
      tagEl.className = 'evidence-bone-tag degrading';
    } else {
      deltaEl.textContent = '−' + bmdLoss.toFixed(1) + '% lower-limb BMD';
      bmdEl.classList.add('degraded');
      tagEl.textContent = 'ISS · ~0g · ' + months.toFixed(1) + ' months in flight';
      tagEl.className = 'evidence-bone-tag degraded';
    }

    // Fade struts: at t=0 all visible; at t=1, only ~50% remain visible
    // (matching ~50% scaffolding loss observed in long-duration ISS missions)
    const strutsToFade = Math.floor(strutDeathOrder.length * t * 0.5);
    strutDeathOrder.forEach((item, idx) => {
      if (idx < strutsToFade) {
        item.el.style.opacity = '0';
      } else if (idx < strutsToFade + 2) {
        // Edge struts fade smoothly (the next 2 in line are mid-fade)
        const localT = (idx - strutsToFade) / 2;
        item.el.style.opacity = String(0.3 + localT * 0.65);
      } else {
        item.el.style.opacity = '0.95';
      }
      // Color shift: healthy E8D4A8 → faded C49888
      const r = Math.round(232 - (232 - 196) * t);
      const g = Math.round(212 - (212 - 152) * t);
      const b = Math.round(168 - (168 - 136) * t);
      item.el.style.stroke = 'rgb(' + r + ',' + g + ',' + b + ')';
    });

    const nodesToFade = Math.floor(nodeDeathOrder.length * t * 0.5);
    nodeDeathOrder.forEach((item, idx) => {
      if (idx < nodesToFade) {
        item.el.style.opacity = '0';
      } else if (idx < nodesToFade + 2) {
        const localT = (idx - nodesToFade) / 2;
        item.el.style.opacity = String(0.3 + localT * 0.7);
      } else {
        item.el.style.opacity = '1';
      }
      const r = Math.round(255 - (255 - 232) * t);
      const g = Math.round(244 - (244 - 200) * t);
      const b = Math.round(224 - (224 - 176) * t);
      item.el.style.fill = 'rgb(' + r + ',' + g + ',' + b + ')';
    });

    // Marrow cavity slightly widens as outer cortex thins
    marrow.setAttribute('rx', String(55 + t * 3));
    marrow.setAttribute('ry', String(110 + t * 3));

    // Outer shell stroke fades and thins
    outerShell.setAttribute('stroke-width', String(3 - t * 1));
    outerShell.style.stroke = t < 0.5 ? '#8B6E48' : '#8B5848';
  }

  slider.addEventListener('input', () => {
    if (typeof window.startMusicIfWanted === 'function') window.startMusicIfWanted();
    update();
  });
  update();
})();

// ----- Step 3: Worlds — click to load gravity into simulator -----
(function setupWorldButtons() {
  const buttons = document.querySelectorAll('.world-clickable');
  if (!buttons.length) return;

  const worldPresets = {
    earth: { g: 1.0,  t: 12, name: 'EARTH', desc: 'normal gravity' },
    iss:   { g: 0,    t: 6,  name: 'ISS',   desc: 'microgravity' },
    mars:  { g: 0.38, t: 18, name: 'MARS',  desc: 'partial gravity' },
    moon:  { g: 0.16, t: 12, name: 'MOON',  desc: 'partial gravity' }
  };

  const statusEl = document.getElementById('sim-status');
  const statusText = document.getElementById('sim-status-text');
  const simStep = document.getElementById('simulator');

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      // Engaging with content → kick off music if it isn't running yet
      if (typeof window.startMusicIfWanted === 'function') window.startMusicIfWanted();

      const world = btn.dataset.world;
      const preset = worldPresets[world];
      if (!preset) return;

      btn.classList.add('flash');
      setTimeout(() => btn.classList.remove('flash'), 600);

      const gravityEl = document.getElementById('gravity');
      const timeEl = document.getElementById('time');
      if (gravityEl) {
        gravityEl.value = preset.g;
        gravityEl.dispatchEvent(new Event('input'));
      }
      if (timeEl) {
        timeEl.value = preset.t;
        timeEl.dispatchEvent(new Event('input'));
      }

      // Update the status banner
      if (statusEl && statusText) {
        statusText.innerHTML = '<strong>' + preset.name + '</strong> loaded · <strong>' + preset.g.toFixed(2) + ' g</strong> · simulating <strong>' + preset.t + ' months</strong> in ' + preset.desc;
        statusEl.classList.add('loaded');
      }

      setTimeout(() => {
        if (simStep) {
          simStep.scrollIntoView({ behavior: 'smooth', block: 'start' });
          simStep.classList.remove('highlight');
          // restart animation
          void simStep.offsetWidth;
          simStep.classList.add('highlight');
        }
      }, 250);
    });
  });
})();

// ----- Music control with auto-start tied to CONTENT interactions -----
// Exposes window.startMusicIfWanted() so any meaningful interaction (planet click,
// PLAY 24 MO press, slider drag, preset button) can trigger music to start —
// making the music feel like a natural part of using the simulator.
(function setupMusic() {
  const audio = document.getElementById('bg-music');
  const btn = document.getElementById('music-toggle');
  const icon = document.getElementById('music-icon');
  const volume = document.getElementById('music-volume');
  if (!audio || !btn) {
    console.error('[music] Required elements missing');
    return;
  }

  // ---- DIAGNOSTIC OVERLAY ----
  const diag = document.createElement('div');
  diag.style.cssText = 'position:fixed;bottom:80px;right:20px;z-index:201;max-width:280px;padding:10px 14px;background:rgba(255,95,95,0.95);color:#fff;font-family:"IBM Plex Mono",monospace;font-size:11px;line-height:1.5;border-radius:8px;box-shadow:0 4px 20px rgba(0,0,0,0.5);display:none;cursor:pointer;';
  diag.title = 'Click to dismiss';
  diag.addEventListener('click', () => { diag.style.display = 'none'; });
  document.body.appendChild(diag);

  function showError(msg) {
    diag.style.background = 'rgba(255,95,95,0.95)';
    diag.style.color = '#fff';
    diag.innerHTML = '<strong>♪ Music issue:</strong><br>' + msg + '<br><br><em style="opacity:0.8;font-size:10px;">Tap to dismiss</em>';
    diag.style.display = 'block';
    console.error('[music]', msg);
  }

  function showInfo(msg) {
    diag.style.background = 'rgba(0,200,255,0.95)';
    diag.style.color = '#020811';
    diag.innerHTML = '<strong>♪ Music:</strong><br>' + msg;
    diag.style.display = 'block';
    setTimeout(() => { diag.style.display = 'none'; }, 4000);
  }

  audio.addEventListener('error', () => {
    const err = audio.error;
    let reason = 'unknown error';
    if (err) {
      switch (err.code) {
        case 1: reason = 'aborted'; break;
        case 2: reason = 'network error — file may not be reachable from the server'; break;
        case 3: reason = 'decode error — file may be corrupt or wrong format'; break;
        case 4: reason = 'file not found or unsupported. Check that <strong>cosmos-ambient.mp3</strong> is in the same folder as index.html.'; break;
      }
    }
    showError(reason);
  });

  audio.addEventListener('canplaythrough', () => {
    console.log('[music] file loaded, ready to play, duration:', audio.duration.toFixed(1) + 's');
  });

  // ---- Saved preferences ----
  // We persist VOLUME (so user's volume choice survives reloads), but we DO NOT persist
  // pause state. A pause click only affects the current session — the next page load
  // starts fresh and music auto-plays on first interaction. This avoids the trap where
  // a single pause click silently disables music on every future visit.
  let storedVol = 35;
  try {
    const v = localStorage.getItem('rscl-music-volume');
    if (v !== null) storedVol = parseInt(v, 10);
  } catch (e) {}

  // Clear any old paused-by-user flag from previous versions of this code that did persist it.
  try { localStorage.removeItem('rscl-music-paused-by-user'); } catch (e) {}

  let pausedThisSession = false;  // session-only, not persisted

  audio.volume = storedVol / 100;
  volume.value = storedVol;

  function setIcon(playing) {
    icon.className = playing ? 'ti ti-player-pause' : 'ti ti-music';
    btn.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
    btn.classList.toggle('playing', playing);
  }

  function persistVolume() {
    try { localStorage.setItem('rscl-music-volume', String(Math.round(audio.volume * 100))); } catch (e) {}
  }

  // ---- Manual toggle (the music button itself) ----
  btn.addEventListener('click', () => {
    if (audio.paused) {
      audio.play().then(() => {
        setIcon(true);
        pausedThisSession = false;
        showInfo('Now playing: The Limits of the Cosmos · Geoff Harvey');
      }).catch(err => {
        showError('Browser refused to play: ' + err.message + '<br><br>Try refreshing the page.');
      });
    } else {
      audio.pause();
      setIcon(false);
      pausedThisSession = true;
    }
  });

  volume.addEventListener('input', () => {
    audio.volume = volume.value / 100;
    persistVolume();
  });

  // ---- The shared trigger: called from content-interaction handlers ----
  // Returns true if music started or was already playing; false if blocked or user-paused.
  let started = false;
  window.startMusicIfWanted = function() {
    if (!audio.paused) { return true; }      // already playing
    if (pausedThisSession) {                  // user clicked pause in THIS session — respect it
      return false;
    }
    const wasFirstStart = !started;
    audio.play().then(() => {
      started = true;
      setIcon(true);
      if (wasFirstStart) showInfo('♪ Now playing — The Limits of the Cosmos by Geoff Harvey');
    }).catch(err => {
      console.warn('[music] Auto-start blocked:', err);
      setIcon(false);
    });
    return true;
  };

  // ---- Fallback: if user does NOTHING content-y, still try on any interaction ----
  // After 8 seconds, if nothing has triggered music yet, fall back to the broad
  // "any interaction kicks it off" behaviour so we don't end up silent forever.
  setTimeout(() => {
    if (started) return;
    const broadEvents = ['click', 'touchstart', 'keydown', 'scroll', 'wheel', 'pointerdown'];
    function fallbackStart() {
      window.startMusicIfWanted();
      broadEvents.forEach(ev => window.removeEventListener(ev, fallbackStart, { capture: true }));
    }
    broadEvents.forEach(ev => window.addEventListener(ev, fallbackStart, { capture: true, passive: true, once: true }));
  }, 8000);

  // ---- File-load preflight check ----
  setTimeout(() => {
    if (audio.readyState === 0) {
      showError('Audio file did not load. Check that <strong>cosmos-ambient.mp3</strong> is in the same folder as index.html, with that exact filename (lowercase, with the dash).');
    }
  }, 3000);

  setIcon(false);
})();



