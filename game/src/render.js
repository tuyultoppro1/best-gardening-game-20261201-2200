// Emberrow Garden's painter: every pixel on the 1280x720 canvas — the sky and beds,
// each crop drawn recognisably at every growth stage, the watering can that follows
// the mouse, the season calendar, the seed shop, the harvest inventory and the screens.
// It never owns rules: it only reads world state and the UI the main loop hands it.
import {
  CAN_CAPACITY, CROP_ORDER, CROPS, FONT, PALETTE, SEASON_COLORS, SEASON_DAYS, SEASONS,
  STAGE_NAMES, TOOL_ORDER, TOOLS,
} from './config.js';
import { BEDS, PLOTS_PER_BED } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

// ---- layout: one place decides every rectangle, so hit-testing matches drawing ----
export const LAYOUT = {
  bedsX: 16, bedsY: 104, bedW: 838, bedH: 116, bedGapY: 10, bedPad: 16,
  plotW: 126, plotH: 88, plotGapX: 10,
  panelX: 900, panelW: 364,
  endDay: { x: 16, y: 612, w: 264, h: 62 },
  well: { x: 700, y: 612, w: 184, h: 62 },
  shopY: 336, shopRowH: 25,
  sell: { x: 916, y: 656, w: 332, h: 34 },
};

export function bedRect(bed) {
  return {
    x: LAYOUT.bedsX,
    y: LAYOUT.bedsY + bed * (LAYOUT.bedH + LAYOUT.bedGapY),
    w: LAYOUT.bedW, h: LAYOUT.bedH,
  };
}

export function plotRect(bed, slot) {
  const bedR = bedRect(bed);
  return {
    x: bedR.x + LAYOUT.bedPad + slot * (LAYOUT.plotW + LAYOUT.plotGapX),
    y: bedR.y + 14,
    w: LAYOUT.plotW, h: LAYOUT.plotH,
  };
}

export function plotAtPoint(x, y) {
  for (let bed = 0; bed < BEDS; bed += 1) {
    for (let slot = 0; slot < PLOTS_PER_BED; slot += 1) {
      const r = plotRect(bed, slot);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { bed, slot };
    }
  }
  return null;
}

