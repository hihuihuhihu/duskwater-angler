// Duskwater Angler — all drawing. One canvas, painted shapes only:
// a dusk lake, pine ridges, a dock, an angler, and the fish below.

import { TIER_COLORS, TIER_NAMES, TUNING, UPGRADES } from './config.js';

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const [a, b] = [p(c1), p(c2)];
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = `rgba(16,24,38,${alpha})`; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255,214,150,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}
function text(ctx, str, x, y, { size = 16, color = '#f3ead8', weight = 600, align = 'left', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

// ---------------------------------------------------------------- fish art
// A fish drawn facing +x, centred on (0,0), `len` long. Pattern per species.
export function drawFish(ctx, sp, len, t, flip = false) {
  const h = len * 0.34;
  ctx.save();
  if (flip) ctx.scale(-1, 1);
  const wag = Math.sin(t * 6) * 0.16;
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.62, -h * 0.75 + wag * h, -len * 0.72, -h * 0.95 + wag * h * 1.6);
  ctx.quadraticCurveTo(-len * 0.60, wag * h, -len * 0.72, h * 0.95 + wag * h * 1.6);
  ctx.quadraticCurveTo(-len * 0.62, h * 0.75 + wag * h, -len * 0.42, 0);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, sp.body); grad.addColorStop(0.55, sp.body); grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 1.05, len * 0.28, -h * 0.72);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.28, len * 0.54, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.34, len * 0.26, h * 0.78);
  ctx.quadraticCurveTo(-len * 0.12, h * 1.05, -len * 0.48, 0);
  ctx.fill();
  // patterns, clipped to the body
  ctx.save(); ctx.clip();
  if (sp.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(70,40,10,0.35)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-len * 0.34 + i * len * 0.16, -h, len * 0.07, h * 2);
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = 'rgba(40,30,20,0.4)';
    for (let i = 0; i < 14; i++) {
      const px = -len * 0.4 + ((i * 37) % 80) / 100 * len;
      const py = -h * 0.7 + ((i * 53) % 100) / 100 * h * 1.3;
      ctx.beginPath(); ctx.arc(px, py, len * 0.028, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === 'patches') {
    ctx.fillStyle = sp.fin;
    [[-0.25, -0.4, 0.22], [0.08, 0.25, 0.26], [0.34, -0.35, 0.16]].forEach(([fx, fy, fr]) => {
      ctx.beginPath(); ctx.ellipse(fx * len, fy * h, fr * len, fr * h * 1.5, 0.4, 0, 7); ctx.fill();
    });
  } else if (sp.pattern === 'ridge') {
    ctx.fillStyle = 'rgba(230,235,240,0.75)';
    for (let i = 0; i < 7; i++) {
      const px = -len * 0.38 + i * len * 0.13;
      ctx.beginPath();
      ctx.moveTo(px, -h * 0.62); ctx.lineTo(px + len * 0.05, -h * 1.02); ctx.lineTo(px + len * 0.1, -h * 0.6);
      ctx.closePath(); ctx.fill();
    }
  } else if (sp.pattern === 'glow' || sp.pattern === 'crown') {
    ctx.fillStyle = sp.pattern === 'glow' ? 'rgba(220,232,255,0.85)' : 'rgba(224,168,60,0.8)';
    for (let i = 0; i < 9; i++) {
      const px = -len * 0.36 + i * len * 0.1;
      ctx.beginPath(); ctx.arc(px, Math.sin(i * 1.7) * h * 0.4, len * 0.03, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.82);
  ctx.quadraticCurveTo(len * 0.02, -h * 1.45, len * 0.22, -h * 0.7);
  ctx.quadraticCurveTo(0, -h * 0.62, -len * 0.18, -h * 0.82);
  ctx.fill();
  ctx.save();
  ctx.translate(len * 0.12, h * 0.42); ctx.rotate(0.7 + wag * 0.5);
  ctx.beginPath(); ctx.ellipse(0, h * 0.3, len * 0.07, h * 0.42, 0, 0, 7); ctx.fill();
  ctx.restore();
  if (sp.id === 'catfish') { // whiskers
    ctx.strokeStyle = sp.belly; ctx.lineWidth = Math.max(1.5, len * 0.014); ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.5, s * h * 0.18);
      ctx.quadraticCurveTo(len * 0.72, s * h * 0.55, len * 0.66, s * h * 1.05);
      ctx.stroke();
    }
  }
  if (sp.pattern === 'crown') { // the King's golden crown
    ctx.fillStyle = '#e8b13c';
    const cx = len * 0.34, cy = -h * 0.78, cw = len * 0.2, ch = h * 0.55;
    ctx.beginPath();
    ctx.moveTo(cx - cw / 2, cy); ctx.lineTo(cx - cw / 2, cy - ch);
    ctx.lineTo(cx - cw / 6, cy - ch * 0.45); ctx.lineTo(cx, cy - ch * 1.15);
    ctx.lineTo(cx + cw / 6, cy - ch * 0.45); ctx.lineTo(cx + cw / 2, cy - ch);
    ctx.lineTo(cx + cw / 2, cy); ctx.closePath(); ctx.fill();
  }
  if (sp.pattern === 'glow') { // moth wings
    ctx.fillStyle = 'rgba(200,216,255,0.55)';
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(-len * 0.02, -h * 0.5); ctx.rotate(s * 0.5 + wag * 0.4);
      ctx.beginPath(); ctx.ellipse(0, -h * 0.55, len * 0.09, h * 0.62, 0, 0, 7); ctx.fill();
      ctx.restore();
    }
  }
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = Math.max(1.2, len * 0.012);
  ctx.beginPath(); ctx.arc(len * 0.3, 0, h * 0.62, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.4, -h * 0.22, len * 0.045, 0, 7); ctx.fill();
  ctx.fillStyle = '#14181f';
  ctx.beginPath(); ctx.arc(len * 0.415, -h * 0.22, len * 0.026, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.arc(len * 0.5, h * 0.1, len * 0.05, 0.4, 2.4); ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- the scene
function drawSky(ctx, G) {
  const { W, H } = G;
  const dusk = G.dayProgress; // 0 golden hour -> 1 night
  const grad = ctx.createLinearGradient(0, 0, 0, H * TUNING.waterY);
  grad.addColorStop(0, mix('#3a5a8c', '#0d1730', dusk));
  grad.addColorStop(0.45, mix('#c96f5a', '#2c3560', dusk));
  grad.addColorStop(0.8, mix('#f2a65a', '#5a4470', dusk));
  grad.addColorStop(1, mix('#ffd98a', '#8a5a6a', dusk));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H * TUNING.waterY + 2);
  // stars fade in
  if (dusk > 0.25) {
    ctx.fillStyle = '#fff';
    for (const s of G.stars) {
      ctx.globalAlpha = (dusk - 0.25) * 1.2 * (0.5 + 0.5 * Math.sin(G.time * 2 + s.tw));
      ctx.beginPath(); ctx.arc(s.x * W, s.y * H * 0.4, s.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // sun sinking / moon rising
  const sunX = W * 0.68, sunY = H * (0.30 + dusk * 0.17), sunR = H * 0.055;
  const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 5);
  glow.addColorStop(0, `rgba(255,190,100,${0.55 * (1 - dusk)})`);
  glow.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - sunR * 5, sunY - sunR * 5, sunR * 10, sunR * 10);
  ctx.fillStyle = mix('#ffe9b0', '#e8a06a', dusk);
  ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, 7); ctx.fill();
  const moonX = W * 0.86, moonY = H * (0.34 - dusk * 0.2);
  ctx.save();
  ctx.globalAlpha = 0.25 + dusk * 0.75;
  ctx.fillStyle = '#eef2ff';
  ctx.beginPath(); ctx.arc(moonX, moonY, H * 0.032, 0, 7); ctx.fill();
  ctx.fillStyle = mix('#c96f5a', '#141f3d', dusk);
  ctx.beginPath(); ctx.arc(moonX + H * 0.016, moonY - H * 0.008, H * 0.028, 0, 7); ctx.fill();
  ctx.restore();
  // clouds: slow pink ribbons
  ctx.fillStyle = `rgba(255,${Math.round(lerp(205, 150, dusk))},${Math.round(lerp(170, 190, dusk))},0.34)`;
  for (const c of G.clouds) {
    const cx = ((c.x + G.time * c.speed) % 1.25 - 0.12) * W, cy = c.y * H;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(cx + i * c.w * W * 0.22, cy + Math.sin(i * 2.1) * 4, c.w * W * (0.3 - i * 0.04), H * 0.016, 0, 0, 7);
      ctx.fill();
    }
  }
  // ridges + pine shore
  ridge(ctx, G, 0.335, '#4a4a72', 0.012, 3);
  ridge(ctx, G, 0.385, '#33355c', 0.016, 7);
  ctx.fillStyle = mix('#22301f', '#101a14', dusk);
  ctx.beginPath();
  ctx.moveTo(0, H * TUNING.waterY);
  for (let x = 0; x <= W; x += 14) {
    const y = H * (0.425 + Math.sin(x * 0.004 + 2) * 0.008);
    ctx.lineTo(x, y);
    // pine spikes
    ctx.lineTo(x + 5, y - H * (0.02 + ((x * 7919) % 17) / 17 * 0.025));
    ctx.lineTo(x + 10, y);
  }
  ctx.lineTo(W, H * TUNING.waterY);
  ctx.closePath(); ctx.fill();
}
function ridge(ctx, G, base, color, amp, seed) {
  const { W, H } = G;
  ctx.fillStyle = mix(color, '#141c33', G.dayProgress * 0.7);
  ctx.beginPath(); ctx.moveTo(0, H * TUNING.waterY);
  for (let x = 0; x <= W; x += 10) {
    const y = H * base
      - Math.abs(Math.sin(x * 0.0016 + seed)) * H * amp * 3.2
      - Math.sin(x * 0.007 + seed * 2) * H * amp;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H * TUNING.waterY); ctx.closePath(); ctx.fill();
}

