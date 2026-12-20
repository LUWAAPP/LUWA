// ==========================================================================
// LUWA · OrbitGlobe
// Fondo animado de la portada: planeta de puntos con el satélite TROPOMI en órbita casi polar. A su paso,
// la franja de observación (~2.600 km) revela plumas ilustrativas del gas
// elegido, con la escala de color de los mapas LUWA.
// Canvas 2D puro, sin dependencias.
// ==========================================================================
import { LAND } from './land-dots.js';
// Escala de color de los mapas LUWA (baja → alta concentración)
export const SCALE = ['#173864', '#2c6fb5', '#6fb0d8', '#f2e27a', '#f5a142', '#e2582c', '#b0213b'];

const D2R = Math.PI / 180;
const TAU = Math.PI * 2;

const CFG = {
  viewLat: 16 * D2R,          // inclinación de la cámara
  roll: -18 * D2R,            // giro del eje (efecto "globo terráqueo")
  earthSpeed: 360 / 150,      // grados por segundo
  orbitPeriod: 10,            // segundos por vuelta
  inclination: 98.7 * D2R,    // órbita sincrónica al sol, como Sentinel-5P
  nodeOffset: 36 * D2R,
  satRadius: 1.3,
  halfSwath: 16 * D2R,        // franja visual (algo exagerada para que se lea)
  pixelDeg: 1.4,              // tamaño de pixel de las plumas
  plumeScale: 1.8,            // exagera las plumas para que se lean a esta escala
  fade: 0.03,                // cuánto se desvanece una pluma por segundo
};

function toVec(latDeg, lonDeg) {
  const la = latDeg * D2R, lo = lonDeg * D2R;
  return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
}

export class OrbitGlobe {
  constructor(canvas, { onDetect = () => {}, onTelemetry = () => {}, layout = null } = {}) {
    this.layout = layout;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onDetect = onDetect;
    this.onTelemetry = onTelemetry;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const n = LAND.length / 2;
    this.land = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = toVec(LAND[i * 2 + 1] / 10, LAND[i * 2] / 10);
      this.land.set(v, i * 3);
    }

    this.lonC = -78 * D2R;   // empezamos mirando a Colombia
    this.u = 2.2;            // fase del satélite
    this.pixels = [];
    this.hotspots = [];
    this.running = false;
    this.visible = true;
    this.last = 0;
    this.telemetryAt = 0;
    this.velocity = 0;

