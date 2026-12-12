import { BIO, CATEGORIES, HALLWAY, PARTS, PROJECTS, BUILDS, CERTIFICATES, PATENTS } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = !!(navigator.connection && navigator.connection.saveData);
const isPhone = () => innerWidth < 900;
const catLabel = (id) => (CATEGORIES.find((c) => c.id === id) || {}).label || id;

/* The 3D world runs wherever WebGL does; the SVG drawings stay as the fallback */
const WORLD = (() => {
  if (new URLSearchParams(location.search).has('flat')) return false;
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
})();
document.documentElement.classList.add(WORLD ? 'has-world' : 'no-world');
let world = null;
const themeColors = () => {
  const cs = getComputedStyle(document.documentElement);
  return [cs.getPropertyValue('--paper').trim(), cs.getPropertyValue('--ink').trim(), document.documentElement.dataset.theme === 'dark'];
};

/* ═══ Theme ═══════════════════════════════════════════════ */
function initTheme() {
  const btn = $('#theme-toggle');
  const label = $('.theme-label', btn);
  const meta = $('meta[name="theme-color"]');
  const apply = (t) => {
    document.documentElement.dataset.theme = t;
    label.textContent = t === 'dark' ? 'Cyanotype' : 'Whiteprint';
    btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    btn.setAttribute('aria-pressed', String(t === 'dark'));
    meta.content = t === 'dark' ? '#1a3770' : '#f3f6fb';
    if (world) world.setTheme(...themeColors());
  };
  apply(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  btn.addEventListener('click', () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    apply(t);
    try { localStorage.setItem('amt-theme', t); } catch (e) { /* private mode */ }
    if (!WORLD) robot.react();
  });
}

/* ═══ Draw-on: drafting order, one layer after another ════ */
const FADE = (el, g) => el.tagName === 'text' || g.classList.contains('cl') || /hatch-fill|ink-fill|hit|arrow|dot/.test(el.getAttribute('class') || '');

function prepareDraw(svg) {
  if (reduceMotion) return null;
  const items = [];
  $$('[data-l]', svg).forEach((g) => {
    const layer = +g.dataset.l;
    $$('path,line,rect,circle,polyline,polygon,text', g).forEach((el, i) => {
      const delay = layer * 0.3 + Math.min(i, 26) * 0.03;
      if (FADE(el, g)) {
        el.style.opacity = 0;
        items.push({ el, delay, fade: true });
        return;
      }
      let len = 0;
      try { len = el.getTotalLength(); } catch (e) { len = 0; }
      if (!len) { el.style.opacity = 0; items.push({ el, delay, fade: true }); return; }
      const dur = clamp(len / 420, 0.22, 0.85);
      el.style.strokeDasharray = `${len} ${len}`;
      el.style.strokeDashoffset = len;
      if (el.classList.contains('solid')) el.style.fillOpacity = 0;
      items.push({ el, delay, dur });
    });
  });
  return items;
}

function inkDraw(svg, items) {
  if (!items) return;
  svg.classList.add('inking');
  let end = 0;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    items.forEach(({ el, delay, dur, fade }) => {
      if (fade) {
        el.style.transition = `opacity .5s ease-out ${delay}s`;
        el.style.opacity = '';
        end = Math.max(end, delay + 0.5);
      } else {
        el.style.transition = `stroke-dashoffset ${dur}s cubic-bezier(.45,.05,.3,1) ${delay}s, fill-opacity .35s ease-out ${delay + dur * 0.75}s`;
        el.style.strokeDashoffset = 0;
        el.style.fillOpacity = '';
        end = Math.max(end, delay + dur + 0.35);
      }
    });
    setTimeout(() => {
      svg.classList.remove('inking');
      items.forEach(({ el }) => { el.style.transition = ''; el.style.strokeDasharray = ''; el.style.strokeDashoffset = ''; });
    }, end * 1000 + 100);
  }));
}

/* Line weights: screen width = sheet width × zoom^0.65 */
function scaleStrokes(svg, vbWidth) {
  const k = svg.getBoundingClientRect().width / vbWidth || 1;
  svg.style.setProperty('--ks', Math.pow(k, -0.35).toFixed(3));
}

/* ═══ FIG 1 · the lab robot ═══════════════════════════════ */
function gearPath(cx, cy, r, teeth, depth) {
  const pts = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    [[-0.32, r - depth], [-0.18, r], [0.18, r], [0.32, r - depth]].forEach(([o, rr]) => {
      pts.push(`${(cx + Math.cos(a + o * step * 1.4) * rr).toFixed(1)} ${(cy + Math.sin(a + o * step * 1.4) * rr).toFixed(1)}`);
    });
  }
  return `M${pts.join(' L')} Z M${cx + 6} ${cy} A6 6 0 1 0 ${cx - 6} ${cy} A6 6 0 1 0 ${cx + 6} ${cy}`;
}