function drawWater(ctx, G) {
  const { W, H } = G;
  const top = H * TUNING.waterY, dusk = G.dayProgress;
  const grad = ctx.createLinearGradient(0, top, 0, H);
  grad.addColorStop(0, mix('#e8975a', '#3a4470', dusk));
  grad.addColorStop(0.12, mix('#7a7a8c', '#27355c', dusk));
  grad.addColorStop(0.45, mix('#2e5a6e', '#16283f', dusk));
  grad.addColorStop(1, mix('#122e3d', '#081426', dusk));
  ctx.fillStyle = grad;
  ctx.fillRect(0, top, W, H - top);
  // sun glitter path
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const fy = i / 46;
    const y = top + 4 + fy * H * 0.34;
    const spread = 14 + fy * W * 0.09;
    const x = W * 0.68 + Math.sin(G.time * 1.7 + i * 2.39) * spread;
    const len = (8 + ((i * 37) % 30)) * (0.5 + fy);
    ctx.fillStyle = `rgba(255,${Math.round(lerp(205, 150, dusk))},110,${(1 - fy) * 0.5 * (1 - dusk * 0.75)})`;
    rr(ctx, x - len / 2, y, len, 2.4, 1.2); ctx.fill();
  }
  // moon glitter
  for (let i = 0; i < 26; i++) {
    const fy = i / 26;
    const y = top + 4 + fy * H * 0.26;
    const x = W * 0.86 + Math.sin(G.time * 1.3 + i * 3.1) * (10 + fy * W * 0.05);
    ctx.fillStyle = `rgba(210,225,255,${(1 - fy) * 0.4 * dusk})`;
    rr(ctx, x - 9, y, 18, 2, 1); ctx.fill();
  }
  ctx.restore();
  // gentle surface waves
  ctx.strokeStyle = 'rgba(255,235,200,0.35)'; ctx.lineWidth = 1.6;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = top + 3 + row * 9 + Math.sin(x * 0.02 + G.time * 2 + row * 2) * 2;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.globalAlpha = 0.5 - row * 0.14; ctx.stroke(); ctx.globalAlpha = 1;
  }
  // god rays under the surface
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = W * (0.45 + i * 0.13) + Math.sin(G.time * 0.3 + i) * 18;
    const g2 = ctx.createLinearGradient(x, top, x + W * 0.06, H);
    g2.addColorStop(0, `rgba(255,200,130,${0.10 * (1 - dusk)})`);
    g2.addColorStop(1, 'rgba(255,200,130,0)');
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.moveTo(x, top); ctx.lineTo(x + W * 0.045, top);
    ctx.lineTo(x + W * 0.11, H); ctx.lineTo(x + W * 0.02, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // lake bed: rocks, weed, a sunken rowboat
  ctx.fillStyle = mix('#1c3542', '#0a1626', dusk);
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * 0.965 - Math.abs(Math.sin(x * 0.006 + 1)) * H * 0.02);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  for (const r of G.rocks) {
    ctx.fillStyle = mix('#2c4757', '#132233', dusk);
    ctx.beginPath(); ctx.ellipse(r.x * W, H * 0.975, r.w * W, r.h * H, 0, Math.PI, 7); ctx.fill();
  }
  ctx.strokeStyle = mix('#2f6e52', '#173d2e', dusk); ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const wd of G.weeds) {
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      const bx = wd.x * W + b * 7;
      ctx.moveTo(bx, H * 0.985);
      ctx.quadraticCurveTo(bx + Math.sin(G.time + wd.phase + b) * 10, H * (0.985 - wd.h / 2),
        bx + Math.sin(G.time * 0.8 + wd.phase + b * 2) * 18, H * (0.985 - wd.h));
      ctx.stroke();
    }
  }
  // bubbles
  ctx.fillStyle = 'rgba(220,240,255,0.5)';
  for (const b of G.bubbles) {
    ctx.beginPath(); ctx.arc(b.x * W, b.y * H, b.r, 0, 7); ctx.fill();
  }
}

