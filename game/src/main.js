// Lantern Tide — a night-market fishing game.
// Hold to charge the cast, release to throw. Watch the bobber: nibbles
// lie, the real bite shouts. Then read the fish — reel while it rests,
// let go while it runs, or the line snaps. Sell the day at the market,
// buy better gear, and come back tomorrow for the Tide King.

import { SPOTS, BAITS, SPECIES, pickSpecies, rollWeight, marketValue } from './species.js';
import { drawFish, drawFishShadow } from './fish-art.js';
import { W, H, SCENE_W, WATER_Y, palette, hourOf, drawSky, drawHills,
         drawWater, drawReedsAndLanterns, drawDock, drawAngler } from './world.js';
import { GEAR, gearCost, buttons, drawTopBar, drawLedger, drawTensionMeter,
         drawBanner, drawCatchCard, drawHintBar, roundRect } from './hud.js';
import { wakeAudio, sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

// Seeded randomness so screenshot scenes are the same every render.
let seed = (parseInt(params.get('seed') || '7', 10) >>> 0) || 7;
function rand() {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

export const g = {
  state: 'idle', // idle | charging | flying | waiting | bite | fighting | caught | message | dayEnd
  time: 0, clock: 0.66, day: 1,
  coins: 90, dayWorth: 0, caughtToday: 0, totalCaught: 0,
  spot: 'dock', baitIndex: 0,
  gear: { rod: 0, line: 0, net: 0, lantern: 0 },
  log: [], lastCatch: null,
  power: 0, powerDir: 1, castDist: 30, bobber: null, flyT: 0,
  waitT: 0, biteAt: 0, nibbles: [], biteT: 0, hookedSpecies: null, perfect: false,
  fight: null, message: null, messageT: 0, holding: false,
  particles: [], floaters: [], ripples: [],
  shadows: Array.from({ length: 4 }, (_, i) => ({
    species: SPECIES[i * 2 % SPECIES.length], x: 380 + i * 150,
    y: WATER_Y + 66 + (i % 3) * 42, dir: i % 2 ? -1 : 1, speed: 14 + i * 5, phase: i * 2,
  })),
};
const shotMode = params.get('shot');
if (shotMode) applyShot(g, shotMode, rand);

function say(text) { statusEl.textContent = text; }
function banner(text, sub, color) {
  g.message = { text, sub, color };
  g.messageT = 2.4;
}
function splash(x, y, n = 16, color = 'rgba(220,242,250,') {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: (rand() - 0.5) * 190, vy: -60 - rand() * 170,
      life: 0.55 + rand() * 0.4, age: 0, r: 1.6 + rand() * 2.6, color,
    });
  }
  g.ripples.push({ x, y: y + 4, r: 6, age: 0 });
}
function floater(x, y, text, color = '#ffd97a') {
  g.floaters.push({ x, y, text, color, age: 0 });
}

// ---------- the cast ----------
function beginCharge() {
  if (g.state !== 'idle') return;
  g.state = 'charging';
  g.power = 0; g.powerDir = 1;
}
function releaseCast() {
  if (g.state !== 'charging') return;
  const bait = BAITS[g.baitIndex];
  if (bait.cost > g.coins) {
    banner('Not enough coins for that bait', 'Switched back to free Rice Crumb', '#ff9a7a');
    g.baitIndex = 0;
    g.state = 'idle';
    sfx.denied();
    return;
  }
  g.coins -= bait.cost;
  g.castDist = 13 + g.power * 0.36; // 13..49 metres
  g.state = 'flying';
  g.flyT = 0;
  g.clock = Math.min(0.999, g.clock + 0.011);
  sfx.castWhoosh();
}
function bobberX() { return Math.min(938, 292 + g.castDist * 13.2); }

function startWaiting() {
  g.state = 'waiting';
  const bait = BAITS[g.baitIndex];
  const spotSpeed = g.spot === 'reeds' ? 0.72 : g.spot === 'channel' ? 1.5 : 1.0;
  const lanternMul = 1 - g.gear.lantern * 0.09;
  g.biteAt = (2.2 + rand() * 4.6) * spotSpeed / bait.bite * lanternMul;
  g.waitT = 0;
  g.nibbles = [];
  const n = Math.floor(rand() * 3.4);
  for (let i = 0; i < n; i++) g.nibbles.push(0.7 + rand() * Math.max(0.4, g.biteAt - 1.1));
  g.hookedSpecies = pickSpecies(rand, g.spot, hourOf(g.clock), bait);
  // deep casts shake off the tiddlers
  if (g.castDist > 38 && g.hookedSpecies.kg[1] < 0.6) {
    g.hookedSpecies = pickSpecies(rand, g.spot, hourOf(g.clock), bait);
  }
}

