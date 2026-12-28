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

class VoxelBatcher {
  constructor(geo, mat, capacity, castShadow = true, receiveShadow = true) {
    this.mesh = new THREE.InstancedMesh(geo, mat, capacity);
    this.mesh.castShadow = castShadow;
    this.mesh.receiveShadow = receiveShadow;
    this.count = 0;
    this.dummy = new THREE.Object3D();
    this.tmpColor = new THREE.Color();
    this.capacity = capacity;
  }

  add(x, y, z, sx = 1, sy = 1, sz = 1, tint = 0xffffff, rx = 0, ry = 0, rz = 0) {
    if (this.count >= this.capacity) {
      console.warn('VoxelBatcher capacity exceeded', this.capacity);
      return;
    }
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(rx, ry, rz);
    this.dummy.scale.set(sx, sy, sz);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(this.count, this.dummy.matrix);
    this.tmpColor.setHex(tint);
    this.mesh.setColorAt(this.count, this.tmpColor);
    this.count++;
  }

  finalize() {
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    return this.mesh;
  }
}

/** Exact ground height along the promenade so stickman & dog never float or clip */
export function groundHeightAt(x, z = 1.0) {
  if (x <= -5.0) return 1.0;
  if (x <= -4.4) return 0.66;
  if (x <= -3.8) return 0.33;
  return 0.0;
}

function buildGearGroup(teethCount, radius, thickness, mat, centerMat) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.84, radius * 0.84, thickness, 12),
    mat
  );
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 1.45, radius * 0.28, thickness * 1.06),
    centerMat
  );
  g.add(rim);
  const rim2 = rim.clone();
  rim2.rotation.z = Math.PI / 2;
  g.add(rim2);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.30, radius * 0.30, thickness * 1.35, 8),
    centerMat
  );
  hub.rotation.x = Math.PI / 2;
  g.add(hub);

  const toothW = (2 * Math.PI * radius) / (teethCount * 2.15);
  const toothH = radius * 0.34;
  const toothGeo = new THREE.BoxGeometry(toothW, toothH, thickness * 0.92);
  for (let i = 0; i < teethCount; i++) {
    const a = (i / teethCount) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, mat);
    t.position.set(Math.cos(a) * (radius * 0.88), Math.sin(a) * (radius * 0.88), 0);
    t.rotation.z = a - Math.PI / 2;
    t.castShadow = true;
    g.add(t);
  }
  return g;
}