function drawAmbientFish(ctx, G) {
  const { W, H } = G;
  const top = H * TUNING.waterY;
  for (const f of G.ambient) {
    const x = f.x * W, y = top + f.depth * (H - top) * 0.92;
    ctx.save();
    ctx.globalAlpha = 0.55 + f.depth * 0.3;
    ctx.translate(x, y + Math.sin(G.time * 1.4 + f.phase) * 5);
    drawFish(ctx, f.species, f.len * W, G.time + f.phase, f.dir < 0);
    ctx.restore();
  }
}

function drawDockAndAngler(ctx, G) {
  const { W, H } = G;
  const top = H * TUNING.waterY;
  const dockY = top - H * 0.012;
  // posts
  ctx.fillStyle = '#4a3421';
  for (const fx of [0.015, 0.09, 0.165, 0.225]) ctx.fillRect(W * fx, dockY, W * 0.014, H * 0.14);
  // planks
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#6e4c2c' : '#7d5834';
    rr(ctx, W * 0.005 + i * W * 0.034, dockY - H * 0.014, W * 0.032, H * 0.016, 3); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,200,140,0.25)';
  ctx.fillRect(0, dockY - H * 0.014, W * 0.245, 2);
  // lantern on a post: the dock's warm heart
  const lx = W * 0.045, ly = dockY - H * 0.115;
  ctx.fillStyle = '#3c2a18'; ctx.fillRect(lx - 3, ly, 6, H * 0.105);
  const flicker = 0.85 + Math.sin(G.time * 9) * 0.08 + Math.sin(G.time * 23) * 0.05;
  const lg = ctx.createRadialGradient(lx, ly - 8, 2, lx, ly - 8, H * 0.16);
  lg.addColorStop(0, `rgba(255,190,90,${0.5 * flicker})`); lg.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = lg; ctx.fillRect(lx - H * 0.16, ly - H * 0.17, H * 0.32, H * 0.32);
  ctx.fillStyle = '#2c1e10'; rr(ctx, lx - 11, ly - 26, 22, 30, 5); ctx.fill();
  ctx.fillStyle = `rgba(255,${Math.round(205 * flicker)},120,0.95)`;
  rr(ctx, lx - 7, ly - 21, 14, 20, 4); ctx.fill();
  // tackle box + bucket of the day's catch
  ctx.fillStyle = '#8c3b2e'; rr(ctx, W * 0.095, dockY - H * 0.045, W * 0.045, H * 0.032, 4); ctx.fill();
  ctx.fillStyle = '#6e2c21'; rr(ctx, W * 0.095, dockY - H * 0.045, W * 0.045, H * 0.01, 4); ctx.fill();
  ctx.fillStyle = '#5a6a72';
  ctx.beginPath();
  ctx.moveTo(W * 0.205, dockY - H * 0.05); ctx.lineTo(W * 0.24, dockY - H * 0.05);
  ctx.lineTo(W * 0.235, dockY - H * 0.012); ctx.lineTo(W * 0.21, dockY - H * 0.012);
  ctx.closePath(); ctx.fill();
  if (G.caughtCount > 0) { // tails sticking out of the bucket
    ctx.save(); ctx.translate(W * 0.222, dockY - H * 0.052); ctx.rotate(-0.7);
    drawFish(ctx, G.lastSpecies || G.ambient[0].species, W * 0.034, G.time);
    ctx.restore();
  }
  // ---- the angler
  const ax = W * TUNING.dockX, ay = dockY - H * 0.014; // feet
  const s = H / 900;
  const lean = G.state === 'reeling' ? -0.1 - G.tension / 100 * 0.14
    : G.state === 'charging' ? 0.12 + G.power * 0.16
    : Math.sin(G.time * 1.1) * 0.015;
  ctx.save();
  ctx.translate(ax, ay);
  // legs + boots
  ctx.strokeStyle = '#33404f'; ctx.lineWidth = 13 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -62 * s); ctx.lineTo(-14 * s, -4 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -62 * s); ctx.lineTo(17 * s, -4 * s); ctx.stroke();
  ctx.fillStyle = '#241a10';
  rr(ctx, -26 * s, -9 * s, 24 * s, 9 * s, 4 * s); ctx.fill();
  rr(ctx, 8 * s, -9 * s, 24 * s, 9 * s, 4 * s); ctx.fill();
  ctx.save();
  ctx.rotate(lean);
  // coat
  const coat = ctx.createLinearGradient(0, -150 * s, 0, -55 * s);
  coat.addColorStop(0, '#b5533c'); coat.addColorStop(1, '#8c3b2a');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17 * s, -58 * s);
  ctx.quadraticCurveTo(-21 * s, -118 * s, -12 * s, -140 * s);
  ctx.quadraticCurveTo(0, -150 * s, 13 * s, -140 * s);
  ctx.quadraticCurveTo(20 * s, -112 * s, 16 * s, -58 * s);
  ctx.quadraticCurveTo(0, -50 * s, -17 * s, -58 * s);
  ctx.fill();
  ctx.fillStyle = '#e8c88a'; // scarf
  rr(ctx, -13 * s, -146 * s, 27 * s, 11 * s, 5 * s); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12 * s, -136 * s); ctx.lineTo(-4 * s, -136 * s);
  ctx.lineTo(-8 * s, -104 * s + Math.sin(G.time * 2.2) * 3 * s); ctx.closePath(); ctx.fill();
  // head + hat
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(2 * s, -158 * s, 15 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.beginPath(); ctx.ellipse(2 * s, -168 * s, 24 * s, 6 * s, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(2 * s, -169 * s, 14 * s, Math.PI, 7); ctx.fill();
  ctx.fillStyle = '#33404f';
  ctx.beginPath(); ctx.arc(9 * s, -157 * s, 2.2 * s, 0, 7); ctx.fill();
  // arms to the rod grip
  const grip = rodGrip(G);
  ctx.strokeStyle = '#9c4630'; ctx.lineWidth = 11 * s;
  ctx.beginPath(); ctx.moveTo(8 * s, -132 * s);
  ctx.quadraticCurveTo(26 * s, -118 * s, grip.x - ax, grip.y - ay + 58 * s - 58 * s);
  ctx.stroke();
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(grip.x - ax, grip.y - ay, 6.5 * s, 0, 7); ctx.fill();
  ctx.restore();
  ctx.restore();
  drawRod(ctx, G);
}

export function rodGrip(G) {
  return { x: G.W * TUNING.dockX + G.H * 0.045, y: G.H * TUNING.waterY - G.H * 0.145 };
}
export function rodTip(G) {
  const grip = rodGrip(G);
  const bend = G.state === 'reeling' ? G.tension / 100 * 0.5
    : G.state === 'charging' ? -G.power * 0.35
    : G.state === 'casting' ? 0.45 : 0.06 + Math.sin(G.time * 1.3) * 0.02;
  const len = G.H * 0.34;
  const ang = -0.72 + bend * 0.55;
  return {
    x: grip.x + Math.cos(ang) * len,
    y: grip.y + Math.sin(ang) * len + bend * G.H * 0.05,
    grip, bend,
  };
}
function drawRod(ctx, G) {
  const { grip, x: tx, y: ty, bend } = rodTip(G);
  const s = G.H / 900;
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - G.H * 0.03, grip.y + G.H * 0.022);
  ctx.quadraticCurveTo(grip.x + (tx - grip.x) * 0.55, grip.y + (ty - grip.y) * 0.4 - bend * G.H * 0.03, tx, ty);
  ctx.stroke();
  ctx.strokeStyle = '#c9a35f'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo(grip.x + (tx - grip.x) * 0.55, grip.y + (ty - grip.y) * 0.4 - bend * G.H * 0.03, tx, ty);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#c9ccd0';
  ctx.beginPath(); ctx.arc(grip.x + 4 * s, grip.y + 13 * s, 9 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a6a72';
  ctx.beginPath(); ctx.arc(grip.x + 4 * s, grip.y + 13 * s, 4.5 * s, 0, 7); ctx.fill();
  if (G.state === 'reeling' && G.reeling) {
    const a = G.time * 14;
    ctx.strokeStyle = '#e8c88a'; ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(grip.x + 4 * s, grip.y + 13 * s);
    ctx.lineTo(grip.x + 4 * s + Math.cos(a) * 13 * s, grip.y + 13 * s + Math.sin(a) * 13 * s);
    ctx.stroke();
  }
}

function drawLineAndBobber(ctx, G) {
  const { W, H } = G;
  const top = H * TUNING.waterY;
  const tip = rodTip(G);
  ctx.lineCap = 'round';
  if (G.state === 'aim' || G.state === 'charging' || G.state === 'title') {
    // lure dangling from the tip, swaying
    const lx = tip.x + Math.sin(G.time * 1.6) * 8, ly = tip.y + H * 0.075;
    ctx.strokeStyle = 'rgba(240,240,230,0.75)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(lx, ly); ctx.stroke();
    drawBobber(ctx, lx, ly, H, 0);
    if (G.state !== 'title') { // aim marker on the water
      const ax = G.aimX * W;
      ctx.strokeStyle = 'rgba(255,220,150,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(ax, top + 6, 26 + Math.sin(G.time * 4) * 4, 7, 0, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(ax, top + 6, 10, 3.4, 0, 0, 7); ctx.stroke();
    }
    return;
  }
  if (G.state === 'casting' && G.castAnim) {
    const a = G.castAnim;
    ctx.strokeStyle = 'rgba(240,240,230,0.8)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + a.x) / 2, Math.min(tip.y, a.y) - H * 0.06, a.x, a.y);
    ctx.stroke();
    drawBobber(ctx, a.x, a.y, H, 0);
    return;
  }
  if (G.bobber && (G.state === 'waiting' || G.state === 'bite')) {
    const b = G.bobber;
    const dip = G.state === 'bite' ? H * 0.016 : Math.sin(G.time * 2.4) * 3 + (G.nibble > 0 ? 5 : 0);
    ctx.strokeStyle = 'rgba(240,240,230,0.75)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) + H * 0.05, b.x, b.y + dip);
    ctx.stroke();
    // hook + bait below the surface, and the curious fish if one is near
    ctx.strokeStyle = 'rgba(240,240,230,0.5)';
    ctx.beginPath(); ctx.moveTo(b.x, b.y + dip); ctx.lineTo(b.x, b.y + dip + H * 0.055); ctx.stroke();
    if (G.upgrades.bait > 0) {
      const gg = ctx.createRadialGradient(b.x, b.y + H * 0.06, 1, b.x, b.y + H * 0.06, 26 + G.upgrades.bait * 10);
      gg.addColorStop(0, 'rgba(160,255,190,0.55)'); gg.addColorStop(1, 'rgba(160,255,190,0)');
      ctx.fillStyle = gg; ctx.fillRect(b.x - 60, b.y, 120, 120);
    }
    drawBobber(ctx, b.x, b.y + dip, H, G.state === 'bite' ? 1 : 0);
    if (G.state === 'bite') {
      const pop = 1 + Math.sin(G.time * 18) * 0.12;
      ctx.save(); ctx.translate(b.x, b.y - H * 0.075); ctx.scale(pop, pop);
      ctx.fillStyle = '#e8483c';
      ctx.beginPath(); ctx.arc(0, 0, H * 0.026, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, '!', 0, 1, { size: H * 0.034, color: '#fff', weight: 900, align: 'center' });
      ctx.restore();
    }
    return;
  }
  if (G.state === 'reeling' && G.fight) {
    const f = G.fight;
    ctx.strokeStyle = G.tension > 78 ? 'rgba(255,120,100,0.95)' : 'rgba(240,240,230,0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    const sag = (1 - G.tension / 100) * H * 0.05;
    ctx.quadraticCurveTo((tip.x + f.x) / 2, (tip.y + f.y) / 2 + sag, f.x, f.y);
    ctx.stroke();
  }
}
function drawBobber(ctx, x, y, H, alarm) {
  const r = Math.max(7, H * 0.011);
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#f3ead8';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.fillStyle = alarm ? '#ff2e1f' : '#d93a2b';
  ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, 7); ctx.fill();
  ctx.fillStyle = '#2c2c34'; ctx.fillRect(-1.5, -r - H * 0.014, 3, H * 0.014);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(0, -r - H * 0.016, 3.4, 0, 7); ctx.fill();
  ctx.restore();
}