function pressAction() {
  wakeAudio();
  if (g.state === 'idle') beginCharge();
  else if (g.state === 'bite') hookFish();
  else if (g.state === 'waiting') {
    banner('Too soon!', 'That was only a nibble — the fish bolted', '#ff9a7a');
    sfx.escape();
    splash(bobberX(), WATER_Y + 6, 12);
    toIdle();
  } else if (g.state === 'caught' || g.state === 'dayEnd') advance();
}
function releaseAction() {
  if (g.state === 'charging') releaseCast();
}
function toIdle() {
  g.state = 'idle';
  g.fight = null;
  if (g.clock >= 0.995) endDay();
}
function advance() {
  if (g.state === 'dayEnd') {
    g.day++; g.clock = 0.04; g.log = []; g.dayWorth = 0; g.caughtToday = 0;
    banner(`Day ${g.day} — dawn`, 'The market opens. The river provides.', '#ffd97a');
    sfx.bell();
  }
  g.state = 'idle';
}
function endDay() {
  g.state = 'dayEnd';
  sfx.bell();
  say(`Day ${g.day} over. ${g.caughtToday} fish, worth ${g.dayWorth} coins.`);
}

// ---------- the fight: read the rhythm ----------
function hookFish() {
  g.perfect = g.biteT < 0.3;
  const s = g.hookedSpecies;
  const kg = rollWeight(rand, s);
  g.fight = {
    species: s, kg, distance: g.castDist + 4,
    stamina: s.stamina, staminaMax: s.stamina,
    tension: 26, phase: 'run', phaseT: 0, phaseLen: 1.1,
    snapT: 0, reelClickT: 0, strainT: 0,
  };
  g.state = 'fighting';
  sfx.hook();
  splash(bobberX(), WATER_Y + 4, 26);
  banner(g.perfect ? 'PERFECT HOOK!' : 'Hooked!',
    g.perfect ? 'The market pays half again for a clean hook' : `Something ${kg > 3 ? 'heavy' : 'lively'} is on…`,
    g.perfect ? '#ffe9a8' : '#bfe8c9');
  say(`Hooked a fish, about ${kg.toFixed(1)} kilos.`);
}

function updateFight(dt) {
  const f = g.fight, s = f.species;
  const tired = 1 - f.stamina / f.staminaMax; // 0 fresh .. 1 spent
  f.phaseT += dt;
  if (f.phaseT >= f.phaseLen) {
    f.phaseT = 0;
    f.phase = f.phase === 'run' ? 'rest' : 'run';
    const temper = s.temper * (1 - tired * 0.55);
    f.phaseLen = f.phase === 'run'
      ? (0.85 + rand() * 0.9) * (0.55 + temper)
      : (1.15 + rand() * 1.0) * (0.8 + tired * 0.9);
    if (f.phase === 'run') splash(fishX(), WATER_Y + 8, 14);
  }
  const rodMul = 1 + g.gear.rod * 0.18;
  const lineMul = 1 + g.gear.line * 0.22;
  const netMul = 1 + g.gear.net * 0.15;
  if (g.holding) {
    const gain = (f.phase === 'rest' ? 8.2 : 2.3) * rodMul * (0.75 + tired * 0.5);
    f.distance -= gain * dt;
    f.tension += (f.phase === 'run' ? 47 : 14) * (0.65 + s.temper * 0.65) / lineMul * dt;
    f.stamina -= dt * (f.phase === 'rest' ? 0.34 : 0.1) * netMul;
    f.reelClickT -= dt;
    if (f.reelClickT <= 0) { sfx.reelClick(); f.reelClickT = 0.09; }
  } else {
    f.tension -= 40 * dt;
    f.distance += (f.phase === 'run' ? 1.2 + s.temper * 3.4 * (1 - tired * 0.6) : 0.35) * dt;
    f.stamina += dt * 0.022; // it breathes while you wait
  }
  f.stamina = Math.max(0, Math.min(f.staminaMax, f.stamina));
  f.tension = Math.max(0, Math.min(112, f.tension));
  if (f.tension > 84) {
    f.strainT -= dt;
    if (f.strainT <= 0) { sfx.lineStrain(); f.strainT = 0.34; }
  }
  if (f.tension >= 100) {
    f.snapT += dt;
    if (f.snapT > 0.55) {
      banner('SNAP!', `The ${s.name} takes your hook as a souvenir`, '#ff8a70');
      sfx.snap();
      splash(fishX(), WATER_Y + 6, 20);
      toIdle();
      return;
    }
  } else f.snapT = Math.max(0, f.snapT - dt * 2);
  if (f.distance >= 60) {
    banner('It slipped away…', 'Too much line, too much river', '#ff9a7a');
    sfx.escape();
    splash(fishX(), WATER_Y + 6, 18);
    toIdle();
    return;
  }
  if (rand() < dt * (f.phase === 'run' ? 7 : 2)) splash(fishX(), WATER_Y + 10, 5);
  if (f.distance <= 1.6) landFish();
}

