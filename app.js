/**
 * Mungil Web — mobile-first shell
 * Target: Itel A70 / Android 5+ low-entry devices
 * Quality tiers: low (default) | medium | high
 * Zero framework, progressive enhancement
 */
import { createEventBus } from './shared-kernel/index.mjs';
import { createGameGenerator } from './game-gen.js';

const bus = createEventBus({ maxListenersPerEvent: 16 });
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const MODULES = [
  { id: 'game-gen', name: 'Game Generator', group: 'Engine', icon: '⬡', desc: 'Prompt → playable Canvas2D. Quality tier Low default untuk perangkat lemah.', live: true },
  { id: 'qengine', name: 'QEngine Runtime', group: 'Engine', icon: '◈', desc: 'Runtime & quality center (kontrak dengan host MungilEngine).', live: false },
  { id: 'sandbox', name: 'Island Sandbox', group: 'Play', icon: '▣', desc: 'Sandbox survival ringkas (akan dihubungkan ke kontrak playable).', live: false },
  { id: 'rpg', name: 'Action RPG Slice', group: 'Play', icon: '⚔', desc: 'Vertical slice 3 chapter (Desa Fajar → Menara Kala).', live: false },
  { id: 'assets', name: 'Asset Workshop', group: 'Studio', icon: '▦', desc: 'Sprite 16×16, tilemap, staging, budget 2 MB LRU.', live: false },
  { id: 'audio', name: 'Procedural Audio', group: 'Studio', icon: '♫', desc: 'BGM/SFX sintetis offline, ringan di low-RAM.', live: false },
  { id: 'agents', name: 'Qolbu / Agents', group: 'AI', icon: '◉', desc: 'Planner lokal Tier-0 + opsional provider HTTPS.', live: false },
  { id: 'workflows', name: 'Workflow', group: 'Automation', icon: '⌘', desc: 'Orkestrasi tugas & MCP tooling (bertahap).', live: false },
];

const VIEWS = {
  overview: 'Ringkasan',
  'all-tools': 'Semua modul',
  projects: 'Proyek',
  activity: 'Aktivitas',
  creative: 'Creative Studio',
  agents: 'AI Agents',
  workflows: 'Workflow',
  engine: 'QEngine & Mungil',
  'local-ai': 'Local AI',
  settings: 'Pengaturan',
  play: 'Game Generator',
};

let scoreRaf = 0;

const state = {
  view: 'overview',
  filter: 'all',
  query: '',
  selected: null,
  quality: localStorageGet('mungil-quality') || 'low',
  lite: false,
  gen: null,
};

function localStorageGet(k) {
  try { return localStorage.getItem(k); } catch { return null; }
}
function localStorageSet(k, v) {
  try { localStorage.setItem(k, v); } catch { /* private mode */ }
}

function detectLowPower() {
  const mem = navigator.deviceMemory;
  const cores = navigator.hardwareConcurrency;
  const save = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return save || (typeof mem === 'number' && mem <= 4) || (typeof cores === 'number' && cores <= 4);
}

function applyPerformanceMode(lite) {
  state.lite = lite;
  document.documentElement.dataset.performance = lite ? 'lite' : 'full';
  localStorageSet('mungil-lite', lite ? '1' : '0');
  bus.emit('preferences:performance', { mode: lite ? 'lite' : 'full' });
}

function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 2400);
}