    this.resize();
    this.ro = new ResizeObserver(() => this.relayout());
    this.ro.observe(canvas);
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.start(); });
    this.io.observe(canvas);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.start(); });
    this.bindDrag();
  }

  // ---------------------------------------------------------------- datos
  setGas(gas) {
    this.gas = gas;
    const g = CFG.pixelDeg;
    const grid = new Map();
    this.hotspots = gas.hotspots.map((h) => ({ ...h, v: toVec(h.lat, h.lon), reveal: 0, seen: false }));

    this.hotspots.forEach((h, hi) => {
      const th = h.wind * D2R;
      const k = CFG.plumeScale;
      const L = h.len * k;
      const w = (1.2 + 0.3 * h.len) * k;
      for (let a = -2 * k; a <= L * 1.15; a += g * 0.5) {
        for (let b = -w; b <= w; b += g * 0.5) {
          const ap = Math.max(a, 0);
          const sigma = (0.7 + 0.2 * ap / k) * k;
          let val = h.strength * Math.exp(-ap / (L * 0.7)) * Math.exp(-(b * b) / (2 * sigma * sigma));
          if (a < 0) val *= Math.exp(-(a * a) / (0.9 * k * k));
          if (val < 0.09) continue;
          const dN = a * Math.cos(th) - b * Math.sin(th);
          const dE = a * Math.sin(th) + b * Math.cos(th);
          const lat = h.lat + dN;
          const lon = h.lon + dE / Math.max(0.2, Math.cos(h.lat * D2R));
          const key = `${Math.round(lat / g)}|${Math.round(lon / g)}`;
          const prev = grid.get(key);
          if (!prev || prev.val < val) grid.set(key, { lat: Math.round(lat / g) * g, lon: Math.round(lon / g) * g, val, hi });
        }
      }
    });

    this.pixels = [...grid.values()].map((p) => ({
      v: toVec(p.lat, p.lon), val: p.val, hi: p.hi,
      color: SCALE[Math.min(6, 1 + Math.floor(p.val * 6))],
    }));
    // Primera impresión: las fuentes a la vista ya aparecen "vistas" y el
    // satélite las va refrescando a su paso.
    this.hotspots.forEach((h) => {
      const d = this.project(h.v)[2];
      if (this.reduced) h.reveal = 1;
      else if (d > 0.35) h.reveal = 0.75;
    });
    if (!this.running) this.draw();
  }

  // ---------------------------------------------------------------- geometría
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const { width, height } = this.canvas.getBoundingClientRect();
    this.w = width; this.h = height;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const custom = this.layout && this.layout();
    if (custom) {
      // La página indica dónde va el planeta (p. ej. un hueco en móvil)
      Object.assign(this, custom);
    } else if (width >= 1080) {
      // Escritorio: planeta grande a la derecha, detrás del contenido
      this.R = Math.min(height * 0.31, width * 0.23);
      this.cx = width * 0.71;
      this.cy = height * 0.44;
    } else {
      // Tableta y móvil: planeta abajo, asomándose detrás del texto
      this.R = Math.min(width * 0.62, height * 0.42);
      this.cx = width * 0.5;
      this.cy = height - this.R * 0.62;
    }
    this.stars = null;
  }

  /** Recalcula tamaño y posición (al cambiar el tamaño o la maquetación de la página). */
  relayout() {
    this.resize();
    if (!this.running) this.draw();
  }

  /** Estrellas y anillos fijos: se dibujan una sola vez en un lienzo aparte. */
  buildBackdrop() {
    const c = document.createElement('canvas');
    c.width = this.canvas.width; c.height = this.canvas.height;
    const g = c.getContext('2d');
    const k = this.canvas.width / this.w;
    g.scale(k, k);
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const n = Math.round((this.w * this.h) / 5200);
    for (let i = 0; i < n; i++) {
      const x = rnd() * this.w, y = rnd() * this.h, r = rnd() * 1.1 + 0.2;
      g.fillStyle = `rgba(190,225,255,${0.12 + rnd() * 0.45})`;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    // Anillos concéntricos: el círculo del logo, ampliado
    [1.62, 2.05, 2.6].forEach((m, i) => {
      g.strokeStyle = `rgba(120,190,255,${0.16 - i * 0.04})`;
      g.lineWidth = 1;
      g.beginPath(); g.arc(this.cx, this.cy, this.R * m, 0, TAU); g.stroke();
    });
    this.stars = c;
  }

  /** Proyección ortográfica: vector Tierra → [x, y, profundidad]. */
  project(v, k = 1) {
    const cl = Math.cos(this.lonC), sl = Math.sin(this.lonC);
    const x1 = v[0] * cl + v[1] * sl;
    const y1 = -v[0] * sl + v[1] * cl;
    const z1 = v[2];
    const cp = Math.cos(CFG.viewLat), sp = Math.sin(CFG.viewLat);
    const depth = x1 * cp + z1 * sp;
    const sx = y1;
    const sy = -(-x1 * sp + z1 * cp);
    const cr = Math.cos(CFG.roll), sr = Math.sin(CFG.roll);
    return [this.cx + this.R * k * (sx * cr - sy * sr), this.cy + this.R * k * (sx * sr + sy * cr), depth];
  }

  satellite(u) {
    const i = CFG.inclination, O = this.lonC + CFG.nodeOffset;
    const x0 = Math.cos(u), y0 = Math.sin(u) * Math.cos(i), z0 = Math.sin(u) * Math.sin(i);
    const pos = [x0 * Math.cos(O) - y0 * Math.sin(O), x0 * Math.sin(O) + y0 * Math.cos(O), z0];
    const dx = -Math.sin(u), dy = Math.cos(u) * Math.cos(i), dz = Math.cos(u) * Math.sin(i);
    const dir = [dx * Math.cos(O) - dy * Math.sin(O), dx * Math.sin(O) + dy * Math.cos(O), dz];
    return { pos, dir };
  }

  // ---------------------------------------------------------------- ciclo
  start() {
    if (this.running || this.reduced || !this.visible || document.hidden) { if (this.reduced) this.draw(); return; }
    this.running = true;
    this.last = performance.now();
    const loop = (now) => {
      if (!this.visible || document.hidden) { this.running = false; return; }
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.step(dt, now);
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  step(dt, now) {
    if (!this.dragging) {
      this.lonC -= (CFG.earthSpeed * D2R) * dt + this.velocity;
      this.velocity *= 0.94;
    }
    this.u = (this.u + (TAU / CFG.orbitPeriod) * dt) % TAU;

    const { pos } = this.satellite(this.u);
    const cosH = Math.cos(CFG.halfSwath);
    this.inSwath = (v) => v[0] * pos[0] + v[1] * pos[1] + v[2] * pos[2] > cosH;

    for (const h of this.hotspots) {
      const inside = this.inSwath(h.v);
      if (inside && !h.inside && this.project(h.v)[2] > 0.15) {
        this.detected = h; this.detectedAt = now; this.onDetect(h, this.gas);
      }
      h.inside = inside;
      if (inside) {
        h.reveal = Math.min(1, h.reveal + dt * 3);
      } else {
        h.reveal = Math.max(0, h.reveal - dt * CFG.fade);
      }
    }

    if (now - this.telemetryAt > 120) {
      this.telemetryAt = now;
      const lat = Math.asin(pos[2]) / D2R;
      const lon = Math.atan2(pos[1], pos[0]) / D2R;
      this.onTelemetry({ lat, lon });
    }
  }

  // ---------------------------------------------------------------- dibujo
  draw() {
    const { ctx, R, cx, cy } = this;
    ctx.clearRect(0, 0, this.w, this.h);
    if (!this.stars) this.buildBackdrop();
    ctx.drawImage(this.stars, 0, 0, this.w, this.h);
    // Partículas que recorren los anillos
    const tt = performance.now() / 1000;
    [[1.62, 0.07, 3], [2.05, -0.045, 2.4], [2.6, 0.03, 2]].forEach(([m, sp, r], i) => {
      for (let j = 0; j < 3; j++) {
        const a = tt * sp * TAU + j * (TAU / 3) + i;
        ctx.fillStyle = j === 0 ? 'rgba(63,212,255,.9)' : 'rgba(143,228,255,.45)';
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R * m, cy + Math.sin(a) * R * m, j === 0 ? r : r * 0.6, 0, TAU); ctx.fill();
      }
    });
    const sat = this.satellite(this.u);
    const sp = this.project(sat.pos, CFG.satRadius);
    const satFront = sp[2] > 0 || Math.hypot(sp[0] - cx, sp[1] - cy) > R * 1.02;
    const satBehind = sp[2] <= 0;

    // Halo atmosférico
    const halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.55);
    halo.addColorStop(0, 'rgba(63,170,255,.38)');
    halo.addColorStop(0.35, 'rgba(36,113,192,.12)');
    halo.addColorStop(1, 'rgba(36,113,192,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.6, 0, TAU); ctx.fill();

    this.drawOrbit(false);
    if (satBehind && satFront) this.drawSatellite(sp, sat, 0.55);

    // Océano
    const ocean = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    ocean.addColorStop(0, '#1a4f8c');
    ocean.addColorStop(0.65, '#0d3363');
    ocean.addColorStop(1, '#081f3e');
    ctx.fillStyle = ocean;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();

    // Tierra firme en pixeles
    const pos = sat.pos;
    const cosH = Math.cos(CFG.halfSwath);
    const cell = R * 2 * D2R;
    const land = this.land;
    for (let i = 0; i < land.length; i += 3) {
      const v = [land[i], land[i + 1], land[i + 2]];
      const p = this.project(v);
      if (p[2] <= 0.02) continue;
      const lit = v[0] * pos[0] + v[1] * pos[1] + v[2] * pos[2] > cosH;
      const s = cell * (0.28 + 0.24 * p[2]) * (lit ? 1.25 : 1);
      ctx.fillStyle = lit ? `rgba(190,240,255,${0.4 + 0.6 * p[2]})` : `rgba(110,170,230,${0.2 + 0.5 * p[2]})`;
      ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
    }

    // Plumas reveladas
    const pcell = R * CFG.pixelDeg * D2R;
    for (const px of this.pixels) {
      const h = this.hotspots[px.hi];
      if (!h || h.reveal <= 0.01) continue;
      const p = this.project(px.v);
      if (p[2] <= 0.04) continue;
      const s = pcell * (0.55 + 0.4 * p[2]);
      ctx.globalAlpha = Math.min(1, h.reveal * 1.15) * (0.35 + 0.65 * p[2]);
      ctx.fillStyle = px.color;
      ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s * 0.9, s * 0.9);
    }
    ctx.globalAlpha = 1;

    // Luz de borde
    const rim = ctx.createRadialGradient(cx, cy, R * 0.82, cx, cy, R);
    rim.addColorStop(0, 'rgba(120,190,255,0)');
    rim.addColorStop(1, 'rgba(120,190,255,.28)');
    ctx.fillStyle = rim;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();

    // Haz de observación + línea de escaneo
    const sub = this.project(pos);
    if (sub[2] > 0.08 && !satBehind) {
      const c = cross(pos, sat.dir);
      const edge = (sgn) => normalize([
        pos[0] * Math.cos(CFG.halfSwath) + sgn * c[0] * Math.sin(CFG.halfSwath),
        pos[1] * Math.cos(CFG.halfSwath) + sgn * c[1] * Math.sin(CFG.halfSwath),
        pos[2] * Math.cos(CFG.halfSwath) + sgn * c[2] * Math.sin(CFG.halfSwath),
      ]);
      const arc = [];
      for (let k = -1; k <= 1.0001; k += 0.125) {
        const a = k * CFG.halfSwath;
        arc.push(this.project(normalize([
          pos[0] * Math.cos(a) + c[0] * Math.sin(a), pos[1] * Math.cos(a) + c[1] * Math.sin(a), pos[2] * Math.cos(a) + c[2] * Math.sin(a),
        ])));
      }
      const e1 = this.project(edge(-1)), e2 = this.project(edge(1));
      const beam = ctx.createLinearGradient(sp[0], sp[1], sub[0], sub[1]);
      beam.addColorStop(0, 'rgba(63,212,255,.32)');
      beam.addColorStop(1, 'rgba(63,212,255,.05)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(sp[0], sp[1]); ctx.lineTo(e1[0], e1[1]);
      arc.forEach((p) => ctx.lineTo(p[0], p[1]));
      ctx.lineTo(e2[0], e2[1]); ctx.closePath(); ctx.fill();

      ctx.strokeStyle = 'rgba(143,228,255,.95)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      arc.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.stroke();
    }

    // Marcadores de fuentes detectadas
    ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
    for (const h of this.hotspots) {
      if (h.reveal < 0.5) continue;
      const p = this.project(h.v);
      if (p[2] < 0.25) continue;
      ctx.strokeStyle = `rgba(255,255,255,${0.75 * h.reveal * p[2]})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, TAU); ctx.stroke();
      if (h === this.detected) {
        const pulse = ((performance.now() - this.detectedAt) / 1400) % 1;
        ctx.strokeStyle = `rgba(63,212,255,${(1 - pulse) * p[2]})`;
        ctx.beginPath(); ctx.arc(p[0], p[1], 7 + pulse * 18, 0, TAU); ctx.stroke();
        const label = h.place.toUpperCase();
        const tw = ctx.measureText(label).width;
        const lx = p[0] + 14, ly = p[1] - 22;
        ctx.globalAlpha = p[2];
        ctx.fillStyle = 'rgba(6,26,51,.88)';
        roundRect(ctx, lx - 6, ly - 12, tw + 12, 20, 5); ctx.fill();
        ctx.strokeStyle = 'rgba(63,212,255,.8)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(p[0] + 5, p[1] - 5); ctx.lineTo(lx - 6, ly + 2); ctx.stroke();
        ctx.fillStyle = '#8fe4ff';
        ctx.fillText(label, lx, ly + 2);
        ctx.globalAlpha = 1;
      }
    }

    this.drawOrbit(true);
    if (!satBehind) this.drawSatellite(sp, sat, 1);
  }

  drawOrbit(front) {
    const { ctx, cx, cy, R } = this;
    ctx.lineWidth = front ? 1.3 : 1;
    ctx.setLineDash([2, 6]);
    ctx.strokeStyle = front ? 'rgba(190,225,255,.55)' : 'rgba(190,225,255,.18)';
    ctx.beginPath();
    let pen = false;
    for (let k = 0; k <= 200; k++) {
      const u = (k / 200) * TAU;
      const p = this.project(this.satellite(u).pos, CFG.satRadius);
      const outside = Math.hypot(p[0] - cx, p[1] - cy) > R;
      const show = front ? p[2] > 0 : p[2] <= 0 && outside;
      if (show) { pen ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); pen = true; } else pen = false;
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawSatellite(sp, sat, alpha) {
    const { ctx } = this;
    const ahead = this.project(normalize([
      sat.pos[0] + sat.dir[0] * 0.05, sat.pos[1] + sat.dir[1] * 0.05, sat.pos[2] + sat.dir[2] * 0.05,
    ]), CFG.satRadius);
    const ang = Math.atan2(ahead[1] - sp[1], ahead[0] - sp[0]) + Math.PI / 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(sp[0], sp[1]);
    ctx.rotate(ang);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 26);
    glow.addColorStop(0, 'rgba(63,212,255,.5)'); glow.addColorStop(1, 'rgba(63,212,255,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 26, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3fd4ff';
    ctx.fillRect(-25, -4, 16, 8); ctx.fillRect(9, -4, 16, 8);
    ctx.strokeStyle = 'rgba(6,26,51,.6)'; ctx.lineWidth = 1;
    for (const x of [-21, -17, -13, 13, 17, 21]) { ctx.beginPath(); ctx.moveTo(x, -4); ctx.lineTo(x, 4); ctx.stroke(); }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-7, -6, 14, 12);
    ctx.fillStyle = '#1559a0';
    ctx.fillRect(-3, 6, 6, 3);
    ctx.restore();
  }

  // ---------------------------------------------------------------- interacción
  bindDrag() {
    const c = this.canvas;
    let lastX = 0;
    c.addEventListener('pointerdown', (e) => { this.dragging = true; lastX = e.clientX; c.setPointerCapture(e.pointerId); c.classList.add('is-dragging'); });
    c.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - lastX; lastX = e.clientX;
      this.lonC -= dx * 0.008;
      this.velocity = dx * 0.008 * 0.35;
      if (!this.running) this.draw();
    });
    const end = () => { this.dragging = false; c.classList.remove('is-dragging'); };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
  }

  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); }
}

function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function normalize(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}