function drawFightFish(ctx, G) {
  if (G.state !== 'reeling' || !G.fight) return;
  const f = G.fight;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  const len = G.W * (0.055 + Math.min(f.kg, 14) * 0.0075);
  if (f.species.tier >= 2) { // rare fish shine through the water
    const gg = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.9);
    gg.addColorStop(0, f.species.tier === 3 ? 'rgba(255,205,90,0.4)' : 'rgba(140,200,255,0.35)');
    gg.addColorStop(1, 'rgba(255,205,90,0)');
    ctx.fillStyle = gg; ctx.fillRect(-len, -len * 0.7, len * 2, len * 1.4);
  }
  drawFish(ctx, f.species, len, G.time * 2.2, f.dir < 0);
  ctx.restore();
}

function drawParticles(ctx, G) {
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(230,245,255,${0.55 * (1 - r.age / r.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, 7);
    ctx.stroke();
  }
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of G.floaters) {
    text(ctx, f.str, f.x, f.y - f.age * 42, {
      size: f.size, color: f.color, weight: 800, align: 'center',
      alpha: Math.max(0, 1 - f.age / f.life),
    });
  }
}

// ---------------------------------------------------------------- HUD & panels
function button(ctx, G, id, x, y, w, h, label, { primary = false, disabled = false, size = 16 } = {}) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = disabled ? 'rgba(70,80,95,0.55)'
    : primary ? (hover ? '#e8a83c' : '#d99426')
    : hover ? 'rgba(70,95,125,0.9)' : 'rgba(38,54,78,0.85)';
  ctx.fill();
  ctx.strokeStyle = primary ? 'rgba(255,230,170,0.8)' : 'rgba(255,214,150,0.4)';
  ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, {
    size, color: disabled ? '#9aa4b2' : primary ? '#2c1c08' : '#f3ead8', weight: 800, align: 'center',
  });
  G.uiButtons.push({ id, x, y, w, h, disabled });
}