const robot = {
  head: null, pupils: null, fore: null, upper: null, antenna: null, gear: null,
  visible: true, gearAngle: 0, waveTimer: 0,
  init() {
    const svg = $('#lab-svg');
    this.svg = svg;
    this.head = $('#robot-head');
    this.pupils = $('#pupils');
    this.fore = $('#arm-fore');
    this.upper = $('#arm-upper');
    this.antenna = $('#antenna');
    // generated linework: ground hatching and the shelf gear
    let d = '';
    for (let x = 40; x <= 744; x += 12) d += `M${x} 500 l-10 12 `;
    $('#ground-hatch').setAttribute('d', d);
    const g = $('#shelf-gear');
    g.innerHTML = `<path class="solid" d="${gearPath(182, 106, 22, 10, 5)}" /><path d="M150 132 V118 M214 132 V118" />`;
    this.gear = g.querySelector('path');
    this.gear.style.transformOrigin = '182px 106px';
    this.gear.style.transition = 'transform .28s cubic-bezier(.3,1.6,.5,1)';

    scaleStrokes(svg, 760);
    const items = prepareDraw(svg);
    inkDraw(svg, items);

    // balloons open the matching project filter
    $$('.balloon', svg).forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      projects.setFilter(a.dataset.cat);
      $('#projects').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    }));

    if (reduceMotion) return;
    const look = (e) => {
      if (!this.visible) return;
      const r = svg.getBoundingClientRect();
      const hx = r.left + (430 / 760) * r.width;
      const hy = r.top + (195 / 570) * r.height;
      const dx = clamp((e.clientX - hx) / (r.width * 0.6), -1, 1);
      const dy = clamp((e.clientY - hy) / (r.height * 0.6), -1, 1);
      this.pupils.style.transform = `translate(${(dx * 5).toFixed(2)}px, ${(dy * 4).toFixed(2)}px)`;
      this.head.style.transform = `rotate(${(dx * 5).toFixed(2)}deg)`;
    };
    addEventListener('pointermove', look, { passive: true });
    addEventListener('pointerdown', look, { passive: true });

    new IntersectionObserver(([en]) => { this.visible = en.isIntersecting; }, { threshold: 0.05 }).observe(svg);
    // mechanisms step on the grid: the gear advances one tooth at a time, the antenna blinks
    setInterval(() => {
      if (!this.visible || document.hidden) return;
      this.gearAngle += 36;
      this.gear.style.transform = `rotate(${this.gearAngle}deg)`;
      this.antenna.classList.toggle('ink-fill');
    }, 900);
    setTimeout(() => this.wave(), 2600);
    setInterval(() => this.visible && !document.hidden && this.wave(), 6500);
  },
  wave() {
    const set = (a) => { this.fore.style.transform = `translate(70px, 0px) rotate(${a}deg)`; };
    [[0, -76], [380, -112], [760, -80], [1140, -112]].forEach(([t, a]) => setTimeout(() => set(a), t));
  },
  react() {
    if (reduceMotion || !this.head) return;
    this.head.style.transform = 'rotate(-9deg)';
    this.upper.style.transform = 'rotate(-6deg)';
    setTimeout(() => { this.head.style.transform = 'rotate(0deg)'; this.upper.style.transform = 'rotate(28deg)'; }, 420);
    this.wave();
  },
};

function renderBio() {
  $('#bio-lede').textContent = BIO.lede;
  $('#bio-text').innerHTML = BIO.paragraphs.map((t) => `<p>${esc(t)}</p>`).join('');
  $('#bio-notes').innerHTML = BIO.notes.map((t) => `<li>${esc(t)}</li>`).join('');
}

function renderParts() {
  $('#parts-body').innerHTML = PARTS.map((p, i) => `<tr><td>${i + 1}</td><td class="item">${esc(p.item)}</td><td>${esc(p.desc)}</td></tr>`).join('');
}

/* ═══ Navigation: rail, title block, index ═══════════════ */
const nav = {
  sections: [], current: -1, token: 0,
  init() {
    this.sections = $$('main > .sheet');
    const items = this.sections.map((s) => ({ id: s.id, fig: s.dataset.fig, name: s.dataset.name }));
    $('#rail-list').innerHTML = items.map((it) => `<li><a href="#${it.id}"><span class="r-name">${esc(it.name)}</span><span class="r-tick">${it.fig}</span></a></li>`).join('');
    $('#index-list').innerHTML = items.map((it) => `<li><a href="#${it.id}"><span class="i-fig">Fig. ${it.fig}</span><span class="i-name">${esc(it.name)}</span></a></li>`).join('');
    this.rail = $$('#rail-list li');
    this.index = $$('#index-list li');

    const sheet = $('#index-sheet');
    const opener = $('#index-open');
    const open = () => { sheet.hidden = false; opener.setAttribute('aria-expanded', 'true'); $('a', sheet).focus(); };
    const close = () => { sheet.hidden = true; opener.setAttribute('aria-expanded', 'false'); opener.focus({ preventScroll: true }); };
    opener.addEventListener('click', open);
    $$('[data-close]', sheet).forEach((b) => b.addEventListener('click', close));
    $$('a', sheet).forEach((a) => a.addEventListener('click', () => { sheet.hidden = true; opener.setAttribute('aria-expanded', 'false'); }));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) close(); });
  },
  update() {
    const line = innerHeight * 0.42;
    let idx = 0;
    this.sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) idx = i; });
    const doc = document.documentElement;
    const p = clamp(scrollY / (doc.scrollHeight - innerHeight || 1), 0, 1);
    $('#rail-fill').style.height = `${(p * 100).toFixed(1)}%`;
    if (idx === this.current) return;
    this.current = idx;
    const s = this.sections[idx];
    this.rail.forEach((li, i) => li.classList.toggle('on', i === idx));
    this.index.forEach((li, i) => li.classList.toggle('on', i === idx));
    $$('a', $('#rail-list')).forEach((a, i) => (i === idx ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    $('#tb-fig').textContent = s.dataset.fig;
    $('#tb-sheet').textContent = `${s.dataset.fig} / ${this.sections.length}`;
    this.rewrite($('#tb-name'), s.dataset.name);
  },
  // Fig-number rewrite: strike the old name, letter the new one on
  rewrite(el, text) {
    if (el.textContent === text) return;
    const t = ++this.token;
    el.classList.remove('write');
    if (reduceMotion) { el.textContent = text; return; }
    el.classList.add('strike');
    setTimeout(() => {
      if (t !== this.token) return;
      el.classList.remove('strike');
      el.textContent = text;
      void el.offsetWidth;
      el.classList.add('write');
    }, 240);
  },
};

