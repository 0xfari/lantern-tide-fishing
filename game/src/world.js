// The water and the sky: four hours of light over one river bend, a dock
// with paper lanterns, reeds, hills, and the angler who never leaves.
// Everything is drawn each frame from the clock, so dawn really breaks.

export const W = 1280, H = 720;
export const SCENE_W = 972;          // the river; the ledger owns the rest
export const WATER_Y = 452;          // the surface line
export const DOCK_X = 118;           // where the angler stands

const SKIES = {
  dawn:  { top: '#2c3e63', mid: '#b56576', low: '#f2b880', sun: '#ffd9a0', sunY: 392,
           hillFar: '#3c4a6b', hillNear: '#27354f', waterTop: '#7a6a8a', waterDeep: '#22344f',
           sparkle: 'rgba(255,205,150,', lantern: 0.75, stars: 0.25 },
  day:   { top: '#4f9fd8', mid: '#8fd0ee', low: '#dff3f7', sun: '#fff3c4', sunY: 108,
           hillFar: '#6fae8e', hillNear: '#3f7d5c', waterTop: '#4fa8b8', waterDeep: '#1d5f73',
           sparkle: 'rgba(255,255,240,', lantern: 0.12, stars: 0 },
  dusk:  { top: '#33264f', mid: '#a04a63', low: '#f28c5a', sun: '#ffb37a', sunY: 404,
           hillFar: '#4a3560', hillNear: '#2e2145', waterTop: '#6b4a6e', waterDeep: '#1d2440',
           sparkle: 'rgba(255,170,110,', lantern: 0.9, stars: 0.4 },
  night: { top: '#0a1428', mid: '#16283f', low: '#27435e', sun: '#e8eef7', sunY: 96,
           hillFar: '#16263c', hillNear: '#0e1a2c', waterTop: '#1d3a52', waterDeep: '#0a1a2c',
           sparkle: 'rgba(255,217,122,', lantern: 1.0, stars: 1 },
};

// clock is 0..1 across the fishing day: dawn, day, dusk, night.
export function hourOf(clock) {
  if (clock < 0.22) return 'dawn';
  if (clock < 0.55) return 'day';
  if (clock < 0.78) return 'dusk';
  return 'night';
}

function blend(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

// Smooth palette: each hour melts into the next over the last fifth.
export function palette(clock) {
  const stops = [[0, 'dawn'], [0.22, 'day'], [0.55, 'dusk'], [0.78, 'night'], [1, 'night']];
  let i = 0;
  while (i < stops.length - 2 && clock >= stops[i + 1][0]) i++;
  const [t0, a] = stops[i], [t1, b] = stops[i + 1];
  const local = Math.min(1, Math.max(0, (clock - t0) / (t1 - t0)));
  const t = Math.max(0, (local - 0.78) / 0.22);
  const A = SKIES[a], B = SKIES[b], out = {};
  for (const k of ['top', 'mid', 'low', 'sun', 'hillFar', 'hillNear', 'waterTop', 'waterDeep']) {
    out[k] = blend(A[k], B[k], t);
  }
  out.sunY = A.sunY + (B.sunY - A.sunY) * local;
  out.lantern = A.lantern + (B.lantern - A.lantern) * t;
  out.stars = A.stars + (B.stars - A.stars) * t;
  out.sparkle = t < 0.5 ? A.sparkle : B.sparkle;
  out.hour = hourOf(clock);
  return out;
}

const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 137.5) % SCENE_W, y: (i * 61.3) % 330, r: 0.8 + (i % 3) * 0.5, tw: i * 1.7,
}));

