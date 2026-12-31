import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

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

function makeStarMesh(mat) {
  const shape = new THREE.Shape();
  const outer = 0.62, inner = 0.28;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.center();
  return new THREE.Mesh(geo, mat);
}

function makeRealisticBook(coverColor, spineColor, w, h, d, matPaper, matGold) {
  const grp = new THREE.Group();
  const coverMat = new THREE.MeshStandardMaterial({ color: coverColor, roughness: 0.58, metalness: 0.05 });
  const spineMat = new THREE.MeshStandardMaterial({ color: spineColor, roughness: 0.52, metalness: 0.08 });

  // Paper block inside
  const paper = new THREE.Mesh(new THREE.BoxGeometry(w - 0.03, h - 0.022, d - 0.025), matPaper);
  paper.position.x = 0.012;
  paper.castShadow = true;
  paper.receiveShadow = true;
  grp.add(paper);

  // Top & bottom hardcover boards
  const topBoard = new THREE.Mesh(new RoundedBoxGeometry(w, 0.014, d, 2, 0.004), coverMat);
  topBoard.position.y = h * 0.5 - 0.007;
  topBoard.castShadow = true;
  topBoard.receiveShadow = true;
  grp.add(topBoard);

  const botBoard = new THREE.Mesh(new RoundedBoxGeometry(w, 0.014, d, 2, 0.004), coverMat);
  botBoard.position.y = -h * 0.5 + 0.007;
  botBoard.castShadow = true;
  botBoard.receiveShadow = true;
  grp.add(botBoard);

  // Spine
  const spine = new THREE.Mesh(new RoundedBoxGeometry(0.028, h, d, 2, 0.006), spineMat);
  spine.position.x = -w * 0.5 + 0.014;
  spine.castShadow = true;
  grp.add(spine);

  // Gold ribbon accents on cover & spine
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.032, h * 0.14, d + 0.003), matGold);
  band.position.set(-w * 0.5 + 0.014, 0, 0);
  grp.add(band);

  const label = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.54, 0.005, d * 0.34),
    matPaper
  );
  label.position.set(0.02, h * 0.5 + 0.001, -d * 0.08);
  grp.add(label);

  return grp;
}

function makeColoredPencil(colorHex, length = 0.44) {
  const grp = new THREE.Group();
  const bodyLen = length * 0.72;
  const coneLen = length * 0.16;

  // Hexagonal painted barrel
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, bodyLen, 6),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.46, metalness: 0.05 })
  );
  barrel.castShadow = true;
  grp.add(barrel);

  // Sharpened raw wood cone
  const woodCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.028, coneLen, 10),
    new THREE.MeshStandardMaterial({ color: 0xebd0a7, roughness: 0.80 })
  );
  woodCone.position.y = bodyLen * 0.5 + coneLen * 0.5;
  woodCone.castShadow = true;
  grp.add(woodCone);

  // Graphite / colored tip
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.009, 0.030, 10),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35 })
  );
  tip.position.y = bodyLen * 0.5 + coneLen + 0.014;
  grp.add(tip);

  // Brass ferrule
  const ferrule = new THREE.Mesh(
    new THREE.CylinderGeometry(0.029, 0.029, 0.044, 12),
    new THREE.MeshStandardMaterial({ color: 0xd9b35f, metalness: 0.75, roughness: 0.25 })
  );
  ferrule.position.y = -bodyLen * 0.5 - 0.022;
  grp.add(ferrule);

  // Pink rubber eraser cap
  const eraser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.027, 0.027, 0.034, 12),
    new THREE.MeshStandardMaterial({ color: 0xf4a3b4, roughness: 0.85 })
  );
  eraser.position.y = -bodyLen * 0.5 - 0.056;
  grp.add(eraser);

  return grp;
}

function makeOutdoorTree(x, z, scale, trunkColor, foliageCols, seed) {
  const rng = mulberry32(seed);
  const root = new THREE.Group();
  root.position.set(x, 0, z);

  const trunkMat = new THREE.MeshStandardMaterial({ color: trunkColor, roughness: 0.90 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.5 * scale, 10), trunkMat);
  trunk.position.y = 1.25 * scale;
  root.add(trunk);

  const canopy = new THREE.Group();
  canopy.position.y = 2.65 * scale;
  root.add(canopy);

  const puffs = [
    [0.0, 0.45, 0.0, 1.15],
    [-0.78, 0.12, 0.15, 0.88],
    [0.82, 0.18, -0.10, 0.92],
    [-0.35, 0.95, 0.25, 0.84],
    [0.42, 0.88, -0.22, 0.82],
    [0.0, 0.20, 0.65, 0.76],
    [0.05, 0.30, -0.58, 0.78],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [px, py, pz, r] = puffs[i];
    const col = foliageCols[i % foliageCols.length];
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.84 });
    const sph = new THREE.Mesh(new THREE.SphereGeometry(r * scale, 14, 12), mat);
    sph.position.set(
      (px + (rng() - 0.5) * 0.18) * scale,
      (py + (rng() - 0.5) * 0.12) * scale,
      (pz + (rng() - 0.5) * 0.14) * scale
    );
    canopy.add(sph);
  }
  return { root, canopy, phase: rng() * 6.28 };
}

function makeCloudCluster(x, y, z, scale) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.90, fog: false });
  for (const [px, py, pz, sx, sy, sz] of [
    [0, 0, 0, 1.4, 0.62, 0.8],
    [-0.95, -0.12, 0.05, 0.95, 0.48, 0.65],
    [1.02, -0.10, -0.05, 1.05, 0.50, 0.68],
    [-0.35, 0.32, -0.08, 0.85, 0.46, 0.60],
    [0.42, 0.26, 0.08, 0.78, 0.42, 0.55],
  ]) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(scale, 12, 10), mat);
    puff.scale.set(sx, sy, sz);
    puff.position.set(px * scale, py * scale, pz * scale);
    grp.add(puff);
  }
  return grp;
}

/**
 * Builds one of 4 bright sunlit 3D Rooms:
 *   bedroom_play | living_tv | study_desk | kitchen_garden
 */
