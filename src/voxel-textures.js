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

function shiftHex(hex, d) {
  const c = new THREE.Color(hex);
  const r = clampByte(c.r * 255 + d);
  const g = clampByte(c.g * 255 + d);
  const b = clampByte(c.b * 255 + d);
  return `rgb(${r},${g},${b})`;
}

function makePixelCanvas(size, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function addEdgeAO(ctx, s, alpha = 0.17) {
  ctx.fillStyle = `rgba(22, 16, 14, ${alpha})`;
  ctx.fillRect(0, 0, s, 1);
  ctx.fillRect(0, s - 1, s, 1);
  ctx.fillRect(0, 0, 1, s);
  ctx.fillRect(s - 1, 0, 1, s);
  ctx.fillStyle = `rgba(255, 248, 224, ${alpha * 0.45})`;
  ctx.fillRect(1, 1, s - 2, 1);
}

export function createVoxelTextures() {
  const S = 16;

  const ochreWall = makePixelCanvas(S, (ctx, s) => {
    const rng = mulberry32(101);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = (rng() - 0.5) * 20;
        const streak = y > 11 ? -10 * ((y - 11) / 5) : 0;
        ctx.fillStyle = shiftHex('#F3CB68', n + streak);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(182, 132, 48, 0.22)';
      ctx.fillRect(Math.floor(rng() * s), Math.floor(rng() * s), 2, 1);
    }
    addEdgeAO(ctx, s, 0.11);
  });

  const ochreWallWarm = makePixelCanvas(S, (ctx, s) => {
    const rng = mulberry32(202);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = (rng() - 0.5) * 18;
        ctx.fillStyle = shiftHex('#EDB954', n + (y < 2 ? 10 : -y * 0.4));
        ctx.fillRect(x, y, 1, 1);
      }
    }
    addEdgeAO(ctx, s, 0.11);
  });

  const terracottaRoof = makePixelCanvas(S, (ctx, s) => {
    const rng = mulberry32(303);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        // Curved yin-yang tile ribs
        const rib = (x % 4 === 0) ? -24 : (x % 4 === 2 ? 16 : 0);
        const course = (y % 4 === 0) ? -20 : 0;
        const moss = (rng() < 0.08) ? -8 : 0;
        const n = (rng() - 0.5) * 12;
        let col = shiftHex('#8E4634', rib + course + n + moss);
        if (rng() < 0.045) col = '#677848';
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    addEdgeAO(ctx, s, 0.14);
  });

  const cobblestone = makePixelCanvas(S, (ctx, s) => {
    const rng = mulberry32(404);
    ctx.fillStyle = '#565252';
    ctx.fillRect(0, 0, s, s);
    const rows = [
      [[0, 0, 7, 7], [8, 0, 8, 7]],
      [[0, 8, 4, 8], [5, 8, 7, 8], [13, 8, 3, 8]],
    ];
    for (const r of rows) {
      for (const [bx, by, bw, bh] of r) {
        const shade = (rng() - 0.5) * 24;
        for (let y = by; y < by + bh - 1; y++) {
          for (let x = bx; x < bx + bw - 1; x++) {
            const n = (rng() - 0.5) * 14;
            const edge = (y === by || x === bx) ? 14 : (y === by + bh - 2 || x === bx + bw - 2 ? -10 : 0);
            ctx.fillStyle = shiftHex('#A29D94', shade + n + edge);
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(92, 126, 72, 0.55)';
      ctx.fillRect(Math.floor(rng() * s), rng() < 0.5 ? 7 : 15, 2, 1);
    }
  });

  const teakWood = makePixelCanvas(S, (ctx, s) => {
    const rng = mulberry32(505);
    for (let y = 0; y < s; y++) {
      const grain = ((y % 4 === 0) ? -12 : 0) + (rng() - 0.5) * 10;
      for (let x = 0; x < s; x++) {
        const n = (rng() - 0.5) * 10;
        ctx.fillStyle = shiftHex('#855638', grain + n);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    addEdgeAO(ctx, s, 0.16);
  });

  const crimsonWood = makePixelCanvas(S, (ctx, s) => {
    const rng = mulberry32(555);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const rib = (x % 4 === 0) ? -14 : 0;
        const n = (rng() - 0.5) * 12;
        ctx.fillStyle = shiftHex('#B53A30', rib + n);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    addEdgeAO(ctx, s, 0.16);
  });

  const stoneBrick = makePixelCanvas(S, (ctx, s) => {
    const rng = mulberry32(606);
    ctx.fillStyle = '#6A655E';
    ctx.fillRect(0, 0, s, s);
    const rects = [
      [0, 0, 15, 7],
      [0, 8, 7, 7],
      [8, 8, 8, 7],
    ];
    for (const [bx, by, bw, bh] of rects) {
      const base = (rng() - 0.5) * 18;
      for (let y = by; y < by + bh; y++) {
        for (let x = bx; x < bx + bw; x++) {
          const n = (rng() - 0.5) * 12;
          const moss = (y > by + 4 && rng() < 0.15) ? '#739458' : null;
          ctx.fillStyle = moss || shiftHex('#BDB6AA', base + n);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    addEdgeAO(ctx, s, 0.12);
  });

  const foliage = makePixelCanvas(S, (ctx, s) => {
    const rng = mulberry32(707);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const r = rng();
        ctx.fillStyle = r < 0.28 ? '#2F5D2D' : r < 0.72 ? '#427A37' : '#589942';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    addEdgeAO(ctx, s, 0.16);
  });

  const bougainvillea = makePixelCanvas(S, (ctx, s) => {
    const rng = mulberry32(808);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const r = rng();
        if (r < 0.24) ctx.fillStyle = '#366931';
        else if (r < 0.52) ctx.fillStyle = '#C62872';
        else if (r < 0.80) ctx.fillStyle = '#E84490';
        else ctx.fillStyle = '#FF80BA';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    addEdgeAO(ctx, s, 0.15);
  });

  const marigold = makePixelCanvas(S, (ctx, s) => {
    const rng = mulberry32(909);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const r = rng();
        if (r < 0.26) ctx.fillStyle = '#3B6E2E';
        else if (r < 0.62) ctx.fillStyle = '#F29F05';
        else ctx.fillStyle = '#FFD43B';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    addEdgeAO(ctx, s, 0.14);
  });

  const lanternSilk = makePixelCanvas(S, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const rib = (x % 3 === 0) ? 0.72 : (x % 3 === 1 ? 1.0 : 0.92);
        const core = 1.0 - Math.abs(y - 7.5) / 11.0;
        const v = clampByte((195 + core * 55) * rib);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  const lanternCore = makePixelCanvas(S, (ctx, s) => {
    // Glowing golden lattice core block
    ctx.fillStyle = '#8C4E1B';
    ctx.fillRect(0, 0, s, s);
    const grad = ctx.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s * 0.56);
    grad.addColorStop(0.0, '#FFFDF0');
    grad.addColorStop(0.45, '#FFE074');
    grad.addColorStop(0.85, '#FF9B24');
    grad.addColorStop(1.0, '#D16A14');
    ctx.fillStyle = grad;
    ctx.fillRect(2, 2, s - 4, s - 4);
    // wooden inner crossbars
    ctx.fillStyle = '#A15E24';
    ctx.fillRect(0, 0, s, 2);
    ctx.fillRect(0, s - 2, s, 2);
    ctx.fillRect(0, 0, 2, s);
    ctx.fillRect(s - 2, 0, 2, s);
    // delicate corner brackets
    ctx.fillStyle = '#6E3811';
    ctx.fillRect(1, 1, 2, 2);
    ctx.fillRect(s - 3, 1, 2, 2);
    ctx.fillRect(1, s - 3, 2, 2);
    ctx.fillRect(s - 3, s - 3, 2, 2);
  });

  const shutter = makePixelCanvas(S, (ctx, s) => {
    ctx.fillStyle = '#3C281E';
    ctx.fillRect(0, 0, s, s);
    for (let y = 2; y < s - 2; y += 2) {
      ctx.fillStyle = '#634330';
      ctx.fillRect(2, y, s - 4, 1);
      ctx.fillStyle = '#2B1B14';
      ctx.fillRect(2, y + 1, s - 4, 1);
    }
    ctx.fillStyle = '#735039';
    ctx.fillRect(7, 1, 2, s - 2);
    addEdgeAO(ctx, s, 0.28);
  });

  const waterTile = makePixelCanvas(32, (ctx, s) => {
    const rng = mulberry32(1212);
    ctx.fillStyle = '#244A68';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const wave = Math.sin(x * 0.45 + y * 0.3) * 14 + Math.cos(y * 0.6) * 8;
        ctx.fillStyle = shiftHex('#265070', wave + (rng() - 0.5) * 10);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // subtle specular pixel ripples
    ctx.fillStyle = 'rgba(190, 224, 245, 0.22)';
    ctx.fillRect(3, 6, 8, 1);
    ctx.fillRect(16, 15, 10, 1);
    ctx.fillRect(7, 25, 7, 1);
  });
  waterTile.wrapS = THREE.RepeatWrapping;
  waterTile.wrapT = THREE.RepeatWrapping;
  waterTile.repeat.set(16, 6);

  // Shop signboard: "TIỆM TRÀ CHIỀU" (fictional cozy tea & lantern shop)
  const shopSign = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    // Dark lacquered teak board
    ctx.fillStyle = '#3C1D14';
    ctx.fillRect(0, 0, 512, 128);
    // Gold border trim
    ctx.strokeStyle = '#E8B84B';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 108);
    ctx.strokeStyle = '#8F5A1C';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, 472, 88);
    // Decorative corners
    ctx.fillStyle = '#E8B84B';
    for (const [cx, cy] of [[18, 18], [494, 18], [18, 110], [494, 110]]) {
      ctx.fillRect(cx - 5, cy - 5, 10, 10);
    }
    ctx.fillStyle = '#FFE499';
    ctx.font = 'bold 46px "Noto Serif", "Noto Sans", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TIỆM TRÀ CHIỀU', 256, 66);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  })();

  // Soft radial glow sprite for bloomy lantern halos
  const glowSprite = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(255, 248, 210, 0.95)');
    g.addColorStop(0.28, 'rgba(255, 198, 92, 0.55)');
    g.addColorStop(0.62, 'rgba(255, 128, 36, 0.16)');
    g.addColorStop(1.0, 'rgba(255, 90, 20, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();

  return {
    ochreWall,
    ochreWallWarm,
    terracottaRoof,
    cobblestone,
    teakWood,
    crimsonWood,
    stoneBrick,
    foliage,
    bougainvillea,
    marigold,
    lanternSilk,
    lanternCore,
    shutter,
    waterTile,
    shopSign,
    glowSprite,
  };
}