function fishX() {
  if (!g.fight) return bobberX();
  return Math.min(936, 292 + g.fight.distance * 13.2);
}

function landFish() {
  const f = g.fight;
  const value = marketValue(f.species, f.kg, g.perfect);
  g.coins += value;
  g.dayWorth += value;
  g.caughtToday++;
  g.totalCaught++;
  g.lastCatch = { species: f.species, kg: f.kg, value, perfect: g.perfect };
  g.log.push(g.lastCatch);
  g.state = 'caught';
  g.fight = null;
  sfx.catchJingle(f.species.price >= 48);
  sfx.splash(true);
  splash(300, WATER_Y + 16, 34);
  floater(330, WATER_Y - 70, `+${value}c`);
  say(`Caught a ${f.species.name}, ${f.kg.toFixed(2)} kilos, sold for ${value} coins.`);
}

// ---------- update ----------
function update(dt) {
  g.time += dt;
  if (!shotMode && g.state !== 'dayEnd') {
    g.clock = Math.min(1, g.clock + dt / 330); // a fishing day ≈ 5½ minutes
    if (g.clock >= 1 && (g.state === 'idle' || g.state === 'caught')) endDay();
  }
  if (g.messageT > 0) g.messageT -= dt;

  for (const sh of g.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    sh.phase += dt * 5;
    if (sh.x > 930) sh.dir = -1;
    if (sh.x < 320) sh.dir = 1;
  }
  g.particles = g.particles.filter((p) => (p.age += dt) < p.life);
  for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; }
  g.ripples = g.ripples.filter((r) => (r.age += dt) < 1.6);
  g.floaters = g.floaters.filter((f) => (f.age += dt) < 1.8);

  if (g.state === 'charging') {
    g.power += g.powerDir * 95 * dt;
    if (g.power >= 100) { g.power = 100; g.powerDir = -1; }
    if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
  } else if (g.state === 'flying') {
    g.flyT += dt / 0.85;
    if (g.flyT >= 1) {
      sfx.splash();
      splash(bobberX(), WATER_Y + 6, 18);
      g.ripples.push({ x: bobberX(), y: WATER_Y + 10, r: 8, age: 0 });
      startWaiting();
    }
  } else if (g.state === 'waiting') {
    g.waitT += dt;
    for (const n of g.nibbles) {
      if (Math.abs(g.waitT - n) < dt) { sfx.nibble(); g.ripples.push({ x: bobberX(), y: WATER_Y + 8, r: 4, age: 0 }); }
    }
    // a shadow circles the bobber as the bite nears
    const sh = g.shadows[0];
    sh.x += (bobberX() - 60 - sh.x) * dt * 0.8;
    sh.dir = bobberX() > sh.x ? 1 : -1;
    if (g.waitT >= g.biteAt) {
      g.state = 'bite';
      g.biteT = 0;
      sfx.bite();
      splash(bobberX(), WATER_Y + 4, 16);
    }
  } else if (g.state === 'bite') {
    g.biteT += dt;
    if (g.biteT > 0.9) {
      banner('Missed it!', 'The bobber pops back up, smug', '#ff9a7a');
      sfx.escape();
      toIdle();
    }
  } else if (g.state === 'fighting' && !shotMode) {
    updateFight(dt);
  }
}

// ---------- render ----------
function drawLineAndBobber(tip) {
  const bx = bobberX();
  if (g.state === 'flying') {
    const t = g.flyT;
    const x = tip.tipX + (bx - tip.tipX) * t;
    const y = tip.tipY + (WATER_Y + 6 - tip.tipY) * t - Math.sin(t * Math.PI) * 130;
    ctx.strokeStyle = 'rgba(240,246,252,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + x) / 2, Math.min(tip.tipY, y) - 40, x, y);
    ctx.stroke();
    drawBobber(x, y);
    return;
  }
  if (g.state === 'waiting' || g.state === 'bite') {
    const dip = g.state === 'bite' ? 13 : g.nibbles.some((n) => Math.abs(g.waitT - n) < 0.16) ? 6 : 0;
    const y = WATER_Y + 4 + Math.sin(g.time * 2.4) * 2.4 + dip;
    ctx.strokeStyle = 'rgba(240,246,252,0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + bx) / 2, Math.max(tip.tipY, y) + 26, bx, y - 8);
    ctx.stroke();
    drawBobber(bx, y);
    if (g.state === 'bite') {
      const s = 1 + Math.sin(g.time * 18) * 0.14;
      drawBannerAt(bx, y - 74, '!', '#ffd97a', s * 1.5);
    }
  }
}
function drawBobber(x, y) {
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d84f35';
  ctx.beginPath(); ctx.arc(x, y, 7, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2c1e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x, y - 15); ctx.stroke();
}
function drawBannerAt(x, y, text, color, scale) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 40px Georgia, serif';
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(8,14,24,0.9)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color; ctx.fillText(text, 0, 0);
  ctx.restore();
}

