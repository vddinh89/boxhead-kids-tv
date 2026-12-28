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
  return `rgb(${clampByte(c.r * 255 + d)},${clampByte(c.g * 255 + d)},${clampByte(c.b * 255 + d)})`;
}

function makeTex(size, drawFn) {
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

function addBevel(ctx, s, a = 0.12) {
  ctx.fillStyle = `rgba(40,30,22,${a})`;
  ctx.fillRect(0, s - 1, s, 1);
  ctx.fillRect(s - 1, 0, 1, s);
  ctx.fillStyle = `rgba(255,255,255,${a * 0.9})`;
  ctx.fillRect(0, 0, s, 1);
  ctx.fillRect(0, 0, 1, s);
}

export function createKidsTextures(roomKey = 'bedroom_play', wallSignText = 'PHÒNG GỌN GÀNG') {
  const palettes = {
    bedroom_play: { wall: '#FFF0CE', accent: '#82D1F7', rugA: '#FF8FAB', rugB: '#FFD166', trim: '#74C0FC' },
    living_tv:    { wall: '#FFF3D9', accent: '#96E6B3', rugA: '#74C0FC', rugB: '#FFE066', trim: '#51CF66' },
    study_desk:   { wall: '#EBF8FF', accent: '#A5D8FF', rugA: '#B197FC', rugB: '#FFE066', trim: '#4DABF7' },
    kitchen_garden:{ wall: '#FFF8E1', accent: '#B2F2BB', rugA: '#FFA94D', rugB: '#69DB7C', trim: '#40C057' },
  };
  const pal = palettes[roomKey] || palettes.bedroom_play;

  const woodFloor = makeTex(16, (ctx, s) => {
    const rng = mulberry32(11);
    for (let y = 0; y < s; y++) {
      const seam = y % 4 === 0 ? -24 : 0;
      for (let x = 0; x < s; x++) {
        const j = (x === 0 && y % 8 < 4) || (x === 8 && y % 8 >= 4) ? -22 : 0;
        ctx.fillStyle = shiftHex('#E3B06B', seam + j + (rng() - 0.5) * 14);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  woodFloor.wrapS = THREE.RepeatWrapping;
  woodFloor.wrapT = THREE.RepeatWrapping;
  woodFloor.repeat.set(6, 5);

  const plasterWall = makeTex(16, (ctx, s) => {
    const rng = mulberry32(22);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        ctx.fillStyle = shiftHex(pal.wall, (rng() - 0.5) * 12);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    addBevel(ctx, s, 0.06);
  });

  const accentWall = makeTex(16, (ctx, s) => {
    const rng = mulberry32(33);
    for (let y = 0; y < s; y++) {
      const stripe = (x) => (x % 8 < 4 ? 10 : -8);
      for (let x = 0; x < s; x++) {
        ctx.fillStyle = shiftHex(pal.accent, stripe(x) + (rng() - 0.5) * 10);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    addBevel(ctx, s, 0.06);
  });

  const rugTex = makeTex(16, (ctx, s) => {
    ctx.fillStyle = pal.rugA;
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#FFF9DB';
    ctx.fillRect(1, 1, s - 2, s - 2);
    ctx.fillStyle = pal.rugB;
    ctx.fillRect(2, 2, s - 4, s - 4);
    ctx.fillStyle = pal.rugA;
    ctx.fillRect(4, 4, s - 8, s - 8);
    // Cute pixel star dots
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(7, 7, 2, 2);
    ctx.fillRect(3, 3, 1, 1);
    ctx.fillRect(12, 3, 1, 1);
    ctx.fillRect(3, 12, 1, 1);
    ctx.fillRect(12, 12, 1, 1);
  });

  const woodChest = makeTex(16, (ctx, s) => {
    const rng = mulberry32(44);
    for (let y = 0; y < s; y++) {
      const plank = y % 5 === 0 ? -20 : 0;
      for (let x = 0; x < s; x++) {
        ctx.fillStyle = shiftHex('#C27D3C', plank + (rng() - 0.5) * 14);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#FFD43B';
    ctx.fillRect(6, 5, 4, 4);
    ctx.fillStyle = '#B87B14';
    ctx.fillRect(7, 6, 2, 2);
    addBevel(ctx, s, 0.16);
  });

  const screenGame = (() => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 80;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 128, 80);
    g.addColorStop(0, '#364FC7'); g.addColorStop(1, '#AE3EC9');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 80);
    // Playful pixel blocks / platformer game on screen!
    ctx.fillStyle = '#40C057'; ctx.fillRect(0, 62, 128, 18);
    ctx.fillStyle = '#FFD43B'; ctx.fillRect(18, 38, 18, 18); ctx.fillRect(88, 22, 14, 14);
    ctx.fillStyle = '#FF6B6B'; ctx.fillRect(54, 46, 16, 16);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(22, 12, 24, 10); ctx.fillRect(92, 42, 20, 8);
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const wallSign = (() => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FFF9DB';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#262338';
    ctx.font = '900 44px "Noto Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(wallSignText, 256, 66);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  const toyTile = makeTex(16, (ctx, s) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(2, 2, s - 4, 3);
    addBevel(ctx, s, 0.14);
  });

  const glowStar = (() => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(255, 250, 200, 0.98)');
    g.addColorStop(0.35, 'rgba(255, 212, 59, 0.62)');
    g.addColorStop(1.0, 'rgba(255, 168, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  return {
    pal,
    woodFloor,
    plasterWall,
    accentWall,
    rugTex,
    woodChest,
    screenGame,
    wallSign,
    toyTile,
    glowStar,
  };
}
