// Painting the shoal. Everything is drawn with canvas paths — sky that
// follows the clock, layered water, a lantern-lit jetty, fish with real
// silhouettes, and the parchment panels for log, stall and journal.
// Coordinates are designed at 1280x720 and scaled to the window.

import { WATER_TOP, clockLabel, clamp, lerp, spot, creelValue, orderBonus } from './world.js';
import { SPECIES, RARITY_NAMES, RARITY_COLOURS, TACKLE, speciesById } from './species.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const WATER_Y = WATER_TOP * VIEW_H;

const SKY_STOPS = [
  // hour, top, horizon, waterTop, waterDeep, sunColour
  [6,  '#2c3e63', '#e8a06a', '#2e5a74', '#10283e', '#ffb36b'],
  [8,  '#5a8fc0', '#cfe4ee', '#3d7d9c', '#173d57', '#ffe9b0'],
  [12, '#4a90c8', '#d8eef4', '#2f7fa8', '#123a56', '#fff3c4'],
  [16, '#5a84b8', '#f0d9a8', '#35708e', '#14344c', '#ffd98a'],
  [19, '#3c3f6e', '#e87a52', '#2c5570', '#0e2438', '#ff9a5c'],
  [20, '#23264a', '#8a5a72', '#1e4258', '#0a1c2e', '#e87a6a'],
  [21, '#141830', '#3c3f63', '#16324a', '#071626', '#c8d4f0'],
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mixHex(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  const c = ca.map((v, i) => Math.round(lerp(v, cb[i], t)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function palette(hour) {
  const stops = SKY_STOPS;
  if (hour <= stops[0][0]) return stops[0].slice(1);
  for (let i = 1; i < stops.length; i++) {
    if (hour <= stops[i][0]) {
      const [h0, ...a] = stops[i - 1];
      const [h1, ...b] = stops[i];
      const t = (hour - h0) / (h1 - h0);
      return a.map((c, j) => mixHex(c, b[j], t));
    }
  }
  return stops[stops.length - 1].slice(1);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = '600') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

export function drawFishShape(ctx, sp, x, y, len, dir, phase, alpha = 1, silhouette = false) {
  const h = len * (sp.id === 'ray' ? 0.16 : sp.id === 'eel' ? 0.14 : 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const wiggle = Math.sin(phase) * len * 0.06;
  const body = silhouette ? '#1a2c3e' : sp.body;
  const fin = silhouette ? '#142434' : sp.fin;
  const belly = silhouette ? '#22384c' : sp.belly;

  if (sp.id === 'boot') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-len * 0.18, -len * 0.42);
    ctx.lineTo(len * 0.10, -len * 0.42);
    ctx.lineTo(len * 0.12, len * 0.05);
    ctx.quadraticCurveTo(len * 0.52, len * 0.10, len * 0.52, len * 0.30);
    ctx.lineTo(-len * 0.18, len * 0.30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = fin;
    ctx.fillRect(-len * 0.18, len * 0.24, len * 0.70, len * 0.10);
    ctx.restore();
    return;
  }
  if (sp.id === 'squid') {
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.quadraticCurveTo(len * 0.1, -h * 1.1, -len * 0.25, -h * 0.5);
    ctx.quadraticCurveTo(-len * 0.35, 0, -len * 0.25, h * 0.5);
    ctx.quadraticCurveTo(len * 0.1, h * 1.1, len * 0.5, 0);
    ctx.fill();
    ctx.strokeStyle = fin;
    ctx.lineWidth = Math.max(1.5, len * 0.035);
    for (let i = 0; i < 5; i++) {
      const yy = -h * 0.5 + i * h * 0.25;
      ctx.beginPath();
      ctx.moveTo(-len * 0.28, yy);
      ctx.quadraticCurveTo(-len * 0.55, yy + Math.sin(phase + i) * len * 0.08, -len * 0.72, yy * 1.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#10181f';
    ctx.beginPath(); ctx.arc(len * 0.18, -h * 0.2, Math.max(1.6, len * 0.045), 0, 7); ctx.fill();
    ctx.restore();
    return;
  }

  // Tail fin, swept by the swim wiggle.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.quadraticCurveTo(-len * 0.62, -h * 0.95 + wiggle, -len * 0.58, wiggle * 0.4);
  ctx.quadraticCurveTo(-len * 0.62, h * 0.95 + wiggle, -len * 0.38, 0);
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.18, -h, -len * 0.20, -h * 0.72);
  ctx.quadraticCurveTo(-len * 0.44, -h * 0.25, -len * 0.44, 0);
  ctx.quadraticCurveTo(-len * 0.44, h * 0.25, -len * 0.20, h * 0.72);
  ctx.quadraticCurveTo(len * 0.18, h, len * 0.52, 0);
  ctx.fill();
  // Dorsal fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -h * 0.78);
  ctx.quadraticCurveTo(-len * 0.05, -h * 1.45, -len * 0.28, -h * 0.62);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.72, len * 0.12, -h * 0.78);
  ctx.fill();
  // Pectoral fin, rowing.
  ctx.save();
  ctx.translate(len * 0.12, h * 0.25);
  ctx.rotate(0.5 + Math.sin(phase * 1.4) * 0.35);
  ctx.beginPath();
  ctx.ellipse(-len * 0.08, h * 0.22, len * 0.13, h * 0.30, 0.6, 0, 7);
  ctx.fill();
  ctx.restore();
  if (!silhouette) {
    // Gill curve and lateral line.
    ctx.strokeStyle = 'rgba(10,20,30,0.35)';
    ctx.lineWidth = Math.max(1, len * 0.02);
    ctx.beginPath();
    ctx.arc(len * 0.24, 0, h * 0.72, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(len * 0.30, 0);
    ctx.quadraticCurveTo(0, h * 0.12, -len * 0.40, wiggle * 0.3);
    ctx.stroke();
    if (sp.id === 'perch' || sp.id === 'mackerel') {
      ctx.strokeStyle = 'rgba(20,30,40,0.4)';
      ctx.lineWidth = Math.max(1.5, len * 0.05);
      for (let i = 0; i < 4; i++) {
        const xx = len * (0.18 - i * 0.16);
        ctx.beginPath();
        ctx.moveTo(xx, -h * 0.75);
        ctx.quadraticCurveTo(xx - len * 0.04, 0, xx, h * 0.6);
        ctx.stroke();
      }
    }
    if (sp.id === 'koi') {
      ctx.fillStyle = 'rgba(255,244,230,0.85)';
      ctx.beginPath(); ctx.ellipse(len * 0.05, -h * 0.3, len * 0.14, h * 0.34, 0.3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-len * 0.24, h * 0.15, len * 0.10, h * 0.26, -0.2, 0, 7); ctx.fill();
    }
    if (sp.id === 'garfish' || sp.id === 'marlin') {
      ctx.strokeStyle = fin;
      ctx.lineWidth = Math.max(1.5, len * 0.03);
      ctx.beginPath();
      ctx.moveTo(len * 0.50, 0);
      ctx.lineTo(len * (sp.id === 'marlin' ? 0.95 : 0.82), -h * 0.06);
      ctx.stroke();
    }
    if (sp.rarity >= 2) {
      // A faint glow so rare fish read as prizes, not background.
      ctx.globalAlpha = alpha * 0.15;
      ctx.fillStyle = RARITY_COLOURS[sp.rarity];
      ctx.beginPath();
      ctx.ellipse(0, 0, len * 0.56, h * 1.25, 0, 0, 7);
      ctx.fill();
      ctx.globalAlpha = alpha;
    }
  }
  // Eye.
  ctx.fillStyle = silhouette ? '#0c1824' : '#10181f';
  ctx.beginPath();
  ctx.arc(len * 0.36, -h * 0.22, Math.max(1.6, len * 0.042), 0, 7);
  ctx.fill();
  if (!silhouette) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(len * 0.375, -h * 0.28, Math.max(0.7, len * 0.016), 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

function drawSky(ctx, world, pal) {
  const [top, horizon, , , sunColour] = pal;
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, top);
  grad.addColorStop(1, horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y + 2);

  // Stars fade in after 19:30.
  const starAlpha = clamp((world.hour - 19.3) / 1.2, 0, 1) * 0.9
    + clamp((6.8 - world.hour) / 0.8, 0, 1) * 0.5;
  if (starAlpha > 0.02) {
    ctx.fillStyle = '#e8eefc';
    for (let i = 0; i < 90; i++) {
      const sx = ((i * 137.5) % VIEW_W);
      const sy = ((i * 89.3) % (WATER_Y * 0.85));
      const tw = 0.5 + 0.5 * Math.sin(world.time * 1.7 + i * 2.3);
      ctx.globalAlpha = starAlpha * tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun arcs across the day; the moon takes the last hour.
  const dayT = clamp((world.hour - 6) / 14, 0, 1);
  const sunX = lerp(140, VIEW_W - 160, dayT);
  const sunY = WATER_Y - Math.sin(dayT * Math.PI) * 210 - 26;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, sunColour);
  glow.addColorStop(0.25, 'rgba(255,210,140,0.35)');
  glow.addColorStop(1, 'rgba(255,210,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = sunColour;
  ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, 7); ctx.fill();
  if (world.hour > 19.6) {
    const moonT = clamp((world.hour - 19.6) / 1.4, 0, 1);
    const mx = lerp(VIEW_W - 320, VIEW_W - 190, moonT);
    const my = lerp(WATER_Y - 40, 96, moonT);
    ctx.fillStyle = '#e9eef8';
    ctx.beginPath(); ctx.arc(mx, my, 19, 0, 7); ctx.fill();
    ctx.fillStyle = top;
    ctx.beginPath(); ctx.arc(mx + 9, my - 5, 16, 0, 7); ctx.fill();
  }

  // Clouds: soft stacked ellipses drifting with the wind.
  for (const cloud of world.clouds) {
    const cx = cloud.x * VIEW_W;
    const cy = cloud.y * VIEW_H;
    const s = cloud.s;
    ctx.fillStyle = world.hour > 18.5 ? 'rgba(70,64,96,0.75)' : 'rgba(255,252,246,0.82)';
    for (const [ox, oy, r] of [[0, 0, 34], [-36, 6, 24], [38, 7, 26], [4, -13, 26]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.62, 0, 0, 7);
      ctx.fill();
    }
  }
  // Gulls: two arcs and a body dot, flapping.
  ctx.strokeStyle = 'rgba(30,42,58,0.75)';
  ctx.lineWidth = 2.4;
  for (const bird of world.birds) {
    const bx = bird.x * VIEW_W;
    const by = bird.y * VIEW_H + Math.sin(world.time * 2 + bird.phase) * 5;
    const flap = Math.sin(world.time * 9 + bird.phase) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by - flap);
    ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
    ctx.quadraticCurveTo(bx + 4, by + 3, bx + 13, by - flap);
    ctx.stroke();
  }

  // The far headland and its lighthouse, a dark shoulder on the horizon.
  ctx.fillStyle = mixHex('#2c4258', '#141c30', clamp((world.hour - 17) / 3.5, 0, 1));
  ctx.beginPath();
  ctx.moveTo(VIEW_W * 0.78, WATER_Y);
  ctx.quadraticCurveTo(VIEW_W * 0.86, WATER_Y - 74, VIEW_W * 0.93, WATER_Y - 58);
  ctx.quadraticCurveTo(VIEW_W * 0.98, WATER_Y - 40, VIEW_W, WATER_Y - 30);
  ctx.lineTo(VIEW_W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  const lx = VIEW_W * 0.905, ly = WATER_Y - 62;
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(lx - 7, ly - 52, 14, 52);
  ctx.fillStyle = '#b8452e';
  ctx.fillRect(lx - 7, ly - 40, 14, 9);
  ctx.fillRect(lx - 7, ly - 20, 14, 9);
  ctx.fillStyle = '#2c3440';
  ctx.fillRect(lx - 9, ly - 62, 18, 11);
  if (world.hour > 18.2 || world.hour < 7) {
    const sweep = Math.sin(world.time * 0.45) * 0.5;
    const beam = ctx.createLinearGradient(lx, ly - 56, lx - 330, ly - 56 + sweep * 160);
    beam.addColorStop(0, 'rgba(255,226,150,0.5)');
    beam.addColorStop(1, 'rgba(255,226,150,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 60);
    ctx.lineTo(lx - 340, ly - 96 + sweep * 170);
    ctx.lineTo(lx - 340, ly - 18 + sweep * 170);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(lx, ly - 56, 5, 0, 7); ctx.fill();
  }
}

function drawWater(ctx, world, pal) {
  const [, , waterTop, waterDeep] = pal;
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  grad.addColorStop(0, waterTop);
  grad.addColorStop(1, waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);

  // Sun glitter path on the surface.
  const dayT = clamp((world.hour - 6) / 14, 0, 1);
  const sunX = lerp(140, VIEW_W - 160, dayT);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const yy = WATER_Y + 4 + (i / 46) * 90;
    const spread = 26 + i * 2.6;
    const xx = sunX + Math.sin(world.time * 1.6 + i * 2.7) * spread * 0.7;
    ctx.globalAlpha = 0.16 * (1 - i / 46);
    ctx.fillStyle = '#ffe2ae';
    ctx.fillRect(xx - spread * 0.4, yy, spread * 0.8, 2);
  }
  ctx.restore();

  // Light shafts slanting into the deep.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const shaftAlpha = clamp(1 - Math.abs(world.hour - 13) / 7, 0.08, 0.5);
  for (let i = 0; i < 5; i++) {
    const x0 = 380 + i * 190 + Math.sin(world.time * 0.3 + i) * 24;
    const g = ctx.createLinearGradient(x0, WATER_Y, x0 + 130, VIEW_H);
    g.addColorStop(0, `rgba(170,220,240,${shaftAlpha * 0.20})`);
    g.addColorStop(1, 'rgba(170,220,240,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, WATER_Y);
    ctx.lineTo(x0 + 64, WATER_Y);
    ctx.lineTo(x0 + 210, VIEW_H);
    ctx.lineTo(x0 + 90, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Seabed: sand shelf, rocks, kelp swaying.
  const bedY = VIEW_H - 34;
  ctx.fillStyle = mixHex('#8a7a52', '#2c3040', clamp((world.hour - 17) / 3.5, 0, 1));
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  ctx.lineTo(0, bedY + 16);
  for (let x = 0; x <= VIEW_W; x += 80) {
    ctx.quadraticCurveTo(x + 40, bedY - 8 + Math.sin(x * 0.01) * 9, x + 80, bedY + 10);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,110,74,0.8)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const kx = 330 + i * 82 + Math.sin(i * 7.3) * 18;
    const sway = Math.sin(world.time * 0.9 + i * 1.7) * 13;
    ctx.beginPath();
    ctx.moveTo(kx, VIEW_H - 22);
    ctx.quadraticCurveTo(kx + sway * 0.4, VIEW_H - 78, kx + sway, VIEW_H - 128 - (i % 3) * 22);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(52,64,76,0.9)';
  for (const [rx, rw] of [[420, 66], [700, 92], [1010, 74], [1180, 58]]) {
    ctx.beginPath();
    ctx.ellipse(rx, VIEW_H - 26, rw / 2, 20, 0, Math.PI, 0);
    ctx.fill();
  }

  // Surface line with a travelling ripple highlight.
  ctx.strokeStyle = 'rgba(230,246,252,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.02 + world.time * 2.2) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Rain streaks when the weather turns.
  if (world.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(200,224,240,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const rx = ((i * 173 + world.time * 620) % (VIEW_W + 80)) - 40;
      const ry = ((i * 211 + world.time * 880) % VIEW_H);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 15);
    }
    ctx.stroke();
  }
}

function depthY(depth) {
  return WATER_Y + 26 + depth * (VIEW_H - WATER_Y - 84);
}

function drawShoal(ctx, world) {
  const sorted = [...world.fish].sort((a, b) => a.depth - b.depth);
  for (const f of sorted) {
    const x = f.x * VIEW_W;
    const y = depthY(f.depth) + Math.sin(f.phase * 0.8) * 4;
    const len = (34 + f.species.fight * 30 + f.species.kg[1] * 2.2) * f.size;
    const alpha = clamp(1.05 - f.depth * 0.55, 0.4, 0.95);
    drawFishShape(ctx, f.species, x, y, len, f.dir, f.phase, alpha, f.depth > 0.78);
    if (f.interest > 0.55 && world.phase === 'wait') {
      text(ctx, '!', x, y - len * 0.42, 17, 'rgba(255,240,200,0.95)', 'center', '700');
    }
  }
}

function drawJettyAndKeeper(ctx, world) {
  const deckY = WATER_Y - 8;
  // Piles going down into the water.
  ctx.fillStyle = '#4a3626';
  for (const px of [52, 150, 248, 330]) {
    ctx.fillRect(px, deckY, 15, VIEW_H - deckY - 60);
    ctx.fillStyle = 'rgba(20,40,52,0.35)';
    ctx.fillRect(px, WATER_Y + 26, 15, VIEW_H - WATER_Y - 86);
    ctx.fillStyle = '#4a3626';
  }
  // Deck planks.
  ctx.fillStyle = '#7a5a3a';
  ctx.fillRect(0, deckY - 13, 368, 15);
  ctx.fillStyle = '#8a6a44';
  for (let x = 4; x < 364; x += 34) ctx.fillRect(x, deckY - 13, 29, 4);
  ctx.strokeStyle = 'rgba(40,26,14,0.55)';
  ctx.lineWidth = 1.5;
  for (let x = 33; x < 368; x += 34) {
    ctx.beginPath(); ctx.moveTo(x, deckY - 13); ctx.lineTo(x, deckY + 2); ctx.stroke();
  }
  // Market stall at the back of the jetty: awning, crates, the cat.
  ctx.fillStyle = '#5d4630';
  ctx.fillRect(18, deckY - 96, 10, 84);
  ctx.fillRect(138, deckY - 96, 10, 84);
  ctx.fillStyle = '#a84a3a';
  ctx.beginPath();
  ctx.moveTo(4, deckY - 94);
  ctx.lineTo(162, deckY - 94);
  ctx.lineTo(148, deckY - 122);
  ctx.lineTo(18, deckY - 122);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8dcc4';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    const x0 = 16 + i * 30;
    ctx.moveTo(x0, deckY - 95);
    ctx.lineTo(x0 + 15, deckY - 95);
    ctx.lineTo(x0 + 11, deckY - 121);
    ctx.lineTo(x0 - 3, deckY - 121);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#6e5236';
  ctx.fillRect(24, deckY - 52, 52, 39);
  ctx.fillRect(84, deckY - 40, 44, 27);
  ctx.strokeStyle = 'rgba(40,26,14,0.6)';
  ctx.strokeRect(24, deckY - 52, 52, 39);
  ctx.strokeRect(84, deckY - 40, 44, 27);
  // Fish tails poking out of the crate.
  drawFishShape(ctx, speciesById('sprat'), 44, deckY - 56, 34, 1, world.time * 3, 1);
  drawFishShape(ctx, speciesById('perch'), 66, deckY - 58, 40, -1, world.time * 2.4, 1);
  // The stall cat, asleep on the smaller crate, tail twitching.
  const catX = 106, catY = deckY - 46;
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath(); ctx.ellipse(catX, catY, 21, 10, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(catX + 18, catY - 5, 8.5, 0, 7); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(catX + 12, catY - 11); ctx.lineTo(catX + 14, catY - 19); ctx.lineTo(catX + 18, catY - 12);
  ctx.moveTo(catX + 20, catY - 12); ctx.lineTo(catX + 24, catY - 19); ctx.lineTo(catX + 26, catY - 10);
  ctx.fill();
  ctx.strokeStyle = '#3a3f4a';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(catX - 19, catY + 2);
  ctx.quadraticCurveTo(catX - 34, catY - 4, catX - 30, catY - 16 + Math.sin(world.time * 1.8) * 4);
  ctx.stroke();
  text(ctx, 'z', catX + 30, catY - 22 + Math.sin(world.time * 1.4) * 3, 15, 'rgba(230,238,248,0.8)', 'center', '700');

  // The keeper: oilskin coat, hat, rod. Rod angle follows the phase.
  const kx = 272, ky = deckY - 13;
  const bob = Math.sin(world.time * 1.6) * 1.6;
  ctx.fillStyle = '#31435c';
  ctx.fillRect(kx - 11, ky - 34 + bob * 0.3, 9, 34);   // legs
  ctx.fillRect(kx + 3, ky - 34 + bob * 0.3, 9, 34);
  ctx.fillStyle = '#22303f';
  ctx.fillRect(kx - 13, ky - 5, 13, 6);                // boots
  ctx.fillRect(kx + 2, ky - 5, 13, 6);
  ctx.fillStyle = '#c8873a';                            // oilskin coat
  ctx.beginPath();
  ctx.moveTo(kx - 15, ky - 30 + bob * 0.3);
  ctx.quadraticCurveTo(kx - 17, ky - 78 + bob, kx, ky - 84 + bob);
  ctx.quadraticCurveTo(kx + 17, ky - 78 + bob, kx + 15, ky - 30 + bob * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a86f2c';
  ctx.fillRect(kx - 15, ky - 44 + bob * 0.5, 30, 5);   // belt
  ctx.fillStyle = '#e8b88a';                            // head
  ctx.beginPath(); ctx.arc(kx + 1, ky - 96 + bob, 11, 0, 7); ctx.fill();
  ctx.fillStyle = '#5d4630';                            // sou'wester hat
  ctx.beginPath(); ctx.ellipse(kx + 1, ky - 103 + bob, 19, 5.5, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(kx + 1, ky - 104 + bob, 11, Math.PI, 0); ctx.fill();

  // Rod: base at the hands, tip moves with charge / fight strain.
  const handX = kx + 16, handY = ky - 62 + bob;
  let rodAngle = -0.62;
  if (world.phase === 'charge') rodAngle = -0.62 - world.charge * 0.55;
  if (world.phase === 'flight') rodAngle = -0.18;
  if (world.phase === 'fight' && world.fight) rodAngle = -0.45 - world.fight.tension * 0.5;
  if (world.phase === 'bite') rodAngle = -0.95;
  const rodLen = 196;
  const tipX = handX + Math.cos(rodAngle) * rodLen;
  const tipY = handY + Math.sin(rodAngle) * rodLen;
  ctx.strokeStyle = '#e8b88a';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(kx + 10, ky - 72 + bob);
  ctx.quadraticCurveTo(kx + 22, ky - 58 + bob, handX + 8, handY + 4);
  ctx.stroke();
  ctx.strokeStyle = '#4a3626';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(handX - 16, handY + 14);
  ctx.quadraticCurveTo(handX + Math.cos(rodAngle) * rodLen * 0.55,
    handY + Math.sin(rodAngle) * rodLen * 0.55 - (world.phase === 'fight' ? world.fight.tension * 22 : 0),
    tipX, tipY);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#8a94a2';
  ctx.beginPath(); ctx.arc(handX + 6, handY + 12, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a545f';
  ctx.beginPath(); ctx.arc(handX + 6, handY + 12, 3, 0, 7); ctx.fill();

  // Lantern on its post at the jetty end, glow growing with the dark.
  const postX = 352;
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(postX - 4, deckY - 118, 8, 118);
  ctx.fillRect(postX - 4, deckY - 118, 30, 7);
  const lampX = postX + 24, lampY = deckY - 96;
  const dark = clamp((world.hour - 17.5) / 3, 0.12, 1);
  const glow = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY, 150);
  glow.addColorStop(0, `rgba(255,196,96,${0.55 * dark})`);
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lampX - 155, lampY - 155, 310, 310);
  ctx.strokeStyle = '#2c3440';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(lampX, deckY - 111); ctx.lineTo(lampX, lampY - 13); ctx.stroke();
  ctx.fillStyle = '#2c3440';
  rr(ctx, lampX - 10, lampY - 14, 20, 28, 4); ctx.fill();
  const flicker = 0.85 + Math.sin(world.time * 11) * 0.08 + Math.sin(world.time * 23) * 0.05;
  ctx.fillStyle = `rgba(255,${Math.round(196 * flicker)},96,1)`;
  rr(ctx, lampX - 6.5, lampY - 9, 13, 18, 3); ctx.fill();
  // Lantern light spilling on the water.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const spill = ctx.createRadialGradient(lampX + 30, WATER_Y + 30, 4, lampX + 30, WATER_Y + 30, 190);
  spill.addColorStop(0, `rgba(255,180,90,${0.30 * dark})`);
  spill.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = spill;
  ctx.fillRect(lampX - 170, WATER_Y - 10, 400, 210);
  ctx.restore();

  return { tipX, tipY, handX, handY };
}

function drawLineAndBobber(ctx, world, rod) {
  const cast = world.cast;
  ctx.strokeStyle = 'rgba(240,246,250,0.85)';
  ctx.lineWidth = 1.6;
  if (world.phase === 'aim' || world.phase === 'charge') {
    // A short leader dangling from the tip, bait swinging.
    const sway = Math.sin(world.time * 2.2) * 7;
    ctx.beginPath();
    ctx.moveTo(rod.tipX, rod.tipY);
    ctx.quadraticCurveTo(rod.tipX + sway * 0.4, rod.tipY + 34, rod.tipX + sway, rod.tipY + 62);
    ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(rod.tipX + sway, rod.tipY + 58, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#f4f0e4';
    ctx.beginPath(); ctx.arc(rod.tipX + sway, rod.tipY + 54, 5, Math.PI, 0); ctx.fill();
    // Aim marker on the water.
    if (world.phase === 'aim') {
      const ax = world.aimX * VIEW_W;
      ctx.strokeStyle = 'rgba(255,232,170,0.75)';
      ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.ellipse(ax, WATER_Y + 6, 30, 7, 0, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
    }
    return;
  }
  if (!cast) return;
  let bx, by;
  if (world.phase === 'flight') {
    const t = clamp(cast.t / cast.dur, 0, 1);
    bx = lerp(rod.tipX, cast.tx * VIEW_W, t);
    by = lerp(rod.tipY, WATER_Y, t) - Math.sin(t * Math.PI) * 150;
  } else if (world.phase === 'fight' && world.fight) {
    bx = world.fight.fishX * VIEW_W;
    by = WATER_Y + 4 - world.fight.jump * 46;
  } else {
    bx = cast.tx * VIEW_W;
    const dip = world.phase === 'bite' ? 13 : Math.sin(world.time * 2.6 + cast.bobPhase) * 3;
    by = WATER_Y + dip;
  }
  ctx.beginPath();
  ctx.moveTo(rod.tipX, rod.tipY);
  const sag = world.phase === 'fight' ? 6 : 42;
  ctx.quadraticCurveTo((rod.tipX + bx) / 2, Math.max(rod.tipY, by) + sag, bx, by);
  ctx.stroke();
  if (world.phase === 'fight' && world.hooked) {
    const sp = world.hooked.species;
    const len = 52 + sp.fight * 34 + world.hooked.kg * 1.8;
    const fy = depthY(world.fight.fishDepth) - world.fight.jump * 190;
    drawFishShape(ctx, sp, bx, Math.max(fy, WATER_Y - 30), len, -1, world.time * 9, 1);
    if (world.fight.jump > 0.25) {
      ctx.strokeStyle = 'rgba(240,246,250,0.8)';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - len * 0.4, Math.max(fy, WATER_Y - 30));
      ctx.stroke();
    }
  } else if (world.phase !== 'flight' || cast.t / cast.dur > 0.9) {
    // Bobber: red over white, ringed by its ripple.
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(bx, by, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f4f0e4';
    ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(230,246,252,0.5)';
    ctx.beginPath();
    ctx.ellipse(bx, WATER_Y + 3, 16 + Math.sin(world.time * 2.6) * 3, 4, 0, 0, 7);
    ctx.stroke();
    if (world.phase === 'bite') {
      text(ctx, '!', bx, by - 44 - Math.abs(Math.sin(world.time * 10)) * 8, 44, '#ffd34a', 'center', '700');
    }
  }
}

function drawParticles(ctx, world) {
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(230,246,252,${0.4 * r.life})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(r.x * VIEW_W, WATER_Y + 4, r.r * VIEW_W, r.r * VIEW_W * 0.22, 0, 0, 7);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(238,250,255,0.9)';
  for (const p of world.particles) {
    ctx.globalAlpha = clamp(p.life * 1.6, 0, 1);
    ctx.beginPath();
    ctx.arc(p.x * VIEW_W, p.y * VIEW_H, p.size, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(12,22,36,0.55)';
  rr(ctx, x + 6, y + 8, w, h, 16); ctx.fill();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#f6ecd4');
  grad.addColorStop(1, '#e9d9b4');
  ctx.fillStyle = grad;
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#8a6a44';
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(138,106,68,0.45)';
  ctx.lineWidth = 1.2;
  rr(ctx, x + 7, y + 7, w - 14, h - 14, 12); ctx.stroke();
}

function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(10,20,34,0.72)';
  rr(ctx, 14, 12, VIEW_W - 28, 54, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(200,220,238,0.35)';
  ctx.lineWidth = 1.2;
  rr(ctx, 14, 12, VIEW_W - 28, 54, 14); ctx.stroke();

  text(ctx, `Day ${world.day}`, 36, 39, 24, '#f4e8c8', 'left', '700');
  text(ctx, clockLabel(world.hour), 150, 39, 24, '#cfe4f2', 'left', '700');
  // Day progress bar: dawn to lantern dark.
  const dayT = clamp((world.hour - 6) / 15, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, 232, 33, 150, 11, 5); ctx.fill();
  const barGrad = ctx.createLinearGradient(232, 0, 382, 0);
  barGrad.addColorStop(0, '#ffb36b');
  barGrad.addColorStop(0.6, '#ffe9a8');
  barGrad.addColorStop(1, '#e87a52');
  ctx.fillStyle = barGrad;
  rr(ctx, 232, 33, Math.max(11, 150 * dayT), 11, 5); ctx.fill();
  text(ctx, world.weather.name, 400, 39, 19, '#a8c8dc');
  text(ctx, spot(world).name, 560, 39, 19, '#a8c8dc');

  // Creel and coins on the right.
  const creelKg = world.creel.reduce((s, e) => s + e.kg, 0);
  text(ctx, `Creel ${world.creel.length} fish · ${creelKg.toFixed(1)} kg · ${creelValue(world)}c`,
    VIEW_W - 330, 39, 19, '#d8ecd2', 'right');
  ctx.fillStyle = '#f0c84a';
  ctx.beginPath(); ctx.arc(VIEW_W - 300, 39, 11, 0, 7); ctx.fill();
  ctx.strokeStyle = '#a87f1c';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(VIEW_W - 300, 39, 11, 0, 7); ctx.stroke();
  text(ctx, 'c', VIEW_W - 300, 40, 14, '#7a5c10', 'center', '700');
  text(ctx, String(world.coins), VIEW_W - 280, 39, 24, '#ffe9a8', 'left', '700');
  text(ctx, `Caught ${world.totalCaught}`, VIEW_W - 170, 39, 19, '#cfe4f2', 'left');

  if (world.messageTimer > 0 && world.message) {
    const alpha = clamp(world.messageTimer / 0.6, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.font = "600 21px Georgia, serif";
    const w = ctx.measureText(world.message).width + 44;
    ctx.fillStyle = 'rgba(10,20,34,0.78)';
    rr(ctx, (VIEW_W - w) / 2, 78, w, 40, 12); ctx.fill();
    text(ctx, world.message, VIEW_W / 2, 99, 21, '#f4e8c8', 'center');
    ctx.globalAlpha = 1;
  }
}

function drawPrompt(ctx, world) {
  let prompt = '';
  if (world.phase === 'aim') prompt = 'Move mouse / ← → to aim · hold SPACE or mouse to charge the cast · 1/2/3 change spot · L log & stall · J journal';
  if (world.phase === 'charge') prompt = 'Release to cast — farther water is deeper water';
  if (world.phase === 'wait') prompt = 'Wait for the bobber… SPACE / click to reel in and recast';
  if (world.phase === 'bite') prompt = 'STRIKE! SPACE or click — now!';
  if (world.phase === 'fight') prompt = 'Hold SPACE / mouse to reel · ease off when the needle nears the red';
  if (!prompt) return;
  ctx.font = "600 18px Georgia, serif";
  const w = ctx.measureText(prompt).width + 40;
  ctx.fillStyle = 'rgba(10,20,34,0.66)';
  rr(ctx, (VIEW_W - w) / 2, VIEW_H - 46, w, 34, 10); ctx.fill();
  text(ctx, prompt, VIEW_W / 2, VIEW_H - 28, 18, '#e8f0f4', 'center');
}

function drawChargeMeter(ctx, world) {
  if (world.phase !== 'charge') return;
  const x = VIEW_W / 2 - 170, y = VIEW_H - 108, w = 340, h = 22;
  ctx.fillStyle = 'rgba(10,20,34,0.75)';
  rr(ctx, x - 8, y - 30, w + 16, h + 44, 12); ctx.fill();
  text(ctx, 'CAST POWER', VIEW_W / 2, y - 14, 15, '#cfe4f2', 'center', '700');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, x, y, w, h, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a');
  grad.addColorStop(0.65, '#ffd34a');
  grad.addColorStop(1, '#e4572e');
  ctx.fillStyle = grad;
  rr(ctx, x, y, Math.max(10, w * world.charge), h, 8); ctx.fill();
  text(ctx, world.charge > 0.85 ? 'DEEP WATER!' : world.charge > 0.5 ? 'the channel…' : 'the shallows',
    VIEW_W / 2, y + h + 2, 1, 'rgba(0,0,0,0)', 'center');
}

function drawFightMeter(ctx, world) {
  if (world.phase !== 'fight' || !world.fight) return;
  const fight = world.fight;
  const sp = world.hooked.species;
  const x = VIEW_W / 2 - 230, y = 128, w = 460;
  ctx.fillStyle = 'rgba(10,20,34,0.78)';
  rr(ctx, x - 14, y - 16, w + 28, 104, 14); ctx.fill();
  text(ctx, `Something is on the line — ${fight.distance.toFixed(0)} m out`,
    VIEW_W / 2, y + 4, 19, '#f4e8c8', 'center', '700');
  // Tension bar with a danger zone.
  const ty = y + 24;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, x, ty, w, 18, 8); ctx.fill();
  ctx.fillStyle = 'rgba(228,64,46,0.55)';
  rr(ctx, x + w * 0.82, ty, w * 0.18, 18, 8); ctx.fill();
  const tGrad = ctx.createLinearGradient(x, 0, x + w, 0);
  tGrad.addColorStop(0, '#7fd08a');
  tGrad.addColorStop(0.6, '#ffd34a');
  tGrad.addColorStop(1, '#e4402e');
  ctx.fillStyle = tGrad;
  rr(ctx, x, ty, Math.max(10, w * clamp(fight.tension, 0, 1)), 18, 8); ctx.fill();
  text(ctx, 'LINE TENSION', x, ty + 32, 13, '#a8c8dc', 'left', '700');
  if (fight.running > 0) {
    text(ctx, 'IT RUNS!', x + w, ty + 32, 15, '#ff9a7a', 'right', '700');
  }
  // Distance bar: fish icon travelling toward the jetty.
  const dy = y + 66;
  ctx.strokeStyle = 'rgba(200,220,238,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, dy); ctx.lineTo(x + w, dy); ctx.stroke();
  text(ctx, 'jetty', x, dy + 14, 13, '#a8c8dc', 'left');
  const fx = x + w * clamp(fight.distance / fight.maxDistance, 0, 1);
  drawFishShape(ctx, sp, fx, dy, 44, -1, world.time * 10, 1, true);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(8,16,30,0.42)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = VIEW_W / 2 - 380, y = 118, w = 760, h = 430;
  panel(ctx, x, y, w, h);
  text(ctx, 'TIDEBOUND', VIEW_W / 2, y + 72, 74, '#23405c', 'center', '700');
  text(ctx, '· The Lantern Shoal ·', VIEW_W / 2, y + 126, 30, '#8a6a44', 'center', 'italic');
  const lines = [
    'You keep the lantern at the end of the jetty, and the shoal',
    'keeps you. Cast far for deep water, strike when the bobber',
    'dives, and ease the line when a big one runs.',
    '',
    'Fill the catch log, work the market orders, sell at the stall,',
    'and spend the coins on finer tackle. Rare fish feed at dawn,',
    'in the rain, and after dark under your lantern.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, VIEW_W / 2, y + 178 + i * 27, 20, '#3c4a58', 'center', '500');
  });
  const pulse = 0.72 + Math.sin(world.time * 3.2) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press SPACE or click to take up the rod', VIEW_W / 2, y + h - 52, 24, '#a84a2e', 'center', '700');
  ctx.globalAlpha = 1;
  text(ctx, 'Mouse + keyboard · H for help · M to mute', VIEW_W / 2, y + h - 22, 16, '#7a7264', 'center');
}

function drawCaught(ctx, world) {
  const c = world.lastCatch;
  if (!c) return;
  const sp = speciesById(c.speciesId);
  ctx.fillStyle = 'rgba(8,16,30,0.38)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = VIEW_W / 2 - 300, y = 150, w = 600, h = 380;
  panel(ctx, x, y, w, h);
  text(ctx, c.isNew ? 'NEW SPECIES!' : 'LANDED!', VIEW_W / 2, y + 48, 34,
    c.isNew ? '#a86f1c' : '#23405c', 'center', '700');
  // The fish, big, still dripping.
  const bobY = y + 150 + Math.sin(world.time * 2.4) * 5;
  drawFishShape(ctx, sp, VIEW_W / 2, bobY, 300 + sp.fight * 60, 1, world.time * 5, 1);
  ctx.fillStyle = 'rgba(120,180,220,0.8)';
  for (let i = 0; i < 8; i++) {
    const dx = VIEW_W / 2 - 120 + i * 34;
    const dy = bobY + 44 + ((world.time * 90 + i * 37) % 46);
    ctx.beginPath(); ctx.arc(dx, dy, 3, 0, 7); ctx.fill();
  }
  text(ctx, sp.name, VIEW_W / 2, y + 238, 36, '#23405c', 'center', '700');
  text(ctx, RARITY_NAMES[sp.rarity], VIEW_W / 2, y + 272, 19, RARITY_COLOURS[sp.rarity], 'center', '700');
  text(ctx, `${c.kg.toFixed(2)} kg · worth ${c.value} coins${c.isBest && !c.isNew ? ' · your best yet!' : ''}`,
    VIEW_W / 2, y + 304, 21, '#3c4a58', 'center');
  text(ctx, `“${sp.note}”`, VIEW_W / 2, y + 334, 17, '#7a7264', 'center', 'italic');
  const pulse = 0.72 + Math.sin(world.time * 3.2) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'SPACE / click — into the creel', VIEW_W / 2, y + h - 24, 19, '#a84a2e', 'center', '700');
  ctx.globalAlpha = 1;
}

function drawShop(ctx, world) {
  ctx.fillStyle = 'rgba(8,16,30,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 150, y = 92, w = VIEW_W - 300, h = 540;
  panel(ctx, x, y, w, h);
  text(ctx, 'The Catch Log & Market Stall', VIEW_W / 2, y + 44, 32, '#23405c', 'center', '700');
  text(ctx, `Day ${world.day} · ${clockLabel(world.hour)} · ${world.coins} coins in your purse`,
    VIEW_W / 2, y + 78, 18, '#7a7264', 'center');

  // Left column: today's creel and the orders board.
  const lx = x + 36;
  text(ctx, `CREEL — ${world.creel.length} fish`, lx, y + 118, 17, '#8a6a44', 'left', '700');
  const todays = world.creel.slice(-6);
  if (todays.length === 0) {
    text(ctx, 'Empty. The stall cat waits.', lx, y + 148, 17, '#7a7264');
  }
  todays.forEach((e, i) => {
    const sp = speciesById(e.speciesId);
    const yy = y + 148 + i * 26;
    drawFishShape(ctx, sp, lx + 22, yy, 44, 1, world.time * 4 + i, 1);
    text(ctx, sp.name, lx + 54, yy, 17, '#3c4a58');
    text(ctx, `${e.kg.toFixed(2)} kg`, lx + 250, yy, 17, '#7a7264', 'right');
    text(ctx, `${e.value}c`, lx + 310, yy, 17, '#8a6a1c', 'right', '700');
  });
  const oy = y + 148 + 6 * 26 + 16;
  text(ctx, 'MARKET ORDERS', lx, oy, 17, '#8a6a44', 'left', '700');
  world.orders.forEach((o, i) => {
    const yy = oy + 30 + i * 40;
    const sp = speciesById(o.speciesId);
    text(ctx, o.done ? '✓' : '·', lx + 4, yy, 20, o.done ? '#4a8a3a' : '#b0a488', 'center', '700');
    text(ctx, `${sp.name}  ${o.have}/${o.need}`, lx + 24, yy, 17, o.done ? '#4a8a3a' : '#3c4a58', 'left', o.done ? '700' : '500');
    text(ctx, o.bonusPer > 0 ? `+${o.bonusPer * o.need}c bonus` : 'paid', lx + 310, yy, 16, '#8a6a1c', 'right');
  });

  // Right column: tackle for sale.
  const rx = x + w / 2 + 30;
  text(ctx, 'TACKLE FOR SALE', rx, y + 118, 17, '#8a6a44', 'left', '700');
  TACKLE.forEach((track, i) => {
    const yy = y + 152 + i * 74;
    const tier = world.tackle[track.id];
    const current = track.tiers[tier];
    const next = track.tiers[tier + 1];
    const selected = world.shopCursor === i + 1;
    if (selected) {
      ctx.fillStyle = 'rgba(200,160,80,0.28)';
      rr(ctx, rx - 12, yy - 26, w / 2 - 60, 62, 10); ctx.fill();
    }
    text(ctx, `${i + 1}. ${track.name}`, rx, yy - 12, 18, '#23405c', 'left', '700');
    text(ctx, current.name, rx, yy + 13, 16, '#7a7264');
    // Tier pips.
    for (let p = 0; p < track.tiers.length; p++) {
      ctx.fillStyle = p <= tier ? '#c8873a' : 'rgba(120,110,90,0.35)';
      ctx.beginPath(); ctx.arc(rx + 250 + p * 20, yy - 12, 6, 0, 7); ctx.fill();
    }
    if (next) {
      text(ctx, `→ ${next.name}`, rx + 250, yy + 13, 16, '#3c4a58', 'left');
      text(ctx, `${next.cost}c`, rx + w / 2 - 86, yy - 12, 18,
        world.coins >= next.cost ? '#8a6a1c' : '#b04a3a', 'right', '700');
    } else {
      text(ctx, 'finest on the shoal', rx + 250, yy + 13, 15, '#4a8a3a', 'left', 'italic');
    }
  });

  // Sell row and footer.
  const sellY = y + h - 78;
  const sellSelected = world.shopCursor === 0;
  if (sellSelected) {
    ctx.fillStyle = 'rgba(200,160,80,0.32)';
    rr(ctx, x + 28, sellY - 24, w - 56, 48, 12); ctx.fill();
  }
  const total = creelValue(world) + orderBonus(world);
  text(ctx, `Sell the creel${orderBonus(world) > 0 ? ' + order bonuses' : ''} — ${total} coins`,
    VIEW_W / 2, sellY, 22, '#23405c', 'center', '700');
  text(ctx, '↑ ↓ choose · ENTER buy / sell · L or ESC back to the jetty',
    VIEW_W / 2, y + h - 24, 16, '#7a7264', 'center');
}

function drawJournal(ctx, world) {
  ctx.fillStyle = 'rgba(8,16,30,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 110, y = 84, w = VIEW_W - 220, h = 556;
  panel(ctx, x, y, w, h);
  const found = SPECIES.filter((s) => world.journal[s.id]).length;
  text(ctx, 'The Shoal Journal', VIEW_W / 2, y + 44, 32, '#23405c', 'center', '700');
  text(ctx, `${found} of ${SPECIES.length} species landed · ${world.totalCaught} fish all told · ${world.totalEarned} coins earned`,
    VIEW_W / 2, y + 78, 18, '#7a7264', 'center');
  const cols = 4;
  const cellW = (w - 64) / cols;
  const cellH = 104;
  SPECIES.forEach((sp, i) => {
    const cx = x + 32 + (i % cols) * cellW;
    const cy = y + 104 + Math.floor(i / cols) * cellH;
    const j = world.journal[sp.id];
    ctx.fillStyle = 'rgba(255,252,240,0.55)';
    rr(ctx, cx + 4, cy, cellW - 8, cellH - 10, 10); ctx.fill();
    ctx.strokeStyle = j ? RARITY_COLOURS[sp.rarity] : 'rgba(140,130,110,0.4)';
    ctx.lineWidth = j && sp.rarity >= 2 ? 2.4 : 1.2;
    rr(ctx, cx + 4, cy, cellW - 8, cellH - 10, 10); ctx.stroke();
    drawFishShape(ctx, sp, cx + cellW / 2, cy + 34, 92, 1, world.time * 3 + i, j ? 1 : 0.85, !j);
    if (j) {
      text(ctx, sp.name, cx + cellW / 2, cy + 68, 16, '#23405c', 'center', '700');
      text(ctx, `${RARITY_NAMES[sp.rarity]} · ×${j.count} · best ${j.bestKg.toFixed(2)} kg`,
        cx + cellW / 2, cy + 86, 13.5, '#7a7264', 'center');
    } else {
      text(ctx, '? ? ?', cx + cellW / 2, cy + 68, 16, '#9a927e', 'center', '700');
      text(ctx, `${RARITY_NAMES[sp.rarity]} · ${clockLabel(sp.hours[0])}–${clockLabel(sp.hours[1])}`,
        cx + cellW / 2, cy + 86, 13.5, '#9a927e', 'center');
    }
  });
  text(ctx, 'J or ESC — back to the jetty', VIEW_W / 2, y + h - 22, 16, '#7a7264', 'center');
}

function drawDayEnd(ctx, world) {
  const s = world.daySummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(8,14,28,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = VIEW_W / 2 - 330, y = 140, w = 660, h = 420;
  panel(ctx, x, y, w, h);
  text(ctx, `Lantern Dark — Day ${s.day}`, VIEW_W / 2, y + 56, 36, '#23405c', 'center', '700');
  const best = s.best ? speciesById(s.best.speciesId) : null;
  const rows = [
    ['Fish landed', String(s.caught)],
    ['Total weight', `${s.kg.toFixed(1)} kg`],
    ['Orders filled', `${s.ordersDone} of 3`],
    ['Best of the day', best ? `${best.name} · ${s.best.kg.toFixed(2)} kg · ${s.best.value}c` : 'the one that got away'],
    ['Creel value at dark', `${s.unsoldValue} coins (sold as you sleep)`],
    ['Purse', `${world.coins + s.unsoldValue} coins`],
  ];
  rows.forEach(([label, value], i) => {
    const yy = y + 122 + i * 40;
    text(ctx, label, x + 60, yy, 20, '#7a7264');
    text(ctx, value, x + w - 60, yy, 20, '#23405c', 'right', '700');
  });
  const pulse = 0.72 + Math.sin(world.time * 3.2) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, `SPACE / click — dawn of day ${world.day + 1}`, VIEW_W / 2, y + h - 36, 22, '#a84a2e', 'center', '700');
  ctx.globalAlpha = 1;
}

function drawHelp(ctx, world) {
  ctx.fillStyle = 'rgba(8,16,30,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = VIEW_W / 2 - 360, y = 104, w = 720, h = 512;
  panel(ctx, x, y, w, h);
  text(ctx, 'How to fish the shoal', VIEW_W / 2, y + 48, 32, '#23405c', 'center', '700');
  const rows = [
    ['Aim', 'Mouse, or ← → — the dashed ring is your water'],
    ['Cast', 'Hold SPACE / mouse to charge, release to throw'],
    ['Deep water', 'A longer cast sinks deeper: old, rare, valuable'],
    ['Strike', 'When the bobber dives and “!” shows — SPACE, fast'],
    ['Reel', 'Hold to wind in; tension in the red snaps the line'],
    ['Runs', 'Fish surge away in bursts — ease off, let them tire'],
    ['Spots', '1 Lantern Jetty · 2 Sunken Shallows · 3 Deep Channel'],
    ['Stall', 'L — catch log, market orders, sell, buy tackle'],
    ['Journal', 'J — every species, silhouette until first landed'],
    ['Hours', 'Dawn, rain and lantern-dark bring the rare ones'],
    ['Day', '06:00 to 21:00; the creel sells itself at dark'],
    ['Sound', 'M mutes the water'],
  ];
  rows.forEach(([label, desc], i) => {
    const yy = y + 98 + i * 32;
    text(ctx, label, x + 56, yy, 19, '#8a6a44', 'left', '700');
    text(ctx, desc, x + 196, yy, 19, '#3c4a58');
  });
  text(ctx, 'H or ESC — back to the jetty', VIEW_W / 2, y + h - 26, 16, '#7a7264', 'center');
}

export function render(ctx, world) {
  const pal = palette(world.hour);
  drawSky(ctx, world, pal);
  drawWater(ctx, world, pal);
  drawShoal(ctx, world);
  const rod = drawJettyAndKeeper(ctx, world);
  drawLineAndBobber(ctx, world, rod);
  drawParticles(ctx, world);
  drawHud(ctx, world);
  drawChargeMeter(ctx, world);
  drawFightMeter(ctx, world);
  drawPrompt(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'caught') drawCaught(ctx, world);
  if (world.phase === 'shop') drawShop(ctx, world);
  if (world.phase === 'journal') drawJournal(ctx, world);
  if (world.phase === 'dayend') drawDayEnd(ctx, world);
  if (world.phase === 'help') drawHelp(ctx, world);
}
