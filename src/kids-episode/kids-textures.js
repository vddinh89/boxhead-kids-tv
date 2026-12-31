import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function shiftRgb(hex, dr, dg = dr, db = dr) {
  const c = new THREE.Color(hex);
  return `rgb(${clampByte(c.r * 255 + dr)},${clampByte(c.g * 255 + dg)},${clampByte(c.b * 255 + db)})`;
}

function makeSmoothTex(w, h, drawFn, isColor = true) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawWoodPlanks(ctx, w, h, baseHex, seed, mode = 'color', rows = 8) {
  const rng = mulberry32(seed);
  const rowH = h / rows;

  // Fill base
  if (mode === 'color') {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
  } else if (mode === 'bump') {
    ctx.fillStyle = 'rgb(165,165,165)';
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = 'rgb(138,138,138)';
    ctx.fillRect(0, 0, w, h);
  }

  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    const cols = 2;
    const offset = (r % 2 === 0 ? 0 : 0.37) * w + (rng() - 0.5) * 0.08 * w;
    for (let c = -1; c <= cols; c++) {
      const segW = w / cols;
      const x0 = c * segW + offset;
      const tone = (rng() - 0.5) * 26;
      const warmShift = (rng() - 0.5) * 8;
      if (mode === 'color') {
        ctx.fillStyle = shiftRgb(baseHex, tone + warmShift, tone, tone - warmShift * 0.5);
        ctx.fillRect(x0, y0, segW, rowH);
      } else if (mode === 'bump') {
        const bv = clampByte(165 + (rng() - 0.5) * 18);
        ctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        ctx.fillRect(x0, y0, segW, rowH);
      } else {
        const rv = clampByte(128 + (rng() - 0.5) * 28);
        ctx.fillStyle = `rgb(${rv},${rv},${rv})`;
        ctx.fillRect(x0, y0, segW, rowH);
      }

      // Fine longitudinal wood grain fibers
      const grainLines = Math.max(8, Math.floor(rowH * 0.42));
      const freq = 0.014 + rng() * 0.018;
      const phase = rng() * 6.28;
      const knotX = x0 + segW * (0.2 + rng() * 0.6);
      const knotY = y0 + rowH * (0.28 + rng() * 0.44);
      const hasKnot = rng() > 0.62;

      for (let i = 0; i < grainLines; i++) {
        const gyBase = y0 + (i / grainLines) * rowH + rng() * 2;
        const alpha = mode === 'color' ? (0.045 + rng() * 0.065) : (0.08 + rng() * 0.08);
        const dark = rng() > 0.32;
        if (mode === 'color') {
          ctx.strokeStyle = dark ? `rgba(82,48,20,${alpha})` : `rgba(255,234,200,${alpha * 0.7})`;
        } else if (mode === 'bump') {
          ctx.strokeStyle = dark ? `rgba(80,80,80,${alpha})` : `rgba(230,230,230,${alpha})`;
        } else {
          ctx.strokeStyle = dark ? `rgba(170,170,170,${alpha})` : `rgba(90,90,90,${alpha})`;
        }
        ctx.lineWidth = 0.8 + rng() * 1.6;
        ctx.beginPath();
        for (let px = 0; px <= segW; px += 12) {
          const x = x0 + px;
          let wave = Math.sin(px * freq + phase + i * 0.35) * 3.0;
          if (hasKnot) {
            const dx = x - knotX;
            const dy = gyBase - knotY;
            const dist = Math.sqrt(dx * dx * 0.35 + dy * dy);
            if (dist < 26) {
              wave += (dy >= 0 ? 1 : -1) * Math.exp(-dist * 0.09) * 5.2;
            }
          }
          if (px === 0) ctx.moveTo(x, gyBase + wave);
          else ctx.lineTo(x, gyBase + wave);
        }
        ctx.stroke();
      }

      if (hasKnot && mode === 'color') {
        const kg = ctx.createRadialGradient(knotX, knotY, 1, knotX, knotY, 11);
        kg.addColorStop(0, 'rgba(72,42,18,0.45)');
        kg.addColorStop(0.55, 'rgba(110,68,30,0.20)');
        kg.addColorStop(1, 'rgba(110,68,30,0)');
        ctx.fillStyle = kg;
        ctx.beginPath();
        ctx.ellipse(knotX, knotY, 12, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Vertical butt joint seam
      if (mode === 'color') {
        ctx.fillStyle = 'rgba(58,34,15,0.48)';
        ctx.fillRect(x0 - 1, y0, 2, rowH);
      } else if (mode === 'bump') {
        ctx.fillStyle = 'rgb(42,42,42)';
        ctx.fillRect(x0 - 1, y0, 2.5, rowH);
      } else {
        ctx.fillStyle = 'rgb(228,228,228)';
        ctx.fillRect(x0 - 1, y0, 2.5, rowH);
      }
    }

    // Horizontal plank bevel seam
    if (mode === 'color') {
      ctx.fillStyle = 'rgba(52,30,12,0.46)';
      ctx.fillRect(0, y0, w, 2.2);
      ctx.fillStyle = 'rgba(255,244,222,0.18)';
      ctx.fillRect(0, y0 + 2.2, w, 1.4);
    } else if (mode === 'bump') {
      ctx.fillStyle = 'rgb(34,34,34)';
      ctx.fillRect(0, y0, w, 3);
    } else {
      ctx.fillStyle = 'rgb(235,235,235)';
      ctx.fillRect(0, y0, w, 3);
    }
  }
}

export function createKidsTextures(roomKey = 'bedroom_play', wallSignText = 'PHÒNG GỌN GÀNG') {
  const palettes = {
    bedroom_play: {
      wall: '#FBF1DC',
      accent: '#78BEE8',
      rugA: '#F18BA5',
      rugB: '#F8D47C',
      trim: '#5CA4D6',
      floorHex: '#CF9B62',
      oakHex: '#C99660',
    },
    living_tv: {
      wall: '#F9F2E2',
      accent: '#85C99E',
      rugA: '#6FAFE3',
      rugB: '#F7D774',
      trim: '#4DA66F',
      floorHex: '#C89259',
      oakHex: '#BD8651',
    },
    study_desk: {
      wall: '#F7F2E7',
      accent: '#8EB897',
      rugA: '#D5C3A1',
      rugB: '#7EA8BE',
      trim: '#8D6346',
      floorHex: '#C7965E',
      oakHex: '#D2A874',
    },
    kitchen_garden: {
      wall: '#FAF7F0',
      accent: '#74B88A',
      rugA: '#E8A564',
      rugB: '#8AC98D',
      trim: '#D96B38',
      floorHex: '#D9CCB8',
      oakHex: '#C89D6A',
    },
  };
  const pal = palettes[roomKey] || palettes.bedroom_play;

  // 1. Natural Oak Hardwood Floor (diffuse + bump + roughness)
  const woodFloor = makeSmoothTex(512, 512, (ctx, w, h) => {
    drawWoodPlanks(ctx, w, h, pal.floorHex, 101 + roomKey.length * 13, 'color', 8);
  }, true);
  woodFloor.wrapS = THREE.RepeatWrapping;
  woodFloor.wrapT = THREE.RepeatWrapping;
  woodFloor.repeat.set(4, 3.2);

  const woodFloorBump = makeSmoothTex(512, 512, (ctx, w, h) => {
    drawWoodPlanks(ctx, w, h, pal.floorHex, 101 + roomKey.length * 13, 'bump', 8);
  }, false);
  woodFloorBump.wrapS = THREE.RepeatWrapping;
  woodFloorBump.wrapT = THREE.RepeatWrapping;
  woodFloorBump.repeat.set(4, 3.2);

  const woodFloorRough = makeSmoothTex(512, 512, (ctx, w, h) => {
    drawWoodPlanks(ctx, w, h, pal.floorHex, 101 + roomKey.length * 13, 'rough', 8);
  }, false);
  woodFloorRough.wrapS = THREE.RepeatWrapping;
  woodFloorRough.wrapT = THREE.RepeatWrapping;
  woodFloorRough.repeat.set(4, 3.2);

  // 2. Smooth Light-Oak Furniture Wood (diffuse + bump)
  const woodOak = makeSmoothTex(256, 256, (ctx, w, h) => {
    drawWoodPlanks(ctx, w, h, pal.oakHex, 209, 'color', 4);
  }, true);
  woodOak.wrapS = THREE.RepeatWrapping;
  woodOak.wrapT = THREE.RepeatWrapping;

  const woodOakBump = makeSmoothTex(256, 256, (ctx, w, h) => {
    drawWoodPlanks(ctx, w, h, pal.oakHex, 209, 'bump', 4);
  }, false);
  woodOakBump.wrapS = THREE.RepeatWrapping;
  woodOakBump.wrapT = THREE.RepeatWrapping;

  // Backward-compatible chest wood (smooth walnut/oak grain, no chunky pixel lock)
  const woodChest = makeSmoothTex(256, 256, (ctx, w, h) => {
    drawWoodPlanks(ctx, w, h, roomKey === 'study_desk' ? '#B98854' : '#A96D3B', 313, 'color', 5);
  }, true);

  // 3. Textured Plaster / Linen Wall + bump
  const plasterWall = makeSmoothTex(256, 256, (ctx, w, h) => {
    const rng = mulberry32(42);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, shiftRgb(pal.wall, 5));
    g.addColorStop(1, shiftRgb(pal.wall, -9));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 0.8 + rng() * 2.8;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(130,115,92,0.055)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, true);
  plasterWall.wrapS = THREE.RepeatWrapping;
  plasterWall.wrapT = THREE.RepeatWrapping;
  plasterWall.repeat.set(2, 1.5);

  const wallBump = makeSmoothTex(256, 256, (ctx, w, h) => {
    const rng = mulberry32(42);
    ctx.fillStyle = 'rgb(132,132,132)';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 0.8 + rng() * 2.4;
      const v = rng() > 0.5 ? 156 : 108;
      ctx.fillStyle = `rgba(${v},${v},${v},0.18)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, false);
  wallBump.wrapS = THREE.RepeatWrapping;
  wallBump.wrapT = THREE.RepeatWrapping;
  wallBump.repeat.set(2, 1.5);

  // 4. Wainscot / Accent Wall (subtle painted beadboard / paneling)
  const accentWall = makeSmoothTex(256, 256, (ctx, w, h) => {
    const rng = mulberry32(55);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(0, 0, w, h);
    const slats = 16;
    const sw = w / slats;
    for (let i = 0; i < slats; i++) {
      const x = i * sw;
      const shift = (rng() - 0.5) * 10;
      ctx.fillStyle = shiftRgb(pal.accent, shift);
      ctx.fillRect(x, 0, sw, h);
      ctx.fillStyle = 'rgba(30,45,35,0.16)';
      ctx.fillRect(x, 0, 1.8, h);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x + 1.8, 0, 1.4, h);
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(20,30,20,0.05)';
      ctx.fillRect(rng() * w, rng() * h, 1.8, 3.2);
    }
  }, true);
  accentWall.wrapS = THREE.RepeatWrapping;
  accentWall.wrapT = THREE.RepeatWrapping;
  accentWall.repeat.set(3, 1);

  // 5. Realistic Woven Natural Rug (round braided jute for study_desk, smooth woven pastel for others)
  const rugTex = makeSmoothTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(77);
    if (roomKey === 'study_desk') {
      const cx = w / 2, cy = h / 2;
      ctx.fillStyle = '#EFE6D5';
      ctx.fillRect(0, 0, w, h);
      const bands = [
        [254, '#CDB28B'],
        [236, '#E8DEC8'],
        [216, '#87AEC2'],
        [198, '#D7BE96'],
        [180, '#F5EFE2'],
        [152, '#E2CFB0'],
        [128, '#95B59B'],
        [110, '#EDE4D3'],
        [82, '#D8C19B'],
        [52, '#F4EDE0'],
        [26, '#C8AC82'],
      ];
      for (const [r, col] of bands) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(72,56,36,0.16)';
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }
      // Concentric braided fiber dashes
      for (let r = 10; r < 252; r += 5.5) {
        const steps = Math.floor(r * 1.45);
        for (let i = 0; i < steps; i++) {
          const a = (i / steps) * Math.PI * 2 + (r % 11) * 0.1;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          ctx.fillStyle = rng() > 0.5 ? 'rgba(92,70,42,0.13)' : 'rgba(255,250,240,0.22)';
          ctx.beginPath();
          ctx.arc(x, y, 1.3 + rng() * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      ctx.fillStyle = pal.rugA;
      ctx.fillRect(0, 0, w, h);
      roundRect(ctx, 22, 22, w - 44, h - 44, 24);
      ctx.fillStyle = '#FFF9EE';
      ctx.fill();
      roundRect(ctx, 44, 44, w - 88, h - 88, 18);
      ctx.fillStyle = pal.rugB;
      ctx.fill();
      roundRect(ctx, 74, 74, w - 148, h - 148, 14);
      ctx.fillStyle = shiftRgb(pal.rugA, 18);
      ctx.fill();
      // Soft woven cross-hatch texture
      for (let y = 0; y < h; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(60,40,25,0.04)';
        ctx.fillRect(0, y, w, 1.5);
      }
      for (let x = 0; x < w; x += 4) {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(x, 0, 1.5, h);
      }
    }
  }, true);

  const rugBump = makeSmoothTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(88);
    ctx.fillStyle = 'rgb(128,128,128)';
    ctx.fillRect(0, 0, w, h);
    if (roomKey === 'study_desk') {
      const cx = w / 2, cy = h / 2;
      for (let r = 8; r < 252; r += 5.5) {
        ctx.strokeStyle = 'rgb(92,92,92)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgb(176,176,176)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 2.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      for (let y = 0; y < h; y += 3) {
        for (let x = 0; x < w; x += 3) {
          const v = clampByte(120 + (rng() - 0.5) * 60 + ((x + y) % 6 === 0 ? 18 : -14));
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x, y, 3, 3);
        }
      }
    }
  }, false);

  // 6. Tile Floor for kitchen_garden
  const tileFloor = makeSmoothTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(131);
    const n = 4;
    const s = w / n;
    ctx.fillStyle = '#B8AEA0';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const checker = (r + c) % 2 === 0;
        const base = checker ? '#F5EFE3' : '#DCE8DD';
        ctx.fillStyle = shiftRgb(base, (rng() - 0.5) * 10);
        roundRect(ctx, c * s + 4, r * s + 4, s - 8, s - 8, 8);
        ctx.fill();
        for (let i = 0; i < 60; i++) {
          ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(110,100,88,0.06)';
          ctx.beginPath();
          ctx.arc(c * s + 10 + rng() * (s - 20), r * s + 10 + rng() * (s - 20), 2 + rng() * 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }, true);
  tileFloor.wrapS = THREE.RepeatWrapping;
  tileFloor.wrapT = THREE.RepeatWrapping;
  tileFloor.repeat.set(4, 3);

  // 7. Outdoor Sky Vista Backdrop (1024x512 smooth daylight sky + sun glow + distant mountains)
  const skyVista = makeSmoothTex(1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#448BD6');
    g.addColorStop(0.38, '#7DC0F2');
    g.addColorStop(0.72, '#CFEAFB');
    g.addColorStop(0.90, '#FFF1D2');
    g.addColorStop(1.0, '#FDE3B3');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Warm sun glow upper right (shows on screen-left/right through window)
    const sg = ctx.createRadialGradient(w * 0.72, h * 0.28, 10, w * 0.72, h * 0.28, 260);
    sg.addColorStop(0.0, 'rgba(255, 253, 232, 0.98)');
    sg.addColorStop(0.18, 'rgba(255, 244, 198, 0.65)');
    sg.addColorStop(0.50, 'rgba(255, 224, 152, 0.18)');
    sg.addColorStop(1.0, 'rgba(255, 220, 140, 0.0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h);

    // Soft wispy high clouds
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    for (const [cx, cy, rx, ry] of [
      [180, 120, 95, 22], [230, 114, 70, 20], [520, 150, 110, 24],
      [840, 130, 88, 18], [390, 92, 65, 16],
    ]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant atmospheric mountain ridges
    ctx.fillStyle = 'rgba(138, 178, 194, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.72);
    ctx.quadraticCurveTo(w * 0.18, h * 0.52, w * 0.36, h * 0.68);
    ctx.quadraticCurveTo(w * 0.56, h * 0.46, w * 0.78, h * 0.66);
    ctx.quadraticCurveTo(w * 0.90, h * 0.54, w, h * 0.65);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(120, 165, 152, 0.62)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.78);
    ctx.quadraticCurveTo(w * 0.22, h * 0.64, w * 0.44, h * 0.76);
    ctx.quadraticCurveTo(w * 0.68, h * 0.60, w * 0.88, h * 0.74);
    ctx.lineTo(w, h * 0.70);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }, true);

  // 8. Modern Crisp Tablet Game Screen (256x160 rounded colorful UI)
  const screenGame = makeSmoothTex(256, 160, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#4DABF7');
    g.addColorStop(0.6, '#748FFC');
    g.addColorStop(1, '#9775FA');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Smooth hills on game screen
    ctx.fillStyle = '#40C057';
    ctx.beginPath();
    ctx.arc(64, 155, 76, Math.PI, 0);
    ctx.arc(195, 158, 92, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#51CF66';
    ctx.fillRect(0, 128, w, 32);

    // Soft clouds & bouncing stars/coins
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    roundRect(ctx, 26, 22, 54, 18, 9); ctx.fill();
    roundRect(ctx, 174, 30, 56, 16, 8); ctx.fill();

    // Floating platforms
    ctx.fillStyle = '#FF922B';
    roundRect(ctx, 42, 82, 58, 14, 7); ctx.fill();
    roundRect(ctx, 152, 64, 62, 14, 7); ctx.fill();

    // Golden coin glow
    for (const [cx, cy] of [[71, 66], [174, 48], [198, 48]]) {
      ctx.fillStyle = '#FFD43B';
      ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF9DB';
      ctx.beginPath(); ctx.arc(cx - 2, cy - 2, 3, 0, Math.PI * 2); ctx.fill();
    }
    // Red cute character gem
    ctx.fillStyle = '#FF6B6B';
    roundRect(ctx, 112, 92, 26, 26, 8); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(120, 102, 3.2, 0, Math.PI * 2); ctx.arc(130, 102, 3.2, 0, Math.PI * 2); ctx.fill();
  }, true);

  // 9. Open Illustrated Book Pages (512x256)
  const openBookPages = makeSmoothTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#FDF8EC';
    ctx.fillRect(0, 0, w, h);

    // Center gutter shadow
    const gg = ctx.createLinearGradient(w / 2 - 28, 0, w / 2 + 28, 0);
    gg.addColorStop(0, 'rgba(120,95,62,0.0)');
    gg.addColorStop(0.5, 'rgba(95,70,40,0.34)');
    gg.addColorStop(1, 'rgba(120,95,62,0.0)');
    ctx.fillStyle = gg;
    ctx.fillRect(w / 2 - 28, 0, 56, h);

    // Left page watercolor picture (sky, sun, hills, tree, stream)
    roundRect(ctx, 22, 22, 210, 180, 10);
    ctx.save();
    ctx.clip();
    const lg = ctx.createLinearGradient(0, 22, 0, 202);
    lg.addColorStop(0, '#74C0FC');
    lg.addColorStop(1, '#E7F5FF');
    ctx.fillStyle = lg;
    ctx.fillRect(22, 22, 210, 180);
    ctx.fillStyle = '#FFD43B';
    ctx.beginPath(); ctx.arc(185, 62, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#69DB7C';
    ctx.beginPath(); ctx.arc(85, 225, 110, Math.PI, 0); ctx.arc(195, 228, 95, Math.PI, 0); ctx.fill();
    // Little tree
    ctx.fillStyle = '#8D5524';
    ctx.fillRect(76, 115, 12, 42);
    ctx.fillStyle = '#2F9E44';
    ctx.beginPath(); ctx.arc(82, 104, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#40C057';
    ctx.beginPath(); ctx.arc(92, 98, 16, 0, Math.PI * 2); ctx.fill();
    // Golden star
    ctx.fillStyle = '#FAB005';
    ctx.beginPath(); ctx.arc(140, 82, 9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#E6D5B8';
    ctx.lineWidth = 3;
    roundRect(ctx, 22, 22, 210, 180, 10);
    ctx.stroke();

    // Left caption lines
    ctx.fillStyle = '#8C7A64';
    ctx.fillRect(42, 216, 170, 6);
    ctx.fillRect(68, 230, 118, 6);

    // Right page heading + neat text lines + small mini chart
    ctx.fillStyle = '#2B6CB0';
    roundRect(ctx, 282, 26, 145, 18, 6); ctx.fill();
    ctx.fillStyle = '#6F6150';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(282, 60 + i * 16, i === 5 ? 120 : 196, 6);
    }
    roundRect(ctx, 282, 164, 196, 68, 8);
    ctx.fillStyle = '#FFF3BF'; ctx.fill();
    ctx.strokeStyle = '#FCC419'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#40C057'; ctx.fillRect(302, 194, 24, 26);
    ctx.fillStyle = '#4DABF7'; ctx.fillRect(342, 182, 24, 38);
    ctx.fillStyle = '#FF922B'; ctx.fillRect(382, 174, 24, 46);
    ctx.fillStyle = '#F06595'; ctx.fillRect(422, 188, 24, 32);
  }, true);

  // 10. Cork Pinboard Texture (512x256)
  const corkBoard = makeSmoothTex(512, 256, (ctx, w, h) => {
    const rng = mulberry32(419);
    ctx.fillStyle = '#C6955E';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) {
      const c = rng();
      ctx.fillStyle = c < 0.35 ? 'rgba(92,58,28,0.22)' : c < 0.7 ? 'rgba(232,196,145,0.22)' : 'rgba(155,108,58,0.22)';
      ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 3, 1.5 + rng() * 2.5);
    }

    // Pinned yellow sticky note
    ctx.save(); ctx.translate(92, 118); ctx.rotate(-0.07);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-46, -42, 98, 92);
    ctx.fillStyle = '#FFF3BF'; ctx.fillRect(-50, -48, 98, 92);
    ctx.fillStyle = '#8C7452'; ctx.fillRect(-38, -22, 72, 6); ctx.fillRect(-38, -6, 56, 6); ctx.fillRect(-38, 10, 66, 6);
    ctx.fillStyle = '#FA5252'; ctx.beginPath(); ctx.arc(0, -38, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Pinned star chart card
    ctx.save(); ctx.translate(256, 126); ctx.rotate(0.03);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-74, -64, 154, 134);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-78, -70, 154, 134);
    ctx.fillStyle = '#2B8A3E'; ctx.fillRect(-62, -48, 122, 16);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i < 3 ? '#FFD43B' : '#DEE2E6';
      ctx.beginPath(); ctx.arc(-44 + i * 30, -8, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < 2 ? '#FFD43B' : '#DEE2E6';
      ctx.beginPath(); ctx.arc(-44 + i * 30, 26, 11, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#228BE6'; ctx.beginPath(); ctx.arc(0, -60, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Pinned mint note with cute sun sketch
    ctx.save(); ctx.translate(418, 116); ctx.rotate(0.09);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-46, -42, 98, 92);
    ctx.fillStyle = '#D3F9D8'; ctx.fillRect(-50, -48, 98, 92);
    ctx.fillStyle = '#FCC419'; ctx.beginPath(); ctx.arc(-2, -2, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#40C057'; ctx.fillRect(-38, 22, 74, 12);
    ctx.fillStyle = '#7950F2'; ctx.beginPath(); ctx.arc(0, -38, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }, true);

  // 11. Globe Map Texture (256x128 oceans + continents)
  const globeMap = makeSmoothTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#2E86C1';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#52BE80';
    for (const [cx, cy, rx, ry, rot] of [
      [56, 48, 28, 22, 0.3], [78, 84, 16, 20, -0.2],
      [148, 44, 34, 20, -0.1], [156, 76, 20, 22, 0.25],
      [208, 46, 24, 18, 0.15], [216, 94, 18, 12, -0.2],
    ]) {
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(rot);
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(0, 0, w, 10);
    ctx.fillRect(0, h - 10, w, 10);
  }, true);

  // 12. Framed Wooden Room Plaque (512x128)
  const wallSign = makeSmoothTex(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(0, 0, w, h);
    const frame = roomKey === 'study_desk' ? '#8D6346' : pal.trim;
    ctx.strokeStyle = frame;
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.strokeStyle = 'rgba(255,224,150,0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = '#262338';
    ctx.font = '900 44px "Noto Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(wallSignText, w / 2, h / 2 + 2);
  }, true);

  // 13. Soft Sunbeam Shaft Texture
  const sunbeamTex = makeSmoothTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const vg = ctx.createLinearGradient(0, 0, 0, h);
    vg.addColorStop(0.0, 'rgba(255, 245, 204, 0.55)');
    vg.addColorStop(0.45, 'rgba(255, 238, 178, 0.25)');
    vg.addColorStop(1.0, 'rgba(255, 232, 165, 0.0)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
    // Soft horizontal fade at left/right edges
    ctx.globalCompositeOperation = 'destination-in';
    const hg = ctx.createLinearGradient(0, 0, w, 0);
    hg.addColorStop(0.0, 'rgba(0,0,0,0)');
    hg.addColorStop(0.25, 'rgba(0,0,0,1)');
    hg.addColorStop(0.75, 'rgba(0,0,0,1)');
    hg.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }, true);

  // 14. Smooth Toy / Prop Surface Tile
  const toyTile = makeSmoothTex(128, 128, (ctx, w, h) => {
    const rng = mulberry32(505);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(180,180,180,0.06)';
      ctx.fillRect(rng() * w, rng() * h, 2, 2);
    }
  }, true);

  // 15. Soft Ruler Tick Texture
  const rulerTex = makeSmoothTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#E8C58E';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(90,62,28,0.75)';
    for (let i = 1; i < 20; i++) {
      const x = (i / 20) * w;
      const th = i % 5 === 0 ? 28 : 16;
      ctx.fillRect(x, 0, 2.5, th);
    }
    ctx.strokeStyle = 'rgba(120,86,44,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
  }, true);

  // 16. Star Halo Glow
  const glowStar = makeSmoothTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(255, 250, 200, 0.98)');
    g.addColorStop(0.35, 'rgba(255, 212, 59, 0.62)');
    g.addColorStop(1.0, 'rgba(255, 168, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, true);

  return {
    pal,
    woodFloor,
    woodFloorBump,
    woodFloorRough,
    woodOak,
    woodOakBump,
    plasterWall,
    wallBump,
    accentWall,
    rugTex,
    rugBump,
    tileFloor,
    woodChest,
    skyVista,
    screenGame,
    openBookPages,
    corkBoard,
    globeMap,
    wallSign,
    sunbeamTex,
    toyTile,
    rulerTex,
    glowStar,
  };
}
