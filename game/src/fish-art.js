// Drawing a fish so it reads as its species at a glance: body plan,
// stripes, patches, whiskers, armor, a crown for the King. Pure canvas,
// no images. (x, y) is the fish's centre, len its nose-to-tail length,
// dir +1 faces right, -1 faces left, swim is a phase for the tail beat.

export function drawFish(ctx, s, x, y, len, dir, swim, alpha = 1) {
  const deep = s.shape === 'deep' ? 0.46 : s.shape === 'round' ? 0.62
    : s.shape === 'eel' ? 0.16 : s.shape === 'long' ? 0.24 : 0.3;
  const h = len * deep;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const wag = Math.sin(swim) * len * 0.06;

  if (s.glow) {
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    halo.addColorStop(0, 'rgba(255,217,122,0.35)');
    halo.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.85, 0, Math.PI * 2); ctx.fill();
  }

  // tail fin, beating against the swim phase
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, 0);
  ctx.quadraticCurveTo(-len * 0.52, -h * 0.72 + wag, -len * 0.58, -h * 0.95 + wag);
  ctx.quadraticCurveTo(-len * 0.5, wag * 0.4, -len * 0.58, h * 0.95 + wag);
  ctx.quadraticCurveTo(-len * 0.52, h * 0.72 + wag, -len * 0.34, 0);
  ctx.fill();

  // body: a tapered lens, nose at +len/2
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, s.body);
  grad.addColorStop(0.62, s.body);
  grad.addColorStop(1, s.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -h * 0.58, -len * 0.08, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.36, -h * 0.34, -len * 0.4, 0);
  ctx.quadraticCurveTo(-len * 0.36, h * 0.34, -len * 0.08, h * 0.5);
  ctx.quadraticCurveTo(len * 0.28, h * 0.58, len * 0.5, 0);
  ctx.fill();

  ctx.save();
  ctx.clip(); // markings stay inside the body
  if (s.patches) {
    ctx.fillStyle = s.stripe;
    for (const [px, py, r] of [[0.18, -0.16, 0.17], [-0.12, 0.14, 0.2], [0.34, 0.2, 0.11], [-0.3, -0.1, 0.12]]) {
      ctx.beginPath();
      ctx.ellipse(len * px, h * py, len * r, h * r * 0.9, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.shape !== 'eel') {
    ctx.strokeStyle = s.stripe;
    ctx.lineWidth = Math.max(2, len * 0.045);
    ctx.globalAlpha = alpha * 0.75;
    for (let i = 0; i < 4; i++) {
      const bx = len * (0.22 - i * 0.17);
      ctx.beginPath();
      ctx.moveTo(bx, -h * 0.55);
      ctx.quadraticCurveTo(bx - len * 0.05, 0, bx, h * 0.55);
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
  }
  if (s.spotsArt) {
    ctx.fillStyle = '#ffd97a';
    for (let i = 0; i < 9; i++) {
      const px = len * (0.32 - (i % 5) * 0.15);
      const py = h * ((i * 37) % 60 - 30) / 100;
      ctx.beginPath(); ctx.arc(px, py, Math.max(1.6, len * 0.022), 0, Math.PI * 2); ctx.fill();
    }
  }
  if (s.armor) {
    ctx.fillStyle = s.stripe;
    for (let i = 0; i < 5; i++) {
      const px = len * (0.3 - i * 0.16);
      ctx.beginPath();
      ctx.moveTo(px, -h * 0.34); ctx.lineTo(px - len * 0.05, -h * 0.62); ctx.lineTo(px - len * 0.1, -h * 0.3);
      ctx.closePath(); ctx.fill();
    }
  }
  if (s.shape === 'eel' || s.glow) { // the lit stripe down the flank
    ctx.strokeStyle = s.stripe;
    ctx.lineWidth = Math.max(2, len * 0.035);
    ctx.beginPath();
    ctx.moveTo(len * 0.44, h * 0.08);
    ctx.quadraticCurveTo(0, h * 0.2, -len * 0.38, h * 0.05);
    ctx.stroke();
  }
  ctx.restore();

  // dorsal + pectoral fins
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -h * 0.44);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.95, -len * 0.26, -h * 0.4);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.52, len * 0.16, -h * 0.44);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.2, h * 0.22);
  ctx.quadraticCurveTo(len * 0.05, h * 0.72 + wag * 0.5, -len * 0.06, h * 0.3);
  ctx.quadraticCurveTo(len * 0.08, h * 0.34, len * 0.2, h * 0.22);
  ctx.fill();

  // gill curve, eye, mouth
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1.5, len * 0.02);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#10202e';
  ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, Math.max(2.2, len * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.17, Math.max(1, len * 0.016), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.55)';
  ctx.beginPath();
  ctx.moveTo(len * 0.5, h * 0.05);
  ctx.quadraticCurveTo(len * 0.44, h * 0.13, len * 0.38, h * 0.1);
  ctx.stroke();
  if (s.teeth) {
    ctx.fillStyle = '#f6f2e4';
    for (let i = 0; i < 4; i++) {
      const tx = len * (0.47 - i * 0.035);
      ctx.beginPath();
      ctx.moveTo(tx, h * 0.06); ctx.lineTo(tx - len * 0.012, h * 0.16); ctx.lineTo(tx - len * 0.024, h * 0.06);
      ctx.closePath(); ctx.fill();
    }
  }
  if (s.whiskers) {
    ctx.strokeStyle = s.belly;
    ctx.lineWidth = Math.max(1.5, len * 0.018);
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, h * 0.1 * sgn);
      ctx.quadraticCurveTo(len * 0.62, h * 0.3 * sgn, len * 0.72, h * 0.16 * sgn + wag * 0.3);
      ctx.stroke();
    }
  }
  if (s.crown) {
    ctx.fillStyle = '#ffd97a';
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 1.5;
    const cx = len * 0.3, cy = -h * 0.52, cw = len * 0.2, ch = len * 0.13;
    ctx.beginPath();
    ctx.moveTo(cx - cw / 2, cy);
    ctx.lineTo(cx - cw / 2, cy - ch * 0.7); ctx.lineTo(cx - cw / 6, cy - ch * 0.25);
    ctx.lineTo(cx, cy - ch); ctx.lineTo(cx + cw / 6, cy - ch * 0.25);
    ctx.lineTo(cx + cw / 2, cy - ch * 0.7); ctx.lineTo(cx + cw / 2, cy);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// A shadow under the surface: the same silhouette, dark and soft.
export function drawFishShadow(ctx, s, x, y, len, dir, swim) {
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.filter = 'brightness(0.25) saturate(0.4)';
  drawFish(ctx, s, x, y, len, dir, swim, 1);
  ctx.restore();
}