function drawFightFish(tip) {
  const f = g.fight;
  const fx = fishX();
  const leap = f.phase === 'run' ? Math.abs(Math.sin(g.time * 5.2)) * 26 : 4;
  const fy = WATER_Y + 30 - leap + Math.sin(g.time * 3.1) * 5;
  const len = 64 + Math.min(150, f.kg * 26);
  // the taut line, colour shifting with tension
  const t = f.tension / 100;
  ctx.strokeStyle = t > 0.82 ? 'rgba(255,110,80,0.95)' : t > 0.55 ? 'rgba(255,210,130,0.9)' : 'rgba(240,246,252,0.85)';
  ctx.lineWidth = t > 0.82 ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  const sag = (1 - t) * 46;
  ctx.quadraticCurveTo((tip.tipX + fx) / 2, Math.max(tip.tipY, fy) + sag, fx - len * 0.42, fy - 6);
  ctx.stroke();
  drawFish(ctx, f.species, fx, fy, len, -1, g.time * (f.phase === 'run' ? 13 : 6));
  // direction + temper cue above the fish
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 16px Georgia, serif';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,14,24,0.85)';
  const cue = f.phase === 'run' ? '≫ RUNNING ≫' : '… resting …';
  ctx.strokeText(cue, fx, fy - len * 0.34 - 22);
  ctx.fillStyle = f.phase === 'run' ? '#ff9a7a' : '#bfe8c9';
  ctx.fillText(cue, fx, fy - len * 0.34 - 22);
}

function drawCastMeter() {
  const x = 300, y = H - 118, w = 400, h = 26;
  ctx.fillStyle = 'rgba(10,18,30,0.88)';
  roundRect(ctx, x - 14, y - 40, w + 28, h + 62, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,202,122,0.55)'; ctx.lineWidth = 1.6;
  roundRect(ctx, x - 14, y - 40, w + 28, h + 62, 12); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 18px Georgia, serif';
  const zone = g.power < 34 ? 'shallows' : g.power < 72 ? 'mid-water' : 'the deep!';
  ctx.fillText(`CAST POWER — ${zone}`, x + w / 2, y - 20);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5ec98a'); grad.addColorStop(0.6, '#ffd97a'); grad.addColorStop(1, '#ff7a5c');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, Math.max(8, w * g.power / 100), h, 8); ctx.fill();
  // where it will land, ringed on the water
  const lx = Math.min(938, 292 + (13 + g.power * 0.36) * 13.2);
  ctx.strokeStyle = 'rgba(255,217,122,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(lx, WATER_Y + 12, 30 + Math.sin(g.time * 6) * 4, 8, 0, 0, Math.PI * 2); ctx.stroke();
}

