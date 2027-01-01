import { W, H, rgba } from './core-gen.js';
/* ---------- pattern families ---------- */

function topographic(ctx, pal, spec, R) {
  const col = pal.colors;
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  const gx = R.range(0.2, 0.8) * W;
  const gy = R.range(0.12, 0.5) * H;
  const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, H * 0.75);
  glow.addColorStop(0, col[1]);
  glow.addColorStop(1, rgba(col[1], 0));
  ctx.save();
  ctx.globalAlpha = pal.light ? 0.22 : 0.4;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  const N = 26 + spec.density * 7;
  const a1 = R.range(40, 110), f1 = R.range(0.004, 0.011), p1 = R.range(0, 6.28);
  const a2 = R.range(18, 70), f2 = R.range(0.008, 0.02), p2 = R.range(0, 6.28);
  const a3 = R.range(60, 170), f3 = R.range(0.0016, 0.005), p3 = R.range(0, 6.28);
  const skew = R.range(-0.18, 0.18);
  const thickEvery = R.int(3, 6);

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (let i = -2; i < N + 2; i++) {
    const t = i / (N - 1);
    const baseY = t * (H + 500) - 250;
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 10) {
      const y = baseY + skew * (x - W / 2)
        + a1 * Math.sin(x * f1 + p1 + baseY * 0.0016)
        + a2 * Math.sin(x * f2 + p2 + baseY * 0.0031)
        + a3 * Math.sin(baseY * f3 + p3 + x * 0.0012);
      if (x === -40) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const c = col[(((i % thickEvery) + thickEvery) % thickEvery === 0 ? col.length - 1 : Math.floor(t * 3 + i * 0.05 + 10) % col.length)];
    ctx.strokeStyle = c;
    ctx.globalAlpha = 0.32 + 0.5 * R.rnd();
    ctx.lineWidth = (i % thickEvery === 0) ? 1.5 : R.range(0.8, 3.4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // closed summit contours near a seeded high point
  const sx = gx, sy = gy;
  for (let k = 1; k <= 5; k++) {
    ctx.beginPath();
    const rad = k * R.range(34, 52);
    ctx.ellipse(sx, sy, rad * R.range(1.1, 1.5), rad, R.range(-0.5, 0.5), 0, Math.PI * 2);
    ctx.strokeStyle = col[col.length - 1];
    ctx.globalAlpha = 0.55 - k * 0.06;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function ribbonV(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, 'rgba(255,255,255,0.16)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.02)');
  g.addColorStop(0.65, 'rgba(0,0,0,0.05)');
  g.addColorStop(1, 'rgba(0,0,0,0.24)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function ribbonH(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(255,255,255,0.18)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.02)');
  g.addColorStop(0.65, 'rgba(0,0,0,0.06)');
  g.addColorStop(1, 'rgba(0,0,0,0.26)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function woven(ctx, pal, spec, R) {
  const col = pal.colors;
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  const n = 4 + spec.density; // columns
  const bandW = W / n;
  const rows = Math.ceil(H / bandW) + 1;
  const bandH = H / rows;
  const gap = Math.max(8, bandW * 0.1);

  const vColors = [];
  const hColors = [];
  for (let i = 0; i < n; i++) vColors.push(col[(i + Math.floor(R.range(0, col.length))) % col.length]);
  for (let j = 0; j < rows; j++) hColors.push(col[(j * 2 + 1 + Math.floor(R.range(0, col.length))) % col.length]);

  // vertical ribbons
  for (let i = 0; i < n; i++) {
    ribbonV(ctx, i * bandW + gap / 2, 0, bandW - gap, H, vColors[i]);
  }
  // horizontal ribbons
  for (let j = 0; j < rows; j++) {
    ribbonH(ctx, 0, j * bandH + gap / 2, W, bandH - gap, hColors[j]);
  }
  // re-draw the vertical ribbon on every other crossing to get over / under
  const parity = R.int(0, 1);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < n; i++) {
      if ((i + j) % 2 === parity) {
        ribbonV(ctx, i * bandW + gap / 2, j * bandH + gap / 2, bandW - gap, bandH - gap, vColors[i]);
      }
    }
  }
  // thin shadow line under the over segments
  ctx.save();
  ctx.globalAlpha = pal.light ? 0.18 : 0.4;
  ctx.fillStyle = pal.bg;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < n; i++) {
      if ((i + j) % 2 === parity) {
        ctx.fillRect(i * bandW + gap / 2, (j + 1) * bandH - gap / 2 - 2, bandW - gap, 5);
      }
    }
  }
  ctx.restore();
}

function mesh(ctx, pal, spec, R) {
  const col = pal.colors;
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  const blobs = 10 + spec.density * 4;
  const offset = R.int(0, col.length - 1);
  ctx.save();
  ctx.globalCompositeOperation = pal.light ? 'source-over' : 'screen';
  for (let i = 0; i < blobs; i++) {
    const x = R.range(-0.15, 1.15) * W;
    const y = R.range(-0.08, 1.08) * H;
    const r = R.range(0.38, 0.9) * W;
    const c = col[(i + offset) % col.length];
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(c, pal.light ? 0.62 : 0.55));
    g.addColorStop(0.5, rgba(c, pal.light ? 0.3 : 0.26));
    g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g;
    ctx.globalAlpha = R.range(0.7, 1);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();

  // one soft deep band for depth
  const band = ctx.createLinearGradient(0, 0, 0, H);
  const deep = col[0];
  band.addColorStop(0, rgba(deep, 0.35));
  band.addColorStop(0.5, rgba(deep, 0));
  band.addColorStop(1, rgba(deep, 0.4));
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, W, H);
}

function halftone(ctx, pal, spec, R) {
  const col = pal.colors;
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  // soft backplate so the dots sit on a gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, rgba(col[0], pal.light ? 0.35 : 0.55));
  bg.addColorStop(1, rgba(col[col.length - 1], pal.light ? 0.2 : 0.25));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const s = 54 - spec.density * 5;
  const ang = R.range(-0.5, 0.5);
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const k1 = R.range(0.005, 0.011), k2 = R.range(0.004, 0.009), k3 = R.range(0.003, 0.008);
  const ph1 = R.range(0, 6.28), ph2 = R.range(0, 6.28);
  const field = (x, y) => {
    const v = 0.5 + 0.5 * (0.62 * Math.sin(x * k1 + y * k2 * 0.9 + ph1) + 0.38 * Math.sin(y * k3 - x * k2 * 0.7 + ph2));
    return Math.min(1, Math.max(0, v));
  };
  const half = Math.ceil(Math.hypot(W, H) / s / 2) + 1;
  for (let i = -half; i <= half; i++) {
    for (let j = -half; j <= half; j++) {
      const dx = i * s, dy = j * s;
      const x = W / 2 + dx * ca - dy * sa;
      const y = H / 2 + dx * sa + dy * ca;
      if (x < -s || x > W + s || y < -s || y > H + s) continue;
      const t = field(x, y);
      if (t < 0.06) continue;
      const rad = (0.14 + 0.86 * t) * s * 0.5;
      ctx.fillStyle = col[Math.min(col.length - 1, Math.floor(t * col.length * 0.999))];
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}


export { topographic, woven, mesh, halftone };