function inRect(x, y, r) { return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h; }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The watering can, drawn at (x, y) pointing right, `scale` times its base size. */
export function drawWateringCan(ctx, x, y, scale, body = '#3aa7e0') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = body;
  roundRect(ctx, -16, -12, 30, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#2b7fb5';
  ctx.fillRect(-16, -12, 30, 5);
  ctx.strokeStyle = '#2b7fb5';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(26, -16);
  ctx.lineTo(30, -12);
  ctx.lineTo(16, 2);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#7cc7ee';
  ctx.beginPath();
  ctx.arc(31, -13, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-18, 0, 8, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#5fb6e8';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(36 + i * 3, -6 + i * 4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** One crop at one growth stage, centred at (cx, cy) on a plot of height `h`. */
function drawCrop(ctx, cropId, stage, cx, cy, h) {
  const crop = CROPS[cropId];
  const s = h / 96;
  const groundY = cy + h * 0.42;
  ctx.save();
  if (stage === 1) {
    ctx.fillStyle = '#5b3a1e';
    for (const [dx, dy] of [[-14, 0], [0, -6], [14, 4]]) {
      ctx.beginPath(); ctx.arc(cx + dx * s, groundY - 4 + dy * s, 3.4 * s, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  if (stage === 2) {
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx, groundY); ctx.lineTo(cx, groundY - 16 * s); ctx.stroke();
    leaf(ctx, cx, groundY - 14 * s, 14 * s, -0.7, crop.leaf);
    leaf(ctx, cx, groundY - 14 * s, 14 * s, 0.7, crop.leaf);
    return;
  }
  const size = stage === 3 ? 0.62 : stage === 4 ? 0.85 : 1;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * s;
  if (cropId === 'sunflower') {
    const top = groundY - 62 * s * size;
    ctx.beginPath(); ctx.moveTo(cx, groundY); ctx.lineTo(cx, top); ctx.stroke();
    leaf(ctx, cx, groundY - 26 * s, 18 * s, -0.8, crop.leaf);
    leaf(ctx, cx, groundY - 34 * s, 18 * s, 0.8, crop.leaf);
    const r = (stage >= 5 ? 20 : stage === 4 ? 15 : 10) * s;
    ctx.fillStyle = crop.color;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ellipse(ctx, cx + Math.cos(a) * r, top + Math.sin(a) * r, r * 0.55, r * 0.32);
    }
    ctx.fillStyle = '#7a4a21';
    ellipse(ctx, cx, top, r * 0.62, r * 0.62);
    ctx.restore();
    return;
  }
  if (cropId === 'pumpkin') {
    ctx.fillStyle = crop.color;
    const r = (stage >= 5 ? 30 : stage === 4 ? 22 : 15) * s * size;
    ellipse(ctx, cx, groundY - r * 0.55, r, r * 0.78);
    ctx.strokeStyle = '#c96a12'; ctx.lineWidth = 2 * s;
    for (const dx of [-r * 0.45, 0, r * 0.45]) {
      ctx.beginPath(); ctx.ellipse(cx, groundY - r * 0.55, Math.abs(dx) + r * 0.3, r * 0.78, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(cx, groundY - r * 1.3); ctx.quadraticCurveTo(cx + 8 * s, groundY - r * 1.7, cx + 14 * s, groundY - r * 1.5); ctx.stroke();
    leaf(ctx, cx - 10 * s, groundY - r * 0.9, 16 * s, -0.5, crop.leaf);
    ctx.restore();
    return;
  }
  if (cropId === 'tomato') {
    ctx.beginPath(); ctx.moveTo(cx, groundY); ctx.lineTo(cx, groundY - 44 * s * size); ctx.stroke();
    leaf(ctx, cx, groundY - 18 * s, 18 * s, -0.8, crop.leaf);
    leaf(ctx, cx, groundY - 30 * s, 18 * s, 0.8, crop.leaf);
    leaf(ctx, cx, groundY - 40 * s, 14 * s, -0.4, crop.leaf);
    const fruits = stage >= 5 ? 3 : stage === 4 ? 2 : 0;
    const spots = [[-12, -22], [10, -32], [0, -14]];
    for (let i = 0; i < fruits; i += 1) {
      ctx.fillStyle = crop.color;
      ellipse(ctx, cx + spots[i][0] * s, groundY + spots[i][1] * s, 8 * s, 8 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ellipse(ctx, cx + spots[i][0] * s - 2.5 * s, groundY + spots[i][1] * s - 2.5 * s, 2 * s, 2 * s);
    }
    ctx.restore();
    return;
  }
  if (cropId === 'lettuce' || cropId === 'kale') {
    const r = (stage >= 5 ? 24 : stage === 4 ? 19 : 13) * s * size;
    ctx.fillStyle = crop.color;
    for (const [dx, dy, rr] of [[-0.5, -0.2, 0.7], [0.5, -0.2, 0.7], [0, -0.55, 0.75], [-0.2, 0.1, 0.8], [0.25, 0.1, 0.8]]) {
      ellipse(ctx, cx + dx * r, groundY - r * 0.5 + dy * r, r * rr, r * rr * 0.8);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ellipse(ctx, cx - r * 0.25, groundY - r * 0.9, r * 0.3, r * 0.2);
    ctx.restore();
    return;
  }
  // Radish and carrot: roots under the soil line, leafy tops above it.
  leaf(ctx, cx - 6 * s, groundY - 12 * s, 22 * s * size, -0.6, crop.leaf);
  leaf(ctx, cx + 6 * s, groundY - 12 * s, 22 * s * size, 0.6, crop.leaf);
  leaf(ctx, cx, groundY - 16 * s, 24 * s * size, 0, crop.leaf);
  if (cropId === 'radish') {
    ctx.fillStyle = crop.color;
    ellipse(ctx, cx, groundY - 2 * s, 13 * s * size, 11 * s * size);
    ctx.fillStyle = '#f7e3e8';
    ellipse(ctx, cx, groundY + 6 * s, 6 * s * size, 5 * s * size);
  } else {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(cx - 9 * s * size, groundY - 4 * s);
    ctx.lineTo(cx + 9 * s * size, groundY - 4 * s);
    ctx.lineTo(cx, groundY + 16 * s * size);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawPlot(ctx, plot, rect, hovered) {
  const soil = plot.moisture > 0 ? PALETTE.dirtWet : PALETTE.dirtDry;
  ctx.fillStyle = soil;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Furrow lines.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (const fy of [rect.y + 28, rect.y + 62]) {
    ctx.beginPath(); ctx.moveTo(rect.x + 8, fy); ctx.lineTo(rect.x + rect.w - 8, fy); ctx.stroke();
  }
  if (plot.moisture > 0) {
    ctx.fillStyle = 'rgba(58,167,224,0.25)';
    roundRect(ctx, rect.x + 3, rect.y + rect.h - 12, rect.w - 6, 7, 3);
    ctx.fill();
  }
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  if (plot.withered) {
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 18); ctx.lineTo(cx - 4, cy - 8);
    ctx.moveTo(cx + 6, cy + 18); ctx.lineTo(cx + 2, cy - 12);
    ctx.stroke();
    text(ctx, 'WITHERED!', cx, rect.y + 13, 12, '#ffd9a0', 'center', true);
  } else if (plot.crop) {
    drawCrop(ctx, plot.crop, plot.stage, cx, cy, rect.h);
    if (plot.stage === 5) {
      ctx.fillStyle = '#f7c948';
      ctx.beginPath(); ctx.arc(rect.x + rect.w - 16, rect.y + 14, 11, 0, Math.PI * 2); ctx.fill();
      text(ctx, '✓', rect.x + rect.w - 16, rect.y + 15, 13, '#2e2118', 'center', true);
      ctx.strokeStyle = 'rgba(247,201,72,0.9)';
      ctx.lineWidth = 3;
      roundRect(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 9);
      ctx.stroke();
    }
  } else if (plot.tilled) {
    text(ctx, 'tilled · ready to plant', cx, cy, 12, '#e8d5b5', 'center');
  } else {
    text(ctx, 'untilled grass', cx, cy, 12, '#d8e8c8', 'center');
  }
  if (hovered) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 9);
    ctx.stroke();
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let particles = [];

  function spawnDrops(x, y) {
    for (let i = 0; i < 14; i += 1) {
      particles.push({ kind: 'drop', x: x + (Math.random() - 0.5) * 40, y: y - 10, vy: 90 + Math.random() * 80, life: 0.7, max: 0.7 });
    }
  }
  function spawnSparkle(x, y) {
    for (let i = 0; i < 10; i += 1) {
      particles.push({ kind: 'star', x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 30, life: 0.8, max: 0.8 });
    }
  }
  function spawnText(x, y, str, color) {
    particles.push({ kind: 'text', x, y, vy: -34, life: 1.1, max: 1.1, str, color });
  }

  function stepParticles(dt) {
    for (const p of particles) { p.life -= dt; p.y += p.vy * dt; }
    particles = particles.filter((p) => p.life > 0);
  }

  function drawParticles() {
    for (const p of particles) {
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'drop') {
        ctx.fillStyle = `rgba(90,190,240,${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'star') {
        ctx.fillStyle = `rgba(247,201,72,${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
      } else {
        text(ctx, p.str, p.x, p.y, 16, p.color, 'center', true);
      }
    }
  }

  function drawTopBar(state, ui) {
    ctx.fillStyle = '#3f6b2f';
    ctx.fillRect(0, 0, 1280, 58);
    ctx.fillStyle = '#2e5223';
    ctx.fillRect(0, 58, 1280, 4);
    text(ctx, '🌻 EMBERROW GARDEN', 16, 30, 26, '#fff8e7', 'left', true);
    text(ctx, `🪙 ${state.coins} coins`, 330, 30, 22, PALETTE.coin, 'left', true);
    text(ctx, `earned ${state.earned}`, 470, 32, 14, '#cfe8b8', 'left');
    const seasonColor = SEASON_COLORS[state.season];
    ctx.fillStyle = seasonColor;
    roundRect(ctx, 640, 12, 220, 34, 17);
    ctx.fill();
    text(ctx, `${SEASONS[state.season]} · Day ${state.day} / ${40}`, 750, 30, 18, '#2e2118', 'center', true);
    text(ctx, state.weather === 'rainy' ? '🌧 Rain!' : '☀ Sunny', 880, 30, 16, '#fff8e7', 'left', true);
    const pct = Math.min(1, state.earned / 250);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, 1040, 18, 160, 14, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.coin;
    roundRect(ctx, 1040, 18, 160 * pct, 14, 7);
    ctx.fill();
    text(ctx, `Festival ${state.earned}/250`, 1120, 44, 12, '#fff8e7', 'center', true);
  }

  function drawCalendar(state) {
    const x = LAYOUT.panelX;
    const y = 70;
    const w = LAYOUT.panelW;
    const h = 142;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, '📅 SEASON CALENDAR', x + 14, y + 18, 15, PALETTE.ink, 'left', true);
    text(ctx, `${SEASONS[state.season]} — Day ${state.dayOfSeason} of ${SEASON_DAYS}`, x + 14, y + 44, 17, PALETTE.ink, 'left', true);
    text(ctx, `${state.dayOfSeason === SEASON_DAYS ? 'Last day!' : `${SEASON_DAYS - state.dayOfSeason} days left in ${SEASONS[state.season]}`}`, x + w - 14, y + 44, 13, PALETTE.muted, 'right');
    // Ten day cells.
    for (let d = 0; d < SEASON_DAYS; d += 1) {
      const cx = x + 16 + d * 33;
      ctx.fillStyle = d < state.dayOfSeason ? SEASON_COLORS[state.season] : '#e8dcc8';
      roundRect(ctx, cx, y + 60, 28, 24, 5);
      ctx.fill();
      if (d === state.dayOfSeason - 1) {
        ctx.strokeStyle = '#2e2118'; ctx.lineWidth = 2.5; ctx.stroke();
      }
      text(ctx, String(d + 1), cx + 14, y + 73, 12, '#2e2118', 'center', true);
    }
    // Four seasons strip.
    for (let s = 0; s < 4; s += 1) {
      const sx = x + 16 + s * 84;
      ctx.fillStyle = s === state.season ? SEASON_COLORS[s] : '#efe6d2';
      roundRect(ctx, sx, y + 96, 78, 32, 8);
      ctx.fill();
      if (s === state.season) { ctx.strokeStyle = '#2e2118'; ctx.lineWidth = 2; ctx.stroke(); }
      text(ctx, SEASONS[s], sx + 39, y + 113, 13, '#2e2118', 'center', true);
    }
    const next = (state.season + 1) % 4;
    const stars = CROP_ORDER.filter((id) => CROPS[id].seasons.includes(next)).map((id) => CROPS[id].name);
    text(ctx, `Next: ${SEASONS[next]} — ${stars.join(', ')}`, x + 14, y + 133, 12.5, '#5a4632', 'left');
  }

  function drawTools(state, ui) {
    const x = LAYOUT.panelX;
    const y = 220;
    const w = LAYOUT.panelW;
    const h = 82;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < TOOL_ORDER.length; i += 1) {
      const tool = TOOL_ORDER[i];
      const sx = x + 12 + i * 88;
      const selected = state.tool === tool;
      ctx.fillStyle = selected ? '#ffe9a8' : '#efe6d2';
      roundRect(ctx, sx, y + 10, 78, 46, 8);
      ctx.fill();
      if (selected) { ctx.strokeStyle = '#e23b2e'; ctx.lineWidth = 3; ctx.stroke(); }
      if (tool === 'water') drawWateringCan(ctx, sx + 39, y + 30, 0.9);
      else if (tool === 'hoe') {
        ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(sx + 26, y + 44); ctx.lineTo(sx + 52, y + 16); ctx.stroke();
        ctx.fillStyle = '#9aa5ad';
        ctx.beginPath(); ctx.moveTo(sx + 50, y + 14); ctx.lineTo(sx + 62, y + 22); ctx.lineTo(sx + 54, y + 28); ctx.lineTo(sx + 44, y + 20); ctx.closePath(); ctx.fill();
      } else if (tool === 'seed') {
        ctx.fillStyle = '#69c24a';
        ellipse(ctx, sx + 33, y + 30, 7, 9);
        ellipse(ctx, sx + 45, y + 30, 7, 9);
        ctx.fillStyle = '#e8f5d8';
        ellipse(ctx, sx + 39, y + 26, 4, 5);
      } else {
        ctx.fillStyle = '#b5763a';
        roundRect(ctx, sx + 24, y + 20, 30, 22, 6);
        ctx.fill();
        ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(sx + 39, y + 20, 10, Math.PI, 0); ctx.stroke();
      }
      text(ctx, `${TOOLS[tool].key} ${TOOLS[tool].name}`, sx + 39, y + 66, 11.5, PALETTE.ink, 'center', true);
    }
    const inHand = TOOLS[state.tool].name;
    text(ctx, `IN HAND: ${inHand.toUpperCase()}`, x + 14, y + 76, 12, '#8a3b12', 'left', true);
    if (state.tool === 'water') {
      ctx.fillStyle = '#d8cbb2';
      roundRect(ctx, x + w - 108, y + 68, 92, 12, 6);
      ctx.fill();
      ctx.fillStyle = PALETTE.water;
      roundRect(ctx, x + w - 108, y + 68, 92 * (state.canWater / CAN_CAPACITY), 12, 6);
      ctx.fill();
      text(ctx, `can ${state.canWater}/${CAN_CAPACITY}`, x + w - 112, y + 75, 11, PALETTE.ink, 'right', true);
    }
  }

  function drawShop(state) {
    const x = LAYOUT.panelX;
    const y = 310;
    const w = LAYOUT.panelW;
    const h = 210;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, '🌱 SEED SHOP — click a row to buy & select', x + 14, y + 17, 13.5, PALETTE.ink, 'left', true);
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const id = CROP_ORDER[i];
      const crop = CROPS[id];
      const ry = LAYOUT.shopY + i * LAYOUT.shopRowH;
      const selected = state.selectedSeed === id;
      if (selected) {
        ctx.fillStyle = '#ffe9a8';
        roundRect(ctx, x + 8, ry - 1, w - 16, LAYOUT.shopRowH - 2, 6);
        ctx.fill();
      }
      const inSeason = crop.seasons.includes(state.season);
      ctx.fillStyle = crop.color;
      ctx.beginPath(); ctx.arc(x + 24, ry + 11, 7, 0, Math.PI * 2); ctx.fill();
      text(ctx, crop.name + (inSeason ? ' ★' : ''), x + 38, ry + 12, 13.5, inSeason ? '#2f7d32' : PALETTE.ink, 'left', true);
      text(ctx, `${crop.days}d · sells ${crop.sell}c`, x + 150, ry + 12, 12, PALETTE.muted, 'left');
      text(ctx, `${crop.cost}c`, x + w - 52, ry + 12, 13, PALETTE.ink, 'right', true);
      text(ctx, `x${state.seeds[id] ?? 0}`, x + w - 14, ry + 12, 12, PALETTE.muted, 'right');
    }
  }

  function drawHarvest(state) {
    const x = LAYOUT.panelX;
    const y = 528;
    const w = LAYOUT.panelW;
    const h = 172;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, '🧺 HARVEST INVENTORY', x + 14, y + 17, 13.5, PALETTE.ink, 'left', true);
    let total = 0;
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const id = CROP_ORDER[i];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const hx = x + 14 + col * 180;
      const hy = y + 40 + row * 24;
      ctx.fillStyle = CROPS[id].color;
      ctx.beginPath(); ctx.arc(hx + 6, hy, 6, 0, Math.PI * 2); ctx.fill();
      text(ctx, `${CROPS[id].name}: ${state.harvest[id]}`, hx + 18, hy + 1, 13, PALETTE.ink, 'left');
      const value = state.harvest[id] * CROPS[id].sell;
      total += value;
      if (value > 0) text(ctx, `${value}c`, hx + 128, hy + 1, 12, PALETTE.muted, 'left');
    }
    text(ctx, `Basket value: ${total} coins  ·  harvested: ${state.harvestedCount}`, x + 14, y + 140, 13, PALETTE.ink, 'left', true);
    const sell = LAYOUT.sell;
    ctx.fillStyle = total > 0 ? '#2f7d32' : '#9aa5ad';
    roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 8);
    ctx.fill();
    text(ctx, total > 0 ? `SELL ALL  (+${total} coins)  [S]` : 'SELL ALL  [S]', sell.x + sell.w / 2, sell.y + sell.h / 2 + 1, 15, '#ffffff', 'center', true);
  }

  function drawBottomBar(state, ui) {
    const endDay = LAYOUT.endDay;
    ctx.fillStyle = '#2f7d32';
    roundRect(ctx, endDay.x, endDay.y, endDay.w, endDay.h, 10);
    ctx.fill();
    text(ctx, '☀ END DAY  [Space]', endDay.x + endDay.w / 2, endDay.y + endDay.h / 2 + 1, 19, '#ffffff', 'center', true);
    const well = LAYOUT.well;
    ctx.fillStyle = '#3aa7e0';
    roundRect(ctx, well.x, well.y, well.w, well.h, 10);
    ctx.fill();
    text(ctx, '💧 WELL — refill can', well.x + well.w / 2, well.y + well.h / 2 + 1, 15, '#ffffff', 'center', true);
    text(ctx, '1-4 tools · Q cycle seed · P pause · R restart · M mute', 296, 640, 13, '#fff8e7', 'left');
    if (ui.hoverInfo) text(ctx, ui.hoverInfo, 296, 666, 13.5, '#ffe9a8', 'left', true);
  }

  function drawGarden(state, ui) {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 62, 1280, 658);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 26; i += 1) {
      const gx = (i * 97) % 880;
      const gy = 120 + ((i * 53) % 460);
      ctx.beginPath(); ctx.arc(gx + 20, gy, 5, 0, Math.PI * 2); ctx.fill();
    }
    // A sunny corner and a little fence.
    ctx.fillStyle = '#f7c948';
    ctx.beginPath(); ctx.arc(40, 84, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(247,201,72,0.4)';
    ctx.beginPath(); ctx.arc(40, 84, 22, 0, Math.PI * 2); ctx.fill();
    for (let bed = 0; bed < BEDS; bed += 1) {
      const r = bedRect(bed);
      ctx.fillStyle = PALETTE.bedWood;
      roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 12);
      ctx.fill();
      for (let slot = 0; slot < PLOTS_PER_BED; slot += 1) {
        const plot = state.plots[bed * PLOTS_PER_BED + slot];
        const hovered = ui.hoverPlot && ui.hoverPlot.bed === bed && ui.hoverPlot.slot === slot;
        drawPlot(ctx, plot, plotRect(bed, slot), hovered);
      }
    }
    if (state.weather === 'rainy') {
      ctx.strokeStyle = 'rgba(120,180,230,0.7)';
      ctx.lineWidth = 2;
      const t = ui.time * 900;
      for (let i = 0; i < 40; i += 1) {
        const rx = (i * 173 + t) % 900;
        const ry = 70 + ((i * 211 + t * 1.4) % 520);
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 12); ctx.stroke();
      }
    }
  }

  function drawCursorCan(state, ui) {
    if (!ui.mouse || !ui.mouse.inside || ui.screen !== SCREEN_PLAY) return;
    if (state.tool === 'water') {
      drawWateringCan(ctx, ui.mouse.x + 18, ui.mouse.y - 6, 1.1);
    } else if (state.tool === 'seed') {
      ctx.fillStyle = '#69c24a';
      ellipse(ctx, ui.mouse.x + 10, ui.mouse.y, 7, 9);
      ellipse(ctx, ui.mouse.x + 22, ui.mouse.y, 7, 9);
      text(ctx, CROPS[state.selectedSeed].name, ui.mouse.x + 16, ui.mouse.y + 20, 12, '#ffffff', 'center', true);
    }
  }

  function drawOverlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(20,30,16,0.62)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 290, 150, 700, 420, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, title, 640, 200, 40, accent, 'center', true);
    let y = 258;
    for (const line of lines) {
      text(ctx, line, 640, y, 18, PALETTE.ink, 'center');
      y += 34;
    }
  }

  function draw(state, screen, ui) {
    const scaleX = canvas.width / 1280;
    const scaleY = canvas.height / 720;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    ctx.clearRect(0, 0, 1280, 720);
    drawGarden(state, ui);
    drawTopBar(state, ui);
    drawCalendar(state);
    drawTools(state, ui);
    drawShop(state);
    drawHarvest(state);
    drawBottomBar(state, ui);
    drawParticles();
    drawCursorCan(state, { ...ui, screen });
    if (ui.toast) {
      ctx.fillStyle = 'rgba(46,33,24,0.88)';
      const w = ctx.measureText(ui.toast).width + 36;
      roundRect(ctx, 640 - w / 2, 66, w, 30, 15);
      ctx.fill();
      text(ctx, ui.toast, 640, 82, 14, '#fff8e7', 'center', true);
    }
    if (screen === SCREEN_TITLE) {
      drawOverlay('🌻 EMBERROW GARDEN', [
        'Grow a garden through four seasons — plant, water, harvest, sell!',
        'Till soil with the hoe, plant seeds, keep them watered, harvest when READY.',
        'Crops in season grow a day faster. Reach 250 coins by Day 30 for the',
        'Harvest Festival — then keep growing until Day 40.',
        '',
        'Click a plot to work it · 1-4 tools · Q cycle seed · Space ends the day',
        'Press SPACE or click to start',
        ui.best > 0 ? `Best harvest run: ${ui.best} coins earned` : 'Your first garden awaits!',
      ], '#2f7d32');
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay('PAUSED', ['Take a breath — the garden waits for you.', 'P or Space to keep gardening · R to restart'], '#2f7d32');
    } else if (screen === SCREEN_OVER) {
      const lines = [
        `40 days of gardening — the year is done!`,
        `Harvested ${state.harvestedCount} crops · earned ${state.earned} coins`,
        state.festivalWon
          ? '🏆 HARVEST FESTIVAL WON — 250+ coins by Day 30!'
          : state.festivalMet
            ? 'The Harvest Festival passed — 250 coins was the target.'
            : 'The festival is still ahead — keep growing!',
        ui.best > 0 ? `Best run so far: ${ui.best} coins earned` : '',
        'Press R or click to plant a new garden',
      ];
      drawOverlay('END OF SEASON', lines, '#8a3b12');
    }
  }

  return {
    draw, spawnDrops, spawnSparkle, spawnText, stepParticles,
    plotAtPoint, inRect,
  };
}