function render() {
  const pal = palette(g.clock);
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, pal, g.time);
  drawHills(ctx, pal);
  drawWater(ctx, pal, g.time, g.spot);
  // ambient shadows under the surface
  for (const sh of g.shadows) {
    drawFishShadow(ctx, sh.species, sh.x, sh.y, 74, sh.dir, sh.phase);
  }
  drawReedsAndLanterns(ctx, pal, g.time);
  const feetY = drawDock(ctx, g.time);
  const bend = g.state === 'fighting' ? 0.35 + (g.fight.tension / 100) * 0.65
    : g.state === 'charging' ? 0.25 + g.power / 220 : 0.08;
  const lean = g.state === 'fighting' && g.holding ? 1 : 0;
  const tip = drawAngler(ctx, feetY, bend, g.time, lean);
  if (g.state === 'idle' || g.state === 'charging') {
    // resting line to a bobber by the dock
    ctx.strokeStyle = 'rgba(240,246,252,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo(tip.tipX + 40, tip.tipY + 90, 322, WATER_Y + 6);
    ctx.stroke();
    if (g.state === 'idle') drawBobber(322, WATER_Y + 6 + Math.sin(g.time * 2.4) * 2);
  }
  drawLineAndBobber(tip);
  if (g.state === 'fighting') drawFightFish(tip);
  if (g.state === 'caught' && g.lastCatch) {
    drawFish(ctx, g.lastCatch.species, 318, WATER_Y - 44 + Math.sin(g.time * 7) * 5,
      120, 1, g.time * 9);
  }
  // ripples, spray, floating coin text
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(220,242,250,${0.5 * (1 - r.age / 1.6)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r + r.age * 46, (r.r + r.age * 46) * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of g.particles) {
    ctx.fillStyle = `${p.color}${0.85 * (1 - p.age / p.life)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  for (const f of g.floaters) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 26px Georgia, serif';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,14,24,0.85)';
    const y = f.y - f.age * 44;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.globalAlpha = 1 - f.age / 1.8;
    ctx.fillText(f.text, f.x, y);
    ctx.globalAlpha = 1;
  }
  // fireflies after dusk
  if (pal.lantern > 0.55) {
    for (let i = 0; i < 16; i++) {
      const x = 120 + ((i * 211 + Math.sin(g.time * 0.6 + i * 2.4) * 60 + 900) % 820);
      const y = 300 + ((i * 97) % 150) + Math.sin(g.time * 1.3 + i) * 14;
      ctx.fillStyle = `rgba(255,230,150,${0.35 + 0.4 * Math.abs(Math.sin(g.time * 2 + i * 1.7))})`;
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawLedger(ctx, g);
  drawTopBar(ctx, g, pal);
  if (g.state === 'fighting') drawTensionMeter(ctx, g);
  if (g.state === 'charging') drawCastMeter();
  if (g.state === 'caught') drawCatchCard(ctx, g, g.time);
  if (g.state === 'dayEnd') {
    drawBanner(ctx, `🌙 Day ${g.day} is done`,
      `${g.caughtToday} fish · ${g.dayWorth} coins of market worth · ${g.coins} coins in pocket`);
    drawHintBar(ctx, 'Click or press SPACE for tomorrow’s dawn');
  } else if (g.message && g.messageT > 0 && g.state !== 'caught') {
    const scale = g.messageT > 2.15 ? 1 + (g.messageT - 2.15) * 0.8 : 1;
    drawBanner(ctx, g.message.text, g.message.sub, g.message.color, scale);
  }
  const hints = {
    idle: 'Hold SPACE / mouse to charge the cast · 1/2/3 spot · B bait · buy gear at right →',
    charging: 'Release to cast — deeper water, prouder fish',
    flying: '…',
    waiting: 'Watch the bobber. Nibbles lie. Wait for the shout!',
    bite: 'NOW! Press SPACE / click to hook!',
    fighting: g.holding ? 'Reeling… watch the tension!' : 'Hold to reel when it rests — let go when it runs',
    caught: '',
    message: '',
  };
  if (hints[g.state]) drawHintBar(ctx, hints[g.state]);
}

// ---------- input ----------
function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
function handleButton(id) {
  wakeAudio();
  if (id.startsWith('spot:')) {
    if (g.state === 'idle') { g.spot = id.slice(5); sfx.nibble(); }
    return;
  }
  if (id === 'bait') {
    g.baitIndex = (g.baitIndex + 1) % BAITS.length;
    sfx.nibble();
    banner(`Bait: ${BAITS[g.baitIndex].name}`, BAITS[g.baitIndex].note, '#bfe3ea');
    return;
  }
  if (id.startsWith('buy:')) {
    const item = GEAR.find((i) => i.id === id.slice(4));
    const cost = gearCost(item, g.gear[item.id]);
    if (g.coins >= cost) {
      g.coins -= cost;
      g.gear[item.id]++;
      sfx.buy();
      banner(`${item.name} Lv${g.gear[item.id]}!`, item.note, '#ffd97a');
    } else sfx.denied();
  }
}
canvas.addEventListener('pointerdown', (e) => {
  const p = toLogical(e);
  const hit = buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { handleButton(hit.id); return; }
  if (p.x > SCENE_W) return;
  g.holding = true;
  pressAction();
});
window.addEventListener('pointerup', () => {
  if (g.holding) releaseAction();
  g.holding = false;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); g.holding = true; pressAction(); }
  else if (e.key >= '1' && e.key <= '3' && g.state === 'idle') g.spot = SPOTS[Number(e.key) - 1].id;
  else if (e.key.toLowerCase() === 'b') handleButton('bait');
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') { releaseAction(); g.holding = false; }
});

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
say('Lantern Tide. Hold space to charge a cast, release to throw.');