export function buildKidsRoom(scene, tex, roomKey = 'bedroom_play') {
  const rng = mulberry32(roomKey.length * 913 + roomKey.charCodeAt(0) * 17);
  const g = new THREE.Group();
  scene.add(g);

  const isStudy = roomKey === 'study_desk';
  const isKitchen = roomKey === 'kitchen_garden';
  const hasPanorama = isStudy || isKitchen;

  // Shared PBR Materials
  const matFloor = new THREE.MeshStandardMaterial({
    map: isKitchen ? tex.tileFloor : tex.woodFloor,
    bumpMap: isKitchen ? null : tex.woodFloorBump,
    bumpScale: isKitchen ? 0 : 0.018,
    roughnessMap: isKitchen ? null : tex.woodFloorRough,
    roughness: isKitchen ? 0.46 : 0.72,
    metalness: 0.02,
  });
  const matWall = new THREE.MeshStandardMaterial({
    map: tex.plasterWall,
    bumpMap: tex.wallBump,
    bumpScale: 0.012,
    roughness: 0.90,
  });
  const matAccent = new THREE.MeshStandardMaterial({
    map: tex.accentWall,
    roughness: 0.86,
  });
  const matRug = new THREE.MeshStandardMaterial({
    map: tex.rugTex,
    bumpMap: tex.rugBump,
    bumpScale: 0.022,
    roughness: 0.94,
  });
  const matOak = new THREE.MeshStandardMaterial({
    map: tex.woodOak,
    bumpMap: tex.woodOakBump,
    bumpScale: 0.014,
    roughness: 0.56,
    metalness: 0.03,
  });
  const matWood = new THREE.MeshStandardMaterial({
    map: tex.woodChest,
    bumpMap: tex.woodOakBump,
    bumpScale: 0.015,
    roughness: 0.58,
  });
  const matDarkOak = new THREE.MeshStandardMaterial({ color: 0x7c5335, roughness: 0.54 });
  const matCream = new THREE.MeshStandardMaterial({ color: 0xfbf6ea, roughness: 0.68 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xdeb65b, metalness: 0.78, roughness: 0.24 });
  const matPaper = new THREE.MeshStandardMaterial({ color: 0xfbf7ec, roughness: 0.88 });
  const matScreen = new THREE.MeshStandardMaterial({
    map: tex.screenGame,
    emissive: new THREE.Color(0x5c7cfa),
    emissiveMap: tex.screenGame,
    emissiveIntensity: 0.65,
    roughness: 0.18,
    metalness: 0.12,
  });

  // Floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.2, 10.6), matFloor);
  floor.position.set(0, -0.1, 1.0);
  floor.receiveShadow = true;
  g.add(floor);

  // Rug (round braided jute for study_desk, smooth woven rectangular for others)
  if (isStudy) {
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.72, 0.036, 48), matRug);
    rug.position.set(0.0, 0.018, 1.08);
    rug.receiveShadow = true;
    g.add(rug);
  } else {
    const rug = new THREE.Mesh(new RoundedBoxGeometry(6.6, 0.04, 4.4, 2, 0.02), matRug);
    rug.position.set(0, 0.02, 1.15);
    rug.receiveShadow = true;
    g.add(rug);
  }

  // Left & Right side walls (open front camera side -Z)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.9, 10.4), isStudy ? matWall : matAccent);
  leftWall.position.set(-6.5, 2.95, 0.8);
  leftWall.receiveShadow = true;
  g.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.9, 10.4), matWall);
  rightWall.position.set(6.5, 2.95, 0.8);
  rightWall.receiveShadow = true;
  g.add(rightWall);

  // Floor baseboard molding along side walls & back wall
  const bbMat = isStudy ? matDarkOak : matCream;
  const bbBack = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.16, 0.09), bbMat);
  bbBack.position.set(0, 0.08, 4.53);
  g.add(bbBack);
  for (const sx of [-6.33, 6.33]) {
    const bbSide = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 10.2), bbMat);
    bbSide.position.set(sx, 0.08, 0.8);
    g.add(bbSide);
  }

  // Ceiling crown molding
  const mold = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.16, 0.18), isStudy ? matOak : matCream);
  mold.position.set(0, 5.42, 4.55);
  g.add(mold);

  let skyMat;
  const clouds = [];
  const swayTrees = [];
  const sunbeams = [];
  let lampLight = null;
  let lampBulbMat = null;
  let globeMesh = null;

  if (hasPanorama) {
    // === PANORAMIC CONSERVATORY BACK WALL WITH OPEN VIEW TO 3D GARDEN HILLS ===
    // Opening: X in [-4.4, +1.8], Y in [1.05, 4.45]
    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(13.4, 1.05, 0.26), matWall);
    lowerWall.position.set(0, 0.525, 4.72);
    lowerWall.receiveShadow = true;
    g.add(lowerWall);

    const upperLintel = new THREE.Mesh(new THREE.BoxGeometry(13.4, 1.45, 0.26), matWall);
    upperLintel.position.set(0, 5.175, 4.72);
    upperLintel.receiveShadow = true;
    g.add(upperLintel);

    // Right pier (screen RIGHT: X in [-6.7, -4.4])
    const pierR = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.4, 0.26), matWall);
    pierR.position.set(-5.55, 2.75, 4.72);
    pierR.receiveShadow = true;
    g.add(pierR);

    // Left pier (screen LEFT: X in [+1.8, +6.7])
    const pierL = new THREE.Mesh(new THREE.BoxGeometry(4.9, 3.4, 0.26), matWall);
    pierL.position.set(4.25, 2.75, 4.72);
    pierL.receiveShadow = true;
    g.add(pierL);

    // Painted beadboard lower wainscot
    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(12.9, 0.96, 0.07), matAccent);
    wainscot.position.set(0, 0.52, 4.56);
    wainscot.receiveShadow = true;
    g.add(wainscot);

    // Stylish natural oak vertical wood-slat accent wall flush on back wall (Z=4.59, behind sign & corkboard!)
    if (isStudy) {
      for (let sx = 1.98; sx <= 5.88; sx += 0.22) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.36, 0.04), matOak);
        slat.position.set(sx, 2.74, 4.585);
        slat.receiveShadow = true;
        g.add(slat);
      }
    }

    // Timber-framed panoramic window (3 bays)
    const sill = new THREE.Mesh(new RoundedBoxGeometry(6.48, 0.12, 0.44, 2, 0.02), matOak);
    sill.position.set(-1.3, 1.06, 4.66);
    sill.receiveShadow = true;
    g.add(sill);

    const topFrame = new THREE.Mesh(new THREE.BoxGeometry(6.46, 0.14, 0.34), matOak);
    topFrame.position.set(-1.3, 4.44, 4.68);
    g.add(topFrame);

    for (const mx of [-4.4, -2.33, -0.27, 1.8]) {
      const mull = new THREE.Mesh(new THREE.BoxGeometry(mx === -4.4 || mx === 1.8 ? 0.16 : 0.10, 3.44, 0.30), matOak);
      mull.position.set(mx, 2.75, 4.68);
      mull.castShadow = true;
      g.add(mull);
    }
    const transom = new THREE.Mesh(new THREE.BoxGeometry(6.24, 0.08, 0.22), matOak);
    transom.position.set(-1.3, 3.68, 4.68);
    g.add(transom);

    // Subtle reflective glass pane
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xe6f7ff,
      transparent: true,
      opacity: 0.08,
      roughness: 0.08,
      metalness: 0.25,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.35), glassMat);
    glassPane.position.set(-1.3, 2.75, 4.74);
    g.add(glassPane);

    // Sheer linen side curtains framing the panoramic window edges
    const curtainMat = new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      roughness: 0.92,
      transparent: true,
      opacity: 0.86,
    });
    for (const baseX of [-4.12, 1.52]) {
      for (let i = 0; i < 3; i++) {
        const pleat = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 3.46, 10), curtainMat);
        pleat.scale.set(0.95, 1.0, 0.55);
        pleat.position.set(baseX + (baseX < 0 ? i * 0.14 : -i * 0.14), 2.76, 4.46);
        pleat.receiveShadow = true;
        g.add(pleat);
      }
    }

    // === 3D OUTDOOR BALCONY TERRACE & GARDEN LANDSCAPE (Z = 5.0 .. 25.5) ===
    // Wooden deck & railing
    const deck = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.14, 1.9), matWood);
    deck.position.set(-1.3, 0.88, 5.72);
    g.add(deck);

    const railTop = new THREE.Mesh(new RoundedBoxGeometry(11.4, 0.09, 0.12, 2, 0.02), matOak);
    railTop.position.set(-1.3, 1.66, 6.45);
    g.add(railTop);
    const railLow = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.06, 0.08), matOak);
    railLow.position.set(-1.3, 1.04, 6.45);
    g.add(railLow);
    for (let px = -6.2; px <= 3.8; px += 0.92) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), matOak);
      post.position.set(px, 1.32, 6.45);
      g.add(post);
    }

    // 2 Balcony Terracotta Flower Boxes brimming with blossoms
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xc9643a, roughness: 0.78 });
    const petalCols = [0xff6b6b, 0xffd43b, 0xf06595, 0xff922b, 0xfff3bf];
    for (const bx of [-3.35, 0.65]) {
      const pbox = new THREE.Mesh(new RoundedBoxGeometry(1.45, 0.28, 0.36, 2, 0.03), boxMat);
      pbox.position.set(bx, 1.21, 5.14);
      g.add(pbox);
      for (let i = 0; i < 6; i++) {
        const lx = bx - 0.55 + i * 0.22;
        const leaf = new THREE.Mesh(
          new THREE.SphereGeometry(0.18 + (i % 2) * 0.04, 10, 8),
          new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x3b9b47 : 0x52b758, roughness: 0.80 })
        );
        leaf.position.set(lx, 1.40 + (i % 2) * 0.04, 5.14 + (i % 2 ? 0.04 : -0.04));
        g.add(leaf);
        const blossom = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 8, 8),
          new THREE.MeshStandardMaterial({ color: petalCols[(i + (bx > 0 ? 2 : 0)) % petalCols.length], roughness: 0.55 })
        );
        blossom.position.set(lx + (i % 2 ? 0.05 : -0.04), 1.54 + (i % 3) * 0.03, 5.06);
        g.add(blossom);
      }
    }

    // Layered Rolling 3D Green Hills (open sunlit meadow vista across center window!)
    const hillSpecs = [
      [-5.2, -1.5, 11.4, 7.6, 3.8, 4.2, '#69b856'],
      [2.2, -1.7, 12.6, 8.8, 4.1, 4.6, '#57a84f'],
      [-1.5, -1.8, 16.5, 12.0, 5.1, 5.2, '#4f9959'],
      [-8.5, -2.1, 17.5, 9.5, 5.3, 5.0, '#629c74'],
      [5.5, -2.2, 18.8, 10.2, 5.6, 5.0, '#6ca38b'],
    ];
    for (const [hx, hy, hz, sx, sy, sz, hcol] of hillSpecs) {
      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 24, 16),
        new THREE.MeshStandardMaterial({ color: hcol, roughness: 0.92 })
      );
      hill.scale.set(sx, sy, sz);
      hill.position.set(hx, hy, hz);
      g.add(hill);
    }

    // 6 Swaying 3D Outdoor Trees positioned naturally so sky, clouds & rolling hills shine through center!
    const treeDefs = [
      [-5.8, 9.6, 0.88, 0x7c5335, [0x3d9946, 0x52b758, 0x74c66d], 10],
      [-4.1, 12.2, 0.72, 0x6f4a30, [0x2f8541, 0x45a84e, 0x66bf60], 21],
      [-1.5, 15.2, 0.68, 0x7c5335, [0x35914a, 0x52b758, 0x80cb6f], 32],
      [1.8, 11.4, 0.78, 0x6c482e, [0x44a14c, 0x5dc45f, 0x7bd36f], 43],
      [3.8, 13.0, 0.92, 0x734e32, [0x2f8541, 0x4da852, 0x6dc068], 54],
      [-7.4, 14.5, 1.05, 0x6a4932, [0x3d8b58, 0x4fa664, 0x6ab973], 65],
    ];
    for (const [tx, tz, ts, tc, fc, sd] of treeDefs) {
      const tr = makeOutdoorTree(tx, tz, ts, tc, fc, sd);
      g.add(tr.root);
      swayTrees.push(tr);
    }

    // Wide Panoramic Sky Vista Backdrop (fog: false so sky remains bright & gradient-rich!)
    skyMat = new THREE.MeshBasicMaterial({ map: tex.skyVista, color: 0xffffff, fog: false });
    const skyBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(52, 26), skyMat);
    skyBackdrop.position.set(-1.0, 5.6, 25.5);
    skyBackdrop.rotation.y = Math.PI;
    g.add(skyBackdrop);

    // 5 Soft Puffy 3D Cumulus Clouds drifting outside (clearly visible inside upper window panes!)
    for (const [cx, cy, cz, sc, sp] of [
      [-5.6, 5.2, 19.5, 0.92, 0.24],
      [-1.8, 5.8, 21.0, 1.05, 0.18],
      [2.2, 4.9, 19.0, 0.88, 0.28],
      [6.4, 5.5, 21.5, 0.98, 0.21],
      [-8.8, 5.4, 20.5, 0.86, 0.16],
    ]) {
      const cl = makeCloudCluster(cx, cy, cz, sc);
      g.add(cl);
      clouds.push({ mesh: cl, bx: cx, sp, is3D: true });
    }

    // 3 Soft Volumetric Sunbeams streaming diagonally from the panoramic window
    for (const [bx, by, bz, bw, bh, rz, op] of [
      [-2.6, 2.55, 3.35, 2.3, 5.4, 0.34, 0.16],
      [-0.7, 2.48, 3.25, 2.5, 5.6, 0.32, 0.18],
      [0.95, 2.42, 3.35, 1.9, 5.2, 0.36, 0.13],
    ]) {
      const bm = new THREE.MeshBasicMaterial({
        map: tex.sunbeamTex,
        color: 0xfff3c4,
        transparent: true,
        opacity: op,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      });
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), bm);
      ray.position.set(bx, by, bz);
      ray.rotation.set(-0.34, 0, rz);
      g.add(ray);
      sunbeams.push({ mat: bm, baseOp: op });
    }

    // Framed Room Sign & Cork Pinboard mounted CLEANLY IN FRONT OF the wood slats (Z=4.51 / 4.47)
    const signFrame = new THREE.Mesh(new RoundedBoxGeometry(2.38, 0.62, 0.06, 2, 0.015), matDarkOak);
    signFrame.position.set(3.15, 3.55, 4.515);
    signFrame.castShadow = true;
    g.add(signFrame);
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(2.26, 0.54),
      new THREE.MeshBasicMaterial({ map: tex.wallSign })
    );
    signBoard.position.set(3.15, 3.55, 4.48);
    signBoard.rotation.y = Math.PI;
    g.add(signBoard);

    if (isStudy) {
      const cbFrame = new THREE.Mesh(new RoundedBoxGeometry(1.92, 1.00, 0.06, 2, 0.015), matOak);
      cbFrame.position.set(3.15, 2.36, 4.515);
      cbFrame.castShadow = true;
      g.add(cbFrame);
      const cbFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.78, 0.86),
        new THREE.MeshStandardMaterial({ map: tex.corkBoard, roughness: 0.92 })
      );
      cbFace.position.set(3.15, 2.36, 4.48);
      cbFace.rotation.y = Math.PI;
      g.add(cbFace);
    }
  } else {
    // Standard cozy walled rooms (bedroom_play / living_tv) with upgraded smooth PBR textures
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(13.4, 5.9, 0.25), matWall);
    backWall.position.set(0, 2.95, 4.72);
    backWall.receiveShadow = true;
    g.add(backWall);

    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(13.0, 1.45, 0.08), matAccent);
    wainscot.position.set(0, 0.72, 4.56);
    wainscot.receiveShadow = true;
    g.add(wainscot);

    skyMat = new THREE.MeshBasicMaterial({ map: tex.skyVista, color: 0xffffff, fog: false });
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 2.05), skyMat);
    winPane.position.set(-2.3, 3.05, 4.54);
    winPane.rotation.y = Math.PI;
    g.add(winPane);

    for (let i = 0; i < 3; i++) {
      const cl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      cl.scale.set(1.6, 0.55, 0.2);
      cl.position.set(-3.0 + i * 0.7, 3.1 + (i % 2) * 0.35, 4.515);
      g.add(cl);
      clouds.push({ mesh: cl, bx: -2.9 + i * 0.75, sp: 0.18 + i * 0.07, is3D: false });
    }
    for (const [fx, fy, fw, fh] of [
      [-2.3, 4.10, 3.10, 0.16], [-2.3, 2.00, 3.10, 0.16],
      [-3.78, 3.05, 0.16, 2.25], [-0.82, 3.05, 0.16, 2.25],
      [-2.3, 3.05, 0.09, 2.05], [-2.3, 3.05, 2.85, 0.09],
    ]) {
      const fm = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.10), matCream);
      fm.position.set(fx, fy, 4.49);
      g.add(fm);
    }

    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(2.95, 0.74),
      new THREE.MeshBasicMaterial({ map: tex.wallSign })
    );
    signBoard.position.set(2.05, 3.65, 4.55);
    signBoard.rotation.y = Math.PI;
    g.add(signBoard);

    const shelf = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.12, 0.48, 2, 0.02), matOak);
    shelf.position.set(2.2, 2.55, 4.4);
    g.add(shelf);
    const bookCols = [0xff6b6b, 0xffd43b, 0x51cf66, 0x339af0, 0xcc5de8];
    for (let i = 0; i < 5; i++) {
      const bk = new THREE.Mesh(
        new RoundedBoxGeometry(0.24, 0.46 + (i % 2) * 0.12, 0.34, 2, 0.02),
        new THREE.MeshStandardMaterial({ color: bookCols[i], roughness: 0.65 })
      );
      bk.position.set(1.45 + i * 0.32, 2.86 + (i % 2) * 0.06, 4.4);
      g.add(bk);
    }
  }

  // === REALISTIC POTTED FICUS PLANT (Screen LEFT corner: X = +5.25, Z = +2.05) ===
  const plantX = isStudy ? 5.25 : 4.95;
  const plantZ = isStudy ? 2.05 : 3.55;
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.40, 0.28, 0.62, 24),
    new THREE.MeshStandardMaterial({ color: 0xcc6338, roughness: 0.62 })
  );
  pot.position.set(plantX, 0.31, plantZ);
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);
  const potRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.40, 0.045, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xb8552d, roughness: 0.58 })
  );
  potRim.rotation.x = Math.PI / 2;
  potRim.position.set(plantX, 0.60, plantZ);
  g.add(potRim);
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.04, 20),
    new THREE.MeshStandardMaterial({ color: 0x4b3525, roughness: 0.96 })
  );
  soil.position.set(plantX, 0.58, plantZ);
  g.add(soil);

  const foliageGroup = new THREE.Group();
  foliageGroup.position.set(plantX, 0.62, plantZ);
  g.add(foliageGroup);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.08, 0.95, 10),
    matDarkOak
  );
  stem.position.y = 0.45;
  stem.rotation.z = 0.08;
  stem.castShadow = true;
  foliageGroup.add(stem);

  for (const [lx, ly, lz, r, col] of [
    [0.0, 0.95, 0.0, 0.42, 0x3b9b47],
    [-0.30, 0.78, 0.16, 0.30, 0x4db857],
    [0.28, 0.84, -0.12, 0.33, 0x2f8541],
    [-0.14, 1.24, -0.10, 0.28, 0x52c45e],
    [0.20, 1.18, 0.20, 0.26, 0x3aa349],
  ]) {
    const lf = new THREE.Mesh(
      new THREE.SphereGeometry(r, 14, 12),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })
    );
    lf.position.set(lx, ly, lz);
    lf.castShadow = true;
    foliageGroup.add(lf);
  }
  const flowerMat = new THREE.MeshStandardMaterial({
    color: 0xffd43b,
    emissive: new THREE.Color(0xff922b),
    emissiveIntensity: 0.18,
    roughness: 0.45,
  });
  const flowers = [];
  for (const [fx, fy, fz] of [[-0.24, 1.05, 0.28], [0.24, 1.12, 0.26], [0.02, 1.38, 0.14], [-0.36, 0.88, -0.04]]) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), flowerMat);
    fl.position.set(fx, fy, fz);
    foliageGroup.add(fl);
    flowers.push(fl);
  }

  // === ROOM-SPECIFIC HERO FURNITURE ===
  const screenGlowMat = matScreen;

  if (roomKey === 'study_desk') {
    // --- Tall Natural Oak Bookshelf (Screen LEFT back corner: X = +4.85, Z = +3.55) ---
    const shelfGrp = new THREE.Group();
    shelfGrp.position.set(4.85, 0, 3.62);
    shelfGrp.rotation.y = -0.32;
    g.add(shelfGrp);

    const sideGeo = new RoundedBoxGeometry(0.09, 3.25, 0.56, 2, 0.015);
    for (const sx of [-0.72, 0.72]) {
      const sd = new THREE.Mesh(sideGeo, matOak);
      sd.position.set(sx, 1.625, 0);
      sd.castShadow = true;
      sd.receiveShadow = true;
      shelfGrp.add(sd);
    }
    const backBoard = new THREE.Mesh(new THREE.BoxGeometry(1.48, 3.2, 0.04), matDarkOak);
    backBoard.position.set(0, 1.6, 0.25);
    shelfGrp.add(backBoard);

    const shelfCols = [0xe05d5d, 0xf2b705, 0x3b9e6c, 0x337ab7, 0x8e6ec8, 0xe8833a, 0x4fb3bf];
    for (const sy of [0.18, 0.96, 1.74, 2.52, 3.20]) {
      const plank = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.07, 0.58, 2, 0.015), matOak);
      plank.position.set(0, sy, 0);
      plank.castShadow = true;
      plank.receiveShadow = true;
      shelfGrp.add(plank);
    }
    for (const [rowIdx, sy] of [[0, 0.22], [1, 1.00], [2, 1.78], [3, 2.56]]) {
      let curX = -0.60;
      for (let b = 0; b < 6; b++) {
        const bw = 0.11 + ((b + rowIdx) % 2) * 0.03;
        const bh = 0.44 + ((b * 3 + rowIdx) % 3) * 0.08;
        const bk = new THREE.Mesh(
          new RoundedBoxGeometry(bw, bh, 0.34, 2, 0.01),
          new THREE.MeshStandardMaterial({ color: shelfCols[(b + rowIdx * 2) % shelfCols.length], roughness: 0.62 })
        );
        bk.position.set(curX + bw * 0.5, sy + bh * 0.5, -0.02);
        if (rowIdx === 1 && b === 5) bk.rotation.z = -0.22;
        bk.castShadow = true;
        shelfGrp.add(bk);
        curX += bw + 0.045;
        if (curX > 0.52) break;
      }
    }

    // --- Realistic Scandinavian Oak Study Desk (Screen RIGHT: X = -3.05, Z = 1.65) ---
    const deskTop = new THREE.Mesh(new RoundedBoxGeometry(2.50, 0.10, 1.18, 3, 0.025), matOak);
    deskTop.position.set(-3.05, 0.84, 1.65);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    g.add(deskTop);

    // 4 tapered oak desk legs
    for (const [lx, lz] of [[-4.12, 1.18], [-4.12, 2.12], [-1.98, 1.18], [-1.98, 2.12]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.030, 0.80, 12), matDarkOak);
      leg.position.set(lx, 0.40, lz);
      leg.castShadow = true;
      g.add(leg);
    }
    // Under-desk drawer cabinet (screen-right edge under tabletop)
    const cab = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.42, 0.96, 2, 0.02), matOak);
    cab.position.set(-3.82, 0.60, 1.65);
    cab.castShadow = true;
    g.add(cab);
    for (const dy of [0.70, 0.50]) {
      const dr = new THREE.Mesh(new RoundedBoxGeometry(0.60, 0.16, 0.04, 2, 0.01), matCream);
      dr.position.set(-3.82, dy, 1.16);
      g.add(dr);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), matBrass);
      knob.position.set(-3.82, dy, 1.12);
      g.add(knob);
    }

    // Matching Nordic Study Chair tucked right-back beside desk (doesn't block desk view)
    const chair = new THREE.Group();
    chair.position.set(-4.35, 0, 1.05);
    chair.rotation.y = Math.PI * 0.36;
    g.add(chair);
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.06, 0.58, 3, 0.02), matOak);
    seat.position.y = 0.50;
    seat.castShadow = true;
    chair.add(seat);
    for (const [cx, cz] of [[-0.24, -0.22], [0.24, -0.22], [-0.24, 0.22], [0.24, 0.22]]) {
      const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.020, 0.48, 10), matDarkOak);
      cl.position.set(cx, 0.24, cz);
      cl.castShadow = true;
      chair.add(cl);
    }
    const backRest = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.30, 0.055, 2, 0.018), matCream);
    backRest.position.set(0, 0.88, -0.26);
    chair.add(backRest);
    for (const bx of [-0.20, 0.20]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.40, 8), matDarkOak);
      bar.position.set(bx, 0.70, -0.26);
      chair.add(bar);
    }

    // Articulated Brass & Cream Study Lamp with real warm PointLight
    const lampGrp = new THREE.Group();
    lampGrp.position.set(-4.08, 0.89, 1.98);
    g.add(lampGrp);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.045, 20), matBrass);
    lampBase.castShadow = true;
    lampGrp.add(lampBase);
    const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 10), matBrass);
    arm1.position.set(-0.08, 0.22, -0.02);
    arm1.rotation.z = 0.28;
    lampGrp.add(arm1);
    const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.36, 10), matBrass);
    arm2.position.set(0.04, 0.50, -0.06);
    arm2.rotation.z = -0.68;
    lampGrp.add(arm2);
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.23, 0.22, 20, 1, false),
      new THREE.MeshStandardMaterial({ color: 0xfef5dc, roughness: 0.45, side: THREE.DoubleSide })
    );
    shade.position.set(0.22, 0.52, -0.09);
    shade.rotation.z = -0.35;
    shade.castShadow = true;
    lampGrp.add(shade);
    lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), lampBulbMat);
    bulb.position.set(0.24, 0.43, -0.09);
    lampGrp.add(bulb);
    lampLight = new THREE.PointLight('#ffdf9e', 1.6, 5.2, 1.8);
    lampLight.position.set(-3.65, 1.32, 1.72);
    g.add(lampLight);

    // Open Illustrated Picture Book propped gently toward camera so watercolor pages shine!
    const openBook = new THREE.Group();
    openBook.position.set(-3.12, 1.04, 1.56);
    openBook.rotation.set(-0.42, 0.06, 0);
    g.add(openBook);
    const obCover = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.03, 0.62, 2, 0.008), new THREE.MeshStandardMaterial({ color: 0x0b7285, roughness: 0.55 }));
    obCover.castShadow = true;
    openBook.add(obCover);
    const obPages = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.56),
      new THREE.MeshStandardMaterial({ map: tex.openBookPages, roughness: 0.86 })
    );
    obPages.rotation.x = -Math.PI / 2;
    obPages.position.y = 0.022;
    openBook.add(obPages);

    // Spinning Miniature Classroom Globe cleanly separated in front-right of lamp
    const globeStand = new THREE.Group();
    globeStand.position.set(-3.82, 0.89, 1.28);
    g.add(globeStand);
    const gBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.04, 18), matDarkOak);
    globeStand.add(gBase);
    const gStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 10), matBrass);
    gStem.position.y = 0.07;
    globeStand.add(gStem);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.014, 8, 24, Math.PI), matBrass);
    arc.position.y = 0.31;
    arc.rotation.z = -Math.PI / 2 + 0.35;
    globeStand.add(arc);
    globeMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 24, 18),
      new THREE.MeshStandardMaterial({ map: tex.globeMap, roughness: 0.42, metalness: 0.06 })
    );
    globeMesh.position.y = 0.31;
    globeMesh.castShadow = true;
    globeStand.add(globeMesh);

    // Ceramic Pencil Cup on desk holding 4 pencils
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.072, 0.19, 18),
      new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.32 })
    );
    cup.position.set(-2.32, 0.985, 2.02);
    cup.castShadow = true;
    g.add(cup);
    const cupCols = [0xe03131, 0x2f9e44, 0x1971c2, 0xf08c00];
    for (let i = 0; i < 4; i++) {
      const p = makeColoredPencil(cupCols[i], 0.30);
      p.position.set(-2.32 + Math.cos(i * 1.6) * 0.03, 1.09, 2.02 + Math.sin(i * 1.6) * 0.03);
      p.rotation.set((i % 2 ? 0.18 : -0.15), 0, Math.cos(i * 1.6) * 0.16);
      g.add(p);
    }

    // Glowing Handheld Distraction Tablet on sleek aluminum stand (screen mounted as child -> zero clipping!)
    const tabStand = new THREE.Mesh(
      new RoundedBoxGeometry(0.32, 0.04, 0.24, 2, 0.01),
      new THREE.MeshStandardMaterial({ color: 0xadb5bd, metalness: 0.72, roughness: 0.28 })
    );
    tabStand.position.set(-2.32, 0.91, 1.54);
    g.add(tabStand);
    const tablet = new THREE.Mesh(
      new RoundedBoxGeometry(0.92, 0.62, 0.055, 3, 0.025),
      new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.35, metalness: 0.25 })
    );
    tablet.position.set(-2.32, 1.24, 1.58);
    tablet.rotation.x = 0.14;
    tablet.castShadow = true;
    g.add(tablet);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.54), screenGlowMat);
    scr.position.set(0, 0, -0.030);
    scr.rotation.y = Math.PI;
    tablet.add(scr);
  } else if (roomKey === 'bedroom_play') {
    const bedFrame = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.45, 1.55, 2, 0.03), matWood);
    bedFrame.position.set(-4.3, 0.225, 3.4);
    bedFrame.castShadow = true;
    g.add(bedFrame);
    const quilt = new THREE.Mesh(
      new RoundedBoxGeometry(2.45, 0.36, 1.45, 3, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x74c0fc, roughness: 0.85 })
    );
    quilt.position.set(-4.3, 0.56, 3.4);
    quilt.castShadow = true;
    g.add(quilt);
    const pillow = new THREE.Mesh(new RoundedBoxGeometry(0.65, 0.26, 1.05, 3, 0.08), matCream);
    pillow.position.set(-5.15, 0.80, 3.4);
    g.add(pillow);

    const desk = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.62, 0.95, 2, 0.03), matWood);
    desk.position.set(-2.95, 0.31, 1.45);
    desk.castShadow = true;
    g.add(desk);
    const tvFrame = new THREE.Mesh(
      new RoundedBoxGeometry(1.38, 0.95, 0.14, 2, 0.025),
      new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.45 })
    );
    tvFrame.position.set(-2.95, 1.12, 1.72);
    tvFrame.castShadow = true;
    g.add(tvFrame);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.78), screenGlowMat);
    scr.position.set(-2.95, 1.12, 1.64);
    scr.rotation.y = Math.PI;
    g.add(scr);
  } else if (roomKey === 'living_tv') {
    const sofa = new THREE.Mesh(
      new RoundedBoxGeometry(3.2, 0.68, 1.2, 3, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xffa94d, roughness: 0.85 })
    );
    sofa.position.set(-3.8, 0.34, 3.5);
    sofa.castShadow = true;
    g.add(sofa);
    const sofaBack = new THREE.Mesh(
      new RoundedBoxGeometry(3.2, 1.05, 0.36, 3, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xf76707, roughness: 0.85 })
    );
    sofaBack.position.set(-3.8, 0.82, 4.0);
    g.add(sofaBack);
    const stand = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.56, 0.82, 2, 0.025), matWood);
    stand.position.set(-3.05, 0.28, 1.55);
    g.add(stand);
    const tv = new THREE.Mesh(
      new RoundedBoxGeometry(1.85, 1.15, 0.16, 2, 0.025),
      new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.4 })
    );
    tv.position.set(-3.05, 1.18, 1.72);
    tv.castShadow = true;
    g.add(tv);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.96), screenGlowMat);
    scr.position.set(-3.05, 1.18, 1.63);
    scr.rotation.y = Math.PI;
    g.add(scr);
  } else {
    // kitchen_garden: warm cream counter + stainless basin + distraction tablet
    const counter = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.88, 1.15, 2, 0.03), matCream);
    counter.position.set(-3.3, 0.44, 2.2);
    counter.castShadow = true;
    g.add(counter);
    const counterTop = new THREE.Mesh(new RoundedBoxGeometry(3.28, 0.08, 1.24, 2, 0.02), matOak);
    counterTop.position.set(-3.3, 0.90, 2.2);
    g.add(counterTop);
    const basin = new THREE.Mesh(
      new RoundedBoxGeometry(1.1, 0.12, 0.72, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xc5d5e4, roughness: 0.20, metalness: 0.65 })
    );
    basin.position.set(-3.75, 0.95, 2.2);
    g.add(basin);
    const tablet = new THREE.Mesh(
      new RoundedBoxGeometry(0.9, 0.62, 0.06, 3, 0.025),
      new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.35 })
    );
    tablet.position.set(-2.3, 1.26, 2.35);
    g.add(tablet);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.80, 0.52), screenGlowMat);
    scr.position.set(-2.3, 1.26, 2.31);
    scr.rotation.y = Math.PI;
    g.add(scr);
  }

  // === RIGHT SIDE (SCREEN LEFT: X = +2.65, Z = +1.65): SMOOTH OAK ORGANIZER CHEST ===
  const chestGroup = new THREE.Group();
  chestGroup.position.set(2.65, 0, 1.65);
  g.add(chestGroup);

  const chestBody = new THREE.Mesh(new RoundedBoxGeometry(1.65, 0.88, 1.05, 3, 0.04), isStudy ? matOak : matWood);
  chestBody.position.y = 0.44;
  chestBody.castShadow = true;
  chestBody.receiveShadow = true;
  chestGroup.add(chestBody);
  // Subtle dark-oak corner trims
  for (const [cx, cz] of [[-0.81, -0.50], [0.81, -0.50], [-0.81, 0.50], [0.81, 0.50]]) {
    const trm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.86, 0.08), matDarkOak);
    trm.position.set(cx, 0.43, cz);
    chestGroup.add(trm);
  }
  const chestIn = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.08, 0.84),
    new THREE.MeshBasicMaterial({ color: 0x3b2416 })
  );
  chestIn.position.y = 0.86;
  chestGroup.add(chestIn);
  // Hinged lid pivoting along back edge (+Z)
  const chestLidPivot = new THREE.Group();
  chestLidPivot.position.set(0, 0.88, 0.50);
  chestGroup.add(chestLidPivot);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(1.72, 0.22, 1.12, 3, 0.04), isStudy ? matOak : matWood);
  lid.position.set(0, 0.11, -0.50);
  lid.castShadow = true;
  chestLidPivot.add(lid);
  const brassClasp = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.16, 0.08, 2, 0.015), matBrass);
  brassClasp.position.set(0, 0.04, -1.06);
  chestLidPivot.add(brassClasp);

  // === 14 ANIMATED REALISTIC STUDY SUPPLIES (study_desk) OR SMOOTH BLOCKS (other rooms) ===
  const toyColors = [0xd64545, 0xf2b705, 0x2b8a3e, 0x1c7ed6, 0xe87338, 0x7048e8, 0x15aabf];
  const spineColors = [0xa61e4d, 0xd9480f, 0x2b6e3f, 0x1864ab, 0xc2255c, 0x5f3dc4, 0x0b7285];
  const toys = [];
  for (let i = 0; i < 14; i++) {
    let mesh;
    let sy = 0.26;
    let sx = 0.30;
    let sz = 0.30;
    let scatRotX = 0;
    let scatRotZ = 0;
    let bRotX = 0;
    let bRotZ = 0;
    let scatX, scatY, scatZ, rotY, bX, bY, bZ;

    if (isStudy) {
      if (i < 6) {
        // 6 realistic beveled hardcover notebooks / study books!
        sx = 0.42 + (i % 2) * 0.06;
        sy = 0.11 + (i % 3) * 0.02;
        sz = 0.54 + (i % 2) * 0.05;
        mesh = makeRealisticBook(toyColors[i], spineColors[i], sx, sy, sz, matPaper, matBrass);
        const angle = (i / 6) * Math.PI * 2 + 0.45;
        const rad = 0.85 + (i % 2) * 0.42;
        scatX = -0.35 + Math.cos(angle) * rad;
        scatZ = 0.96 + Math.sin(angle) * rad * 0.62;
        scatY = sy * 0.5 + 0.04;
        rotY = (rng() - 0.5) * 1.4;

        // Branch B: tall wobbly "Núi Bài Tập" (homework tower) cleanly between Chú Đầu Hộp & Bé Cún Vàng!
        bX = 0.52 + (rng() - 0.5) * 0.08;
        bZ = 0.86 + (rng() - 0.5) * 0.08;
        bY = 0.09 + i * 0.125;
      } else if (i < 12) {
        // 6 realistic hexagonal colored pencils lying flat on floor/rug!
        const pIdx = i - 6;
        mesh = makeColoredPencil(toyColors[pIdx], 0.48);
        sx = 0.48; sy = 0.06; sz = 0.06;
        scatRotZ = Math.PI / 2;
        bRotZ = Math.PI / 2;
        const angle = (pIdx / 6) * Math.PI * 2 + 0.18;
        const rad = 1.25 + (pIdx % 2) * 0.35;
        scatX = -0.25 + Math.cos(angle) * rad;
        scatZ = 0.78 + Math.sin(angle) * rad * 0.68;
        scatY = 0.072;
        rotY = rng() * Math.PI;
        bX = -0.9 + (pIdx * 0.42) + (rng() - 0.5) * 0.18;
        bZ = 0.35 + (pIdx % 2) * 0.48;
        bY = 0.072;
      } else if (i === 12) {
        // Realistic wooden ruler with printed tick lines
        sx = 0.72; sy = 0.024; sz = 0.12;
        mesh = new THREE.Mesh(
          new RoundedBoxGeometry(sx, sy, sz, 2, 0.006),
          new THREE.MeshStandardMaterial({ map: tex.rulerTex, roughness: 0.55 })
        );
        mesh.castShadow = true;
        scatX = -0.95; scatZ = 0.45; scatY = 0.052; rotY = 0.42;
        bX = -0.78; bZ = 0.48; bY = 0.052;
      } else {
        // White & blue rubber eraser
        sx = 0.24; sy = 0.085; sz = 0.14;
        const erGrp = new THREE.Group();
        const whiteHalf = new THREE.Mesh(
          new RoundedBoxGeometry(0.16, sy, sz, 2, 0.015),
          new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.85 })
        );
        whiteHalf.position.x = -0.04;
        whiteHalf.castShadow = true;
        const blueSleeve = new THREE.Mesh(
          new RoundedBoxGeometry(0.10, sy + 0.008, sz + 0.008, 2, 0.015),
          new THREE.MeshStandardMaterial({ color: 0x339af0, roughness: 0.62 })
        );
        blueSleeve.position.x = 0.07;
        blueSleeve.castShadow = true;
        erGrp.add(whiteHalf, blueSleeve);
        mesh = erGrp;
        scatX = 0.28; scatZ = 0.38; scatY = 0.082; rotY = -0.35;
        bX = 0.12; bZ = 0.30; bY = 0.082;
      }
    } else {
      // Smooth rounded toy blocks for bedroom_play / living_tv / kitchen_garden
      const col = toyColors[i % toyColors.length];
      const m = new THREE.MeshStandardMaterial({ map: tex.toyTile, color: col, roughness: 0.46 });
      sx = 0.28 + (i % 3) * 0.08;
      sy = i % 4 === 0 ? 0.22 : 0.30 + (i % 2) * 0.08;
      sz = 0.28 + ((i + 1) % 3) * 0.07;
      mesh = new THREE.Mesh(new RoundedBoxGeometry(sx, sy, sz, 3, 0.03), m);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const angle = (i / 14) * Math.PI * 2 + 0.35;
      const rad = 0.85 + (i % 3) * 0.55;
      scatX = -0.35 + Math.cos(angle) * rad;
      scatZ = 0.95 + Math.sin(angle) * rad * 0.65;
      scatY = sy * 0.5 + 0.04;
      rotY = rng() * Math.PI;
      bX = i < 5 ? (0.55 + Math.cos(i * 1.2) * 0.28) : (-0.35 + (rng() - 0.5) * 2.2);
      bZ = i < 5 ? (0.65 + Math.sin(i * 1.2) * 0.25) : (0.55 + (rng() - 0.5) * 1.5);
      bY = i < 5 ? (sy * 0.5 + (i % 2) * 0.34) : sy * 0.5;
    }

    g.add(mesh);
    toys.push({
      mesh,
      sx, sy, sz,
      scatX, scatY, scatZ,
      scatRotX, scatRotZ,
      rotY,
      bX, bY, bZ,
      bRotX, bRotZ,
      slotIdx: i,
    });
  }

  // === 3D SPINNING GOLDEN STAR ("Ngôi Sao Tự Lập") ===
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffd43b,
    emissive: new THREE.Color(0xff9f1c),
    emissiveIntensity: 0.72,
    metalness: 0.68,
    roughness: 0.20,
  });
  const starGroup = new THREE.Group();
  starGroup.position.set(0.0, 2.7, 1.0);
  const starMesh = makeStarMesh(starMat);
  starGroup.add(starMesh);
  const starHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glowStar,
      color: 0xffde59,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  starHalo.scale.set(2.5, 2.5, 1);
  starGroup.add(starHalo);
  starGroup.visible = false;
  g.add(starGroup);

  // === 48 CELEBRATORY CONFETTI PARTICLES ===
  const confGroup = new THREE.Group();
  g.add(confGroup);
  const confetti = [];
  const confGeo = new THREE.BoxGeometry(0.11, 0.11, 0.03);
  for (let i = 0; i < 48; i++) {
    const cm = new THREE.MeshBasicMaterial({ color: toyColors[i % toyColors.length] });
    const mesh = new THREE.Mesh(confGeo, cm);
    mesh.visible = false;
    confGroup.add(mesh);
    confetti.push({
      mesh,
      ang: rng() * Math.PI * 2,
      rad: 0.6 + rng() * 2.8,
      speed: 1.8 + rng() * 2.2,
      ph: rng() * 10.0,
      spin: 3.0 + rng() * 5.0,
    });
  }

  // === REALISTIC NATURAL LIGHTING & 1024x1024 SOFT SHADOWS ===
  const hemiLight = new THREE.HemisphereLight('#f5fbff', '#c9a679', 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff3d4', 2.05);
  sunLight.position.set(-4.8, 8.8, -3.5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 26;
  sunLight.shadow.camera.left = -8;
  sunLight.shadow.camera.right = 8;
  sunLight.shadow.camera.top = 8;
  sunLight.shadow.camera.bottom = -6;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.025;
  sunLight.shadow.radius = 2.5;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight('#bfe4ff', 0.62);
  fillLight.position.set(6.5, 4.8, -6.5);
  scene.add(fillLight);

  // Warm golden back-rim light pouring through the conservatory window
  const rimLight = new THREE.DirectionalLight('#ffe8b6', hasPanorama ? 0.78 : 0.42);
  rimLight.position.set(-1.5, 4.5, 7.5);
  scene.add(rimLight);

  return {
    toys,
    chestLidPivot,
    starGroup,
    starMesh,
    starHalo,
    confetti,
    skyMat,
    screenGlowMat,
    hemiLight,
    sunLight,
    fillLight,
    flowers,
    flowerMat,
    clouds,
    chestWorld: new THREE.Vector3(2.65, 0.92, 1.65),
    updateMood(t, duskAmount, victoryGlow) {
      // Clouds drift smoothly
      for (const cl of clouds) {
        if (cl.is3D) {
          let cx = cl.bx + ((t * cl.sp) % 18.0) - 6.0;
          if (cx > 11.0) cx -= 22.0;
          cl.mesh.position.x = cx;
        } else {
          let cx = cl.bx + ((t * cl.sp) % 2.1) - 0.8;
          if (cx > -1.35) cx -= 2.2;
          cl.mesh.position.x = cx;
        }
      }
      // Gentle breeze swaying outdoor trees
      for (const tr of swayTrees) {
        tr.canopy.rotation.z = Math.sin(t * 1.45 + tr.phase) * 0.032;
        tr.canopy.rotation.x = Math.cos(t * 1.15 + tr.phase) * 0.018;
      }
      // Slow gentle classroom globe spin
      if (globeMesh) {
        globeMesh.rotation.y = t * 0.35;
      }

      // Sky & sunlight shift gracefully: bright morning -> warm golden-amber dusk (Branch B) -> radiant sunny glow (Branch A)
      const dayTint = new THREE.Color('#ffffff');
      const duskTint = new THREE.Color('#b697b8');
      const winTint = new THREE.Color('#fff9e6');
      skyMat.color.copy(dayTint).lerp(duskTint, duskAmount * 0.85).lerp(winTint, victoryGlow * 0.25);

      sunLight.color
        .set('#fff3d4')
        .lerp(new THREE.Color('#ffb58a'), duskAmount * 0.55)
        .lerp(new THREE.Color('#ffe89e'), victoryGlow * 0.35);
      sunLight.intensity = 2.05 - duskAmount * 0.72 + victoryGlow * 0.48;
      hemiLight.intensity = 1.05 - duskAmount * 0.34 + victoryGlow * 0.28;
      rimLight.intensity = (hasPanorama ? 0.78 : 0.42) - duskAmount * 0.25 + victoryGlow * 0.30;

      if (lampLight) {
        lampLight.intensity = 1.6 + duskAmount * 1.4 + victoryGlow * 0.3;
      }
      if (lampBulbMat) {
        lampBulbMat.color.set('#fff3b0').lerp(new THREE.Color('#ffe082'), duskAmount * 0.5);
      }

      for (const sb of sunbeams) {
        sb.mat.opacity = Math.max(0.02, sb.baseOp * (1.0 - duskAmount * 0.80 + victoryGlow * 0.35));
      }

      if (scene.fog) {
        const dayFog = new THREE.Color('#dff1ff');
        const duskFog = new THREE.Color('#d4b4a8');
        scene.fog.color.copy(dayFog).lerp(duskFog, duskAmount * 0.6);
      }

      // Flowers perk up & glow gently in tidy victory!
      for (const fl of flowers) {
        const sc = 1.0 + victoryGlow * 0.42 + Math.sin(t * 4.0) * victoryGlow * 0.08;
        fl.scale.set(sc, sc, sc);
      }
      flowerMat.emissiveIntensity = 0.18 + victoryGlow * 0.62;
    },
  };
}
