import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { createVoxelTextures } from './voxel-textures.js';
import { buildHoiAnWorld, groundHeightAt } from './voxel-world.js';
import { StickmanRig, DogRig } from './characters.js';

const WIDTH = 1280;
const HEIGHT = 720;

const smoothstep = (e0, e1, x) => {
  const t = THREE.MathUtils.clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = THREE.MathUtils.lerp;

function applyRunPose(rig, phase, speedAmp = 1.0, carryCore = true) {
  rig.resetPose();
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  // Crisp athletic bounce with subtle forward lean
  rig.hips.position.y = 0.61 + Math.abs(c) * 0.08 * speedAmp;
  rig.torsoPivot.rotation.x = 0.24 * speedAmp;
  rig.headPivot.rotation.x = -0.18 * speedAmp + 0.04 * Math.sin(phase * 2);

  // Two-segment leg stride
  rig.leftLeg.pivot.rotation.x = -s * 0.82 * speedAmp;
  rig.leftShin.pivot.rotation.x = Math.max(0.08, s * 0.95 + 0.25) * speedAmp;
  rig.rightLeg.pivot.rotation.x = s * 0.82 * speedAmp;
  rig.rightShin.pivot.rotation.x = Math.max(0.08, -s * 0.95 + 0.25) * speedAmp;

  if (!carryCore) {
    rig.leftArm.pivot.rotation.x = s * 0.72 * speedAmp;
    rig.leftFore.pivot.rotation.x = -0.65;
    rig.rightArm.pivot.rotation.x = -s * 0.72 * speedAmp;
    rig.rightFore.pivot.rotation.x = -0.65;
  }
}

function applyJumpPose(rig, u) {
  rig.resetPose();
  // u in [0, 1]: tuck in mid-air, reach at takeoff/landing
  const tuck = Math.sin(u * Math.PI);
  rig.torsoPivot.rotation.x = lerp(0.32, 0.14, u);
  rig.headPivot.rotation.x = -0.16;
  rig.leftLeg.pivot.rotation.x = lerp(-0.85, -0.55, u) * tuck - 0.15;
  rig.leftShin.pivot.rotation.x = 0.95 * tuck + 0.25;
  rig.rightLeg.pivot.rotation.x = lerp(0.55, -0.35, u) * tuck + 0.10;
  rig.rightShin.pivot.rotation.x = 0.75 * tuck + 0.20;
}

function applyLandCrouchPose(rig, squash) {
  // squash in [0, 1]
  rig.resetPose();
  rig.hips.position.y = lerp(0.64, 0.45, squash);
  rig.torsoPivot.rotation.x = lerp(0.05, 0.28, squash);
  rig.headPivot.rotation.x = lerp(0.0, -0.22, squash);
  rig.leftLeg.pivot.rotation.x = lerp(0.0, -0.78, squash);
  rig.leftShin.pivot.rotation.x = lerp(0.04, 1.32, squash);
  rig.rightLeg.pivot.rotation.x = lerp(0.0, -0.68, squash);
  rig.rightShin.pivot.rotation.x = lerp(0.04, 1.24, squash);
}

async function init() {
  const timeline = await (await fetch('/output/timeline.json')).json();

  const canvas = document.getElementById('webgl');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setSize(WIDTH, HEIGHT, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, WIDTH / HEIGHT, 0.1, 160);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(WIDTH / 2, HEIGHT / 2),
    0.25, // strength (gentle warm glow, preserves lantern colors)
    0.35, // radius
    0.88  // threshold
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const textures = createVoxelTextures();
  const world = buildHoiAnWorld(scene, textures, timeline);

  const stickman = new StickmanRig();
  scene.add(stickman.root);

  const dog = new DogRig();
  scene.add(dog.root);

  const elCaption = document.getElementById('caption-bar');
  const elTitle = document.getElementById('title-badge');
  const elQuote = document.getElementById('closing-quote');
  const elFade = document.getElementById('fade-overlay');

  const S = timeline.shots;
  const E = timeline.events;
  const s1 = S[0], s2 = S[1], s3 = S[2], s4 = S[3], s5 = S[4];

  // Shared core socket position on -X face of stone pillar
  const SOCKET_POS = new THREE.Vector3(1.82, 1.32, 1.15);
  const LEVER_PIVOT_POS = new THREE.Vector3(2.68, 0.66, -0.45);
  const LEVER_ARM_LEN = 0.68;

  // Deterministic run-stride phase (relaxed buoyant cadence for cozy vibe, continuous across Shot 1 -> 2!)
  const RUN_FREQ = 8.0; // rad/s (~1.27 strides/sec -> footfall every ~0.39s)

  const tmpV1 = new THREE.Vector3();
  const tmpV2 = new THREE.Vector3();
  const tmpCoreTarget = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();

  function attachHandsToCore(coreCenter, yaw) {
    // Side offset perpendicular to stickman facing direction
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    tmpV1.set(coreCenter.x - rightX * 0.21, coreCenter.y, coreCenter.z - rightZ * 0.21);
    tmpV2.set(coreCenter.x + rightX * 0.21, coreCenter.y, coreCenter.z + rightZ * 0.21);
    stickman.aimArmToWorld('left', tmpV1, 0.22);
    stickman.aimArmToWorld('right', tmpV2, 0.22);
  }

  function updateCharacterAndCamera(t) {
    // Global dusk & cascade progress
    const duskProgress = smoothstep(0.0, E.cascadeEnd + 2.0, t);
    const cascadeProgress = smoothstep(E.cascadeStart - 0.15, E.cascadeEnd, t);

    let leverTheta = -0.10; // upright, slight lean right (+X)
    let gearSpin = 0.0;
    let runePower = 0.0;
    let coreWorld = new THREE.Vector3(0, 1, 0);
    let stickYaw = Math.PI / 2; // +X
    let handsOnCore = false;
    let handsOnLever = false;

    if (t < s2.start) {
      // === SHOT 1: Wide Establishing Run on Raised Terrace ===
      const u = (t - s1.start) / (s1.end - s1.start);
      const x = lerp(-11.2, -5.0, u);
      const z = 1.15;
      const y = groundHeightAt(x, z);
      stickYaw = Math.PI / 2;
      stickman.root.position.set(x, y, z);
      stickman.root.rotation.set(0, stickYaw, 0);
      applyRunPose(stickman, t * RUN_FREQ, 1.0, true);
      handsOnCore = true;
      coreWorld.set(x + 0.56, y + stickman.hips.position.y + 0.28 + Math.sin(t * RUN_FREQ * 2) * 0.025, z);

      // Chó Vàng trots joyfully behind
      const dx = x - 1.55;
      const dz = 1.55;
      dog.root.position.set(dx, groundHeightAt(dx, dz), dz);
      dog.root.rotation.set(0, Math.PI / 2, 0);
      dog.setTrot(t * 11.2, 0.72, t);

      // Wide 3/4 establishing follow camera showing shophouses, unlit lanterns, Chùa Cầu & Sông Hoài
      camPos.set(lerp(-12.6, -4.6, u), lerp(4.0, 3.6, u), lerp(-9.4, -7.8, u));
      camLook.set(lerp(-7.8, -0.2, u), 2.35, 2.0);
    } else if (t < s3.start) {
      // === SHOT 2: Low Follow Leap & Approach (resumes exact X=-5.0, Y=1.0, same stride!) ===
      const j0 = E.jumpStart;
      const j1 = E.jumpLand;
      const settle = E.landSettle;
      stickYaw = Math.PI / 2;
      let x, y, z = 1.15;

      if (t < j0) {
        const u = (t - s2.start) / (j0 - s2.start);
        x = lerp(-5.0, -3.35, u);
        y = groundHeightAt(x, z);
        stickman.root.position.set(x, y, z);
        stickman.root.rotation.set(0, stickYaw, 0);
        applyRunPose(stickman, t * RUN_FREQ, 1.0, true);
        handsOnCore = true;
      } else if (t < j1) {
        // Athletic leap cleanly over the rainwater puddle (-3.15 .. -1.35)
        const u = (t - j0) / (j1 - j0);
        x = lerp(-3.35, -0.95, u);
        const arcY = 4 * u * (1 - u) * 1.18;
        y = lerp(0.18, 0.0, u) + arcY;
        stickman.root.position.set(x, y, z);
        stickman.root.rotation.set(0, stickYaw, 0);
        applyJumpPose(stickman, u);
        handsOnCore = true;
      } else if (t < settle) {
        const u = (t - j1) / (settle - j1);
        x = lerp(-0.95, 1.02, smoothstep(0, 1, u));
        y = 0.0;
        stickman.root.position.set(x, y, z);
        stickman.root.rotation.set(0, stickYaw, 0);
        if (t - j1 < 0.28) {
          applyLandCrouchPose(stickman, Math.sin(((t - j1) / 0.28) * Math.PI));
        } else {
          const damp = 1.0 - smoothstep(0.68, 1.0, u);
          applyRunPose(stickman, t * RUN_FREQ, Math.max(0.18, damp * 0.92), true);
        }
        handsOnCore = true;
      } else {
        // Planted at X=1.02 facing pillar socket (+X) ready for Shot 3 cut-in!
        const u = smoothstep(settle, s3.start, t);
        x = 1.02;
        y = 0.0;
        stickman.root.position.set(x, y, z);
        stickman.root.rotation.set(0, stickYaw, 0);
        applyLandCrouchPose(stickman, Math.sin(u * Math.PI) * 0.25);
        handsOnCore = true;
      }
      coreWorld.set(x + 0.54, y + stickman.hips.position.y + 0.29, z);

      // Chó Vàng follows down steps, trots around puddle, slows near marigold pot
      let dx, dy, dz;
      if (t < j0 + 0.25) {
        const u = (t - s2.start) / (j0 + 0.25 - s2.start);
        dx = lerp(-6.55, -3.9, u);
        dz = 1.55;
        dy = groundHeightAt(dx, dz);
        dog.setTrot(t * 11.2, 0.72, t);
      } else if (t < j1 + 0.35) {
        const u = (t - (j0 + 0.25)) / (j1 + 0.35 - (j0 + 0.25));
        dx = lerp(-3.9, -1.0, u);
        dz = lerp(1.55, 2.55, Math.sin(u * Math.PI * 0.5));
        dy = 4 * u * (1 - u) * 0.55;
        dog.setTrot(t * 12.0, 0.65, t);
      } else {
        const u = smoothstep(j1 + 0.35, s3.start, t);
        dx = lerp(-1.0, 0.15, u);
        dz = lerp(2.55, 2.35, u);
        dy = 0.0;
        if (u < 0.92) dog.setTrot(t * 10.0, (1 - u) * 0.6, t);
        else dog.setSit(t, 0.08);
      }
      dog.root.position.set(dx, dy, dz);
      dog.root.rotation.set(0, Math.PI / 2 - 0.15, 0);

      // Dynamic low tracking camera showcasing steps, puddle jump, and approaching pillar
      const camU = smoothstep(s2.start, s3.start, t);
      camPos.set(lerp(-3.8, -0.45, camU), lerp(1.85, 2.2, camU), lerp(-3.85, -4.6, camU));
      camLook.set(lerp(-3.8, 1.55, camU), lerp(1.35, 1.35, camU), lerp(1.3, 1.25, camU));
    } else if (t < s4.start) {
      // === SHOT 3: ONE UNBROKEN CONTINUOUS KEY MECHANISM SHOT ===
      // (Initial socket state -> core insert -> lever pull & gears -> 18-lantern cascade!)
      const ins0 = E.insertStart;
      const ins1 = E.insertClick;
      const walkEnd = E.walkToLeverEnd;
      const pull0 = E.leverPullStart;
      const pull1 = E.leverPullEnd;

      // Keep camera steady 3/4 view framing stickman, socket, gears, lever, marigold pot, lanterns & Chùa Cầu
      const breathe = Math.sin((t - s3.start) * 0.7) * 0.06;
      camPos.set(-0.25 + breathe * 0.5, 2.75 + breathe * 0.15, -6.45);
      camLook.set(3.65, 2.35, 1.35);

      if (t < ins0) {
        // Planted exact continuity from Shot 2 end
        stickman.root.position.set(1.02, 0.0, 1.15);
        stickman.root.rotation.set(0, Math.PI / 2, 0);
        stickman.resetPose();
        coreWorld.set(1.52, 0.96, 1.15);
        handsOnCore = true;
      } else if (t < ins1) {
        // Lift & push glowing lantern core straight into dark recessed stone socket!
        const u = smoothstep(ins0, ins1, t);
        const lift = smoothstep(0.0, 0.45, u);
        const push = smoothstep(0.35, 1.0, u);
        const sx = lerp(1.02, 1.18, push);
        stickman.root.position.set(sx, 0.0, 1.15);
        stickman.root.rotation.set(0, Math.PI / 2, 0);
        stickman.resetPose();
        stickman.torsoPivot.rotation.x = lerp(0.04, 0.26, push);
        stickman.headPivot.rotation.x = lerp(-0.08, -0.18, lift);
        coreWorld.set(
          lerp(1.52, SOCKET_POS.x, push),
          lerp(0.96, SOCKET_POS.y, lift),
          1.15
        );
        handsOnCore = true;
        runePower = smoothstep(0.85, 1.0, u) * 0.85;
      } else if (t < walkEnd) {
        // Core is seated! Golden runes light up; stickman walks in arc to wooden lever!
        coreWorld.copy(SOCKET_POS);
        runePower = 0.85 + smoothstep(ins1, ins1 + 0.5, t) * 0.45;
        const u = smoothstep(ins1 + 0.14, walkEnd, t);
        // Curve smoothly around front-left corner of pillar
        const px = lerp(1.18, 2.02, u);
        const pz = lerp(1.15, -0.45, Math.pow(u, 0.82));
        stickYaw = lerp(Math.PI * 0.82, Math.PI / 2, smoothstep(0.3, 1.0, u));
        stickman.root.position.set(px, 0.0, pz);
        stickman.root.rotation.set(0, stickYaw, 0);
        if (u > 0.02 && u < 0.96) {
          applyRunPose(stickman, t * 7.8, 0.52 * Math.sin(u * Math.PI), false);
        } else {
          stickman.resetPose();
        }
      } else if (t < pull0) {
        // Reach forward & grip red lacquered crossbar handle
        coreWorld.copy(SOCKET_POS);
        runePower = 1.3;
        stickman.root.position.set(2.02, 0.0, -0.45);
        stickman.root.rotation.set(0, Math.PI / 2, 0);
        stickman.resetPose();
        stickman.torsoPivot.rotation.x = 0.20;
        handsOnLever = true;
      } else if (t < pull1) {
        // Two-handed athletic lever pull! Gears mesh & spin!
        coreWorld.copy(SOCKET_POS);
        runePower = 1.3;
        const u = smoothstep(pull0, pull1, t);
        leverTheta = lerp(-0.10, 0.96, u);
        gearSpin = u * Math.PI * 2.2;
        const bx = lerp(2.02, 1.62, u);
        stickman.root.position.set(bx, 0.0, -0.45);
        stickman.root.rotation.set(0, Math.PI / 2, 0);
        stickman.resetPose();
        // Lean back into the pull for unmistakable weight & effort
        stickman.torsoPivot.rotation.x = lerp(0.22, -0.24, u);
        stickman.headPivot.rotation.x = lerp(-0.12, 0.08, u);
        stickman.leftLeg.pivot.rotation.x = lerp(-0.22, -0.42, u);
        stickman.leftShin.pivot.rotation.x = 0.28;
        stickman.rightLeg.pivot.rotation.x = lerp(0.18, 0.36, u);
        stickman.rightShin.pivot.rotation.x = 0.22;
        handsOnLever = true;
      } else {
        // Lever locked down, gears coast, 18 Hội An lanterns cascade! Stickman watches in awe!
        coreWorld.copy(SOCKET_POS);
        const post = t - pull1;
        leverTheta = 0.96;
        gearSpin = Math.PI * 2.2 + Math.min(post, 1.4) * 0.45;
        runePower = 1.3 + Math.sin(t * 5.0) * 0.18;

        const settleU = smoothstep(0, 0.65, post);
        const turnToStreet = smoothstep(0.35, 1.35, post);
        stickman.root.position.set(1.62, 0.0, -0.45);
        stickman.root.rotation.set(0, lerp(Math.PI / 2, 0.65, turnToStreet), 0);
        stickman.resetPose();
        // Head tilts upward watching lanterns light overhead!
        stickman.torsoPivot.rotation.x = lerp(-0.22, -0.05, settleU);
        stickman.headPivot.rotation.x = lerp(0.05, -0.48, smoothstep(0.2, 0.85, post));
        stickman.headPivot.rotation.y = Math.sin(post * 1.1) * 0.22;
        // Slight happy bounce at end of cascade
        if (t > E.cascadeEnd - 0.6) {
          const hop = Math.abs(Math.sin((t - (E.cascadeEnd - 0.6)) * 5.2));
          stickman.hips.position.y = 0.64 + hop * 0.14;
          stickman.leftArm.pivot.rotation.z = -0.55 - hop * 0.55;
          stickman.rightArm.pivot.rotation.z = 0.55 + hop * 0.55;
        }
      }

      // Chó Vàng watches intently near marigold pot, then bounces happily as lanterns glow
      dog.root.position.set(0.15, 0.0, 2.35);
      dog.root.rotation.set(0, Math.PI * 0.45, 0);
      if (t < E.cascadeStart + 0.5) {
        dog.setSit(t, smoothstep(ins1, E.cascadeStart, t) * 0.28);
      } else {
        const bounce = Math.abs(Math.sin((t - E.cascadeStart) * 8.0)) * 0.22;
        dog.root.position.y = bounce;
        dog.setTrot(t * 14, 0.35, t);
      }
    } else if (t < s5.start) {
      // === SHOT 4: Wide Payoff & Joyful Celebration across Illuminated Hội An ===
      coreWorld.copy(SOCKET_POS);
      leverTheta = 0.96;
      gearSpin = Math.PI * 2.2 + 0.63;
      runePower = 1.25 + Math.sin(t * 4.5) * 0.15;

      const u = (t - s4.start) / (s4.end - s4.start);
      // Stickman celebrates joyfully on the open river quay away from pillar glow
      const hopPhase = (t - s4.start) * 3.4;
      const hopH = Math.max(0, Math.sin(hopPhase)) * 0.38;
      stickman.root.position.set(0.25, hopH, -0.55);
      stickman.root.rotation.set(0, Math.PI + 0.18 + Math.sin(t * 2.2) * 0.14, 0);
      stickman.resetPose();
      stickman.headPivot.rotation.x = -0.14;
      stickman.leftArm.pivot.rotation.z = -2.55 - Math.sin(hopPhase) * 0.25;
      stickman.leftFore.pivot.rotation.x = -0.15;
      stickman.rightArm.pivot.rotation.z = 2.55 + Math.sin(hopPhase) * 0.25;
      stickman.rightFore.pivot.rotation.x = -0.15;
      if (hopH > 0.08) {
        stickman.leftLeg.pivot.rotation.x = -0.25;
        stickman.leftShin.pivot.rotation.x = 0.55;
        stickman.rightLeg.pivot.rotation.x = -0.25;
        stickman.rightShin.pivot.rotation.x = 0.55;
      }

      // Chó Vàng bounds cheerfully beside stickman
      const dHop = Math.max(0, Math.sin(hopPhase * 1.4 + 0.6)) * 0.28;
      dog.root.position.set(-0.90, dHop, -0.55);
      dog.root.rotation.set(0, Math.PI + 0.35, 0);
      dog.setTrot(t * 15, 0.45, t);

      // Sweeping grand pullback across Sông Hoài showing boat, hoa đăng, full shophouses & Chùa Cầu!
      camPos.set(lerp(-0.2, 2.2, u), lerp(2.8, 4.4, u), lerp(-12.2, -16.8, u));
      camLook.set(lerp(1.4, 2.2, u), lerp(2.2, 2.35, u), lerp(0.8, 0.4, u));
    } else {
      // === SHOT 5: Peaceful Riverside Closing & Vietnamese Quote ===
      coreWorld.copy(SOCKET_POS);
      leverTheta = 0.96;
      gearSpin = Math.PI * 2.2 + 0.63;
      runePower = 1.15 + Math.sin(t * 3.0) * 0.10;

      const u = (t - s5.start) / (s5.end - s5.start);
      // Stickman seated naturally on stone embankment edge, legs dangling slightly over Sông Hoài
      stickman.root.position.set(-0.65, 0.0, -1.08);
      stickman.root.rotation.set(0, Math.PI + 0.26, 0); // facing camera 3/4 so canonical face is crisp!
      stickman.resetPose();
      stickman.hips.position.y = 0.24;
      stickman.torsoPivot.rotation.x = 0.08 + Math.sin(t * 1.4) * 0.025;
      stickman.headPivot.rotation.x = -0.10;
      stickman.headPivot.rotation.y = Math.sin(t * 0.85) * 0.12;
      // Legs bent over quay edge
      stickman.leftLeg.pivot.rotation.x = -1.48;
      stickman.leftShin.pivot.rotation.x = 1.42 + Math.sin(t * 1.9) * 0.08;
      stickman.rightLeg.pivot.rotation.x = -1.48;
      stickman.rightShin.pivot.rotation.x = 1.42 - Math.sin(t * 1.9) * 0.08;
      // Relaxed hands resting on quay
      stickman.leftArm.pivot.rotation.set(-0.25, 0, -0.28);
      stickman.rightArm.pivot.rotation.set(-0.25, 0, 0.28);

      // Chó Vàng sits happily right beside stickman on embankment
      dog.root.position.set(0.35, 0.0, -0.82);
      dog.root.rotation.set(0, Math.PI + 0.25, 0);
      dog.setSit(t, 0.12);

      // Gentle wide riverside drift showing glowing hoa đăng on Sông Hoài in foreground,
      // stickman + Chó Vàng seated on the quay, and warm illuminated Hội An behind them!
      camPos.set(lerp(-2.2, -1.0, u), lerp(2.05, 2.35, u), lerp(-7.8, -9.2, u));
      camLook.set(lerp(0.6, 1.4, u), lerp(1.75, 2.05, u), lerp(0.5, 0.9, u));
    }

    // Update mechanism transform & gears
    world.leverPivot.rotation.z = leverTheta;
    world.gearA.rotation.z = gearSpin;
    world.gearB.rotation.z = -gearSpin * (10 / 8); // exact meshing tooth ratio
    world.runeMat.emissiveIntensity = runePower;

    // Position glowing golden core
    world.coreMesh.position.copy(coreWorld);
    world.coreMesh.rotation.y = handsOnCore ? stickman.root.rotation.y : 0;
    const corePulse = 1.0 + Math.sin(t * 5.2) * 0.12;
    world.coreMat.emissiveIntensity = (runePower > 0 ? 1.85 : 1.45) * corePulse;
    world.coreLight.intensity = (runePower > 0 ? 5.2 : 3.6) * corePulse;

    // Apply exact 2-bone arm IK AFTER character & lever matrices are finalized!
    if (handsOnCore) {
      attachHandsToCore(coreWorld, stickYaw);
    } else if (handsOnLever) {
      world.leverHandle.updateMatrixWorld(true);
      const handleWorld = tmpCoreTarget;
      world.leverHandle.getWorldPosition(handleWorld);
      tmpV1.set(handleWorld.x, handleWorld.y, handleWorld.z + 0.14);
      tmpV2.set(handleWorld.x, handleWorld.y, handleWorld.z - 0.14);
      stickman.aimArmToWorld('left', tmpV1, 0.20);
      stickman.aimArmToWorld('right', tmpV2, 0.20);
    }

    world.updateAmbient(t, duskProgress, cascadeProgress);

    camera.position.copy(camPos);
    camera.lookAt(camLook);
  }

  function updateOverlays(t) {
    // Opening corner title badge (0.25 -> 4.2s)
    const titleIn = smoothstep(0.2, 0.85, t);
    const titleOut = 1.0 - smoothstep(3.8, 4.6, t);
    elTitle.style.opacity = String(titleIn * titleOut);

    // Single-line Vietnamese caption synced to timeline.json
    let activeText = '';
    let activeAlpha = 0;
    for (const c of timeline.captions) {
      if (t >= c.start - 0.08 && t <= c.end + 0.08) {
        activeText = c.text;
        const fi = smoothstep(c.start - 0.08, c.start + 0.08, t);
        const fo = 1.0 - smoothstep(c.end - 0.06, c.end + 0.08, t);
        activeAlpha = Math.min(fi, fo);
        break;
      }
    }
    elCaption.textContent = activeText;
    elCaption.style.opacity = String(activeAlpha);
    elCaption.style.transform = `translateY(${((1 - activeAlpha) * 6).toFixed(2)}px)`;

    // Shot 5 poetic title card overlay
    const qIn = smoothstep(E.closingQuoteStart, E.closingQuoteStart + 0.85, t);
    const qOut = 1.0 - smoothstep(E.fadeOutStart, timeline.totalDuration, t);
    elQuote.style.opacity = String(t >= s5.start ? qIn * qOut : 0);

    // Smooth fade-to-black during final 0.95s
    elFade.style.opacity = String(smoothstep(E.fadeOutStart, timeline.totalDuration - 0.05, t));
  }

  window.__TIMELINE__ = timeline;
  window.renderAt = function renderAt(timeSec) {
    const t = THREE.MathUtils.clamp(timeSec, 0, timeline.totalDuration);
    updateCharacterAndCamera(t);
    updateOverlays(t);
    composer.render();
    return true;
  };

  // Warm initial frame at t = 0
  window.renderAt(0.0);
  window.__SCENE_READY__ = true;
}

init().catch((err) => {
  console.error('Scene init failed:', err);
  window.__SCENE_ERROR__ = String(err);
});