function drawHUD(ctx, G) {
  const { W, H } = G;
  if (G.state === 'title') return;
  panel(ctx, 14, 12, W - 28, 54, 0.72);
  const y = 39;
  // coins
  ctx.fillStyle = '#e8b13c'; ctx.beginPath(); ctx.arc(42, y, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#b97e14'; ctx.beginPath(); ctx.arc(42, y, 9.5, 0, 7); ctx.fill();
  text(ctx, '¢', 42, y + 1, { size: 15, color: '#ffe9b0', weight: 900, align: 'center' });
  text(ctx, `${G.coins}`, 64, y, { size: 22, weight: 800 });
  text(ctx, 'coins', 64 + ctx.measureText(`${G.coins}`).width + 34, y + 2, { size: 13, color: '#c9bda3', weight: 600 });
  // catch count — the counted catch, front and centre
  const cx = W * 0.30;
  text(ctx, `🐟 ${G.caughtCount} caught`, cx, y, { size: 20, weight: 800 });
  text(ctx, `${G.totalKg.toFixed(1)} kg total${G.bestKg ? ` · best ${G.bestKg.toFixed(1)} kg` : ''}`,
    cx + 150, y + 2, { size: 13, color: '#c9bda3' });
  // goal progress
  const gx = W * 0.56, gw = W * 0.20;
  text(ctx, `Day's worth  ${G.earned} / ${TUNING.goalCoins}¢`, gx, y - 13, { size: 13, color: '#e8dcc0' });
  rr(ctx, gx, y + 2, gw, 11, 6); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  rr(ctx, gx, y + 2, gw * Math.min(1, G.earned / TUNING.goalCoins), 11, 6);
  ctx.fillStyle = G.earned >= TUNING.goalCoins ? '#7fc46a' : '#e8a83c'; ctx.fill();
  // clock: dusk dial
  const remain = Math.max(0, TUNING.daySeconds - G.dayTime);
  const mm = Math.floor(remain / 60), ss = String(Math.floor(remain % 60)).padStart(2, '0');
  text(ctx, G.freePlay ? '🌙 free' : `🌇 ${mm}:${ss}`, W - 238, y, { size: 16, weight: 700 });
  button(ctx, G, 'log', W - 150, 20, 62, 38, '📖 Log', { size: 14 });
  button(ctx, G, 'shop', W - 80, 20, 62, 38, '🛒 Shop', { size: 14 });

  // hint line
  const hints = {
    aim: 'Move mouse to aim · hold CLICK or SPACE to charge, release to cast',
    charging: 'Release to cast — deeper water hides bigger fish!',
    casting: '',
    waiting: 'Wait for the bobber… watch for the !',
    bite: 'STRIKE! Click or press SPACE!',
    reeling: 'HOLD to reel · RELEASE when it runs — keep tension out of the red!',
    caught: '',
    dayend: '',
  };
  if (hints[G.state]) {
    const str = hints[G.state];
    ctx.font = `700 17px ${FONT}`;
    const w = ctx.measureText(str).width + 36;
    panel(ctx, W / 2 - w / 2, H - 52, w, 38, 0.66);
    text(ctx, str, W / 2, H - 33, { size: 17, align: 'center', color: '#ffe9c4' });
  }
  // cast power
  if (G.state === 'charging') {
    const w = W * 0.34, x = W / 2 - w / 2, yy = H * 0.80;
    panel(ctx, x - 14, yy - 30, w + 28, 58, 0.75);
    text(ctx, 'CAST POWER', W / 2, yy - 14, { size: 13, color: '#e8dcc0', align: 'center', weight: 800 });
    rr(ctx, x, yy, w, 16, 8); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fc46a'); grad.addColorStop(0.65, '#e8a83c'); grad.addColorStop(1, '#e8483c');
    rr(ctx, x, yy, w * G.power, 16, 8); ctx.fillStyle = grad; ctx.fill();
  }
  // fight meters
  if (G.state === 'reeling' && G.fight) {
    const w = W * 0.40, x = W / 2 - w / 2, yy = H * 0.115;
    panel(ctx, x - 16, yy - 16, w + 32, 112, 0.78);
    const f = G.fight;
    text(ctx, `${f.species.name} · ${f.kg.toFixed(1)} kg`, W / 2, yy + 2,
      { size: 18, weight: 800, align: 'center', color: TIER_COLORS[f.species.tier] });
    text(ctx, 'TENSION', x, yy + 26, { size: 12, color: '#c9bda3', weight: 800 });
    rr(ctx, x + 78, yy + 18, w - 78, 15, 7); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    const t = G.tension / 100;
    rr(ctx, x + 78, yy + 18, (w - 78) * Math.min(1, t), 15, 7);
    ctx.fillStyle = t > 0.78 ? '#e8483c' : t > 0.55 ? '#e8a83c' : '#7fc46a'; ctx.fill();
    ctx.fillStyle = 'rgba(232,72,60,0.5)';
    ctx.fillRect(x + 78 + (w - 78) * 0.85, yy + 18, (w - 78) * 0.15, 15);
    text(ctx, 'DISTANCE', x, yy + 52, { size: 12, color: '#c9bda3', weight: 800 });
    rr(ctx, x + 78, yy + 44, w - 78, 15, 7); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    rr(ctx, x + 78, yy + 44, (w - 78) * (1 - f.distance), 15, 7);
    ctx.fillStyle = '#5aa7e8'; ctx.fill();
    if (f.running) text(ctx, 'IT RUNS! Let go!', W / 2, yy + 82,
      { size: 16, weight: 900, align: 'center', color: '#ff9a8a' });
  }
  if (G.toast && G.time < G.toast.until) {
    ctx.font = `800 19px ${FONT}`;
    const w = ctx.measureText(G.toast.str).width + 44;
    panel(ctx, W / 2 - w / 2, H * 0.16, w, 44, 0.85);
    text(ctx, G.toast.str, W / 2, H * 0.16 + 23, { size: 19, align: 'center', color: '#ffe9c4' });
  }
}

function drawCatchCard(ctx, G) {
  if (G.state !== 'caught' || !G.lastCatch) return;
  const { W, H } = G;
  const c = G.lastCatch;
  const w = Math.min(560, W * 0.52), h = 300;
  const x = W / 2 - w / 2, y = H * 0.20;
  const pop = Math.min(1, (G.time - c.at) * 3.2);
  ctx.save();
  ctx.translate(W / 2, y + h / 2);
  const sc = 0.8 + 0.2 * (1 - Math.pow(1 - pop, 3));
  ctx.scale(sc, sc);
  ctx.translate(-W / 2, -(y + h / 2));
  panel(ctx, x, y, w, h, 0.92);
  // tier ribbon
  rr(ctx, x, y, w, 40, 14); ctx.fillStyle = TIER_COLORS[c.species.tier]; ctx.fill();
  ctx.fillRect(x, y + 26, w, 14);
  text(ctx, c.isRecord ? '★ NEW RECORD ★' : `${TIER_NAMES[c.species.tier].toUpperCase()} CATCH!`,
    W / 2, y + 21, { size: 19, weight: 900, align: 'center', color: '#1c2432' });
  // the fish, big and proud, over a splash ring
  ctx.strokeStyle = 'rgba(160,210,240,0.5)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(W / 2, y + 138, w * 0.34, 26, 0, 0, 7); ctx.stroke();
  ctx.save(); ctx.translate(W / 2, y + 118); ctx.rotate(Math.sin(G.time * 5) * 0.05);
  drawFish(ctx, c.species, w * 0.44, G.time * 1.6);
  ctx.restore();
  text(ctx, c.species.name, W / 2, y + 196, { size: 30, weight: 900, align: 'center' });
  text(ctx, `${c.kg.toFixed(2)} kg · ${c.cm} cm · sold for ${c.coins}¢`,
    W / 2, y + 228, { size: 18, align: 'center', color: '#ffd98a' });
  text(ctx, c.species.blurb, W / 2, y + 254, { size: 14.5, align: 'center', color: '#c9d4e2', weight: 500 });
  text(ctx, `Catch #${G.caughtCount} of the day`, W / 2, y + 278, { size: 13, align: 'center', color: '#93a5ba' });
  ctx.restore();
}

function drawLogPanel(ctx, G) {
  const { W, H } = G;
  ctx.fillStyle = 'rgba(6,10,18,0.55)'; ctx.fillRect(0, 0, W, H);
  const w = Math.min(720, W * 0.72), h = Math.min(600, H * 0.82);
  const x = W / 2 - w / 2, y = H / 2 - h / 2;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, '📖  Catch Log — what the day was worth', x + 28, y + 36, { size: 23, weight: 900 });
  button(ctx, G, 'close', x + w - 96, y + 16, 76, 38, 'Close ✕', { size: 14 });
  text(ctx, `${G.caughtCount} fish · ${G.totalKg.toFixed(1)} kg · earned ${G.earned}¢ of ${TUNING.goalCoins}¢ goal · ${G.coins}¢ in pocket`,
    x + 28, y + 66, { size: 15, color: '#ffd98a' });
  if (G.log.length === 0) {
    text(ctx, 'Nothing yet. The lake is waiting — cast your first line!', x + 28, y + 120, { size: 17, color: '#c9d4e2' });
  }
  const rows = G.log.slice(-9).reverse();
  rows.forEach((c, i) => {
    const ry = y + 104 + i * 52;
    if (i % 2 === 0) { rr(ctx, x + 16, ry - 22, w - 32, 46, 9); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill(); }
    ctx.save(); ctx.translate(x + 72, ry); drawFish(ctx, c.species, 74, G.time + i); ctx.restore();
    text(ctx, c.species.name, x + 140, ry - 9, { size: 17, weight: 800, color: TIER_COLORS[c.species.tier] });
    text(ctx, `${TIER_NAMES[c.species.tier]} · ${c.kg.toFixed(2)} kg · ${c.cm} cm`, x + 140, ry + 12, { size: 13.5, color: '#b9c6d8', weight: 500 });
    text(ctx, `+${c.coins}¢`, x + w - 36, ry, { size: 18, weight: 800, align: 'right', color: '#ffd98a' });
  });
  // species checklist
  const seen = new Set(G.log.map((c) => c.species.id));
  text(ctx, `Species found: ${seen.size} / 10${seen.size === 10 ? ' — the whole lake!' : ''}`,
    x + 28, y + h - 26, { size: 15, color: '#93e0a8', weight: 700 });
}

