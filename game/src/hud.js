// The ledger: a market stall nailed to the right of the river. The catch
// log and the shop never hide behind a menu — what the day was worth is
// always on screen, priced in coins.

import { SPOTS, BAITS } from './species.js';
import { drawFish } from './fish-art.js';
import { W, H, SCENE_W } from './world.js';

export const PANEL_X = SCENE_W + 8;
export const PANEL_W = W - PANEL_X - 8;

export const GEAR = [
  { id: 'rod', name: 'Bamboo Rod+', note: 'Reel 18% faster per level', base: 60 },
  { id: 'line', name: 'Silk Line+', note: 'Tension climbs slower', base: 55 },
  { id: 'net', name: 'Wide Net+', note: 'Fish tire 15% quicker', base: 70 },
  { id: 'lantern', name: 'Bright Lantern+', note: 'Rare fish bite sooner', base: 80 },
];

export function gearCost(item, level) { return Math.round(item.base * Math.pow(1.9, level)); }

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(12,22,36,0.88)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,202,122,0.45)'; ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffca7a';
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 14, y + 19);
    ctx.strokeStyle = 'rgba(255,202,122,0.3)';
    ctx.beginPath(); ctx.moveTo(x + 14, y + 32); ctx.lineTo(x + w - 14, y + 32); ctx.stroke();
  }
}

// Clickable regions, rebuilt every frame; main.js hit-tests the mouse.
export const buttons = [];
function button(ctx, id, x, y, w, h, label, sub, opts = {}) {
  const { active = false, disabled = false, accent = '#ffca7a' } = opts;
  ctx.fillStyle = active ? 'rgba(255,202,122,0.28)' : disabled ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.09)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = active ? accent : 'rgba(255,255,255,0.22)';
  ctx.lineWidth = active ? 2 : 1.2;
  roundRect(ctx, x, y, w, h, 8); ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = disabled ? 'rgba(230,238,248,0.4)' : '#f2f6fb';
  ctx.font = '700 14.5px Georgia, serif';
  ctx.fillText(label, x + 11, y + (sub ? h / 2 - 9 : h / 2));
  if (sub) {
    ctx.fillStyle = disabled ? 'rgba(230,238,248,0.35)' : 'rgba(220,232,245,0.78)';
    ctx.font = '12px Georgia, serif';
    ctx.fillText(sub, x + 11, y + h / 2 + 11);
  }
  if (!disabled) buttons.push({ id, x, y, w, h });
}

export function drawTopBar(ctx, g, pal) {
  ctx.fillStyle = 'rgba(10,18,30,0.82)';
  roundRect(ctx, 12, 10, SCENE_W - 24, 54, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,202,122,0.4)'; ctx.lineWidth = 1.4;
  roundRect(ctx, 12, 10, SCENE_W - 24, 54, 12); ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText('🏮 Lantern Tide', 26, 38);
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = '#f2f6fb';
  const stats = [
    `Day ${g.day}`,
    `${pal.hour[0].toUpperCase()}${pal.hour.slice(1)}`,
    `🐟 Caught ${g.caughtToday}`,
    `🪙 ${g.coins} coins`,
    `Day's worth ${g.dayWorth}c`,
  ];
  let x = 268;
  for (const s of stats) { ctx.fillText(s, x, 38); x += ctx.measureText(s).width + 30; }
  // the day clock: dawn to night as a little arc of light
  const cx = SCENE_W - 66, cy = 37;
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 19, Math.PI, Math.PI * 2); ctx.stroke();
  const a = Math.PI + g.clock * Math.PI;
  ctx.fillStyle = pal.hour === 'night' ? '#e8eef7' : '#ffd97a';
  ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 19, cy + Math.sin(a) * 19, 5.5, 0, Math.PI * 2); ctx.fill();
}