/* ═══ FIG 2 · the hallway ═════════════════════════════════ */
const H = 320, FLOOR = 262, CEIL = 22, SP = 420, PAD = 560;
const ICONS = {
  cap: (x, y) => `<path class="d solid" d="M${x - 34} ${y - 6} L${x} ${y - 22} L${x + 34} ${y - 6} L${x} ${y + 10} Z" /><path class="d" d="M${x - 20} ${y + 1} V${y + 18} Q${x} ${y + 30} ${x + 20} ${y + 18} V${y + 1} M${x + 30} ${y - 4} V${y + 16}" /><circle class="ink-fill" cx="${x + 30}" cy="${y + 18}" r="3" />`,
  gear: (x, y) => `<path class="d solid" d="${gearPath(x, y, 24, 9, 6)}" /><path class="t" d="M${x - 40} ${y + 32} H${x + 40}" />`,
  arm: (x, y) => `<path class="d" d="M${x - 30} ${y + 30} H${x + 10} M${x - 22} ${y + 30} V${y + 20} L${x - 8} ${y - 8} L${x + 18} ${y - 18} M${x + 18} ${y - 18} l10 -6 M${x + 18} ${y - 18} l12 4" /><circle class="d solid" cx="${x - 8}" cy="${y - 8}" r="5" /><circle class="d solid" cx="${x - 22}" cy="${y + 20}" r="5" />`,
  board: (x, y) => `<rect class="d solid" x="${x - 34}" y="${y - 24}" width="68" height="44" /><path class="t" d="M${x - 26} ${y} q8.5 -16 17 0 t17 0 t17 0 M${x - 20} ${y + 20} l-6 14 M${x + 20} ${y + 20} l6 14" />`,
  sock: (x, y) => `<path class="d solid" d="M${x - 9} ${y - 30} H${x + 7} V${y + 4} C${x + 7} ${y + 10} ${x + 12} ${y + 12} ${x + 22} ${y + 13} C${x + 30} ${y + 14} ${x + 30} ${y + 28} ${x + 20} ${y + 28} H${x - 2} C${x - 12} ${y + 28} ${x - 9} ${y + 16} ${x - 9} ${y + 6} Z" /><path class="d" d="M${x - 9} ${y - 24} H${x + 7} M${x - 9} ${y - 16} H${x + 7} M${x - 9} ${y - 8} H${x + 7}" /><rect class="d" x="${x - 4}" y="${y - 6}" width="8" height="9" rx="2.5" /><path class="d" d="M${x - 6} ${y + 4} q3 3 0 6 t0 6 t2 6 M${x - 1} ${y + 6} q3 3 0 6 t1 6 t4 5 M${x + 5} ${y + 8} q3 3 1 6 t4 5 t5 4" />`,
  rocket: (x, y) => `<path class="d solid" d="M${x} ${y - 30} C${x + 14} ${y - 16} ${x + 12} ${y + 6} ${x + 8} ${y + 16} H${x - 8} C${x - 12} ${y + 6} ${x - 14} ${y - 16} ${x} ${y - 30} Z" /><circle class="d" cx="${x}" cy="${y - 8}" r="5" /><path class="d" d="M${x - 8} ${y + 4} L${x - 18} ${y + 20} L${x - 8} ${y + 16} M${x + 8} ${y + 4} L${x + 18} ${y + 20} L${x + 8} ${y + 16} M${x - 4} ${y + 20} l-2 10 M${x + 4} ${y + 20} l2 10 M${x} ${y + 20} v14" />`,
};

// The bracketed, scrollable detail inside a door's note: coursework or research work
function groupsHTML(e) {
  if (!e.groups) return '';
  const item = (it) => {
    if (typeof it === 'object' && it.project) {
      const p = PROJECTS.find((x) => x.id === it.project);
      return p ? `<li class="hn-proj-li"><button type="button" class="hn-proj" data-project="${esc(p.id)}">Open project: ${esc(p.title)} ↗</button></li>` : '';
    }
    return `<li>${esc(it)}</li>`;
  };
  return `<p class="hn-more-label">${esc(e.moreLabel || 'More')}<span>scroll</span></p><div class="hn-scroll" tabindex="0" aria-label="${esc(e.moreLabel || 'More')}">${e.groups.map((g) => `<div class="hn-group"><p class="hn-g">${esc(g.label)}</p><ul>${g.items.map(item).join('')}</ul></div>`).join('')}</div>`;
}