function setView(view) {
  state.view = view in VIEWS ? view : 'overview';
  state.selected = null;
  if (state.gen && state.view !== 'play' && state.view !== 'engine') {
    try { state.gen.stop(); } catch { /* */ }
  }
  $$('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === state.view));
  const crumb = $('#crumb');
  if (crumb) crumb.textContent = VIEWS[state.view] || state.view;
  $('#sidebar')?.classList.remove('open');
  $('#mobileMenu')?.setAttribute('aria-expanded', 'false');
  render();
}

function filteredModules() {
  const q = state.query.trim().toLowerCase();
  return MODULES.filter((m) => {
    if (state.filter !== 'all' && m.group.toLowerCase() !== state.filter) return false;
    if (!q) return true;
    return (m.name + m.desc + m.group).toLowerCase().includes(q);
  });
}

function card(m) {
  return `<article class="module-card" data-module="${m.id}" tabindex="0" role="button">
    <div class="module-icon">${m.icon}</div>
    <h3>${m.name}</h3>
    <p>${m.desc}</p>
    <div class="module-meta"><span>${m.group}</span><span>${m.live ? '● Live' : '○ Bertahap'}</span></div>
  </article>`;
}

function hero(title, lead, body) {
  return `<div class="hero"><div><h2>${title}</h2><p>${lead}</p><p style="margin-top:8px;font-size:12px;color:var(--muted)">${body || ''}</p></div>
    <button type="button" class="primary-btn" data-action="play">▶ Coba Game Generator</button></div>`;
}

function overviewPage() {
  const live = MODULES.filter((m) => m.live).length;
  return `${hero('Mungil Web', 'Studio & generator mobile-first untuk perangkat low-entry (Itel A70).', 'Quality tier Low aktif secara default. Payload shell sangat kecil, tanpa framework berat.')}
  <div class="stats">
    <div class="stat"><div class="stat-label">Modul katalog</div><div class="stat-value">${MODULES.length}</div></div>
    <div class="stat"><div class="stat-label">Live sekarang</div><div class="stat-value">${live}</div></div>
    <div class="stat"><div class="stat-label">Quality</div><div class="stat-value" style="font-size:16px;text-transform:uppercase">${state.quality}</div></div>
    <div class="stat"><div class="stat-label">Mode</div><div class="stat-value" style="font-size:16px">${state.lite ? 'LITE' : 'FULL'}</div></div>
  </div>
  <div class="page-title"><h1>Modul unggulan</h1><p>Fokus Engine & generator yang sudah bisa dijalankan di browser lemah.</p></div>
  <div class="module-grid">${MODULES.filter((m) => m.live || m.group === 'Engine').map(card).join('')}</div>`;
}

function toolsPage() {
  const groups = ['all', ...new Set(MODULES.map((m) => m.group.toLowerCase()))];
  const chips = groups.map((g) => `<button type="button" class="filter-chip${state.filter === g ? ' active' : ''}" data-filter="${g}">${g === 'all' ? 'Semua' : g}</button>`).join('');
  const list = filteredModules();
  return `<div class="page-title"><h1>Semua modul</h1><p>${list.length} hasil${state.query ? ` untuk “${state.query}”` : ''}.</p></div>
    <div class="filters">${chips}</div>
    <div class="module-grid">${list.map(card).join('') || '<p class="panel">Tidak ada modul yang cocok.</p>'}</div>`;
}

function playPage() {
  return `<div class="page-title"><h1>Game Generator</h1><p>Prompt → Canvas2D playable. Default quality <b>${state.quality}</b>. Ketuk / spasi untuk loncat.</p></div>
  <div class="game-gen">
    <textarea class="game-prompt" id="gamePrompt" placeholder="Contoh: game space cepat · hutan malam · platformer lambat" rows="2"></textarea>
    <div class="game-controls">
      <button type="button" class="primary-btn" id="btnGenerate">Generate & Play</button>
      <button type="button" class="secondary-btn" id="btnRestart">Restart</button>
      <span style="flex:1"></span>
      ${['low', 'medium', 'high'].map((q) => `<button type="button" class="quality-chip${state.quality === q ? ' active' : ''}" data-quality="${q}">${q}</button>`).join('')}
    </div>
    <div class="game-canvas-wrap">
      <canvas id="gameCanvas" width="640" height="400" aria-label="Game canvas"></canvas>
      <div class="game-hud"><span id="hudScore">Skor: 0</span><span id="hudTier">${state.quality.toUpperCase()}</span></div>
    </div>
    <p style="font-size:12px;color:var(--muted);margin:0">Tanpa dependency eksternal. Cocok untuk RAM rendah. Mode LITE mematikan animasi UI.</p>
  </div>`;
}

function settingsPage() {
  const liteOn = state.lite;
  return `<div class="page-title"><h1>Pengaturan</h1><p>Preferensi perangkat & kualitas.</p></div>
  <section class="panel">
    <div class="settings-row"><div><b>Tema</b><small>Gelap / terang</small></div><button type="button" class="secondary-btn" id="settingsTheme">Ganti tema</button></div>
    <div class="settings-row"><div><b>Mode perangkat ringan (LITE)</b><small>Matikan animasi & efek untuk hemat CPU/GPU</small></div>
      <button type="button" class="toggle${liteOn ? ' on' : ''}" id="liteToggle" role="switch" aria-checked="${liteOn}"></button></div>
    <div class="settings-row"><div><b>Quality tier default</b><small>Low disarankan untuk Itel A70</small></div>
      <div style="display:flex;gap:6px">${['low', 'medium', 'high'].map((q) => `<button type="button" class="quality-chip${state.quality === q ? ' active' : ''}" data-quality="${q}">${q}</button>`).join('')}</div></div>
    <div class="settings-row"><div><b>Device hint</b><small>deviceMemory / cores (jika tersedia)</small></div>
      <span style="font-size:12px;color:var(--muted)">${navigator.deviceMemory ?? '?'} GB · ${navigator.hardwareConcurrency ?? '?'} cores</span></div>
  </section>`;
}

function simplePage(view) {
  const titles = {
    projects: ['Proyek', 'Library proyek lokal (IndexedDB) — integrasi bertahap.'],
    activity: ['Aktivitas', 'Log sesi & diagnostics ringan.'],
    creative: ['Creative Studio', 'Panel kreatif terhubung ke katalog MungilEngine (bertahap).'],
    agents: ['AI Agents', 'Qolbu Tier-0 lokal + gateway opsional.'],
    workflows: ['Workflow', 'Orkestrasi & MCP — kontrak bertahap.'],
    engine: ['QEngine & Mungil', 'Runtime engine + generator. Mulai dari Game Generator live di bawah.'],
    'local-ai': ['Local AI', 'Inferensi lokal / desktop runtime (di luar shell web murni).'],
  };
  const t = titles[view] || [VIEWS[view] || view, 'Modul dalam roadmap.'];
  let extra = '';
  if (view === 'engine') {
    extra = `<div style="margin-top:16px">${playPage()}</div>`;
  }
  return `<div class="page-title"><h1>${t[0]}</h1><p>${t[1]}</p></div>
    <div class="panel"><p>Status: terhubung ke visi Mungil Web. Fitur penuh menyusul tanpa membebani perangkat lemah.</p>
    <div class="detail-actions" style="margin-top:12px">
      <button type="button" class="primary-btn" data-action="play">Buka Game Generator</button>
      <button type="button" class="secondary-btn" data-action="all-tools">Lihat semua modul</button>
    </div></div>${extra}`;
}

function render() {
  const content = $('#content');
  if (!content) return;
  destroyGen();
  if (state.view === 'overview') content.innerHTML = overviewPage();
  else if (state.view === 'all-tools') content.innerHTML = toolsPage();
  else if (state.view === 'settings') content.innerHTML = settingsPage();
  else if (state.view === 'play') content.innerHTML = playPage();
  else content.innerHTML = simplePage(state.view);
  bindContent();
  if (state.view === 'play' || (state.view === 'engine' && $('#gameCanvas'))) {
    initGen();
  }
}

function destroyGen() {
  if (scoreRaf) cancelAnimationFrame(scoreRaf);
  scoreRaf = 0;
  if (state.gen) {
    try { state.gen.destroy(); } catch { /* */ }
    state.gen = null;
  }
}

function initGen() {
  const canvas = $('#gameCanvas');
  if (!canvas) return;
  destroyGen();
  state.gen = createGameGenerator(canvas, { quality: state.quality });
  const prompt = $('#gamePrompt');
  const saved = localStorageGet('mungil-last-prompt') || '';
  if (prompt) prompt.value = saved;
  state.gen.setPrompt(saved || 'game space');
  state.gen.setQuality(state.quality);
  state.gen.start();
  const generator = state.gen;
  const scoreEl = $('#hudScore');
  const tick = () => {
    if (state.gen !== generator || !scoreEl?.isConnected) return;
    scoreEl.textContent = `Skor: ${generator.getScore()}`;
    scoreRaf = requestAnimationFrame(tick);
  };
  scoreRaf = requestAnimationFrame(tick);
}

function bindContent() {
  const content = $('#content');
  if (!content) return;

  content.querySelectorAll('[data-module]').forEach((el) => {
    const open = () => {
      const id = el.dataset.module;
      if (id === 'game-gen') setView('play');
      else if (id === 'qengine') setView('engine');
      else {
        state.selected = id;
        toast(`${el.querySelector('h3')?.textContent || id} — modul bertahap`);
      }
    };
    el.addEventListener('click', open);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  });

  content.querySelectorAll('[data-action]').forEach((el) => {
    el.addEventListener('click', () => {
      const a = el.dataset.action;
      if (a === 'play') setView('play');
      else if (a === 'all-tools') setView('all-tools');
    });
  });

  content.querySelectorAll('[data-filter]').forEach((el) => {
    el.addEventListener('click', () => {
      state.filter = el.dataset.filter;
      render();
    });
  });

  content.querySelectorAll('[data-quality]').forEach((el) => {
    el.addEventListener('click', () => {
      state.quality = el.dataset.quality;
      localStorageSet('mungil-quality', state.quality);
      if (state.gen) state.gen.setQuality(state.quality);
      const hud = $('#hudTier');
      if (hud) hud.textContent = state.quality.toUpperCase();
      $$('.quality-chip').forEach((c) => c.classList.toggle('active', c.dataset.quality === state.quality));
      toast(`Quality: ${state.quality}`);
    });
  });

  $('#settingsTheme')?.addEventListener('click', toggleTheme);
  $('#liteToggle')?.addEventListener('click', () => {
    applyPerformanceMode(!state.lite);
    render();
    toast(state.lite ? 'Mode LITE aktif' : 'Mode visual penuh');
  });

  $('#btnGenerate')?.addEventListener('click', () => {
    const p = $('#gamePrompt')?.value || '';
    localStorageSet('mungil-last-prompt', p);
    if (state.gen) {
      state.gen.setPrompt(p);
      state.gen.setQuality(state.quality);
      toast('Generated');
    } else initGen();
  });
  $('#btnRestart')?.addEventListener('click', () => {
    const p = $('#gamePrompt')?.value || '';
    if (state.gen) state.gen.setPrompt(p);
  });
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = next;
  localStorageSet('mungil-theme', next);
  toast(`Tema ${next === 'light' ? 'terang' : 'gelap'}`);
}

$$('[data-view]').forEach((el) => el.addEventListener('click', (e) => {
  e.preventDefault();
  setView(el.dataset.view);
}));
$('#globalSearch')?.addEventListener('input', (e) => {
  state.query = e.target.value;
  if (state.view !== 'all-tools') {
    state.view = 'all-tools';
    $$('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === 'all-tools'));
    const crumb = $('#crumb');
    if (crumb) crumb.textContent = VIEWS['all-tools'];
  }
  render();
});
$('#themeToggle')?.addEventListener('click', toggleTheme);
$('#mobileMenu')?.addEventListener('click', () => {
  const open = $('#sidebar')?.classList.toggle('open');
  $('#mobileMenu')?.setAttribute('aria-expanded', String(!!open));
});
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    $('#globalSearch')?.focus();
  }
  if (e.key === 'Escape') {
    $('#sidebar')?.classList.remove('open');
    $('#mobileMenu')?.setAttribute('aria-expanded', 'false');
    $('#globalSearch')?.blur();
  }
});

const savedTheme = localStorageGet('mungil-theme');
if (savedTheme) document.documentElement.dataset.theme = savedTheme;
const savedLite = localStorageGet('mungil-lite');
if (savedLite === '1') applyPerformanceMode(true);
else if (savedLite === '0') applyPerformanceMode(false);
else applyPerformanceMode(detectLowPower());

render();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
