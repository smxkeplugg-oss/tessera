import { W, H, rgba } from './core-gen.js';
function ripple(ctx, pal, spec, R) {
  const col = pal.colors;
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  const cx = W * R.range(-0.15, 1.15);
  const cy = H * R.range(0.1, 0.9);
  const rings = 14 + spec.density * 6;
  const maxR = Math.hypot(W, H) * 1.15;
  const step = maxR / rings;
  const m1 = R.range(0.03, 0.08), m2 = R.range(0.02, 0.055);
  const a1 = R.int(2, 4), a2 = R.int(4, 7);
  const p1 = R.range(0, 6.28), p2 = R.range(0, 6.28);

  const tracePath = (r) => {
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const th = (i / 140) * Math.PI * 2;
      const rr = r * (1 + m1 * Math.sin(a1 * th + p1) + m2 * Math.sin(a2 * th + p2));
      const x = cx + Math.cos(th) * rr;
      const y = cy + Math.sin(th) * rr * 1.06;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  // wide translucent bands first
  for (let i = 0; i < rings; i++) {
    if (i % 3 !== 0) continue;
    tracePath(i * step + step * 0.5);
    ctx.strokeStyle = col[(i + 1) % col.length];
    ctx.globalAlpha = pal.light ? 0.16 : 0.14;
    ctx.lineWidth = step * 0.42;
    ctx.stroke();
  }
  // thin lines on top
  for (let i = 0; i < rings; i++) {
    tracePath(i * step + step * 0.5);
    ctx.strokeStyle = col[(i * 2 + 1) % col.length];
    ctx.globalAlpha = 0.5 + 0.35 * (0.5 + 0.5 * Math.sin(i * 0.9 + p1));
    ctx.lineWidth = i % 4 === 0 ? 5 : 1.8;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.9);
  g.addColorStop(0, rgba(col[col.length - 1], 0.35));
  g.addColorStop(0.25, rgba(col[col.length - 1], 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.fillStyle = col[col.length - 1];
  ctx.fill();
}

function glyphs(ctx, pal, spec, R) {
  const col = pal.colors;
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  const letters = (spec.word.match(/[a-z0-9]/gi) || ['t']);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // two giant ghost letters behind the tiles
  ctx.save();
  ctx.fillStyle = col[col.length - 1];
  ctx.globalAlpha = pal.light ? 0.1 : 0.08;
  ctx.font = `900 ${Math.round(W * 0.98)}px "Helvetica Neue", Arial, sans-serif`;
  ctx.fillText(letters[Math.floor(R.range(0, letters.length))].toUpperCase(), W * 0.52, H * 0.3);
  ctx.fillText(letters[Math.floor(R.range(0, letters.length))].toUpperCase(), W * 0.46, H * 0.74);
  ctx.restore();

  const cols = spec.density > 3 ? 5 : 4;
  const rows = Math.round(cols * (H / W) * 1.04);
  const cw = W / cols, ch = H / rows;
  const base = Math.min(cw, ch) * 0.8;
  const ph = R.range(0, 6.28);

  for (let r = -1; r <= rows; r++) {
    for (let c = -1; c <= cols; c++) {
      const t = 0.5 + 0.5 * Math.sin(c * 0.95 + r * 0.72 + ph + Math.sin(r * 0.5 + ph) * 1.3);
      const letter = letters[Math.floor(R.range(0, letters.length))].toUpperCase();
      const size = base * (0.55 + 0.55 * t);
      const x = (c + 0.5) * cw + (t - 0.5) * cw * 0.16;
      const y = (r + 0.5) * ch + R.range(-ch * 0.05, ch * 0.05);
      const rot = (t - 0.5) * 0.5 + R.range(-0.12, 0.12);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.font = `900 ${Math.round(size)}px "Helvetica Neue", Arial, sans-serif`;
      ctx.fillStyle = col[Math.min(col.length - 1, Math.floor(t * col.length * 0.999))];
      ctx.globalAlpha = 0.92;
      ctx.fillText(letter, 0, 0);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

function rings(ctx, pal, spec, R) {
  const col = pal.colors;
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  const cx = W * R.range(0.3, 0.7);
  const cy = H * R.range(0.3, 0.7);
  const count = 18 + spec.density * 5;
  const rMax = Math.max(W, H) * 0.82;
  const ph = [R.range(0, 6.28), R.range(0, 6.28), R.range(0, 6.28)];
  const amp = [R.range(0.04, 0.1), R.range(0.03, 0.07), R.range(0.02, 0.05)];
  const drift = [R.range(-1, 1) * W * 0.07, R.range(-1, 1) * H * 0.06];
  const offset = R.int(0, col.length - 1);

  for (let k = count; k >= 1; k--) {
    const t = k / count;
    const rad = rMax * Math.pow(t, 0.92) * R.range(0.95, 1.0) + 26;
    const ox = cx + drift[0] * t * Math.cos(k * 0.25);
    const oy = cy + drift[1] * t * Math.sin(k * 0.31);
    ctx.beginPath();
    const steps = 150;
    for (let i = 0; i <= steps; i++) {
      const th = (i / steps) * Math.PI * 2;
      const rr = rad * (1 + amp[0] * Math.sin(2 * th + ph[0] + k * 0.12)
        + amp[1] * Math.sin(3 * th + ph[1] - k * 0.09)
        + amp[2] * Math.sin(5 * th + ph[2] + k * 0.17));
      const x = ox + Math.cos(th) * rr;
      const y = oy + Math.sin(th) * rr * 1.12;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = col[(k + offset) % col.length];
    ctx.globalAlpha = 0.96;
    ctx.fill();
    ctx.strokeStyle = pal.bg;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function lattice(ctx, pal, spec, R) {
  const col = pal.colors;
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  const s = 96 - spec.density * 8;
  const rowH = s * 0.866;
  const k1 = R.range(0.005, 0.011), k2 = R.range(0.004, 0.009);
  const ph1 = R.range(0, 6.28), ph2 = R.range(0, 6.28);
  const field = (x, y) => 0.5 + 0.5 * Math.sin(x * k1 + Math.sin(y * k2 + ph1) * 1.7 + ph2);

  const rows = Math.ceil(H / rowH) + 2;
  const cols = Math.ceil(W / s) + 2;
  const pts = [];
  for (let r = -1; r < rows; r++) {
    const y = r * rowH;
    const off = (r % 2 === 0) ? 0 : s / 2;
    const row = [];
    for (let c = -1; c < cols; c++) {
      const x = c * s + off;
      const t = field(x, y);
      row.push({ x, y, t });
    }
    pts.push(row);
  }

  // connective lines
  ctx.lineCap = 'round';
  for (let r = 0; r < pts.length; r++) {
    const row = pts[r];
    for (let c = 0; c < row.length; c++) {
      const a = row[c];
      const right = row[c + 1];
      const down = pts[r + 1] ? pts[r + 1][c] : null;
      const down2 = pts[r + 1] && r % 2 === 0 ? pts[r + 1][c - 1] : null;
      ctx.lineWidth = 1.6 + 2.4 * a.t;
      ctx.strokeStyle = col[Math.min(col.length - 2, Math.floor(a.t * (col.length - 1)))];
      ctx.globalAlpha = 0.1 + 0.22 * a.t;
      for (const b of [right, down, down2]) {
        if (!b) continue;
        if (a.t < 0.5 || b.t < 0.5) continue;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }

  // halo rings on the strongest nodes
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  for (const row of pts) {
    for (const p of row) {
      if (p.t > 0.86) {
        ctx.strokeStyle = col[col.length - 1];
        ctx.beginPath();
        ctx.arc(p.x, p.y, s * 0.42, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // dots
  for (const row of pts) {
    for (const p of row) {
      const rad = 2.2 + Math.pow(p.t, 2.2) * s * 0.2;
      ctx.fillStyle = col[Math.min(col.length - 1, Math.floor(p.t * col.length * 0.999))];
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}


export { ripple, glyphs, rings, lattice };