const hall = {
  doors: [], cur: -1, built: false,
  init() {
    const n = HALLWAY.length;
    const sec = $('#hallway');
    sec.style.setProperty('--doors', n);
    // screen-reader / reduced-motion list
    $('#hall-list').innerHTML = HALLWAY.map((e) => `<li><p>${esc(e.kind)} · ${esc(e.when)}</p><h3>${esc(e.title)}</h3><p>${esc(e.org)} · ${esc(e.where)}${e.sub ? ` · ${esc(e.sub)}` : ''}</p>${e.bullets.map((b) => `<p>${esc(b)}</p>`).join('')}${e.groups ? e.groups.map((g) => `<p><strong>${esc(g.label)}:</strong> ${g.items.filter((x) => typeof x === 'string').map(esc).join(' · ')}</p>`).join('') : ''}${e.link ? `<p><a href="${esc(e.link.href)}" target="_blank" rel="noopener">${esc(e.link.label)} ↗</a></p>` : ''}</li>`).join('');
    // project links inside the note open that project's sheet
    $('#hall-note').addEventListener('click', (ev) => {
      const b = ev.target.closest('.hn-proj');
      if (!b) return;
      const i = PROJECTS.findIndex((p) => p.id === b.dataset.project);
      if (i >= 0) openProject(PROJECTS[i], i, b);
    });
    if (reduceMotion && !WORLD) return;
    this.p = 0;
    if (WORLD) { this.buildSteps(); return; }

    const W = PAD * 2 + (n - 1) * SP;
    this.W = W;
    let s = `<svg class="hall-draw" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMinYMax meet">`;
    // ceiling, cornice, floor, skirting
    s += `<path class="o" d="M0 ${CEIL} H${W} M0 ${FLOOR} H${W}" /><path class="t" d="M0 ${CEIL + 8} H${W} M0 ${FLOOR - 10} H${W}" />`;
    let hatch = '';
    for (let x = 4; x < W; x += 13) hatch += `M${x} ${FLOOR} l-9 11 `;
    s += `<path class="h" d="${hatch}" />`;
    // wall seams and lamps
    for (let x = 90; x < W; x += 210) {
      s += `<path class="t" d="M${x} ${CEIL + 8} V${CEIL + 22} M${x - 16} ${CEIL + 22} H${x + 16} L${x + 10} ${CEIL + 32} H${x - 10} Z" />`;
      s += `<path class="t lamp-ray" stroke-dasharray="3 6" d="M${x - 8} ${CEIL + 38} L${x - 30} ${CEIL + 90} M${x} ${CEIL + 40} V${CEIL + 96} M${x + 8} ${CEIL + 38} L${x + 30} ${CEIL + 90}" />`;
    }
    for (let x = 195; x < W; x += 210) s += `<path class="h" d="M${x} ${CEIL + 8} V${FLOOR - 10}" />`;
    // timeline dimension along the floor
    const x0 = PAD, x1 = PAD + (n - 1) * SP;
    s += `<path class="t" d="M${x0} ${FLOOR + 22} H${x1}" /><path class="cl" d="M${x0 - 60} ${FLOOR + 22} H${x0} M${x1} ${FLOOR + 22} H${x1 + 60}" />`;
    HALLWAY.forEach((e, i) => {
      const x = PAD + i * SP;
      const hinge = i % 2 ? 'hinge-l' : 'hinge-r';
      const top = FLOOR - 196;
      s += `<path class="t" d="M${x} ${FLOOR + 15} V${FLOOR + 29}" /><text x="${x}" y="${FLOOR + 46}" text-anchor="middle">${esc(e.year)} · ${esc(e.tag)}</text>`;
      s += `<g class="door ${hinge}" data-i="${i}">`;
      // plaque
      s += `<rect class="d solid" x="${x - 40}" y="${top - 34}" width="80" height="24" rx="3" /><text x="${x}" y="${top - 18}" text-anchor="middle">${String(i + 1).padStart(2, '0')} · ${e.kind === 'Education' ? 'EDU' : 'EXP'}</text>`;
      // frame and jamb
      s += `<rect class="o solid" x="${x - 64}" y="${top}" width="128" height="${FLOOR - top}" />`;
      s += `<rect class="d" x="${x - 54}" y="${top + 10}" width="108" height="${FLOOR - top - 10}" />`;
      // the room behind: one-point perspective and its symbol
      s += `<g class="room"><rect class="t" x="${x - 30}" y="${top + 44}" width="60" height="${FLOOR - top - 84}" /><path class="t" d="M${x - 54} ${top + 10} L${x - 30} ${top + 44} M${x + 54} ${top + 10} L${x + 30} ${top + 44} M${x - 54} ${FLOOR} L${x - 30} ${FLOOR - 40} M${x + 54} ${FLOOR} L${x + 30} ${FLOOR - 40}" />${ICONS[e.icon](x, FLOOR - 108)}</g>`;
      // the leaf (swings open)
      const ox = i % 2 ? x - 54 : x + 54;
      s += `<g class="leaf" style="transform-origin:${ox}px ${FLOOR - 90}px"><rect class="d solid" x="${x - 54}" y="${top + 10}" width="108" height="${FLOOR - top - 10}" /><rect class="t" x="${x - 40}" y="${top + 24}" width="80" height="62" /><rect class="t" x="${x - 40}" y="${top + 98}" width="80" height="70" /><circle class="d solid" cx="${i % 2 ? x + 40 : x - 40}" cy="${FLOOR - 92}" r="5" /></g>`;
      s += `</g>`;
    });
    s += `</svg>`;
    $('#hall-track').innerHTML = s;
    this.svg = $('#hall-track svg');
    this.doors = $$('.door', this.svg);

    // the robot in side elevation, facing along the hallway
    $('#hall-bot').innerHTML = `<g class="hall-draw">
      <path class="cl" d="M60 52 V${FLOOR + 6}" />
      <line class="d" x1="60" y1="92" x2="60" y2="72" /><circle class="d solid bot-ant" cx="60" cy="67" r="5" />
      <rect class="o solid" x="34" y="92" width="62" height="50" rx="9" />
      <rect class="d solid" x="80" y="104" width="20" height="18" rx="8" /><circle class="ink-fill" cx="92" cy="113" r="3.4" />
      <rect class="o solid" x="48" y="142" width="30" height="72" rx="3" />
      <path class="d" d="M54 170 H72 M54 178 H72 M54 186 H72" />
      <path class="o" d="M70 158 L96 174 L110 160" /><circle class="d solid" cx="70" cy="158" r="6" /><circle class="d solid" cx="96" cy="174" r="5" /><path class="d" d="M110 160 l8 -6 M110 160 l10 2" />
      <rect class="o solid" x="18" y="212" width="86" height="30" rx="5" />
      <path class="h" d="M26 236 l12 -18 M40 236 l12 -18 M54 236 l12 -18 M68 236 l12 -18 M82 236 l12 -18" />
      <g class="wheel" data-cx="38"><circle class="o solid" cx="38" cy="${FLOOR - 16}" r="16" /><path class="d wheel-spokes" d="M38 ${FLOOR - 30} V${FLOOR - 2} M24 ${FLOOR - 16} H52" /></g>
      <g class="wheel" data-cx="86"><circle class="o solid" cx="86" cy="${FLOOR - 16}" r="16" /><path class="d wheel-spokes" d="M86 ${FLOOR - 30} V${FLOOR - 2} M72 ${FLOOR - 16} H100" /></g>
    </g>`;
    this.bot = $('#hall-bot');
    this.spokes = $$('.wheel-spokes', this.bot);

    this.buildSteps();
  },
  buildSteps() {
    $('#hall-steps').innerHTML = HALLWAY.map((e, i) => `<button type="button" data-i="${i}" aria-label="Door ${i + 1}: ${esc(e.title)}">${String(i + 1).padStart(2, '0')}</button>`).join('');
    $$('#hall-steps button').forEach((b) => b.addEventListener('click', () => this.goTo(+b.dataset.i)));
    this.built = true;
    this.layout();
  },
  goTo(i) {
    const sec = $('#hallway');
    const total = sec.offsetHeight - innerHeight;
    const n = HALLWAY.length;
    const top = sec.getBoundingClientRect().top + scrollY + (i / (n - 1)) * total;
    scrollTo({ top: Math.round(top), behavior: 'smooth' });
  },
  layout() {
    if (!this.built) return;
    const stage = $('.hall-stage');
    this.stageH = stage.clientHeight;
    this.stageW = stage.clientWidth;
    this.k = this.stageH / H;
    if (this.svg) {
      this.svg.style.width = `${this.W * this.k}px`;
      this.bot.style.width = `${120 * this.k}px`;
    }
    // the note keeps one height for every door, so the stage never jumps
    const note = $('#hall-note');
    note.style.minHeight = '';
    let max = 0;
    HALLWAY.forEach((_, i) => { this.fillNote(i, true); max = Math.max(max, note.offsetHeight); });
    note.style.minHeight = `${max}px`;
    this.cur = -1;
    this.update();
  },
  fillNote(i, quiet) {
    const e = HALLWAY[i];
    $('#hall-note-n').textContent = `Door ${i + 1} / ${HALLWAY.length}`;
    $('#hn-kind').textContent = `${e.kind} · ${e.when}`;
    $('#hn-title').textContent = e.title;
    $('#hn-meta').textContent = `${e.org} · ${e.where}${e.sub ? ` · ${e.sub}` : ''}`;
    $('#hn-bullets').innerHTML = e.bullets.map((b) => `<li>${esc(b)}</li>`).join('');
    $('#hn-link').innerHTML = e.link ? `<a href="${esc(e.link.href)}" target="_blank" rel="noopener">${esc(e.link.label)} ↗</a>` : '';
    const more = $('#hn-more');
    more.innerHTML = groupsHTML(e);
    more.hidden = !e.groups;
    more.scrollTop = 0;
    if (quiet) return;
    const note = $('#hall-note');
    note.classList.remove('writing');
    void note.offsetWidth;
    note.classList.add('writing');
  },
  update() {
    if (!this.built) return;
    const sec = $('#hallway');
    const r = sec.getBoundingClientRect();
    if (r.bottom < -50 || r.top > innerHeight + 50) return;
    const n = HALLWAY.length;
    const total = sec.offsetHeight - innerHeight;
    const p = clamp(-r.top / (total || 1), 0, 1);
    this.p = p;
    const f = p * (n - 1);
    const i0 = Math.min(n - 1, Math.floor(f));
    const fr = f - i0;
    const pos = Math.min(n - 1, i0 + smooth(clamp((fr - 0.22) / 0.56, 0, 1)));
    const phone = this.stageW < 700;
    const doorX = this.stageW * (phone ? 0.66 : 0.56);
    if (this.svg) {
      const botX = this.stageW * (phone ? 0.2 : 0.3);
      const tx = doorX - (PAD + pos * SP) * this.k;
      $('#hall-track').style.transform = `translate3d(${tx.toFixed(1)}px,0,0)`;
      this.bot.style.transform = `translate3d(${(botX - 60 * this.k).toFixed(1)}px,0,0)`;
      // wheels turn with the distance travelled
      const deg = ((pos * SP) / 16) * (180 / Math.PI);
      this.spokes.forEach((sp, j) => sp.setAttribute('transform', `rotate(${deg.toFixed(1)} ${j ? 86 : 38} ${FLOOR - 16})`));
      this.doors.forEach((d, i) => d.classList.toggle('open', Math.abs(pos - i) < 0.28));
    }
    const active = Math.round(pos);
    if (active !== this.cur) {
      this.cur = active;
      this.fillNote(active);
      $$('#hall-steps button').forEach((b, i) => {
        b.classList.toggle('on', i === active);
        b.setAttribute('aria-current', i === active ? 'step' : 'false');
      });
    }
    if (!this.svg) return;
    const note = $('#hall-note');
    const nr = note.getBoundingClientRect();
    const sr = $('.hall-stage').getBoundingClientRect();
    note.style.setProperty('--tick', `${clamp(sr.left + doorX - nr.left, 16, nr.width - 16)}px`);
  },
};