export function buildHoiAnWorld(scene, textures, timeline) {
  const rng = mulberry32(2026);
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // Materials
  const matOchre = new THREE.MeshStandardMaterial({ map: textures.ochreWall, roughness: 0.92 });
  const matRoof = new THREE.MeshStandardMaterial({ map: textures.terracottaRoof, roughness: 0.86 });
  const matCobble = new THREE.MeshStandardMaterial({ map: textures.cobblestone, roughness: 0.84, metalness: 0.06 });
  const matTeak = new THREE.MeshStandardMaterial({ map: textures.teakWood, roughness: 0.82 });
  const matCrimson = new THREE.MeshStandardMaterial({ map: textures.crimsonWood, roughness: 0.72 });
  const matStone = new THREE.MeshStandardMaterial({ map: textures.stoneBrick, roughness: 0.90 });
  const matFoliage = new THREE.MeshStandardMaterial({ map: textures.foliage, roughness: 0.88 });
  const matBougain = new THREE.MeshStandardMaterial({ map: textures.bougainvillea, roughness: 0.85 });
  const matMarigold = new THREE.MeshStandardMaterial({ map: textures.marigold, roughness: 0.82 });
  const matShutter = new THREE.MeshStandardMaterial({ map: textures.shutter, roughness: 0.85 });
  const matHat = new THREE.MeshStandardMaterial({ color: 0xe6cfa0, roughness: 0.88 });
  const matSkyline = new THREE.MeshStandardMaterial({ color: 0x2a243d, roughness: 1.0 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xc9963b, metalness: 0.65, roughness: 0.35 });
  const matRedLacquer = new THREE.MeshStandardMaterial({ color: 0xc82b24, roughness: 0.42, metalness: 0.12 });

  const box1 = new THREE.BoxGeometry(1, 1, 1);

  const bOchre = new VoxelBatcher(box1, matOchre, 1400, true, true);
  const bRoof = new VoxelBatcher(box1, matRoof, 1200, true, true);
  const bCobble = new VoxelBatcher(box1, matCobble, 1600, false, true);
  const bTeak = new VoxelBatcher(box1, matTeak, 800, true, true);
  const bCrimson = new VoxelBatcher(box1, matCrimson, 400, true, true);
  const bStone = new VoxelBatcher(box1, matStone, 900, true, true);
  const bFoliage = new VoxelBatcher(box1, matFoliage, 600, true, true);
  const bBougain = new VoxelBatcher(box1, matBougain, 500, true, true);
  const bMarigold = new VoxelBatcher(box1, matMarigold, 250, true, true);
  const bShutter = new VoxelBatcher(box1, matShutter, 200, false, true);
  const bSkyline = new VoxelBatcher(box1, matSkyline, 120, false, false);

  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const ochreTints = [0xffffff, 0xf7e3bb, 0xffd78c, 0xefd08a];
  const stoneTints = [0xffffff, 0xe8e4dc, 0xd8d3cb, 0xcfcfc4];
  const roofTints = [0xffffff, 0xf2dcd4, 0xdcc0b8];

  // --- 1. SKY DOME (smooth sunset -> indigo lantern dusk shader) ---
  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#3C4D7B') },
    uMidColor: { value: new THREE.Color('#C96F5F') },
    uBotColor: { value: new THREE.Color('#F7B267') },
    uStars: { value: 0.0 },
  };
  const skyGeo = new THREE.SphereGeometry(75, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBotColor;
      uniform float uStars;
      varying vec3 vWorldPos;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      void main() {
        float h = clamp(normalize(vWorldPos).y, -0.1, 1.0);
        vec3 col = mix(uBotColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));
        // Subtle warm sunset glow disk behind Chùa Cầu horizon (+X, +Z)
        float sunGlow = pow(max(0.0, dot(normalize(vWorldPos), normalize(vec3(0.45, 0.14, 0.88)))), 18.0);
        col += vec3(1.0, 0.68, 0.34) * sunGlow * (1.0 - uStars * 0.88) * 0.48;
        // Delicate pinpoint twinkling stars appear as dusk deepens
        vec2 grid = floor(vWorldPos.xz * 6.5 + vWorldPos.y * 8.5);
        float s = hash(grid);
        if (h > 0.22 && s > 0.9965) {
          col += vec3(1.0, 0.96, 0.86) * uStars * 0.9;
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // --- 2. COBBLESTONE PROMENADE, RAISED TERRACE, STEPS & EMBANKMENT ---
  for (let x = -16; x <= 14; x++) {
    for (let z = -1; z <= 10; z++) {
      // Main lower quay at Y = 0 (extends behind shophouses so alleys never show sky!)
      bCobble.add(x, -0.5, z, 1, 1, 1, pick(stoneTints));
      // Stone embankment wall down to river bed (-1.5)
      if (z === -1) {
        bStone.add(x, -1.25, -1.5, 1, 1.5, 0.55, pick(stoneTints));
        // Low coping stone edge along water quay (leave x===0 clear for Shot 5 characters)
        if (x % 4 === 0 && x !== 0 && x !== 8 && x !== 12 && x >= -14 && x <= 7) {
          bStone.add(x, 0.22 + (x <= -5 ? 1.0 : 0.0), -1.45, 0.48, 0.44, 0.48, 0xe8e2d6);
        }
      }
      // Raised terrace on left (X <= -5, top surface Y = 1.0)
      if (x <= -5 && z >= -1 && z <= 10) {
        bCobble.add(x, 0.5, z, 1, 1, 1, pick(stoneTints));
      }
    }
  }
  // Descending stone steps at X = -4.7 .. -3.8
  for (let z = -1; z <= 5; z++) {
    bStone.add(-4.7, 0.33, z, 0.62, 0.66, 1, pick(stoneTints));
    bStone.add(-4.1, 0.165, z, 0.62, 0.33, 1, pick(stoneTints));
  }

  // Shallow reflective rainwater puddle (clear jump obstacle in Shot 2!)
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x3b6a88,
    roughness: 0.10,
    metalness: 0.72,
    transparent: true,
    opacity: 0.85,
  });
  const puddleMesh = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.03, 2.35), puddleMat);
  puddleMesh.position.set(-2.25, 0.015, 1.15);
  puddleMesh.receiveShadow = true;
  worldGroup.add(puddleMesh);
  // Subtle wet mud/stone rim blocks around puddle
  for (const [px, pz, sx, sz] of [
    [-2.25, -0.05, 1.9, 0.18],
    [-2.25, 2.35, 1.9, 0.18],
    [-3.15, 1.15, 0.18, 2.45],
    [-1.35, 1.15, 0.18, 2.45],
  ]) {
    bStone.add(px, 0.02, pz, sx, 0.04, sz, 0x7b7870);
  }

  // --- 3. SÔNG HOÀI (Animated Voxel River) ---
  const waterGeo = new THREE.PlaneGeometry(54, 18, 32, 10);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    map: textures.waterTile,
    color: 0x2f6084,
    roughness: 0.18,
    metalness: 0.55,
    emissive: new THREE.Color(0x132436),
    emissiveIntensity: 0.35,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(2, -1.12, -10.5);
  waterMesh.receiveShadow = true;
  worldGroup.add(waterMesh);
  const waterBaseY = waterGeo.attributes.position.array.slice();

  // Opposite bank low silhouettes (far side of Sông Hoài)
  for (let i = -24; i <= 26; i += 2.2) {
    const h = 1.6 + rng() * 2.8;
    bSkyline.add(i, -0.4 + h * 0.5, -19.5 - rng() * 4, 2.1, h, 2.5, 0x262138);
    if (rng() > 0.4) {
      bSkyline.add(i, -0.4 + h + 0.45, -19.5 - rng() * 4, 2.6, 0.7, 3.0, 0x322638);
    }
  }
  // Distant misty town behind shophouses (grounded at y=-2.0 so nothing floats!)
  for (let i = -22; i <= 24; i += 3.0) {
    const h = 7.5 + rng() * 5.0;
    bSkyline.add(i, -2.0 + h * 0.5, 19.0 + rng() * 5.0, 2.9, h, 3.2, 0x332b47);
  }

  // --- 4. THREE HỘI AN 2-STORY ANCIENT SHOPHOUSES ---
  function addShophouse(xStart, width, baseY, floorsH, awningColor) {
    const zFront = 5.2;
    const depth = 6.5;
    // Lower & upper ochre walls
    for (let x = xStart; x < xStart + width; x++) {
      for (let y = baseY; y < baseY + floorsH; y++) {
        // Front facade
        bOchre.add(x, y + 0.5, zFront, 1, 1, 1, pick(ochreTints));
        // Side end walls
        if (x === xStart || x === xStart + width - 1) {
          for (let z = zFront + 1; z < zFront + depth; z++) {
            bOchre.add(x, y + 0.5, z, 1, 1, 1, pick(ochreTints));
          }
        }
      }
      // Solid interior dark backing behind doors/windows
      bTeak.add(x, baseY + 1.5, zFront + 1.1, 1, 3.0, 0.3, 0x2c1b13);
    }
    // Lower timber shop doorway + wooden pillars
    const midX = xStart + Math.floor(width / 2);
    for (let dx = -1; dx <= 1; dx++) {
      bShutter.add(midX + dx, baseY + 0.9, zFront - 0.08, 0.96, 1.8, 0.16, 0x62422e);
      bShutter.add(midX + dx, baseY + 2.0, zFront - 0.08, 0.96, 0.5, 0.16, 0x4b3121);
    }
    for (const px of [xStart + 0.4, midX - 1.65, midX + 1.65, xStart + width - 0.4]) {
      bTeak.add(px, baseY + 1.5, zFront - 0.42, 0.24, 3.0, 0.24, 0xffffff);
    }
    // Warm interior glowing window slats behind upper balcony
    for (const wx of [midX - 1.2, midX + 1.2]) {
      bShutter.add(wx, baseY + 4.3, zFront - 0.06, 1.1, 1.35, 0.14, 0x7a5136);
      // Warm amber window light pane (brightens in dusk!)
      const winGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 1.08, 0.05),
        new THREE.MeshStandardMaterial({
          color: 0xffd27a,
          emissive: new THREE.Color(0xff9b28),
          emissiveIntensity: 0.45,
          roughness: 0.4,
        })
      );
      winGlow.position.set(wx, baseY + 4.3, zFront - 0.11);
      worldGroup.add(winGlow);
      windowPanes.push(winGlow.material);
    }
    // Lower projecting awning roof
    for (let x = xStart - 0.5; x < xStart + width + 0.5; x++) {
      bRoof.add(x, baseY + 3.05, zFront - 0.6, 1.04, 0.26, 1.5, awningColor);
      bRoof.add(x, baseY + 2.86, zFront - 1.18, 1.04, 0.18, 0.42, awningColor);
    }
    // Upper wooden balcony railing
    for (let x = xStart + 0.5; x < xStart + width - 0.5; x++) {
      bTeak.add(x, baseY + 3.65, zFront - 0.72, 0.16, 0.72, 0.16, 0xffffff);
    }
    bTeak.add(midX, baseY + 3.98, zFront - 0.72, width - 0.6, 0.14, 0.18, 0xffffff);
    bTeak.add(midX, baseY + 3.22, zFront - 0.35, width - 0.2, 0.18, 1.05, 0x8f623e);

    // Multi-tier overhanging terracotta yin-yang tiled roof
    const roofBaseY = baseY + floorsH;
    for (let layer = 0; layer < 4; layer++) {
      const zOff = zFront - 0.8 + layer * 0.85;
      const yOff = roofBaseY + layer * 0.42;
      for (let x = xStart - 0.5; x < xStart + width + 0.5; x++) {
        bRoof.add(x, yOff, zOff, 1.04, 0.38, 1.1, pick(roofTints));
        // Rear slope for clean side silhouettes
        bRoof.add(x, yOff, zFront + depth - layer * 0.85, 1.04, 0.38, 1.1, pick(roofTints));
      }
    }
    // Decorative roof ridge beam & upturned ends
    bStone.add(midX, roofBaseY + 1.65, zFront + 2.4, width + 0.8, 0.32, 0.42, 0x5c4f49);
    bStone.add(xStart - 0.6, roofBaseY + 1.82, zFront + 2.4, 0.36, 0.48, 0.42, 0x5c4f49);
    bStone.add(xStart + width - 0.4, roofBaseY + 1.82, zFront + 2.4, 0.36, 0.48, 0.42, 0x5c4f49);
  }

  const windowPanes = [];
  addShophouse(-13, 7, 1.0, 6.0, 0x853b2c); // Left terrace shophouse
  addShophouse(-5, 7, 0.0, 6.2, 0x733226);  // Center shophouse (signboard!)
  addShophouse(3, 6, 0.0, 6.0, 0x7d3629);   // Right shophouse near Chùa Cầu

  // "PHỐ CỔ HỘI AN" wooden shop signboard mounted prominently above center doorway
  const signFrame = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.92, 0.14), matTeak);
  signFrame.position.set(-1.5, 3.92, 4.35);
  signFrame.castShadow = true;
  worldGroup.add(signFrame);
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.32, 0.82),
    new THREE.MeshStandardMaterial({
      map: textures.shopSign,
      roughness: 0.48,
      emissive: new THREE.Color(0x6b4714),
      emissiveIntensity: 0.30,
    })
  );
  signFace.position.set(-1.5, 3.92, 4.27);
  signFace.rotation.y = Math.PI; // Facing toward -Z river camera!
  worldGroup.add(signFace);

  // Cascading pink/magenta Bougainvillea (giàn hoa giấy) on shophouses
  const bougClusters = [
    [-11.8, 4.2, 4.2], [-10.9, 4.5, 4.0], [-11.5, 3.3, 4.1], [-12.5, 3.8, 4.3],
    [-6.6, 5.0, 4.3], [-5.8, 4.4, 4.1], [-5.2, 3.6, 4.1], [-6.1, 3.9, 4.2],
    [1.8, 4.3, 4.2], [2.4, 3.8, 4.0], [2.8, 4.6, 4.1], [3.5, 4.1, 4.2],
    [6.6, 3.9, 4.1], [7.2, 3.2, 4.0], [7.7, 4.4, 4.2],
  ];
  for (const [bx, by, bz] of bougClusters) {
    const s = 0.65 + rng() * 0.45;
    bBougain.add(bx, by, bz, s, s * 0.85, s * 0.72, pick([0xffffff, 0xffd0e6, 0xf2a6cc]));
    if (rng() > 0.35) {
      bFoliage.add(bx + (rng() - 0.5) * 0.55, by + 0.32, bz + 0.15, 0.52, 0.46, 0.48, 0xffffff);
    }
    if (rng() > 0.45) {
      bBougain.add(bx + (rng() - 0.5) * 0.4, by - 0.52, bz - 0.12, 0.42, 0.52, 0.42, 0xffb3d4);
    }
  }

  // Side street tea table & ceramic teapot (on left terrace)
  bTeak.add(-8.2, 1.38, 3.6, 0.95, 0.12, 0.72, 0xffffff);
  bTeak.add(-8.55, 1.18, 3.35, 0.12, 0.38, 0.12, 0xffffff);
  bTeak.add(-7.85, 1.18, 3.35, 0.12, 0.38, 0.12, 0xffffff);
  bTeak.add(-8.55, 1.18, 3.85, 0.12, 0.38, 0.12, 0xffffff);
  bTeak.add(-7.85, 1.18, 3.85, 0.12, 0.38, 0.12, 0xffffff);
  const teapot = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.22, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.3 })
  );
  teapot.position.set(-8.2, 1.56, 3.6);
  worldGroup.add(teapot);

  // Wooden rack displaying voxel Nón Lá (Vietnamese conical hats!)
  bTeak.add(-3.6, 0.85, 3.9, 0.12, 1.7, 0.12, 0xffffff);
  bTeak.add(-2.4, 0.85, 3.9, 0.12, 1.7, 0.12, 0xffffff);
  bTeak.add(-3.0, 1.65, 3.9, 1.35, 0.10, 0.14, 0xffffff);
  for (const hx of [-3.3, -2.7]) {
    for (let ring = 0; ring < 3; ring++) {
      const r = 0.28 - ring * 0.08;
      const hat = new THREE.Mesh(new THREE.BoxGeometry(r * 2, 0.08, 0.08 + ring * 0.04), matHat);
      hat.position.set(hx, 1.25 + ring * 0.08, 3.74);
      hat.castShadow = true;
      worldGroup.add(hat);
    }
  }

  // Potted golden marigolds (chậu hoa cúc) along promenade
  function addMarigoldPot(x, y, z, scale = 1.0) {
    const pot = new THREE.Mesh(
      new THREE.BoxGeometry(0.56 * scale, 0.42 * scale, 0.56 * scale),
      matCrimson
    );
    pot.position.set(x, y + 0.21 * scale, z);
    pot.castShadow = true;
    pot.receiveShadow = true;
    worldGroup.add(pot);
    bFoliage.add(x, y + 0.52 * scale, z, 0.48 * scale, 0.28 * scale, 0.48 * scale, 0xffffff);
    bMarigold.add(x - 0.12 * scale, y + 0.72 * scale, z + 0.06 * scale, 0.28 * scale, 0.22 * scale, 0.28 * scale, 0xffffff);
    bMarigold.add(x + 0.14 * scale, y + 0.68 * scale, z - 0.08 * scale, 0.24 * scale, 0.20 * scale, 0.24 * scale, 0xffe066);
  }
  addMarigoldPot(-6.2, 1.0, 3.7, 1.0);
  addMarigoldPot(-0.4, 0.0, 3.6, 0.95);
  addMarigoldPot(4.4, 0.0, 3.6, 0.95);
  addMarigoldPot(7.2, 0.0, 3.2, 1.05);

  // --- 5. CHÙA CẦU (Japanese Covered Bridge) over Sông Hoài ---
  const bridgeX = 11.4;
  for (let idx = 0; idx <= 11; idx++) {
    const z = -8.5 + idx * 1.0;
    const dist = Math.abs(z + 3.0);
    const archY = Math.max(0.0, 1.35 - dist * 0.22);
    // Solid timber walkway deck
    bTeak.add(bridgeX, archY + 0.15, z, 3.8, 0.34, 1.08, 0xffffff);
    // Solid crimson bridge railing panels & FULL-HEIGHT roof-supporting columns
    for (const side of [-1.65, 1.65]) {
      bCrimson.add(bridgeX + side, archY + 0.85, z, 0.28, 1.05, 0.30, 0xffffff);
      // Continuous horizontal waist rail & upper eave lintel beam
      bCrimson.add(bridgeX + side, archY + 1.25, z, 0.24, 0.18, 1.06, 0xd85448);
      bCrimson.add(bridgeX + side, archY + 2.95, z, 0.26, 0.24, 1.08, 0xb8382c);
      // Every even bay gets a full solid vertical pillar connecting deck straight into roof eaves!
      if (idx % 2 === 0 || idx === 11) {
        bCrimson.add(bridgeX + side, archY + 1.65, z, 0.32, 3.05, 0.32, 0xffffff);
      }
    }
    // Stone piers on edges of arch opening reaching firmly below riverbed
    if (dist > 1.8) {
      bStone.add(bridgeX - 1.55, -0.75 + archY * 0.45, z, 0.92, 2.7, 1.08, pick(stoneTints));
      bStone.add(bridgeX + 1.55, -0.75 + archY * 0.45, z, 0.92, 2.7, 1.08, pick(stoneTints));
    }
    // Curved pagoda terracotta roof sitting squarely on the eave lintel beams
    const roofY = archY + 3.08;
    bRoof.add(bridgeX, roofY + 0.62, z, 1.75, 0.42, 1.12, pick(roofTints));
    bRoof.add(bridgeX - 1.38, roofY + 0.22, z, 1.5, 0.36, 1.12, pick(roofTints));
    bRoof.add(bridgeX + 1.38, roofY + 0.22, z, 1.5, 0.36, 1.12, pick(roofTints));
    bRoof.add(bridgeX - 2.2, roofY - 0.08, z, 0.78, 0.24, 1.12, pick(roofTints));
    bRoof.add(bridgeX + 2.2, roofY - 0.08, z, 0.78, 0.24, 1.12, pick(roofTints));
  }
  // Curved stone arch ribs spanning Sông Hoài cleanly
  for (let i = -3; i <= 3; i++) {
    const az = -3.0 + i * 0.95;
    const ay = -0.35 + Math.cos(i * 0.42) * 1.18;
    bStone.add(bridgeX - 1.70, ay, az, 0.56, 0.56, 1.06, 0xbab4a8);
    bStone.add(bridgeX + 1.70, ay, az, 0.56, 0.56, 1.06, 0xbab4a8);
  }
  // Iconic pagoda center gable finial & warm inner shrine glow on Chùa Cầu
  bCrimson.add(bridgeX, 4.88, -3.0, 2.4, 0.40, 3.6, 0xffffff);
  bRoof.add(bridgeX, 5.40, -3.0, 2.1, 0.56, 3.2, 0xffffff);
  bStone.add(bridgeX, 5.88, -3.0, 0.46, 0.52, 0.46, 0xe8b84b);
  // Warm interior temple glow strip visible between bridge columns at dusk
  const bridgeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd07a,
    emissive: new THREE.Color(0xff9b28),
    emissiveIntensity: 0.45,
    roughness: 0.5,
  });
  const bridgeGlow = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.85, 6.2), bridgeGlowMat);
  bridgeGlow.position.set(bridgeX, 2.15, -3.0);
  worldGroup.add(bridgeGlow);
  windowPanes.push(bridgeGlowMat);

  // Decorative riverside weeping willow / tropical tree framing far left
  for (let y = 1; y < 5.5; y++) {
    bTeak.add(-14.2, y, 2.2, 0.65, 1.0, 0.65, 0x4b3322);
  }
  for (const [tx, ty, tz, s] of [
    [-14.2, 5.8, 2.2, 2.4], [-12.9, 5.3, 1.8, 1.6], [-15.2, 5.4, 2.6, 1.7], [-13.6, 6.6, 2.8, 1.5],
  ]) {
    bFoliage.add(tx, ty, tz, s, s * 0.72, s * 0.9, pick([0xffffff, 0xd8f0b8]));
  }

  // --- 6. INTERACTIVE MECHANISM LANDMARK (Shot 3 unbroken!) ---
  const mechGroup = new THREE.Group();
  worldGroup.add(mechGroup);

  // Stone base plinth
  bStone.add(2.45, 0.125, 1.15, 2.15, 0.25, 2.05, 0xe0dbd2);
  // Carved stone pillar with recessed dark socket on its -X face (X = 1.65, Y = 1.32, Z = 1.15)
  bStone.add(2.45, 0.66, 1.15, 1.60, 0.84, 1.60, 0xd8d1c5); // bottom section (0.24..1.08)
  bStone.add(2.45, 2.25, 1.15, 1.60, 1.38, 1.60, 0xd8d1c5); // top section (1.56..2.94)
  bStone.add(2.68, 1.32, 1.15, 1.14, 0.48, 1.60, 0xc4bdb0); // back core behind socket
  bStone.add(1.88, 1.32, 0.54, 0.46, 0.48, 0.38, 0xe0d9cc); // front cheek (-Z)
  bStone.add(1.88, 1.32, 1.76, 0.46, 0.48, 0.38, 0xe0d9cc); // back cheek (+Z)
  // Stone cornice cap
  bStone.add(2.45, 3.06, 1.15, 1.85, 0.26, 1.85, 0xede6d8);
  bRoof.add(2.45, 3.30, 1.15, 2.10, 0.24, 2.10, 0xba5440);

  // Dark inner recess backplate + golden rune trim around socket & front face
  const socketBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.46, 0.52),
    new THREE.MeshBasicMaterial({ color: 0x120d0c })
  );
  socketBack.position.set(2.12, 1.32, 1.15);
  mechGroup.add(socketBack);

  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x5c4732,
    emissive: new THREE.Color(0xffa928),
    emissiveIntensity: 0.0,
    roughness: 0.4,
    metalness: 0.4,
  });
  // Tasteful golden Vietnamese square-frame inlay on socket & front face
  for (const [rx, ry, rz, sx, sy, sz] of [
    // Socket border frame (-X face)
    [1.64, 1.59, 1.15, 0.08, 0.07, 0.66],
    [1.64, 1.05, 1.15, 0.08, 0.07, 0.66],
    [1.64, 1.32, 0.85, 0.08, 0.50, 0.07],
    [1.64, 1.32, 1.45, 0.08, 0.50, 0.07],
    // Subtle decorative geometric square medallion on -Z face (much cleaner than a giant vertical bar)
    [2.45, 2.38, 0.34, 0.56, 0.06, 0.06],
    [2.45, 1.84, 0.34, 0.56, 0.06, 0.06],
    [2.19, 2.11, 0.34, 0.06, 0.52, 0.06],
    [2.71, 2.11, 0.34, 0.06, 0.52, 0.06],
  ]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), runeMat);
    r.position.set(rx, ry, rz);
    mechGroup.add(r);
  }
  // Small glowing lotus diamond center
  const lotusGem = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.20, 0.06), runeMat);
  lotusGem.position.set(2.45, 2.11, 0.34);
  lotusGem.rotation.z = Math.PI / 4;
  mechGroup.add(lotusGem);

  // FIXED LANDMARK right beside mechanism: carved stone lotus bollard + potted yellow marigolds
  bStone.add(1.05, 0.32, 2.35, 0.62, 0.64, 0.62, 0xd8d2c6);
  bStone.add(1.05, 0.72, 2.35, 0.74, 0.16, 0.74, 0xede8dc);
  addMarigoldPot(1.05, 0.80, 2.35, 0.92);

  // Bright teak gear housing & lever assembly attached cleanly on -Z front of stone pillar
  bTeak.add(2.68, 0.34, -0.18, 1.18, 0.68, 0.58, 0xd9a87a);
  bStone.add(2.68, 0.06, -0.18, 1.38, 0.12, 0.76, 0xd4cec2);

  const gearA = buildGearGroup(10, 0.42, 0.16, matTeak, matBrass);
  gearA.position.set(2.68, 0.68, -0.22);
  mechGroup.add(gearA);

  const gearB = buildGearGroup(8, 0.30, 0.16, matBrass, matCrimson);
  gearB.position.set(3.28, 0.96, -0.22);
  mechGroup.add(gearB);

  // Pivoting wooden lever arm with red lacquered crossbar handle
  const leverPivot = new THREE.Group();
  leverPivot.position.set(2.68, 0.66, -0.45);
  mechGroup.add(leverPivot);

  const leverArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.72, 0.11), matTeak);
  leverArm.position.set(0, 0.36, 0);
  leverArm.castShadow = true;
  leverPivot.add(leverArm);

  const leverHandle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.44), matRedLacquer);
  leverHandle.position.set(0, 0.68, 0);
  leverHandle.castShadow = true;
  leverPivot.add(leverHandle);

  const leverPivotCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), matBrass);
  leverPivot.add(leverPivotCap);

  // Tall wooden lantern power mast rising from pillar into overhead cables
  bTeak.add(2.45, 5.2, 1.15, 0.26, 4.1, 0.26, 0x5c3823);
  bTeak.add(2.45, 7.15, 1.15, 0.9, 0.22, 0.26, 0x5c3823);

  // Glowing golden lantern core block (0.42^3) — carried by stickman then seated into socket!
  const coreMat = new THREE.MeshStandardMaterial({
    map: textures.lanternCore,
    emissive: new THREE.Color(0xffb732),
    emissiveMap: textures.lanternCore,
    emissiveIntensity: 1.55,
    roughness: 0.35,
  });
  const coreMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), coreMat);
  coreMesh.castShadow = true;
  worldGroup.add(coreMesh);

  const coreHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: 0xffc857,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  coreHalo.scale.set(1.55, 1.55, 1);
  coreMesh.add(coreHalo);

  const coreLight = new THREE.PointLight(0xffb84d, 3.8, 9.5, 1.6);
  coreMesh.add(coreLight);

  // --- 7. OVERHEAD CABLES, 32 CONDUIT BEADS & 18 HANGING HỘI AN SILK LANTERNS ---
  const cableMat = new THREE.MeshBasicMaterial({ color: 0x261d1a });
  const conduitBeads = [];
  const lanterns = [];

  const lanternPalette = [0xff3b30, 0xffbe0b, 0xff6b2b, 0xff5d8f, 0x2ec4b6];
  const igniteTimes = timeline.events.lanternIgniteTimes;

  // Catenery string paths radiating from mast (2.45, 7.0, 1.15)
  // Group A (rightward toward Chùa Cầu): 9 lanterns
  // Group B (leftward along shophouses): 9 lanterns
  const cableRightPts = [
    new THREE.Vector3(2.45, 7.0, 1.15),
    new THREE.Vector3(5.8, 5.45, 2.2),
    new THREE.Vector3(9.4, 4.95, 1.2),
    new THREE.Vector3(11.4, 4.45, -1.5),
    new THREE.Vector3(11.4, 4.45, -6.5),
  ];
  const cableLeftPts = [
    new THREE.Vector3(2.45, 7.0, 1.15),
    new THREE.Vector3(-1.4, 5.65, 2.9),
    new THREE.Vector3(-5.8, 5.45, 2.8),
    new THREE.Vector3(-10.8, 5.65, 2.9),
  ];
  const curveRight = new THREE.CatmullRomCurve3(cableRightPts);
  const curveLeft = new THREE.CatmullRomCurve3(cableLeftPts);

  for (const crv of [curveRight, curveLeft]) {
    const tube = new THREE.Mesh(new THREE.TubeGeometry(crv, 30, 0.032, 4, false), cableMat);
    worldGroup.add(tube);
  }
  // Vertical power conduit up mast from pillar rune
  const mastCurve = new THREE.LineCurve3(
    new THREE.Vector3(2.45, 2.85, 0.34),
    new THREE.Vector3(2.45, 7.0, 1.15)
  );

  // 32 glowing energy conduit beads racing from pillar -> mast -> cables
  const beadGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  for (let i = 0; i < 32; i++) {
    let pos, triggerFrac;
    if (i < 8) {
      const f = i / 7;
      pos = mastCurve.getPoint(f);
      triggerFrac = f * 0.25;
    } else if (i < 20) {
      const f = (i - 8) / 11;
      pos = curveRight.getPoint(f * 0.92 + 0.04);
      triggerFrac = 0.25 + f * 0.72;
    } else {
      const f = (i - 20) / 11;
      pos = curveLeft.getPoint(f * 0.92 + 0.04);
      triggerFrac = 0.25 + f * 0.72;
    }
    const bMat = new THREE.MeshBasicMaterial({ color: 0x3b2c1a });
    const bead = new THREE.Mesh(beadGeo, bMat);
    bead.position.copy(pos);
    worldGroup.add(bead);
    conduitBeads.push({ mesh: bead, mat: bMat, triggerFrac });
  }

  // Create 18 hanging silk lanterns alternating left & right so BOTH sides light in harmony
  const lanternSpecs = [];
  for (let k = 0; k < 9; k++) {
    const f = 0.08 + (k / 8) * 0.86;
    lanternSpecs.push({ pos: curveRight.getPoint(f), color: lanternPalette[(k * 2) % lanternPalette.length] });
    lanternSpecs.push({ pos: curveLeft.getPoint(f), color: lanternPalette[(k * 2 + 1) % lanternPalette.length] });
  }

  for (let i = 0; i < lanternSpecs.length; i++) {
    const spec = lanternSpecs[i];
    const hangPivot = new THREE.Group();
    hangPivot.position.copy(spec.pos);
    worldGroup.add(hangPivot);

    const dropLen = 0.55 + (i % 3) * 0.26;
    const cord = new THREE.Mesh(new THREE.BoxGeometry(0.03, dropLen, 0.03), cableMat);
    cord.position.y = -dropLen * 0.5;
    hangPivot.add(cord);

    const silkMat = new THREE.MeshStandardMaterial({
      map: textures.lanternSilk,
      color: new THREE.Color(spec.color).multiplyScalar(0.55),
      emissive: new THREE.Color(spec.color),
      emissiveIntensity: 0.0,
      roughness: 0.45,
    });

    const isWide = i % 2 === 0;
    const lw = isWide ? 0.56 : 0.44;
    const lh = isWide ? 0.48 : 0.62;
    const body = new THREE.Mesh(new THREE.BoxGeometry(lw, lh, lw), silkMat);
    body.position.y = -dropLen - lh * 0.5;
    body.castShadow = true;
    hangPivot.add(body);

    const capGeo = new THREE.BoxGeometry(lw * 0.68, 0.07, lw * 0.68);
    const capTop = new THREE.Mesh(capGeo, matTeak);
    capTop.position.y = -dropLen - 0.02;
    const capBot = new THREE.Mesh(capGeo, matTeak);
    capBot.position.y = -dropLen - lh + 0.02;
    const tassel = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.28, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0x8f4e0a, emissiveIntensity: 0.15 })
    );
    tassel.position.y = -dropLen - lh - 0.15;
    hangPivot.add(capTop, capBot, tassel);

    const haloMat = new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: spec.color,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = -dropLen - lh * 0.5;
    halo.scale.set(2.45, 2.45, 1);
    hangPivot.add(halo);

    lanterns.push({
      pivot: hangPivot,
      silkMat,
      haloMat,
      baseColor: new THREE.Color(spec.color),
      igniteTime: igniteTimes[i] ?? timeline.events.cascadeStart + i * 0.16,
      phase: i * 1.13,
      pos: spec.pos,
    });
  }

  // --- 8. SÔNG HOÀI WOODEN SAMPAN BOAT & 8 FLOATING HOA ĐĂNG (LOTUS LANTERNS) ---
  const boatGroup = new THREE.Group();
  boatGroup.position.set(-2.5, -1.04, -5.8);
  worldGroup.add(boatGroup);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.34, 1.15), matTeak);
  hull.castShadow = true;
  boatGroup.add(hull);
  const bow = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.85), matTeak);
  bow.position.set(1.78, 0.16, 0);
  bow.rotation.z = 0.35;
  boatGroup.add(bow);
  const stern = bow.clone();
  stern.position.set(-1.78, 0.16, 0);
  stern.rotation.z = -0.35;
  boatGroup.add(stern);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.08), matTeak);
  pole.position.set(1.65, 0.72, 0);
  boatGroup.add(pole);
  const bowLanternMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xff8c1a,
    emissiveIntensity: 1.8,
  });
  const bowLantern = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 0.28), bowLanternMat);
  bowLantern.position.set(1.65, 1.24, 0);
  boatGroup.add(bowLantern);
  const bowHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: 0xffa842,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  bowHalo.position.set(1.65, 1.24, 0);
  bowHalo.scale.set(1.8, 1.8, 1);
  boatGroup.add(bowHalo);

  // 8 floating lotus hoa đăng drifting rightward along Sông Hoài
  const hoaDang = [];
  const hoaColors = [0xff70a6, 0xffd166, 0xff9770, 0xffe599, 0xff5d8f];
  for (let i = 0; i < 8; i++) {
    const hg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), new THREE.MeshStandardMaterial({ color: 0x3b6e2e }));
    const petalCol = hoaColors[i % hoaColors.length];
    const petals = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.14, 0.32),
      new THREE.MeshStandardMaterial({
        color: petalCol,
        emissive: petalCol,
        emissiveIntensity: 0.9,
      })
    );
    petals.position.y = 0.08;
    const candle = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.14, 0.11),
      new THREE.MeshBasicMaterial({ color: 0xfff6c4 })
    );
    candle.position.y = 0.18;
    const lHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: petalCol,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    lHalo.position.y = 0.18;
    lHalo.scale.set(1.15, 1.15, 1);
    hg.add(base, petals, candle, lHalo);
    worldGroup.add(hg);
    hoaDang.push({
      group: hg,
      baseX: -12 + i * 3.1 + (rng() - 0.5) * 1.1,
      baseZ: -2.8 - (i % 3) * 2.15 - rng() * 0.8,
      speed: 0.22 + rng() * 0.14,
      phase: rng() * Math.PI * 2,
    });
  }

  // --- 9. DRIFTING GOLDEN FIREFLY / LANTERN EMBERS ---
  const fireflyCount = 90;
  const ffPos = new Float32Array(fireflyCount * 3);
  const ffSeeds = [];
  for (let i = 0; i < fireflyCount; i++) {
    const bx = -14 + rng() * 30;
    const by = 0.4 + rng() * 6.5;
    const bz = -10 + rng() * 15;
    ffPos[i * 3] = bx;
    ffPos[i * 3 + 1] = by;
    ffPos[i * 3 + 2] = bz;
    ffSeeds.push({ bx, by, bz, sp: 0.35 + rng() * 0.55, ph: rng() * Math.PI * 2 });
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({
    color: 0xffdc7a,
    size: 0.09,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  worldGroup.add(fireflies);

  // Finalize all static InstancedMesh batches
  for (const batch of [
    bOchre, bRoof, bCobble, bTeak, bCrimson, bStone,
    bFoliage, bBougain, bMarigold, bShutter, bSkyline,
  ]) {
    worldGroup.add(batch.finalize());
  }

  // --- 10. POOLED LIGHTING (SwiftShader-friendly: 1 dir + 1 fill + 1 hemi + 4 cluster lights + 1 core light) ---
  const hemiLight = new THREE.HemisphereLight('#fff0d8', '#785a4c', 1.55);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#ffc98a', 2.25);
  sunLight.position.set(-14, 15, -9);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 48;
  sunLight.shadow.camera.left = -20;
  sunLight.shadow.camera.right = 20;
  sunLight.shadow.camera.top = 15;
  sunLight.shadow.camera.bottom = -12;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Shadowless front warm fill light so shophouses, stone pillar, gears, lever & Chùa Cầu read crisply
  const fillLight = new THREE.DirectionalLight('#ffd7ad', 1.05);
  fillLight.position.set(10, 11, -18);
  scene.add(fillLight);

  const clusterLights = [
    new THREE.PointLight(0xffb454, 0.0, 15, 1.35), // Left shophouses
    new THREE.PointLight(0xff9e48, 0.0, 15, 1.35), // Center sign shophouse
    new THREE.PointLight(0xffc062, 0.0, 15, 1.35), // Mechanism + right shophouse
    new THREE.PointLight(0xff8c3b, 0.0, 18, 1.25), // Chùa Cầu golden glow
  ];
  clusterLights[0].position.set(-9.0, 4.8, 2.2);
  clusterLights[1].position.set(-1.5, 4.6, 2.2);
  clusterLights[2].position.set(4.5, 4.6, 1.5);
  clusterLights[3].position.set(11.4, 3.8, -1.5);
  for (const cl of clusterLights) scene.add(cl);

  // Subtle fog matching sky mood
  scene.fog = new THREE.FogExp2('#9d7266', 0.013);

  return {
    skyUniforms,
    hemiLight,
    sunLight,
    fillLight,
    clusterLights,
    runeMat,
    gearA,
    gearB,
    leverPivot,
    leverHandle,
    coreMesh,
    coreMat,
    coreHalo,
    coreLight,
    lanterns,
    conduitBeads,
    windowPanes,
    waterGeo,
    waterMat,
    waterBaseY,
    boatGroup,
    hoaDang,
    fireflies,
    ffSeeds,
    ffMat,
    updateAmbient(t, duskProgress, cascadeProgress) {
      // Sky transitions warm golden sunset -> magical indigo lantern night
      skyUniforms.uTopColor.value.lerpColors(
        new THREE.Color('#41568F'), new THREE.Color('#111834'), duskProgress
      );
      skyUniforms.uMidColor.value.lerpColors(
        new THREE.Color('#D88068'), new THREE.Color('#2E2854'), duskProgress
      );
      skyUniforms.uBotColor.value.lerpColors(
        new THREE.Color('#FBC17A'), new THREE.Color('#5A3A63'), duskProgress
      );
      skyUniforms.uStars.value = THREE.MathUtils.clamp((duskProgress - 0.15) * 1.15, 0, 1);

      scene.fog.color.lerpColors(
        new THREE.Color('#b07d6d'), new THREE.Color('#2a2444'), duskProgress
      );
      scene.fog.density = THREE.MathUtils.lerp(0.012, 0.015, duskProgress);

      // Sun -> luminous moon rim light (keep architectural details vivid!)
      sunLight.color.lerpColors(
        new THREE.Color('#ffca88'), new THREE.Color('#9ab2eb'), duskProgress
      );
      sunLight.intensity = THREE.MathUtils.lerp(2.25, 1.05, duskProgress);
      fillLight.color.lerpColors(
        new THREE.Color('#ffdcb5'), new THREE.Color('#7f94cc'), duskProgress
      );
      fillLight.intensity = THREE.MathUtils.lerp(1.05, 0.58, duskProgress);
      hemiLight.color.lerpColors(
        new THREE.Color('#fff0d8'), new THREE.Color('#5c6ea8'), duskProgress
      );
      hemiLight.groundColor.lerpColors(
        new THREE.Color('#7c5e4e'), new THREE.Color('#543832'), duskProgress
      );
      hemiLight.intensity = THREE.MathUtils.lerp(1.55, 0.96, duskProgress);

      // Window panes warm up during dusk
      for (const wp of windowPanes) {
        wp.emissiveIntensity = 0.45 + duskProgress * 0.85 + cascadeProgress * 0.35;
      }

      // Conduit beads glow along wire during cascade
      for (const b of conduitBeads) {
        const lit = THREE.MathUtils.clamp((cascadeProgress - b.triggerFrac * 0.85) / 0.10, 0, 1);
        const pulse = lit > 0 ? 0.75 + 0.25 * Math.sin(t * 9.0 - b.triggerFrac * 18.0) : 0;
        b.mat.color.setHex(lit > 0.05 ? 0xffdd75 : 0x3b2c1a).multiplyScalar(lit > 0.05 ? (0.8 + 0.25 * pulse) : 1);
      }

      // Update 18 hanging silk lanterns (rich saturated silk colors, soft warm bloom!)
      let litSum = 0;
      for (const ln of lanterns) {
        const k = THREE.MathUtils.clamp((t - ln.igniteTime) / 0.42, 0, 1);
        const ease = k * k * (3 - 2 * k);
        litSum += ease;
        ln.pivot.rotation.z = Math.sin(t * 1.45 + ln.phase) * 0.055;
        ln.pivot.rotation.x = Math.cos(t * 1.05 + ln.phase) * 0.032;
        ln.silkMat.emissiveIntensity = ease * (1.08 + 0.10 * Math.sin(t * 3.8 + ln.phase));
        ln.silkMat.color.copy(ln.baseColor).multiplyScalar(0.68 + ease * 0.35);
        ln.haloMat.opacity = ease * 0.44;
      }
      const litRatio = litSum / lanterns.length;
      clusterLights[0].intensity = litRatio * 7.5;
      clusterLights[1].intensity = litRatio * 8.0;
      clusterLights[2].intensity = litRatio * 7.5;
      clusterLights[3].intensity = Math.max(0, (litRatio - 0.15) / 0.85) * 9.5;

      // Animate Sông Hoài ripples & drift
      textures.waterTile.offset.x = t * 0.045;
      textures.waterTile.offset.y = Math.sin(t * 0.35) * 0.06;
      const wArr = waterGeo.attributes.position.array;
      for (let i = 0; i < wArr.length; i += 3) {
        const wx = waterBaseY[i];
        const wz = waterBaseY[i + 2];
        wArr[i + 1] = Math.sin(wx * 0.45 + t * 1.8) * 0.065 + Math.cos(wz * 0.7 + t * 1.3) * 0.04;
      }
      waterGeo.attributes.position.needsUpdate = true;
      waterMat.emissive.setHex(litRatio > 0.05 ? 0x3b2218 : 0x132436);
      waterMat.emissiveIntensity = 0.32 + litRatio * 0.38;

      // Gentle sampan boat rock
      boatGroup.position.x = -3.2 + Math.sin(t * 0.12) * 0.65;
      boatGroup.position.y = -1.03 + Math.sin(t * 1.6) * 0.045;
      boatGroup.rotation.z = Math.sin(t * 1.3) * 0.032;
      boatGroup.rotation.x = Math.cos(t * 1.1) * 0.025;

      // Floating lotus lanterns drift rightward on Sông Hoài
      for (const h of hoaDang) {
        let hx = h.baseX + t * h.speed;
        if (hx > 14.5) hx = ((hx + 12.5) % 27) - 12.5;
        h.group.position.set(
          hx,
          -1.08 + Math.sin(t * 2.0 + h.phase) * 0.032,
          h.baseZ + Math.sin(t * 0.7 + h.phase) * 0.14
        );
        h.group.rotation.y = Math.sin(t * 0.5 + h.phase) * 0.4;
      }

      // Golden fireflies emerge softly as lanterns ignite
      const fArr = fireflies.geometry.attributes.position.array;
      for (let i = 0; i < ffSeeds.length; i++) {
        const s = ffSeeds[i];
        fArr[i * 3] = s.bx + Math.sin(t * s.sp + s.ph) * 0.45;
        fArr[i * 3 + 1] = s.by + ((t * 0.25 * s.sp + s.ph) % 3.2);
        fArr[i * 3 + 2] = s.bz + Math.cos(t * s.sp * 0.8 + s.ph) * 0.40;
      }
      fireflies.geometry.attributes.position.needsUpdate = true;
      ffMat.opacity = 0.18 + litRatio * 0.65;
    },
  };
}