function drawShopPanel(ctx, G) {
  const { W, H } = G;
  ctx.fillStyle = 'rgba(6,10,18,0.55)'; ctx.fillRect(0, 0, W, H);
  const w = Math.min(760, W * 0.76), h = Math.min(540, H * 0.8);
  const x = W / 2 - w / 2, y = H / 2 - h / 2;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, '🛒  Tackle Shop', x + 28, y + 38, { size: 25, weight: 900 });
  text(ctx, `You have ${G.coins}¢ — sell fish, buy better gear, catch the legends.`,
    x + 28, y + 68, { size: 15, color: '#ffd98a' });
  button(ctx, G, 'close', x + w - 96, y + 16, 76, 38, 'Close ✕', { size: 14 });
  UPGRADES.forEach((up, i) => {
    const ry = y + 104 + i * 128;
    const lvl = G.upgrades[up.id];
    rr(ctx, x + 20, ry, w - 40, 112, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.22)'; ctx.stroke();
    // icon
    ctx.save(); ctx.translate(x + 76, ry + 56);
    if (up.icon === 'rod') {
      ctx.strokeStyle = '#c9a35f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-26, 30); ctx.quadraticCurveTo(6, -6, 30, -34); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,240,230,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(30, -34); ctx.lineTo(30, 6); ctx.stroke();
      drawBobber(ctx, 30, 10, 600, 0);
    } else if (up.icon === 'line') {
      ctx.strokeStyle = '#a8c8e8'; ctx.lineWidth = 3;
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(0, 0, 26 - k * 6, 0, 7); ctx.stroke(); }
      ctx.fillStyle = '#e8b13c'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
    } else {
      const gg = ctx.createRadialGradient(0, 0, 2, 0, 0, 40);
      gg.addColorStop(0, 'rgba(160,255,190,0.75)'); gg.addColorStop(1, 'rgba(160,255,190,0)');
      ctx.fillStyle = gg; ctx.fillRect(-42, -42, 84, 84);
      ctx.fillStyle = '#b8ffc9';
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 17, 0.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#2c5a3c'; ctx.beginPath(); ctx.arc(4, -8, 3, 0, 7); ctx.fill();
    }
    ctx.restore();
    text(ctx, up.name, x + 132, ry + 30, { size: 20, weight: 900 });
    // level pips
    for (let k = 0; k < up.max; k++) {
      ctx.fillStyle = k < lvl ? '#e8b13c' : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(x + 140 + k * 22, ry + 56, 7, 0, 7); ctx.fill();
    }
    text(ctx, lvl >= up.max ? 'Fully upgraded — the best on the lake.' : up.desc[lvl],
      x + 132, ry + 84, { size: 14.5, color: '#c9d4e2', weight: 500 });
    if (lvl < up.max) {
      const cost = up.costs[lvl];
      button(ctx, G, `buy:${up.id}`, x + w - 196, ry + 30, 150, 52,
        `Buy · ${cost}¢`, { primary: G.coins >= cost, disabled: G.coins < cost, size: 17 });
    } else {
      text(ctx, 'MAX', x + w - 120, ry + 56, { size: 20, weight: 900, align: 'center', color: '#7fc46a' });
    }
  });
  text(ctx, 'Tip: Glow Bait is how the Moonmoth Fish and The Dusk King find you.',
    x + 28, y + h - 24, { size: 14, color: '#93a5ba', weight: 500 });
}