/* ═══ Line figures for work without footage ═══════════════ */
const FIG = {
  force: `<svg viewBox="0 0 100 100" class="mini"><path d="M10 88 H90" /><rect x="20" y="74" width="26" height="14" class="s" /><path d="M33 74 L44 46 L70 34" /><circle cx="44" cy="46" r="4" class="s" /><circle cx="33" cy="74" r="4" class="s" /><path d="M70 34 l10 -5 M70 34 l9 6" /><path d="M84 52 V40 m-4 4 l4 -4 l4 4" class="thin" /><text x="86" y="62">F</text><path d="M12 92 l-4 6 M22 92 l-4 6 M32 92 l-4 6 M42 92 l-4 6 M52 92 l-4 6 M62 92 l-4 6 M72 92 l-4 6 M82 92 l-4 6" class="thin" /></svg>`,
  stack: `<svg viewBox="0 0 100 100" class="mini"><path d="M8 86 H92" /><rect x="18" y="62" width="44" height="16" class="s" /><circle cx="28" cy="80" r="6" class="s" /><circle cx="52" cy="80" r="6" class="s" /><path d="M62 70 H74 V38" /><rect x="66" y="22" width="16" height="16" class="s" /><rect x="66" y="40" width="16" height="16" class="s" /><path d="M26 62 V50 H50 V62 M30 50 V44 M46 50 V44" class="thin" /></svg>`,
  line: `<svg viewBox="0 0 100 100" class="mini"><path d="M6 80 C30 80 30 30 52 30 S78 70 94 50" class="thick" /><rect x="36" y="22" width="26" height="30" rx="4" class="s" transform="rotate(-12 49 37)" /><circle cx="42" cy="22" r="3" class="s" /><circle cx="54" cy="20" r="3" class="s" /><path d="M14 18 H30 M14 18 l4 -3 M14 18 l4 3" class="thin" /><text x="12" y="12">PID</text></svg>`,
  flow: `<svg viewBox="0 0 120 80" class="mini"><rect x="6" y="28" width="28" height="22" class="s" /><rect x="46" y="10" width="28" height="22" class="s" /><rect x="46" y="46" width="28" height="22" class="s" /><rect x="86" y="28" width="28" height="22" class="s" /><path d="M34 39 L46 21 M34 39 L46 57 M74 21 L86 39 M74 57 L86 39" class="thin" /><path d="M94 40 l4 4 l8 -9" /></svg>`,
  funnel: `<svg viewBox="0 0 120 80" class="mini"><path d="M16 10 H104 L70 44 V70 L50 76 V44 Z" class="s" /><circle cx="34" cy="18" r="3" /><circle cx="52" cy="22" r="3" /><circle cx="70" cy="17" r="3" /><circle cx="86" cy="21" r="3" /><circle cx="60" cy="34" r="3" /><path d="M60 80 v-2" /><path d="M80 60 H110 M104 56 l6 4 l-6 4" class="thin" /></svg>`,
  graph: `<svg viewBox="0 0 120 80" class="mini"><path d="M20 20 L58 38 L96 16 M58 38 L40 66 M58 38 L92 62 M20 20 L40 66" class="thin" /><circle cx="20" cy="20" r="6" class="s" /><circle cx="58" cy="38" r="9" class="s" /><circle cx="96" cy="16" r="6" class="s" /><circle cx="40" cy="66" r="6" class="s" /><circle cx="92" cy="62" r="6" class="s" /></svg>`,
};

