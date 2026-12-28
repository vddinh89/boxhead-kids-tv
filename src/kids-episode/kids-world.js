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

/**
 * Builds one of 4 bright sunny 3D Voxel Rooms:
 *   bedroom_play | living_tv | study_desk | kitchen_garden
 */
export function buildKidsRoom(scene, tex, roomKey = 'bedroom_play') {
  const rng = mulberry32(roomKey.length * 913 + roomKey.charCodeAt(0) * 17);
  const g = new THREE.Group();
  scene.add(g);

  // Room dimensions: X in [-6, 6], Z in [-3, 5], Y in [0, 5.6]
  const matFloor = new THREE.MeshStandardMaterial({ map: tex.woodFloor, roughness: 0.80 });
  const matWall = new THREE.MeshStandardMaterial({ map: tex.plasterWall, roughness: 0.90 });
  const matAccent = new THREE.MeshStandardMaterial({ map: tex.accentWall, roughness: 0.88 });
  const matRug = new THREE.MeshStandardMaterial({ map: tex.rugTex, roughness: 0.95 });
  const matWood = new THREE.MeshStandardMaterial({ map: tex.woodChest, roughness: 0.72 });
  const matCream = new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.75 });
  const matScreen = new THREE.MeshStandardMaterial({
    map: tex.screenGame,
    emissive: new THREE.Color(0x5c7cfa),
    emissiveMap: tex.screenGame,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  const matToyBase = new THREE.MeshStandardMaterial({ map: tex.toyTile, roughness: 0.58 });

  // Floor & Walls
  const floor = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.2, 10.0), matFloor);
  floor.position.set(0, -0.1, 1.0);
  floor.receiveShadow = true;
  g.add(floor);

  // Colorful woven center rug
  const rug = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.04, 4.4), matRug);
  rug.position.set(0, 0.02, 1.15);
  rug.receiveShadow = true;
  g.add(rug);

  // Back wall (Z = 4.6)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(13.0, 5.8, 0.25), matWall);
  backWall.position.set(0, 2.9, 4.72);
  backWall.receiveShadow = true;
  g.add(backWall);

  // Wainscot lower accent strip
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(12.8, 1.45, 0.08), matAccent);
  wainscot.position.set(0, 0.72, 4.56);
  wainscot.receiveShadow = true;
  g.add(wainscot);

  // Left & Right side walls (open front camera side -Z)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 5.8, 10.0), matAccent);
  leftWall.position.set(-6.4, 2.9, 0.8);
  leftWall.receiveShadow = true;
  g.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 5.8, 10.0), matWall);
  rightWall.position.set(6.4, 2.9, 0.8);
  rightWall.receiveShadow = true;
  g.add(rightWall);

  // Ceiling baseboard molding
  const mold = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.16, 0.16), matCream);
  mold.position.set(0, 5.4, 4.55);
  g.add(mold);

  // Cozy Sunny Window on Back Wall (clearly in front of backWall surface z=4.595 facing -Z camera)
  const skyMat = new THREE.MeshBasicMaterial({ color: 0x4dabf7 });
  const winPane = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 1.95), skyMat);
  winPane.position.set(-2.3, 3.05, 4.54);
  winPane.rotation.y = Math.PI;
  g.add(winPane);

  // Drifting voxel clouds inside window frame
  const clouds = [];
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 3; i++) {
    const cl = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.03), cloudMat);
    cl.position.set(-3.0 + i * 0.7, 3.1 + (i % 2) * 0.35, 4.515);
    g.add(cl);
    clouds.push({ mesh: cl, bx: -2.9 + i * 0.75, sp: 0.18 + i * 0.07 });
  }
  // Crisp white window frame & mullions
  for (const [fx, fy, fw, fh] of [
    [-2.3, 4.05, 2.92, 0.16], [-2.3, 2.05, 2.92, 0.16],
    [-3.68, 3.05, 0.16, 2.15], [-0.92, 3.05, 0.16, 2.15],
    [-2.3, 3.05, 0.09, 1.95], [-2.3, 3.05, 2.65, 0.09],
  ]) {
    const fm = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.10), matCream);
    fm.position.set(fx, fy, 4.49);
    g.add(fm);
  }

  // Dynamic Vietnamese Room Wall Signboard (X = 2.05, Y = 3.65, facing -Z)
  const signBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(2.95, 0.74),
    new THREE.MeshBasicMaterial({ map: tex.wallSign })
  );
  signBoard.position.set(2.05, 3.65, 4.55);
  signBoard.rotation.y = Math.PI;
  g.add(signBoard);

  // Cute potted voxel plant in right corner (blooms brighter in Branch A!)
  const pot = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.56, 0.68),
    new THREE.MeshStandardMaterial({ color: 0xe8590c, roughness: 0.72 })
  );
  pot.position.set(4.95, 0.28, 3.55);
  pot.castShadow = true;
  g.add(pot);
  const foliageGroup = new THREE.Group();
  foliageGroup.position.set(4.95, 0.85, 3.55);
  g.add(foliageGroup);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x40c057, roughness: 0.7 });
  for (const [lx, ly, lz, s] of [[0, 0, 0, 0.58], [-0.24, 0.28, 0.1, 0.38], [0.22, 0.34, -0.08, 0.42]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), leafMat);
    m.position.set(lx, ly, lz);
    m.castShadow = true;
    foliageGroup.add(m);
  }
  const flowerMat = new THREE.MeshStandardMaterial({
    color: 0xffd43b,
    emissive: new THREE.Color(0xff922b),
    emissiveIntensity: 0.15,
  });
  const flowers = [];
  for (const [fx, fy, fz] of [[-0.18, 0.56, 0.12], [0.18, 0.62, -0.06], [0.0, 0.72, 0.18]]) {
    const fl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), flowerMat);
    fl.position.set(fx, fy, fz);
    foliageGroup.add(fl);
    flowers.push(fl);
  }

  // --- ROOM-SPECIFIC HERO FURNITURE ---
  // Left side (X ~ -3.2): Temptation station (Game Console / TV / Tablet / Sink Mess)
  const screenGlowMat = matScreen;
  const screenStand = new THREE.Group();
  g.add(screenStand);

  if (roomKey === 'bedroom_play') {
    // Cozy voxel bed at far left-back
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 1.55), matWood);
    bedFrame.position.set(-4.3, 0.225, 3.4);
    bedFrame.castShadow = true;
    g.add(bedFrame);
    const quilt = new THREE.Mesh(
      new THREE.BoxGeometry(2.45, 0.36, 1.45),
      new THREE.MeshStandardMaterial({ color: 0x74c0fc, roughness: 0.85 })
    );
    quilt.position.set(-4.3, 0.56, 3.4);
    quilt.castShadow = true;
    g.add(quilt);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.26, 1.05), matCream);
    pillow.position.set(-5.15, 0.80, 3.4);
    g.add(pillow);

    // Glowing game console monitor on cute low desk at (-2.85, 0, 1.4)
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.62, 0.95), matWood);
    desk.position.set(-2.95, 0.31, 1.45);
    desk.castShadow = true;
    g.add(desk);
    const tvFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.95, 0.14),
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
    // Cozy sofa at back-left
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.68, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xffa94d, roughness: 0.85 })
    );
    sofa.position.set(-3.8, 0.34, 3.5);
    sofa.castShadow = true;
    g.add(sofa);
    const sofaBack = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.05, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xf76707, roughness: 0.85 })
    );
    sofaBack.position.set(-3.8, 0.82, 4.0);
    g.add(sofaBack);
    // Big glowing TV at left-front
    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.56, 0.82), matWood);
    stand.position.set(-3.05, 0.28, 1.55);
    g.add(stand);
    const tv = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 1.15, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.4 })
    );
    tv.position.set(-3.05, 1.18, 1.72);
    tv.castShadow = true;
    g.add(tv);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.96), screenGlowMat);
    scr.position.set(-3.05, 1.18, 1.63);
    scr.rotation.y = Math.PI;
    g.add(scr);
  } else if (roomKey === 'study_desk') {
    // Bright study desk + glowing distraction tablet + bookshelf
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.78, 1.15), matWood);
    desk.position.set(-3.1, 0.39, 1.65);
    desk.castShadow = true;
    g.add(desk);
    const bookStack = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.38, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x339af0, roughness: 0.65 })
    );
    bookStack.position.set(-3.85, 0.98, 1.65);
    g.add(bookStack);
    const tablet = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.68, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x2b2d42 })
    );
    tablet.position.set(-2.55, 1.12, 1.85);
    tablet.rotation.x = -0.22;
    g.add(tablet);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.56), screenGlowMat);
    scr.position.set(-2.55, 1.12, 1.80);
    scr.rotation.y = Math.PI;
    scr.rotation.x = 0.22;
    g.add(scr);
  } else {
    // kitchen_garden: tiled counter + sink + glowing tablet distraction
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.88, 1.15), matCream);
    counter.position.set(-3.3, 0.44, 2.2);
    counter.castShadow = true;
    g.add(counter);
    const basin = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.12, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x74c0fc, roughness: 0.15, metalness: 0.3 })
    );
    basin.position.set(-3.75, 0.90, 2.2);
    g.add(basin);
    const tablet = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.62, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x2b2d42 })
    );
    tablet.position.set(-2.3, 1.22, 2.35);
    g.add(tablet);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.80, 0.52), screenGlowMat);
    scr.position.set(-2.3, 1.22, 2.30);
    scr.rotation.y = Math.PI;
    g.add(scr);
  }

  // Right side (X = 2.65, Z = 1.65): Wooden Toy Chest / Tidy Basket with HINGED LID!
  const chestGroup = new THREE.Group();
  chestGroup.position.set(2.65, 0, 1.65);
  g.add(chestGroup);

  const chestBody = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.88, 1.05), matWood);
  chestBody.position.y = 0.44;
  chestBody.castShadow = true;
  chestBody.receiveShadow = true;
  chestGroup.add(chestBody);
  // Dark hollow interior shown when lid opens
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
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.22, 1.12), matWood);
  lid.position.set(0, 0.11, -0.50);
  lid.castShadow = true;
  chestLidPivot.add(lid);
  const goldTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.18, 0.10),
    new THREE.MeshStandardMaterial({ color: 0xffd43b, metalness: 0.65, roughness: 0.28 })
  );
  goldTrim.position.set(0, 0.04, -1.04);
  chestLidPivot.add(goldTrim);

  // Cute decorative wall shelf on right-back wall with pastel books
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.48), matCream);
  shelf.position.set(2.2, 2.55, 4.4);
  g.add(shelf);
  const bookCols = [0xff6b6b, 0xffd43b, 0x51cf66, 0x339af0, 0xcc5de8];
  for (let i = 0; i < 5; i++) {
    const bk = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.46 + (i % 2) * 0.12, 0.34),
      new THREE.MeshStandardMaterial({ color: bookCols[i], roughness: 0.7 })
    );
    bk.position.set(1.45 + i * 0.32, 2.86 + (i % 2) * 0.06, 4.4);
    g.add(bk);
  }

  // --- 14 ANIMATED COLORFUL VOXEL TOYS / CLUTTER PROPS ---
  const toyColors = [0xff595e, 0xffca3a, 0x1982c4, 0x8ac926, 0xff924c, 0x9b5de5, 0x4cc9f0];
  const toys = [];
  for (let i = 0; i < 14; i++) {
    const col = toyColors[i % toyColors.length];
    const m = new THREE.MeshStandardMaterial({ map: tex.toyTile, color: col, roughness: 0.52 });
    const sx = 0.28 + (i % 3) * 0.08;
    const sy = i % 4 === 0 ? 0.22 : 0.30 + (i % 2) * 0.08;
    const sz = 0.28 + ((i + 1) % 3) * 0.07;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);

    // Deterministic playful scatter positions across center rug
    const angle = (i / 14) * Math.PI * 2 + 0.35;
    const rad = 0.85 + (i % 3) * 0.55;
    const scatX = -0.35 + Math.cos(angle) * rad;
    const scatZ = 0.95 + Math.sin(angle) * rad * 0.65;

    // Funny extra pile target around Chú Đầu Hộp & Bé Cún Vàng in Branch B
    const bX = i < 5 ? (1.15 + Math.cos(i * 1.2) * 0.34) : (-0.35 + (rng() - 0.5) * 2.2);
    const bZ = i < 5 ? (0.45 + Math.sin(i * 1.2) * 0.30) : (0.55 + (rng() - 0.5) * 1.5);
    const bY = i < 5 ? (sy * 0.5 + (i % 2) * 0.34) : sy * 0.5;

    toys.push({
      mesh,
      sx, sy, sz,
      scatX,
      scatY: sy * 0.5 + 0.04,
      scatZ,
      rotY: rng() * Math.PI,
      bX, bY, bZ,
      slotIdx: i,
    });
  }

  // --- 3D SPINNING GOLDEN STAR ("Ngôi Sao Tự Lập") ---
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffd43b,
    emissive: new THREE.Color(0xff9f1c),
    emissiveIntensity: 0.72,
    metalness: 0.65,
    roughness: 0.22,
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
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  starHalo.scale.set(2.6, 2.6, 1);
  starGroup.add(starHalo);
  starGroup.visible = false;
  g.add(starGroup);

  // --- 48 CELEBRATORY CONFETTI / SPARKLE PARTICLES ---
  const confGroup = new THREE.Group();
  g.add(confGroup);
  const confetti = [];
  const confGeo = new THREE.BoxGeometry(0.11, 0.11, 0.04);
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

  // --- BRIGHT CHEERFUL LIGHTING (NO UnrealBloomPass -> 3-4x faster!) ---
  const hemiLight = new THREE.HemisphereLight('#fffdf5', '#d9a773', 1.25);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff2cc', 1.85);
  sunLight.position.set(-4.5, 9.5, -5.0);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(512, 512);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 24;
  sunLight.shadow.camera.left = -8;
  sunLight.shadow.camera.right = 8;
  sunLight.shadow.camera.top = 8;
  sunLight.shadow.camera.bottom = -6;
  sunLight.shadow.bias = -0.0008;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight('#c5e8ff', 0.65);
  fillLight.position.set(6, 5, -7);
  scene.add(fillLight);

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
      // Clouds drift cheerfully past sunny window
      for (const cl of clouds) {
        let cx = cl.bx + ((t * cl.sp) % 2.1) - 0.8;
        if (cx > -1.35) cx -= 2.2;
        cl.mesh.position.x = cx;
      }
      // Sky shifts blue -> warm dusky purple in Branch B -> bright sunny gold in Branch A!
      const dayCol = new THREE.Color('#74c0fc');
      const duskCol = new THREE.Color('#6f5a99');
      const winCol = new THREE.Color('#a5f3fc');
      skyMat.color.copy(dayCol).lerp(duskCol, duskAmount).lerp(winCol, victoryGlow * 0.55);

      sunLight.color.setHex(0xfff2cc).lerp(new THREE.Color('#d2b4ff'), duskAmount * 0.55).lerp(new THREE.Color('#ffe066'), victoryGlow * 0.45);
      sunLight.intensity = 1.85 - duskAmount * 0.65 + victoryGlow * 0.55;
      hemiLight.intensity = 1.25 - duskAmount * 0.35 + victoryGlow * 0.30;

      // Flowers perk up & glow gently in tidy victory!
      for (const fl of flowers) {
        const sc = 1.0 + victoryGlow * 0.45 + Math.sin(t * 4.0) * victoryGlow * 0.08;
        fl.scale.set(sc, sc, sc);
      }
      flowerMat.emissiveIntensity = 0.15 + victoryGlow * 0.65;
    },
  };
}