export function drawLedger(ctx, g) {
  buttons.length = 0;
  const x = PANEL_X, w = PANEL_W;
  // --- catch log: what the day was worth, fish by fish ---
  panel(ctx, x, 10, w, 252, '🧺 Catch Log — today');
  ctx.textBaseline = 'middle';
  if (g.log.length === 0) {
    ctx.fillStyle = 'rgba(220,232,245,0.65)';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillText('Nothing yet. The market waits…', x + 14, 66);
  }
  g.log.slice(-5).forEach((e, i) => {
    const y = 56 + i * 36;
    drawFish(ctx, e.species, x + 34, y + 8, 46, 1, i * 2.2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f2f6fb';
    ctx.font = '700 14.5px Georgia, serif';
    ctx.fillText(e.species.name, x + 66, y);
    ctx.fillStyle = 'rgba(220,232,245,0.75)';
    ctx.font = '12.5px Georgia, serif';
    ctx.fillText(`${e.kg.toFixed(2)} kg${e.perfect ? ' · perfect hook!' : ''}`, x + 66, y + 17);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd97a';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(`${e.value}c`, x + w - 14, y + 8);
  });
  ctx.strokeStyle = 'rgba(255,202,122,0.3)';
  ctx.beginPath(); ctx.moveTo(x + 14, 236); ctx.lineTo(x + w - 14, 236); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2f6fb';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(`Total today: ${g.caughtToday} fish`, x + 14, 249);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd97a';
  ctx.fillText(`${g.dayWorth}c`, x + w - 14, 249);

  // --- spots + bait ---
  panel(ctx, x, 272, w, 196, '🎣 Where & with what');
  SPOTS.forEach((s, i) => {
    button(ctx, `spot:${s.id}`, x + 12, 312 + i * 40, w - 24, 35,
      `${s.key} · ${s.name}`, null, { active: g.spot === s.id });
  });
  const bait = BAITS[g.baitIndex];
  button(ctx, 'bait', x + 12, 432, w - 24, 35,
    `B · Bait: ${bait.name}${bait.cost ? ` (${bait.cost}c/cast)` : ' (free)'}`,
    null, { accent: '#9fc2e8' });

  // --- shop ---
  panel(ctx, x, 478, w, H - 478 - 10, '🏮 Night Market — gear');
  GEAR.forEach((item, i) => {
    const level = g.gear[item.id];
    const cost = gearCost(item, level);
    button(ctx, `buy:${item.id}`, x + 12, 518 + i * 46, w - 24, 41,
      `${item.name} Lv${level} — ${cost}c`, item.note,
      { disabled: g.coins < cost });
  });
}

export function drawTensionMeter(ctx, g) {
  const x = 330, y = 84, w = 420, h = 30;
  ctx.fillStyle = 'rgba(10,18,30,0.85)';
  roundRect(ctx, x - 12, y - 34, w + 24, h + 74, 12); ctx.fill();
  ctx.strokeStyle = g.fight && g.fight.phase === 'run' ? 'rgba(255,110,90,0.8)' : 'rgba(255,202,122,0.5)';
  ctx.lineWidth = 1.8;
  roundRect(ctx, x - 12, y - 34, w + 24, h + 74, 12); ctx.stroke();
  const f = g.fight;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillStyle = f.phase === 'run' ? '#ff9a7a' : '#bfe8c9';
  ctx.fillText(f.phase === 'run' ? '🐟 IT RUNS — LET GO!' : '🐟 It rests — REEL! (hold)',
    x + w / 2, y - 16);
  // tension bar with the snap zone marked
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const t = Math.min(1, f.tension / 100);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5ec98a'); grad.addColorStop(0.62, '#ffd97a'); grad.addColorStop(0.85, '#ff7a5c');
  ctx.fillStyle = grad;
  if (t > 0.01) { roundRect(ctx, x, y, w * t, h, 8); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,80,60,0.5)';
  ctx.fillRect(x + w * 0.85, y, w * 0.15, h);
  ctx.fillStyle = '#fff';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('LINE TENSION', x + w / 2, y + h / 2);
  // distance + stamina
  ctx.textAlign = 'left';
  ctx.font = '700 14.5px Georgia, serif';
  ctx.fillStyle = '#f2f6fb';
  ctx.fillText(`Distance ${Math.max(0, f.distance).toFixed(0)} m`, x, y + h + 16);
  ctx.textAlign = 'right';
  ctx.fillText(`Fish stamina ${Math.max(0, Math.round(f.stamina / f.staminaMax * 100))}%`, x + w, y + h + 16);
}

export function drawBanner(ctx, text, sub, color = '#ffd97a', scale = 1) {
  ctx.save();
  ctx.translate(SCENE_W / 2, 168);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 44px Georgia, serif';
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(8,14,24,0.85)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'italic 19px Georgia, serif';
    ctx.lineWidth = 5;
    ctx.strokeText(sub, 0, 38);
    ctx.fillStyle = '#f2f6fb';
    ctx.fillText(sub, 0, 38);
  }
  ctx.restore();
}

export function drawCatchCard(ctx, g, time) {
  const c = g.lastCatch;
  const w = 430, h = 238, x = SCENE_W / 2 - w / 2, y = 120;
  panel(ctx, x, y, w, h, null);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 27px Georgia, serif';
  ctx.fillText(c.perfect ? '✨ Perfect hook! ✨' : '🎉 Caught!', x + w / 2, y + 32);
  drawFish(ctx, c.species, x + w / 2, y + 94, c.species.shape === 'round' ? 138 : 172, 1, time * 6);
  ctx.fillStyle = '#f2f6fb';
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText(c.species.name, x + w / 2, y + 148);
  ctx.font = '16.5px Georgia, serif';
  ctx.fillStyle = 'rgba(220,232,245,0.9)';
  ctx.fillText(`${c.kg.toFixed(2)} kg · sells for ${c.value} coins`, x + w / 2, y + 176);
  ctx.font = 'italic 14.5px Georgia, serif';
  ctx.fillStyle = 'rgba(220,232,245,0.7)';
  ctx.fillText(`“${c.species.blurb}”`, x + w / 2, y + 200);
  ctx.font = '700 14px Georgia, serif';
  ctx.fillStyle = '#ffca7a';
  ctx.fillText('Click or press SPACE to cast again', x + w / 2, y + 222);
}

export function drawHintBar(ctx, text) {
  ctx.font = '700 17px Georgia, serif';
  const wdt = ctx.measureText(text).width + 44;
  const x = SCENE_W / 2 - wdt / 2, y = H - 52;
  ctx.fillStyle = 'rgba(10,18,30,0.85)';
  roundRect(ctx, x, y, wdt, 40, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,202,122,0.5)'; ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, wdt, 40, 20); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2f6fb';
  ctx.fillText(text, SCENE_W / 2, y + 21);
}