/* ═══ FIG 3 · projects as floating orbs ═══════════════════ */
const projects = {
  filter: 'all',
  init() {
    $('#filters').innerHTML = CATEGORIES.map((c) => {
      const n = c.id === 'all' ? PROJECTS.length : PROJECTS.filter((p) => p.cats.includes(c.id)).length;
      return `<button type="button" data-cat="${c.id}" aria-pressed="${c.id === 'all'}">${esc(c.label)}<span class="count">${n}</span></button>`;
    }).join('');
    $$('#filters button').forEach((b) => b.addEventListener('click', () => this.setFilter(b.dataset.cat)));

    $('#orbs').innerHTML = PROJECTS.map((p, i) => {
      const letter = String.fromCharCode(65 + i);
      let inner;
      if (p.orb && !p.still && !saveData && !reduceMotion) {
        inner = `<video muted loop playsinline disablepictureinpicture preload="none" poster="${p.orb}.jpg" data-src="${p.orb}.mp4" aria-hidden="true"></video>`;
      } else if (p.orb) {
        inner = `<img src="${p.orb}.jpg" alt="" loading="lazy" decoding="async" width="360" height="360" />`;
      } else {
        inner = `<span class="orb-fig">${FIG[p.figure] || ''}</span>`;
      }
      const dur = (5.4 + (i % 4) * 0.7).toFixed(1);
      const delay = (-(i * 1.3) % 6).toFixed(1);
      return `<button type="button" class="orb" data-id="${p.id}" style="--dur:${dur}s;--delay:${delay}s" aria-label="Open detail sheet ${letter}: ${esc(p.title)}">
        <span class="orb-float"><span class="orb-disc">${inner}<span class="duo"></span></span><span class="orb-tag">${letter}</span><span class="orb-open">Open</span></span>
        <span class="orb-title">${esc(p.title)}</span><span class="orb-date">${p.lab ? `${esc(p.lab)} · ` : ''}${esc(p.date)}</span></button>`;
    }).join('');
    this.orbs = $$('#orbs .orb');
    this.orbs.forEach((o, i) => o.addEventListener('click', () => openProject(PROJECTS[i], i, o)));
    this.zigzag();
    this.list = PROJECTS.map((_, i) => i);
    this.front = -1;
    if (WORLD) {
      this.initGallery();
      return;
    }

    // previews play only while on screen
    const io = new IntersectionObserver((ens) => ens.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting) {
        if (!v.src) v.src = v.dataset.src;
        const pr = v.play();
        if (pr && pr.catch) pr.catch(() => {});
      } else if (!v.paused) v.pause();
    }), { rootMargin: '120px 0px', threshold: 0.01 });
    $$('#orbs video').forEach((v) => io.observe(v));
  },
  initGallery() {
    const sec = $('#projects');
    sec.style.setProperty('--count', this.list.length);
    $('#gal-open').addEventListener('click', () => { const k = this.list[Math.max(0, this.front)]; openProject(PROJECTS[k], k, $('#gal-open')); });
    $('#gal-prev').addEventListener('click', () => this.goTo(this.front - 1));
    $('#gal-next').addEventListener('click', () => this.goTo(this.front + 1));
    this.caption(0);
  },
  // scroll position for the i-th orb of the current list
  goTo(i) {
    i = clamp(i, 0, this.list.length - 1);
    const sec = $('#projects');
    const total = sec.offsetHeight - innerHeight;
    const n = this.list.length;
    const top = sec.getBoundingClientRect().top + scrollY + (n > 1 ? i / (n - 1) : 0) * total;
    scrollTo({ top: Math.round(top) + 2, behavior: reduceMotion ? 'auto' : 'smooth' });
  },
  // continuous ring position from the scroll, with a dwell on each orb
  galPos() {
    const sec = $('#projects');
    const r = sec.getBoundingClientRect();
    const total = sec.offsetHeight - innerHeight;
    const n = this.list.length;
    const p = clamp(-r.top / (total || 1), 0, 1);
    const f = p * (n - 1);
    const i0 = Math.min(n - 1, Math.floor(f));
    return Math.min(n - 1, i0 + smooth(clamp((f - i0 - 0.25) / 0.5, 0, 1)));
  },
  caption(i) {
    if (i === this.front) return;
    this.front = i;
    const k = this.list[i];
    const p = PROJECTS[k];
    if (!p) return;
    $('#gal-n').textContent = `Detail ${String.fromCharCode(65 + k)} · ${i + 1} / ${this.list.length}`;
    $('#gal-title').textContent = p.title;
    $('#gal-date').textContent = `${p.lab ? `${p.lab} · ` : ''}${p.date} · ${p.cats.map(catLabel).join(' · ')}`;
    $('#gal-open').setAttribute('aria-label', `Open detail sheet ${String.fromCharCode(65 + k)}: ${p.title}`);
    $('#gal-prev').disabled = i <= 0;
    $('#gal-next').disabled = i >= this.list.length - 1;
    const c = $('#gal-caption');
    c.classList.remove('writing'); void c.offsetWidth; c.classList.add('writing');
  },
  zigzag() {
    let k = 0;
    this.orbs.forEach((o) => { if (!o.hidden) { o.classList.toggle('low', k % 2 === 1); k++; } });
  },
  setFilter(cat) {
    this.filter = cat;
    $$('#filters button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
    this.orbs.forEach((o, i) => {
      const show = cat === 'all' || PROJECTS[i].cats.includes(cat);
      o.hidden = !show;
      o.classList.remove('enter');
      if (show) { void o.offsetWidth; o.classList.add('enter'); }
    });
    this.zigzag();
    this.list = PROJECTS.map((_, i) => i).filter((i) => cat === 'all' || PROJECTS[i].cats.includes(cat));
    if (WORLD) {
      $('#projects').style.setProperty('--count', this.list.length);
      if (world) world.setFilter(this.list);
      this.front = -1;
      this.caption(Math.round(this.galPos()));
    }
  },
};