export function drawSky(ctx, pal, time) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.top); g.addColorStop(0.55, pal.mid); g.addColorStop(1, pal.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, WATER_Y + 2);
  if (pal.stars > 0.02) {
    for (const s of STARS) {
      ctx.fillStyle = `rgba(240,246,255,${pal.stars * (0.35 + 0.4 * Math.abs(Math.sin(time * 0.7 + s.tw)))})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // sun by day, moon by night — same disc, different temper
  const sx = SCENE_W * 0.72, sy = pal.sunY;
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 150);
  glow.addColorStop(0, pal.hour === 'night' ? 'rgba(220,232,250,0.5)' : 'rgba(255,220,160,0.65)');
  glow.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 160, sy - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sx, sy, pal.hour === 'night' ? 26 : 34, 0, Math.PI * 2); ctx.fill();
  if (pal.hour === 'night') {
    ctx.fillStyle = 'rgba(160,175,200,0.5)';
    for (const [cx, cy, r] of [[-8, -4, 5], [7, 8, 4], [10, -10, 3]]) {
      ctx.beginPath(); ctx.arc(sx + cx, sy + cy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // drifting cloud bands
  ctx.fillStyle = pal.hour === 'day' ? 'rgba(255,255,255,0.75)' : 'rgba(30,30,55,0.35)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 263 + time * (4 + i)) % (SCENE_W + 240)) - 120;
    const cy = 56 + i * 44;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 5, 52, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48, cy + 6, 46, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawHills(ctx, pal) {
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= SCENE_W; x += 24) {
    ctx.lineTo(x, WATER_Y - 66 - 52 * Math.sin(x * 0.004 + 1.2) - 22 * Math.sin(x * 0.011));
  }
  ctx.lineTo(SCENE_W, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= SCENE_W; x += 24) {
    ctx.lineTo(x, WATER_Y - 26 - 34 * Math.sin(x * 0.006 + 4.1) - 12 * Math.sin(x * 0.017 + 2));
  }
  ctx.lineTo(SCENE_W, WATER_Y);
  ctx.closePath(); ctx.fill();
  // a far pagoda silhouette on the near hill
  ctx.fillStyle = 'rgba(10,16,28,0.55)';
  const px = SCENE_W - 150, py = WATER_Y - 92;
  ctx.fillRect(px - 3, py - 34, 6, 40);
  for (let i = 0; i < 3; i++) {
    const wdt = 34 - i * 8, yy = py - 8 - i * 13;
    ctx.beginPath();
    ctx.moveTo(px - wdt / 2, yy); ctx.lineTo(px, yy - 8); ctx.lineTo(px + wdt / 2, yy);
    ctx.closePath(); ctx.fill();
  }
}

export function drawWater(ctx, pal, time, spotId) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, pal.waterTop);
  g.addColorStop(0.25, pal.waterDeep);
  g.addColorStop(1, '#071222');
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, SCENE_W, H - WATER_Y);
  // sun/moon glitter path
  const gx = SCENE_W * 0.72;
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 5.6;
    const spread = 26 + i * 2.6;
    const x = gx + Math.sin(i * 12.9898 + Math.floor(time * 2.2) * 3.7) * spread;
    const wdt = 12 + (i % 5) * 7;
    ctx.fillStyle = `${pal.sparkle}${0.34 - i * 0.005})`;
    ctx.fillRect(x - wdt / 2, y, wdt, 2.2);
  }
  // surface wave lines
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 14 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= SCENE_W; x += 16) {
      const yy = y + Math.sin(x * 0.02 + time * 1.4 + row * 1.7) * 2.4;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // depth shading + weed silhouettes in the shallows
  if (spotId === 'reeds') {
    ctx.strokeStyle = 'rgba(24,60,44,0.55)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 26; i++) {
      const x = 300 + ((i * 173) % 640);
      const sway = Math.sin(time * 0.9 + i * 2.1) * 9;
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.quadraticCurveTo(x + sway * 0.4, H - 90, x + sway, H - 150 - (i % 4) * 26);
      ctx.stroke();
    }
  }
  if (spotId === 'channel') { // cold current streaks running left
    ctx.strokeStyle = 'rgba(180,220,245,0.14)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const y = WATER_Y + 40 + i * 19;
      const x = SCENE_W - ((time * 60 + i * 211) % (SCENE_W + 200));
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 90, y); ctx.stroke();
    }
  }
}

export function drawReedsAndLanterns(ctx, pal, time) {
  // reed beds framing the shallows
  for (const baseX of [268, 906]) {
    for (let i = 0; i < 9; i++) {
      const x = baseX + (i - 4) * 9;
      const hgt = 86 + (i % 4) * 18;
      const sway = Math.sin(time * 1.1 + i * 1.3 + baseX) * 5;
      ctx.strokeStyle = '#2c5a40';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 16);
      ctx.quadraticCurveTo(x + sway * 0.5, WATER_Y - hgt * 0.6, x + sway, WATER_Y - hgt);
      ctx.stroke();
      ctx.fillStyle = '#7a5a36';
      ctx.beginPath();
      ctx.ellipse(x + sway, WATER_Y - hgt - 8, 3.6, 11, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // paper lanterns strung over the dock and far bank
  const posts = [46, 206, 800, 940];
  ctx.strokeStyle = 'rgba(16,24,36,0.8)';
  ctx.lineWidth = 5;
  for (const x of posts) {
    ctx.beginPath(); ctx.moveTo(x, WATER_Y + 26); ctx.lineTo(x, WATER_Y - 128); ctx.stroke();
  }
  const strings = [[46, 206], [800, 940]];
  for (const [x0, x1] of strings) {
    ctx.strokeStyle = 'rgba(16,24,36,0.6)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x0, WATER_Y - 128);
    ctx.quadraticCurveTo((x0 + x1) / 2, WATER_Y - 96, x1, WATER_Y - 128);
    ctx.stroke();
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const x = x0 + (x1 - x0) * t;
      const y = WATER_Y - 128 + Math.sin(t * Math.PI) * 26 + 12;
      drawLantern(ctx, x, y, 11, pal.lantern, time + i);
    }
  }
}

export function drawLantern(ctx, x, y, r, lit, time) {
  const flicker = 0.9 + 0.1 * Math.sin(time * 7 + x);
  if (lit > 0.03) {
    const halo = ctx.createRadialGradient(x, y, 2, x, y, r * 4.4);
    halo.addColorStop(0, `rgba(255,190,90,${0.5 * lit * flicker})`);
    halo.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x, y, r * 4.4, 0, Math.PI * 2); ctx.fill();
    // its reflection, broken on the water
    ctx.fillStyle = `rgba(255,190,90,${0.16 * lit})`;
    for (let i = 0; i < 5; i++) {
      const wdt = r * (1.4 - i * 0.16);
      ctx.fillRect(x - wdt / 2 + Math.sin(time * 2 + i * 2.4 + x) * 3, WATER_Y + 10 + i * 13, wdt, 2.4);
    }
  }
  ctx.fillStyle = lit > 0.4 ? '#ffca7a' : '#d9c9a8';
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(150,90,40,0.55)';
  ctx.lineWidth = 1.2;
  for (const f of [-0.5, 0, 0.5]) {
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.82 * Math.abs(f) + 1.5, r, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x - r * 0.4, y - r - 3, r * 0.8, 4);
  ctx.fillRect(x - r * 0.4, y + r - 1, r * 0.8, 4);
}

export function drawDock(ctx, time) {
  const deckY = WATER_Y + 34;
  // posts into the water
  ctx.fillStyle = '#4a3524';
  for (const x of [18, 96, 176, 248]) ctx.fillRect(x, deckY, 13, 120);
  // planks
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#7d5a38' : '#8a653f';
    ctx.fillRect(i * 31, deckY - 12, 29, 13);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, deckY + 1, 279, 5);
  // bucket, crate, coiled rope: the day's furniture
  ctx.fillStyle = '#5d6b74';
  ctx.beginPath();
  ctx.moveTo(196, deckY - 12); ctx.lineTo(200, deckY - 38); ctx.lineTo(226, deckY - 38); ctx.lineTo(230, deckY - 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fc6d4';
  ctx.beginPath(); ctx.ellipse(213, deckY - 38, 13, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6e4f2e';
  ctx.fillRect(18, deckY - 44, 44, 32);
  ctx.strokeStyle = '#4a3524'; ctx.lineWidth = 3;
  ctx.strokeRect(18, deckY - 44, 44, 32);
  ctx.beginPath(); ctx.moveTo(18, deckY - 44); ctx.lineTo(62, deckY - 12); ctx.stroke();
  ctx.strokeStyle = '#c2a878'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(160, deckY - 14, 17, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(160, deckY - 18, 12, 4, 0, 0, Math.PI * 2); ctx.stroke();
  return deckY - 12; // where feet stand
}

// The angler: straw hat, indigo coat, a rod whose bend tells the fight.
// rodBend 0 = resting, 1 = doubled over. Returns the rod tip position.
export function drawAngler(ctx, feetY, rodBend, time, lean = 0) {
  const x = DOCK_X, bob = Math.sin(time * 1.6) * 1.6;
  const hipY = feetY - 52 + bob, shoulderY = feetY - 104 + bob;
  ctx.save();
  ctx.translate(x, 0);
  ctx.rotate(lean * 0.06);
  // legs + boots
  ctx.strokeStyle = '#33404f'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(-13, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, hipY); ctx.lineTo(17, feetY - 4); ctx.stroke();
  ctx.fillStyle = '#22303c';
  ctx.fillRect(-22, feetY - 7, 19, 7);
  ctx.fillRect(10, feetY - 7, 20, 7);
  // coat
  const coat = ctx.createLinearGradient(0, shoulderY, 0, hipY + 16);
  coat.addColorStop(0, '#2e5f7a'); coat.addColorStop(1, '#1d4258');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-15, shoulderY + 4);
  ctx.quadraticCurveTo(0, shoulderY - 8, 16, shoulderY + 4);
  ctx.lineTo(20, hipY + 18);
  ctx.quadraticCurveTo(0, hipY + 26, -19, hipY + 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9553e'; // sash
  ctx.fillRect(-17, hipY - 4, 36, 7);
  // head + straw hat
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(3, shoulderY - 16, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9b36a';
  ctx.beginPath(); ctx.ellipse(3, shoulderY - 24, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(3, shoulderY - 28, 15, 8, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a63d2f';
  ctx.fillRect(-12, shoulderY - 27, 30, 4);
  // arms reaching to the rod grip
  const gripX = 34, gripY = shoulderY + 26;
  ctx.strokeStyle = '#2e5f7a'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(10, shoulderY + 12); ctx.quadraticCurveTo(26, shoulderY + 26, gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, shoulderY + 16); ctx.quadraticCurveTo(18, shoulderY + 40, gripX - 7, gripY + 9); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // rod: a quadratic whose control point sags as the bend grows
  const gx = x + gripX, gy = gripY;
  const tipX = gx + 196 - rodBend * 58;
  const tipY = gy - 128 + rodBend * 74;
  const ctrlX = gx + 118, ctrlY = gy - 118 + rodBend * 26;
  ctx.strokeStyle = '#3a2c1e'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx - 16, gy + 12); ctx.lineTo(gx, gy); ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY); ctx.stroke();
  // reel
  ctx.fillStyle = '#8a93a1';
  ctx.beginPath(); ctx.arc(gx + 4, gy + 11, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#454b56';
  ctx.beginPath(); ctx.arc(gx + 4, gy + 11, 3.4, 0, Math.PI * 2); ctx.fill();
  return { tipX, tipY, gripX: gx, gripY: gy };
}