function drawTitle(ctx, G) {
  const { W, H } = G;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(8,14,28,0.42)');
  grad.addColorStop(0.55, 'rgba(8,14,28,0.05)');
  grad.addColorStop(1, 'rgba(8,14,28,0.5)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  const bob = Math.sin(G.time * 1.2) * 5;
  text(ctx, 'DUSKWATER', W / 2, H * 0.155 + bob, { size: Math.min(92, W * 0.075), weight: 900, align: 'center', color: '#ffe9c4' });
  text(ctx, 'A N G L E R', W / 2, H * 0.155 + Math.min(92, W * 0.075) * 0.72 + bob,
    { size: Math.min(40, W * 0.034), weight: 800, align: 'center', color: '#ffb37a' });
  text(ctx, 'One lake. One dusk. Ten species — and something crowned in the deep.',
    W / 2, H * 0.335 + bob, { size: 19, align: 'center', color: '#f3ead8', weight: 600 });
  const w = Math.min(640, W * 0.6), x = W / 2 - w / 2, y = H * 0.60;
  panel(ctx, x, y, w, 196, 0.82);
  const lines = [
    ['🎯  Aim', 'mouse moves the marker · hold CLICK / SPACE, release to cast'],
    ['❗  Strike', 'when the bobber plunges and ! pops — click fast!'],
    ['🎣  Reel', 'hold to reel, release when it runs · red tension = snapped line'],
    ['🛒  Grow', 'sell your catch, buy rod, line and glow bait · earn 350¢ by dark'],
  ];
  lines.forEach(([a, b], i) => {
    text(ctx, a, x + 30, y + 34 + i * 40, { size: 17, weight: 900, color: '#ffd98a' });
    text(ctx, b, x + 128, y + 34 + i * 40, { size: 15.5, color: '#e6dcc6', weight: 500 });
  });
  button(ctx, G, 'start', W / 2 - 150, H * 0.855, 300, 60, '▶  Start fishing', { primary: true, size: 22 });
  text(ctx, 'Keyboard + mouse · M sound · L log · B shop · P pause',
    W / 2, H * 0.855 + 86, { size: 13.5, align: 'center', color: '#c9bda3' });
}

function drawDayEnd(ctx, G) {
  const { W, H } = G;
  ctx.fillStyle = 'rgba(5,8,16,0.62)'; ctx.fillRect(0, 0, W, H);
  const w = Math.min(620, W * 0.62), h = 470;
  const x = W / 2 - w / 2, y = H / 2 - h / 2;
  panel(ctx, x, y, w, h, 0.96);
  const win = G.earned >= TUNING.goalCoins;
  text(ctx, win ? '🌙 A day well fished!' : '🌙 Night falls on the lake',
    W / 2, y + 48, { size: 32, weight: 900, align: 'center', color: '#ffe9c4' });
  text(ctx, win
    ? `You beat the day's worth — ${G.earned}¢ earned. The dock lantern approves.`
    : `You earned ${G.earned}¢ of the ${TUNING.goalCoins}¢ day's worth. The fish keep their secrets… this time.`,
    W / 2, y + 86, { size: 15.5, align: 'center', color: '#c9d4e2', weight: 500 });
  const stats = [
    ['Fish caught', `${G.caughtCount}`],
    ['Total weight', `${G.totalKg.toFixed(1)} kg`],
    ['Biggest catch', G.bestName ? `${G.bestName} · ${G.bestKg.toFixed(1)} kg` : '—'],
    ['Species found', `${new Set(G.log.map((c) => c.species.id)).size} / 10`],
    ['Coins in pocket', `${G.coins}¢`],
  ];
  stats.forEach(([k, v], i) => {
    const ry = y + 138 + i * 42;
    if (i % 2 === 0) { rr(ctx, x + 28, ry - 19, w - 56, 38, 8); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill(); }
    text(ctx, k, x + 48, ry, { size: 16.5, color: '#c9bda3' });
    text(ctx, v, x + w - 48, ry, { size: 17.5, weight: 800, align: 'right' });
  });
  // best fish portrait
  if (G.bestSpecies) {
    ctx.save(); ctx.translate(W / 2, y + 372);
    drawFish(ctx, G.bestSpecies, w * 0.44, G.time);
    ctx.restore();
  }
  button(ctx, G, 'again', W / 2 - 252, y + h - 66, 240, 50, '↻  Fish another dusk', { primary: true, size: 17 });
  button(ctx, G, 'freeplay', W / 2 + 12, y + h - 66, 240, 50, '🌙  Keep fishing free', { size: 17 });
}

export function draw(ctx, G) {
  G.uiButtons = [];
  drawSky(ctx, G);
  drawWater(ctx, G);
  drawAmbientFish(ctx, G);
  drawFightFish(ctx, G);
  drawDockAndAngler(ctx, G);
  drawLineAndBobber(ctx, G);
  drawParticles(ctx, G);
  drawHUD(ctx, G);
  drawCatchCard(ctx, G);
  if (G.panel === 'log') drawLogPanel(ctx, G);
  if (G.panel === 'shop') drawShopPanel(ctx, G);
  if (G.state === 'title') drawTitle(ctx, G);
  if (G.state === 'dayend') drawDayEnd(ctx, G);
  if (G.paused && G.state !== 'title') {
    ctx.fillStyle = 'rgba(5,8,16,0.55)'; ctx.fillRect(0, 0, G.W, G.H);
    text(ctx, '⏸ Paused', G.W / 2, G.H / 2 - 16, { size: 42, weight: 900, align: 'center', color: '#ffe9c4' });
    text(ctx, 'Press P to keep fishing', G.W / 2, G.H / 2 + 28, { size: 17, align: 'center', color: '#c9d4e2' });
  }
  if (G.vignette) { // soft edges, drawn last
    const vg = ctx.createRadialGradient(G.W / 2, G.H / 2, G.H * 0.55, G.W / 2, G.H / 2, G.H * 1.05);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,8,16,0.38)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, G.W, G.H);
  }
}
