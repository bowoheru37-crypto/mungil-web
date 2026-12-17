/**
 * Mungil Game Generator — ultra-lightweight Canvas2D runtime
 * Target: itel A70 class (Low tier default). No external deps.
 * Quality tiers: low (30fps, simple), medium, high.
 */
export function createGameGenerator(canvas, opts = {}) {
  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  let quality = opts.quality || 'low';
  let running = false;
  let raf = 0;
  let last = 0;
  let score = 0;
  let alive = true;
  let promptSeed = 0;
  let lastPrompt = '';

  const state = {
    player: { x: 0.18, y: 0.5, vy: 0, r: 0.035 },
    obstacles: [],
    stars: [],
    theme: { bg: '#0b0e14', accent: '#a7e36b', danger: '#ff6b6b', ground: '#1a2030' },
    gravity: 0.0018,
    jump: -0.028,
    speed: 0.0045,
    spawnEvery: 1400,
    lastSpawn: 0,
    groundY: 0.88,
  };

  function parsePrompt(text = '') {
    const t = (text || '').toLowerCase();
    promptSeed = [...t].reduce((a, c) => a + c.charCodeAt(0), 0) || 1;
    if (t.includes('space') || t.includes('luar angkasa')) {
      state.theme = { bg: '#05070c', accent: '#7ec8ff', danger: '#ff6b9d', ground: '#12182a' };
      state.gravity = 0.0012;
    } else if (t.includes('hutan') || t.includes('forest') || t.includes('jungle')) {
      state.theme = { bg: '#0c1410', accent: '#8fdf6b', danger: '#e8a04a', ground: '#1a2a1c' };
    } else if (t.includes('malam') || t.includes('night')) {
      state.theme = { bg: '#0a0a12', accent: '#c9b6ff', danger: '#ff8a80', ground: '#161622' };
    } else {
      state.theme = { bg: '#0b0e14', accent: '#a7e36b', danger: '#ff6b6b', ground: '#1a2030' };
    }
    if (t.includes('cepat') || t.includes('fast') || t.includes('speed')) state.speed = 0.0065;
    else if (t.includes('lambat') || t.includes('slow')) state.speed = 0.0032;
    else state.speed = quality === 'low' ? 0.004 : 0.005;
    state.spawnEvery = quality === 'low' ? 1600 : quality === 'medium' ? 1300 : 1100;
  }

  function resize() {
    const dpr = quality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.5);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function reset(prompt) {
    parsePrompt(prompt);
    score = 0;
    alive = true;
    state.player.y = 0.5;
    state.player.vy = 0;
    state.obstacles = [];
    state.stars = [];
    state.lastSpawn = 0;
    const starCount = quality === 'low' ? 12 : quality === 'medium' ? 22 : 36;
    for (let i = 0; i < starCount; i++) {
      state.stars.push({
        x: Math.random(),
        y: Math.random() * 0.7,
        s: 0.4 + Math.random() * 1.2,
        a: 0.3 + Math.random() * 0.5,
      });
    }
    resize();
  }

  function spawnObstacle(now) {
    const gap = 0.28 + (promptSeed % 7) * 0.01;
    const top = 0.12 + Math.random() * 0.35;
    state.obstacles.push({ x: 1.05, top, gap, w: 0.07, scored: false });
    state.lastSpawn = now;
  }

  function jump() {
    if (!alive) {
      reset(lastPrompt);
      return;
    }
    state.player.vy = state.jump;
  }

  function setPrompt(p) {
    lastPrompt = p || '';
    reset(lastPrompt);
  }

  function update(dt, now) {
    if (!alive) return;
    const p = state.player;
    p.vy += state.gravity * dt;
    p.y += p.vy * dt;
    if (p.y + p.r > state.groundY) {
      p.y = state.groundY - p.r;
      alive = false;
    }
    if (p.y - p.r < 0.02) {
      p.y = 0.02 + p.r;
      p.vy = 0;
    }
    if (now - state.lastSpawn > state.spawnEvery) spawnObstacle(now);
    const spd = state.speed * dt;
    for (const o of state.obstacles) {
      o.x -= spd;
      if (!o.scored && o.x + o.w < p.x) {
        o.scored = true;
        score += 1;
      }
      const px = p.x, py = p.y, r = p.r;
      if (px + r > o.x && px - r < o.x + o.w) {
        if (py - r < o.top || py + r > o.top + o.gap) alive = false;
      }
    }
    state.obstacles = state.obstacles.filter((o) => o.x > -0.15);
    for (const s of state.stars) {
      s.x -= spd * 0.25;
      if (s.x < -0.02) s.x = 1.02;
    }
  }

  function draw() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const t = state.theme;
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    for (const s of state.stars) {
      ctx.globalAlpha = s.a;
      ctx.fillRect(s.x * w, s.y * h, s.s, s.s);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = t.ground;
    ctx.fillRect(0, state.groundY * h, w, h);
    ctx.fillStyle = t.danger;
    for (const o of state.obstacles) {
      const x = o.x * w;
      const ww = o.w * w;
      ctx.fillRect(x, 0, ww, o.top * h);
      ctx.fillRect(x, (o.top + o.gap) * h, ww, h);
    }
    const p = state.player;
    ctx.fillStyle = t.accent;
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, p.r * Math.min(w, h), 0, Math.PI * 2);
    ctx.fill();
    if (!alive) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('Game Over — ketuk untuk ulang', w / 2, h / 2 - 8);
      ctx.font = '13px system-ui';
      ctx.fillText('Skor: ' + score, w / 2, h / 2 + 16);
    }
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(32, now - last || 16);
    last = now;
    update(dt, now);
    draw();
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
  }

  function setQuality(q) {
    quality = q === 'high' || q === 'medium' ? q : 'low';
    state.spawnEvery = quality === 'low' ? 1600 : quality === 'medium' ? 1300 : 1100;
    state.speed = quality === 'low' ? 0.004 : quality === 'medium' ? 0.005 : 0.006;
    resize();
  }

  const onPointer = (e) => {
    e.preventDefault();
    jump();
  };
  const onKeyDown = (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      jump();
    }
  };
  const onResize = () => resize();
  canvas.addEventListener('pointerdown', onPointer, { passive: false });
  window.addEventListener('keydown', onKeyDown);
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null;
  if (ro) ro.observe(canvas);
  else window.addEventListener('resize', onResize);

  reset('');
  return {
    setPrompt,
    setQuality,
    start,
    stop,
    getScore: () => score,
    isAlive: () => alive,
    destroy() {
      stop();
      canvas.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('keydown', onKeyDown);
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', onResize);
    },
  };
}