/* ═══ Detail sheet (modal) ════════════════════════════════ */
const modal = {
  el: null, body: null, opener: null, pushed: false,
  init() {
    this.el = $('#modal');
    this.body = $('#modal-body');
    $$('[data-close]', this.el).forEach((b) => b.addEventListener('click', () => this.close()));
    addEventListener('keydown', (e) => {
      if (this.el.hidden) return;
      if (e.key === 'Escape') this.close();
      if (e.key === 'Tab') {
        const f = $$('button, a[href], video[controls], [tabindex]:not([tabindex="-1"])', this.el).filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    // the phone's back button closes the sheet instead of leaving the site
    addEventListener('popstate', () => { if (!this.el.hidden) { this.pushed = false; this.close(); } });
  },
  open(html, opener) {
    this.opener = opener;
    this.body.innerHTML = html;
    this.el.hidden = false;
    document.body.classList.add('locked');
    $('.modal-sheet', this.el).scrollTop = 0;
    if (!this.pushed) { history.pushState({ amtSheet: 1 }, ''); this.pushed = true; }
    $('.modal-x', this.el).focus({ preventScroll: true });
  },
  close() {
    if (this.el.hidden) return;
    $$('video', this.el).forEach((v) => v.pause());
    this.el.hidden = true;
    this.body.innerHTML = '';
    document.body.classList.remove('locked');
    if (this.pushed) { this.pushed = false; history.back(); }
    if (this.opener) this.opener.focus({ preventScroll: true });
  },
};

function mediaHTML(m) {
  const el = m.type === 'video'
    ? `<video src="${esc(m.src)}" controls playsinline muted autoplay loop preload="metadata"></video>`
    : `<img src="${esc(m.src)}" alt="" />`;
  return m.caption ? `${el}<p class="m-cap">${esc(m.caption)}</p>` : el;
}

function openProject(p, i, opener) {
  const letter = String.fromCharCode(65 + i);
  const media = p.media || [];
  const viewer = media.length
    ? `<div class="m-media" id="m-media">${mediaHTML(media[0])}</div>${media.length > 1 ? `<div class="m-thumbs" role="group" aria-label="Choose media">${media.map((m, k) => `<button type="button" data-k="${k}" aria-pressed="${k === 0}">${m.type === 'video' ? 'Video' : 'Photo'} ${k + 1}</button>`).join('')}</div>` : ''}`
    : `<div class="m-fig">${FIG[p.figure] || ''}</div>`;
  const links = (p.links || []).map((l) => `<a class="btn" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('');
  modal.open(`
    <p class="m-kicker">Detail sheet ${letter} · ${p.lab ? `${esc(p.lab)} · ` : ''}${p.cats.map(catLabel).map(esc).join(' · ')}</p>
    <h3 class="m-title" id="modal-title">${esc(p.title)}</h3>
    <p class="m-date">${esc(p.date)}</p>
    ${viewer}
    ${p.scope ? `<p class="m-scope">${esc(p.scope)}</p>` : ''}
    <ol class="m-notes">${p.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ol>
    <ul class="tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    ${links ? `<div class="m-links">${links}</div>` : ''}`, opener);
  $$('.m-thumbs button', modal.el).forEach((b) => b.addEventListener('click', () => {
    $$('.m-thumbs button', modal.el).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('#m-media').innerHTML = mediaHTML(media[+b.dataset.k]);
  }));
}

/* cards whose middle sits in the central band of the screen show their picture in true colour, no hover needed */
function revealInFrame(sel) {
  const io = new IntersectionObserver((ens) => ens.forEach((en) => en.target.classList.toggle('in-frame', en.isIntersecting)),
    { rootMargin: '-30% 0px -30% 0px', threshold: 0 });
  $$(sel).forEach((el) => io.observe(el));
}

/* ═══ FIG 4 · hackathon builds ════════════════════════════ */
function renderBuilds() {
  $('#builds-grid').innerHTML = BUILDS.map((b, i) => `
    <article class="build">
      <div class="build-head"><span>Sheet H-${i + 1}</span><span>${esc(b.event)}</span></div>
      <div class="build-fig">${b.image ? `<img src="${esc(b.image)}" alt="Screenshot of ${esc(b.title)}" loading="lazy" decoding="async" /><span class="duo"></span>` : FIG[b.figure]}</div>
      <div class="build-body">
        <h3>${esc(b.title)}</h3>
        <p>${esc(b.summary)}</p>
        <ul class="tags">${b.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <div class="links">${b.links.map((l) => `<a class="btn" href="${esc(l.href)}" ${l.href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>${esc(l.label)} ↗</a>`).join('')}</div>
      </div>
    </article>`).join('');
}

/* ═══ FIG 5 · certificates, patents, contact ══════════════ */
function renderRecords() {
  $('#certs').innerHTML = CERTIFICATES.map((c, i) => `
    <button type="button" class="cert" data-i="${i}" style="--tilt:${i % 2 ? 1.2 : -1.2}deg" aria-label="View certificate: ${esc(c.title)}">
      <span class="cert-fig"><img src="${esc(c.image)}" alt="" loading="lazy" decoding="async" /><span class="duo"></span></span>
      <span class="cert-t">${esc(c.title)}</span>
      <span class="cert-s">${esc(c.sub)}</span>
      <span class="cert-d">${esc(c.date)}</span>
    </button>`).join('');
  $$('#certs .cert').forEach((b) => b.addEventListener('click', () => {
    const c = CERTIFICATES[+b.dataset.i];
    modal.open(`
      <p class="m-kicker">Certificate · ${esc(c.date)}</p>
      <h3 class="m-title" id="modal-title">${esc(c.title)}</h3>
      <p class="m-date">${esc(c.sub)}</p>
      <div class="m-cert"><img src="${esc(c.image)}" alt="Certificate: ${esc(c.title)}, awarded to Ashwik Manoj Tatineni" /></div>
      <div class="m-links"><a class="btn" href="${esc(c.pdf)}" target="_blank" rel="noopener">Open PDF ↗</a></div>`, b);
  }));
  $('#patents-body').innerHTML = PATENTS.map((p, i) => `<tr><td>${String.fromCharCode(65 + i)}</td><td>${esc(p.title)}<br /><small>${esc(p.who)}</small>${p.ref ? `<br /><small class="ref">${esc(p.ref)}</small>` : ''}</td><td class="status">${esc(p.status)}</td></tr>`).join('');

  revealInFrame('#builds-grid .build, #certs .cert');

  const block = $('#contact-block');
  new IntersectionObserver(([en], io) => {
    if (en.isIntersecting) { block.classList.add('inked', 'thump'); io.disconnect(); }
  }, { threshold: 0.35 }).observe(block);
}

/* ═══ Boot ════════════════════════════════════════════════ */
function boot() {
  initTheme();
  renderBio();
  renderParts();
  if (!WORLD) robot.init();
  $$('.balloon-key button').forEach((b) => b.addEventListener('click', () => {
    projects.setFilter(b.dataset.cat);
    $('#projects').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }));
  nav.init();
  hall.init();
  projects.init();
  renderBuilds();
  renderRecords();
  modal.init();

  let ticking = false;
  const frame = () => {
    ticking = false;
    nav.update();
    hall.update();
    if (WORLD) {
      projects.caption(Math.round(projects.galPos()));
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  let rt = 0;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { scaleStrokes($('#lab-svg'), 760); hall.layout(); nav.update(); }, 120);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => hall.layout());
  frame();
  if (WORLD) startWorld(frame);
}

/* Scroll → the world's timeline. Each window's centre is where the camera aims. */
function anchorOf(el, fx = 0.5, fy = 0.5) {
  const r = el.getBoundingClientRect();
  return [clamp((r.left + r.width * fx) / innerWidth, -0.5, 1.5), clamp((r.top + r.height * fy) / innerHeight, -0.6, 1.6)];
}
function worldState() {
  const vh = innerHeight;
  const hallTop = $('#hallway').getBoundingClientRect().top;
  const projTop = $('#projects').getBoundingClientRect().top;
  const buildTop = $('#builds').getBoundingClientRect().top;
  const labWin = isPhone() ? $('.lab-window') : $('.lab-figure');
  return {
    lab: clamp(1 - hallTop / vh, 0, 1),
    hall: hall.p || 0,
    galEnter: clamp(1 - projTop / vh, 0, 1),
    gal: projects.galPos(),
    planEnter: clamp((vh - buildTop) / (vh * 0.7), 0, 1),
    galH: $('.gal-space').getBoundingClientRect().height / vh,   // how tall the orbs' window is
    anchors: { lab: isPhone() ? anchorOf(labWin) : anchorOf(labWin, 0.6, 0.52), hall: isPhone() ? anchorOf($('.hall-stage')) : anchorOf($('.hall-stage'), 0.6, 0.62), gal: anchorOf($('.gal-space')) },
  };
}
async function startWorld(frame) {
  try {
    const { createWorld } = await import('./world.js');
    world = createWorld({
      canvas: $('#world'),
      hallway: HALLWAY,
      projects: PROJECTS,
      figures: FIG,
      reduceMotion,
      onBalloon: (cat) => { projects.setFilter(cat); $('#projects').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }); },
      onOrb: (k) => openProject(PROJECTS[k], k, $('#gal-open')),
      onReady: () => document.documentElement.classList.add('world-ready'),
      getState: worldState,
    });
    world.setTheme(...themeColors());
    world.setFilter(projects.list);
    frame();
  } catch (e) {
    // no 3D after all: bring back the drawings
    console.warn('3D world unavailable, using the drawings', e);
    document.documentElement.classList.replace('has-world', 'no-world');
    location.replace(location.pathname + '?flat' + location.hash);
  }
}

boot();
