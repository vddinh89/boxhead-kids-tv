import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { StickmanRig, DogRig } from '/src/characters.js';
import { createKidsTextures } from './kids-textures.js';
import { buildKidsRoom } from './kids-world.js';

const WIDTH = 1280;
const HEIGHT = 720;

const smoothstep = (e0, e1, x) => {
  const t = THREE.MathUtils.clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = THREE.MathUtils.lerp;

async function init() {
  const tl = await (await fetch('/output/kids/current_timeline.json')).json();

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
  renderer.toneMappingExposure = 1.04;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cceeff');
  scene.fog = new THREE.FogExp2('#dff1ff', 0.014);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(44, WIDTH / HEIGHT, 0.1, 80);

  const tex = createKidsTextures(tl.room, tl.wallSign);
  const world = buildKidsRoom(scene, tex, tl.room);

  const stickman = new StickmanRig();
  scene.add(stickman.root);
  const dog = new DogRig();
  scene.add(dog.root);

  // Hydrate episode UI text
  const elEpBadge = document.getElementById('ep-badge');
  const elEpKicker = document.getElementById('ep-kicker');
  const elEpTitle = document.getElementById('ep-title');
  const elBanner = document.getElementById('branch-banner');
  const elChoice = document.getElementById('choice-overlay');
  const elCardA = document.getElementById('card-a');
  const elCardB = document.getElementById('card-b');
  const elTextA = document.getElementById('text-a');
  const elTextB = document.getElementById('text-b');
  const elCountNum = document.getElementById('countdown-num');
  const elCountArc = document.getElementById('countdown-arc');
  const elEndscreen = document.getElementById('endscreen-overlay');
  const elEsSlotA = document.getElementById('es-slot-a');
  const elEsSlotB = document.getElementById('es-slot-b');
  const elEsTextA = document.getElementById('es-text-a');
  const elEsTextB = document.getElementById('es-text-b');
  const elStarBadge = document.getElementById('star-badge');
  const elMoralCard = document.getElementById('moral-card');
  const elMoralMain = document.getElementById('moral-main');
  const elTakeaway = document.getElementById('takeaway-card');
  const elTakeMain = document.getElementById('takeaway-main');
  const elTakeSub = document.getElementById('takeaway-sub');
  const elCaption = document.getElementById('caption-bar');
  const elFlash = document.getElementById('flash-overlay');
  const elFade = document.getElementById('fade-overlay');

  const epPad = String(tl.episode).padStart(2, '0');
  elEpKicker.textContent = `TẬP ${epPad} · PHIÊU LƯU TỰ LẬP`;
  elEpTitle.textContent = tl.title;
  elTextA.textContent = `${tl.choiceA.icon} ${tl.choiceA.label}`;
  elTextB.textContent = `${tl.choiceB.icon} ${tl.choiceB.label}`;
  elEsTextA.textContent = `${tl.choiceA.icon} ${tl.choiceA.label}`;
  elEsTextB.textContent = `${tl.choiceB.icon} ${tl.choiceB.label}`;
  elStarBadge.textContent = `★ HUY HIỆU: ${tl.badgeTitle} ★`;
  elMoralMain.textContent = tl.moralSummary || tl.badgeTitle;
  elTakeMain.textContent = `${tl.badgeTitle} — ĐẦU HỘP & BÉ CÚN`;
  elTakeSub.textContent = 'Chăm chỉ · Gọn gàng · Sạch sẽ · Ham học hỏi';

  const A = tl.acts;
  const RING_CIRC = 314.16;

  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();

  function setToysScattered(wobbleT = 0, extraBump = 0) {
    for (let i = 0; i < world.toys.length; i++) {
      const ty = world.toys[i];
      ty.mesh.visible = true;
      ty.mesh.position.set(ty.scatX, ty.scatY + Math.abs(Math.sin(wobbleT * 6 + i)) * extraBump, ty.scatZ);
      ty.mesh.rotation.set(ty.scatRotX || 0, ty.rotY, ty.scatRotZ || 0);
    }
  }

  function updateScene(t, mode = 'main') {
    let duskAmount = 0.0;
    let victoryGlow = 0.0;
    let chestLidAngle = 0.0;
    let showStar = false;
    let starY = 2.75;
    let starScale = 1.0;
    let confProgress = -1.0;

    // Reset overlays
    elEpBadge.style.opacity = '0';
    elBanner.style.opacity = '0';
    elChoice.style.opacity = '0';
    elEndscreen.style.opacity = '0';
    elStarBadge.style.opacity = '0';
    elMoralCard.style.opacity = '0';
    elTakeaway.style.opacity = '0';
    elFlash.style.opacity = '0';

    if (mode === 'endscreen') {
      const es = tl.clip1EndScreen;
      const holdStart = es ? es.holdStart : A.branchB.start;
      const clip1TotalDur = es ? es.totalDuration : (A.branchB.start + 8.5);
      setToysScattered(0, 0);
      chestLidAngle = 0.85;

      const shift = smoothstep(holdStart - 0.2, holdStart + 0.5, t);
      const waveBlend = smoothstep(holdStart, holdStart + 0.45, t);
      stickman.root.position.set(0.0, 0.0, 0.55);
      stickman.root.rotation.set(0, Math.PI, 0);
      stickman.resetPose();
      stickman.headPivot.rotation.y = Math.sin((t - A.choice.start) * 3.1) * 0.42;
      const wave = Math.sin((t - holdStart) * 5.2) * 0.16;
      stickman.leftArm.pivot.rotation.set(
        lerp(-0.35, -0.25, waveBlend),
        0,
        lerp(-0.45, -2.05 - wave, waveBlend)
      );
      stickman.rightArm.pivot.rotation.set(
        lerp(-0.35, -0.25, waveBlend),
        0,
        lerp(0.45, 2.05 + wave, waveBlend)
      );

      dog.root.position.set(lerp(1.15, 0.72, shift), 0, 0.85);
      dog.root.rotation.set(0, Math.PI - lerp(0.35, 0.20, shift), 0);
      dog.setSit(t, 0.22);
      dog.root.position.y = Math.abs(Math.sin(t * 4.5)) * 0.08;

      camPos.set(0.0, 2.25, -5.2);
      camLook.set(0.0, 1.38, 1.25);

      const pulse = 1.0 + Math.sin((t - A.choice.start) * 5.2) * 0.025;
      elCardA.style.transform = `scale(${pulse.toFixed(3)})`;
      elCardB.style.transform = `scale(${(2 - pulse).toFixed(3)})`;

      const cdStart = A.choice.countdownStart;
      const cdDur = 5.0;
      const remain = THREE.MathUtils.clamp(cdStart + cdDur - t, 0, cdDur);
      const shown = t < cdStart ? 5 : Math.max(1, Math.ceil(remain));
      elCountNum.textContent = String(shown);
      const frac = t < cdStart ? 0 : (cdDur - remain) / cdDur;
      elCountArc.style.strokeDashoffset = String(frac * RING_CIRC);

      if (t < holdStart) {
        elChoice.style.opacity = '1';
        elEndscreen.style.opacity = '0';
      } else {
        const xf = smoothstep(holdStart, holdStart + 0.45, t);
        elChoice.style.opacity = String(1 - xf);
        elEndscreen.style.opacity = String(xf);
        const ep = Math.sin((t - holdStart) * 4.2) * 0.018;
        elEsSlotA.style.transform = `scale(${(1.0 + ep).toFixed(4)})`;
        elEsSlotB.style.transform = `scale(${(1.0 - ep).toFixed(4)})`;
      }

      world.chestLidPivot.rotation.x = chestLidAngle;
      world.starGroup.visible = false;
      for (const c of world.confetti) c.mesh.visible = false;

      world.updateMood(t, duskAmount, victoryGlow);
      camera.position.copy(camPos);
      camera.lookAt(camLook);

      let capText = '';
      let capAlpha = 0;
      if (t < holdStart) {
        for (const c of tl.captions) {
          if (t >= c.start - 0.06 && t <= c.end + 0.08) {
            capText = c.text;
            const fi = smoothstep(c.start - 0.06, c.start + 0.08, t);
            const fo = 1.0 - smoothstep(c.end - 0.05, c.end + 0.08, t);
            capAlpha = Math.min(fi, fo);
            break;
          }
        }
      }
      elCaption.textContent = capText;
      elCaption.style.opacity = String(capAlpha);
      elFade.style.opacity = String(smoothstep(clip1TotalDur - 0.55, clip1TotalDur - 0.04, t));
      return;
    }

    if (t < A.choice.start) {
      // === ACT 1: Welcome Wave, Story Hook & Dilemma ===
      const u = (t - A.hook.start) / (A.choice.start - A.hook.start);
      setToysScattered(0, 0);
      chestLidAngle = 0.45; // slightly open upward toward back wall

      stickman.resetPose();
      if (u < 0.30) {
        // Beat 1: Cheerful intro wave toward kids!
        const wu = u / 0.30;
        stickman.root.position.set(lerp(-0.55, -1.05, smoothstep(0.55, 1.0, wu)), 0.0, 0.85);
        stickman.root.rotation.set(0, lerp(Math.PI, -0.75, smoothstep(0.65, 1.0, wu)), 0);
        stickman.hips.position.y = 0.62 + Math.abs(Math.sin(t * 6.0)) * 0.03;
        stickman.rightArm.pivot.rotation.set(0, 0, 2.25 + Math.sin(t * 9.0) * 0.28);
        stickman.leftArm.pivot.rotation.set(-0.2, 0, -0.25);

        dog.root.position.set(lerp(1.35, 0.85, wu), 0, 1.05);
        dog.root.rotation.set(0, Math.PI + 0.25, 0);
        dog.setSit(t, 0.24);
        dog.root.position.y = Math.abs(Math.sin(t * 5.2)) * 0.06;
      } else if (u < 0.68) {
        // Beat 2: Temptation hook! Chú Đầu Hộp eagerly focuses on play/distraction
        const hu = (u - 0.30) / 0.38;
        stickman.root.position.set(lerp(-1.05, -1.55, smoothstep(0.0, 0.35, hu)), 0.0, 0.95);
        stickman.root.rotation.set(0, -1.15, 0);
        const bob = Math.sin(t * 7.8) * 0.045;
        stickman.hips.position.y = 0.62 + bob;
        stickman.torsoPivot.rotation.x = 0.16;
        stickman.leftArm.pivot.rotation.set(-0.95, 0, -0.18);
        stickman.rightArm.pivot.rotation.set(-0.95, 0, 0.18);

        const du = smoothstep(0.10, 0.90, hu);
        dog.root.position.set(lerp(0.85, -0.30, du), 0, lerp(1.05, 1.02, du));
        dog.root.rotation.set(0, -Math.PI / 2 + 0.15, 0);
        if (du < 0.95) dog.setTrot(t * 10.5, 0.62, t);
        else dog.setSit(t, 0.24);
      } else {
        // Beat 3: Dilemma! Glancing between temptation and tidy chest
        const du2 = (u - 0.68) / 0.32;
        stickman.root.position.set(-1.55, 0.0, 0.95);
        stickman.root.rotation.set(0, lerp(-1.15, -0.35, smoothstep(0.0, 0.75, du2)), 0);
        const bob = Math.sin(t * 6.4) * 0.035;
        stickman.hips.position.y = 0.62 + bob;
        stickman.torsoPivot.rotation.x = 0.12;
        stickman.leftArm.pivot.rotation.set(-0.75, 0, -0.22);
        stickman.rightArm.pivot.rotation.set(-0.75, 0, 0.22);
        stickman.headPivot.rotation.y = Math.sin(du2 * 8.5) * 0.28;

        dog.root.position.set(-0.30, 0, 1.02);
        dog.root.rotation.set(0, -Math.PI / 2 + 0.38, 0);
        dog.setSit(t, 0.28);
      }

      // Opening episode badge
      elEpBadge.style.opacity = String(smoothstep(0.20, 0.70, t) * (1 - smoothstep(A.choice.start - 0.85, A.choice.start - 0.18, t)));

      camPos.set(lerp(-0.25, 0.0, u), lerp(2.55, 2.35, u), lerp(-6.0, -5.45, u));
      camLook.set(lerp(-0.2, -0.15, u), 1.35, 1.40);
    } else if (t < A.branchB.start) {
      // === ACT 2: Interactive Choice Screen (A vs B + 5s live countdown!) ===
      const u = (t - A.choice.start) / (A.branchB.start - A.choice.start);
      setToysScattered(0, 0);
      chestLidAngle = 0.85; // inviting open lid upward

      // Chú Đầu Hộp centered facing camera 3/4, glancing between A (left/screen-left -> +X chest) and B (screen-right -> -X game)
      stickman.root.position.set(0.0, 0.0, 0.55);
      stickman.root.rotation.set(0, Math.PI, 0);
      stickman.resetPose();
      stickman.headPivot.rotation.y = Math.sin((t - A.choice.start) * 3.1) * 0.42;
      stickman.leftArm.pivot.rotation.set(-0.35, 0, -0.45);
      stickman.rightArm.pivot.rotation.set(-0.35, 0, 0.45);

      dog.root.position.set(1.15, 0, 0.85);
      dog.root.rotation.set(0, Math.PI - 0.35, 0);
      dog.setSit(t, 0.22);
      dog.root.position.y = Math.abs(Math.sin(t * 4.5)) * 0.08;

      camPos.set(0.0, 2.25, -5.2);
      camLook.set(0.0, 1.38, 1.25);

      // Animate Choice Overlay + 5s countdown
      const cAlpha = smoothstep(0.0, 0.35, t - A.choice.start) * (1 - smoothstep(A.branchB.start - 0.35, A.branchB.start, t));
      elChoice.style.opacity = String(cAlpha);
      const pulse = 1.0 + Math.sin((t - A.choice.start) * 5.2) * 0.025;
      elCardA.style.transform = `scale(${pulse.toFixed(3)})`;
      elCardB.style.transform = `scale(${(2 - pulse).toFixed(3)})`;

      const cdStart = A.choice.countdownStart;
      const cdDur = 5.0;
      const remain = THREE.MathUtils.clamp(cdStart + cdDur - t, 0, cdDur);
      const shown = t < cdStart ? 5 : Math.max(1, Math.ceil(remain));
      elCountNum.textContent = String(shown);
      const frac = t < cdStart ? 0 : (cdDur - remain) / cdDur;
      elCountArc.style.strokeDashoffset = String(frac * RING_CIRC);
    } else if (t < A.branchA.start) {
      // === ACT 3B: Branch B Funny Consequence & Gentle Lesson ===
      const bt = t - A.branchB.start;
      const bd = A.branchA.start - A.branchB.start;
      const u = bt / bd;
      duskAmount = smoothstep(0.0, 0.42, u) * 0.82;
      chestLidAngle = 0.0;

      elBanner.className = 'mode-b';
      elBanner.textContent = tl.branchBLabel;
      elBanner.style.opacity = String(smoothstep(0.05, 0.35, bt) * (1 - smoothstep(bd - 0.4, bd, bt)));

      // Brief rewind white flash at end transitioning into Branch A
      if (t > A.branchA.start - 0.35) {
        elFlash.style.opacity = String(smoothstep(A.branchA.start - 0.35, A.branchA.start - 0.05, t) * 0.88);
      }

      if (u < 0.22) {
        // Still stubbornly playing game!
        setToysScattered(bt, 0);
        stickman.root.position.set(-1.35, 0, 0.95);
        stickman.root.rotation.set(0, -1.0, 0);
        stickman.resetPose();
        stickman.torsoPivot.rotation.x = 0.22;
        stickman.leftArm.pivot.rotation.set(-1.0, 0, -0.15);
        stickman.rightArm.pivot.rotation.set(-1.0, 0, 0.15);
        dog.root.position.set(1.15, 0, 0.55);
        dog.root.rotation.set(0, -1.3, 0);
        dog.setSit(t, 0.0);
      } else if (u < 0.46) {
        // Hilarious cartoon BOING trip on a toy block!!
        const tu = (u - 0.22) / 0.24;
        const hopY = Math.sin(tu * Math.PI) * 1.48;
        setToysScattered(bt, Math.sin(tu * Math.PI) * 0.22);
        stickman.root.position.set(lerp(-1.25, -0.15, tu), hopY, 0.85);
        stickman.root.rotation.set(0, Math.PI, Math.sin(tu * Math.PI) * 0.55);
        stickman.resetPose();
        stickman.leftArm.pivot.rotation.z = -2.45;
        stickman.rightArm.pivot.rotation.z = 2.45;
        stickman.leftLeg.pivot.rotation.x = -0.65;
        stickman.rightLeg.pivot.rotation.x = 0.45;
        dog.root.position.set(1.15, Math.sin(tu * Math.PI) * 0.45, 0.45);
        dog.root.rotation.set(0, Math.PI + 0.3, 0);
        dog.setTrot(t * 16, 0.5, t);
      } else {
        // Funny clutter pile around Chú Đầu Hộp & gentle reflection for branch_b_lesson
        const fu = smoothstep(0.46, 0.62, u);
        for (let i = 0; i < world.toys.length; i++) {
          const ty = world.toys[i];
          ty.mesh.visible = true;
          ty.mesh.position.set(
            lerp(ty.scatX, ty.bX, fu),
            lerp(ty.scatY, ty.bY, fu) + (1 - fu) * Math.sin(fu * Math.PI) * 0.9,
            lerp(ty.scatZ, ty.bZ, fu)
          );
          ty.mesh.rotation.set(
            lerp(ty.scatRotX || 0, (ty.bRotX || 0) + (ty.bRotZ ? 0 : 0.04 * Math.sin(i)), fu),
            ty.rotY + fu * (ty.bRotZ ? 0.5 : 0.25),
            lerp(ty.scatRotZ || 0, (ty.bRotZ || 0) + (ty.bRotZ ? 0 : 0.04 * Math.cos(i * 1.7)), fu)
          );
        }
        stickman.root.position.set(-0.2, 0, 0.85);
        stickman.root.rotation.set(0, Math.PI, 0);
        stickman.resetPose();
        // Slumped "oops!" posture with gentle head-shake & breathing bob
        stickman.hips.position.y = 0.54 + Math.sin(bt * 2.4) * 0.02;
        stickman.torsoPivot.rotation.x = 0.26;
        stickman.headPivot.rotation.x = 0.32;
        stickman.headPivot.rotation.y = Math.sin(bt * 3.2) * 0.18;
        stickman.leftArm.pivot.rotation.set(0.15, 0, -0.15);
        stickman.rightArm.pivot.rotation.set(0.15, 0, 0.15);

        // Puppy playfully peek-a-boo out from stacked blocks!
        dog.root.position.set(1.15, 0, 0.45);
        dog.root.rotation.set(0, Math.PI + 0.15, 0);
        dog.setSit(t, 0.18);
      }

      camPos.set(lerp(-0.2, 0.25, u), 2.35, -5.75);
      camLook.set(0.05, 1.25, 1.15);
    } else if (t < (A.moral ? A.moral.start : A.takeaway.start)) {
      // === ACT 3A: Branch A Independent Tidy & Magical Victory ===
      const end3A = A.moral ? A.moral.start : A.takeaway.start;
      const at = t - A.branchA.start;
      const ad = end3A - A.branchA.start;
      const u = at / ad;
      victoryGlow = smoothstep(0.12, 0.65, u);

      // Brief rewind flash dissipates cleanly
      if (at < 0.32) {
        elFlash.style.opacity = String((1 - smoothstep(0.0, 0.32, at)) * 0.88);
      }

      // Show Branch A banner while tidying, cleanly hand off to golden Star Badge at climax
      elBanner.className = 'mode-a';
      elBanner.textContent = tl.branchALabel;
      elBanner.style.opacity = String(smoothstep(0.15, 0.45, at) * (1 - smoothstep(0.50, 0.58, u)));

      // Hinged lid wide open upward while tidying -> snaps cleanly shut at u=0.54..0.60!
      chestLidAngle = u < 0.54 ? 1.35 : lerp(1.35, 0.0, smoothstep(0.54, 0.60, u));

      // All 14 toys arc joyfully one by one into the wooden toy chest across 0.05..0.52
      for (let i = 0; i < world.toys.length; i++) {
        const ty = world.toys[i];
        const tStart = 0.05 + (i / 14) * 0.37;
        const tEnd = tStart + 0.10;
        if (u < tStart) {
          ty.mesh.visible = true;
          ty.mesh.position.set(ty.scatX, ty.scatY, ty.scatZ);
          ty.mesh.rotation.set(ty.scatRotX || 0, ty.rotY, ty.scatRotZ || 0);
        } else if (u < tEnd) {
          const pu = (u - tStart) / (tEnd - tStart);
          ty.mesh.visible = true;
          ty.mesh.position.set(
            lerp(ty.scatX, world.chestWorld.x, pu),
            lerp(ty.scatY, world.chestWorld.y + 0.1, pu) + Math.sin(pu * Math.PI) * 1.15,
            lerp(ty.scatZ, world.chestWorld.z, pu)
          );
          ty.mesh.rotation.set(pu * Math.PI * 2, ty.rotY, pu * Math.PI);
        } else {
          ty.mesh.visible = false; // snugly stored inside chest!
        }
      }

      if (u < 0.56) {
        // Energetic joyful tidying motion back and forth
        const sway = Math.sin(at * 5.2);
        stickman.root.position.set(lerp(-0.4, 1.55, (sway + 1) * 0.5), Math.abs(Math.cos(at * 5.2)) * 0.14, 0.85);
        stickman.root.rotation.set(0, sway > 0 ? Math.PI * 0.55 : -Math.PI * 0.35, 0);
        stickman.resetPose();
        stickman.torsoPivot.rotation.x = 0.18;
        stickman.leftArm.pivot.rotation.set(-0.9, 0, -0.3);
        stickman.rightArm.pivot.rotation.set(-0.9, 0, 0.3);

        dog.root.position.set(lerp(1.2, -0.3, (Math.sin(at * 4.5 + 1.2) + 1) * 0.5), Math.abs(Math.sin(at * 9)) * 0.12, 1.35);
        dog.root.rotation.set(0, Math.cos(at * 4.5 + 1.2) > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
        dog.setTrot(t * 14, 0.65, t);
      } else {
        // Sparkling tidy room + joyful V-arm celebration + 3D Spinning Ngôi Sao Tự Lập!!
        showStar = true;
        starY = 2.75;
        confProgress = (u - 0.56) / 0.44;
        elStarBadge.style.opacity = String(smoothstep(0.56, 0.66, u));
        const popScale = lerp(0.65, 1.0, smoothstep(0.56, 0.68, u)) + Math.sin(at * 6.0) * 0.03;
        elStarBadge.style.transform = `translateX(-50%) scale(${popScale.toFixed(3)})`;

        const hop = Math.max(0, Math.sin((at - ad * 0.56) * 7.0)) * 0.34;
        stickman.root.position.set(-0.35, hop, 0.65);
        stickman.root.rotation.set(0, Math.PI, 0);
        stickman.resetPose();
        stickman.leftArm.pivot.rotation.z = -2.55 - hop * 0.4;
        stickman.rightArm.pivot.rotation.z = 2.55 + hop * 0.4;
        stickman.headPivot.rotation.x = -0.14;

        dog.root.position.set(0.95, Math.max(0, Math.sin((at - ad * 0.56) * 8.5 + 0.8)) * 0.25, 0.75);
        dog.root.rotation.set(0, Math.PI + 0.25, 0);
        dog.setTrot(t * 15, 0.45, t);
      }

      camPos.set(lerp(0.2, 0.0, u), lerp(2.4, 2.25, u), lerp(-5.8, -5.6, u));
      camLook.set(0.2, 1.48, 1.35);
    } else if (A.moral && t < A.takeaway.start) {
      // === ACT 4A: Dedicated Moral Closing ("BÀI HỌC HÔM NAY") ===
      const mt = t - A.moral.start;
      const md = A.takeaway.start - A.moral.start;
      const u = mt / md;
      victoryGlow = 1.0;
      chestLidAngle = 0.0;
      showStar = true;
      starY = 2.58;
      starScale = 0.78;
      confProgress = 0.4 + u * 0.35;
      for (const ty of world.toys) ty.mesh.visible = false;

      elMoralCard.style.opacity = String(smoothstep(0.10, 0.45, mt) * (1 - smoothstep(md - 0.45, md - 0.05, mt)));

      // Warm, attentive nodding & expressive open-arm explanation toward the viewer
      stickman.root.position.set(-0.42, 0.0, 0.52);
      stickman.root.rotation.set(0, Math.PI + 0.10, 0);
      stickman.resetPose();
      stickman.hips.position.y = 0.62 + Math.sin(mt * 3.0) * 0.02;
      stickman.headPivot.rotation.x = Math.sin(mt * 3.4) * 0.11;
      stickman.headPivot.rotation.y = Math.sin(mt * 1.9) * 0.10;
      stickman.leftArm.pivot.rotation.set(-0.55 + Math.sin(mt * 4.0) * 0.18, 0, -0.55);
      stickman.rightArm.pivot.rotation.set(-0.55 + Math.cos(mt * 4.0) * 0.18, 0, 0.55);

      // Bé Cún Vàng happy bounce
      dog.root.position.set(0.82, Math.abs(Math.sin(mt * 5.2)) * 0.09, 0.62);
      dog.root.rotation.set(0, Math.PI + 0.28, 0);
      dog.setSit(t, 0.26);

      camPos.set(lerp(0.0, -0.05, u), 2.15, lerp(-5.70, -5.90, u));
      camLook.set(0.05, 1.56, 1.18);
    } else {
      // === ACT 4B: Positive Takeaway & Cheerful Wave Goodbye ===
      const tt = t - A.takeaway.start;
      const td = tl.totalDuration - A.takeaway.start;
      const u = tt / td;
      victoryGlow = 1.0;
      chestLidAngle = 0.0;
      showStar = true;
      starY = 2.56;
      starScale = 0.78;
      confProgress = 0.6 + u * 0.4;
      for (const ty of world.toys) ty.mesh.visible = false;

      elTakeaway.style.opacity = String(smoothstep(0.1, 0.45, tt) * (1 - smoothstep(td - 0.9, td - 0.1, tt)));

      // Friendly wave goodbye next to Bé Cún Vàng!
      stickman.root.position.set(-0.45, 0.0, 0.45);
      stickman.root.rotation.set(0, Math.PI + 0.15, 0);
      stickman.resetPose();
      stickman.rightArm.pivot.rotation.z = 2.15 + Math.sin(t * 9.0) * 0.35;
      stickman.leftArm.pivot.rotation.z = -0.25;

      dog.root.position.set(0.75, 0.0, 0.55);
      dog.root.rotation.set(0, Math.PI + 0.22, 0);
      dog.setSit(t, 0.15);

      camPos.set(lerp(0.0, 0.15, u), 2.12, lerp(-5.75, -6.05, u));
      camLook.set(0.1, 1.56, 1.15);
    }

    // Update hinges, star, confetti, room mood & camera
    world.chestLidPivot.rotation.x = chestLidAngle;
    world.starGroup.visible = showStar;
    if (showStar) {
      world.starGroup.position.set(-0.35, starY + Math.sin(t * 3.8) * 0.09, 1.05);
      world.starGroup.scale.setScalar(starScale);
      // Gentle playful front-facing sway so the 5-point star silhouette always shines clearly!
      world.starMesh.rotation.y = Math.sin(t * 2.2) * 0.42;
      world.starMesh.rotation.z = Math.sin(t * 3.1) * 0.14;
      const sPulse = 2.5 + Math.sin(t * 5.0) * 0.3;
      world.starHalo.scale.set(sPulse, sPulse, 1);
    }
    for (const c of world.confetti) {
      if (confProgress < 0) {
        c.mesh.visible = false;
      } else {
        c.mesh.visible = true;
        const r = c.rad * Math.min(1.0, confProgress * 1.4);
        const cy = 0.8 + ((confProgress * c.speed + c.ph) % 3.6);
        c.mesh.position.set(Math.cos(c.ang + t * 0.6) * r, cy, 0.9 + Math.sin(c.ang + t * 0.6) * r * 0.5);
        c.mesh.rotation.set(t * c.spin, t * c.spin * 0.7, t * 2.0);
      }
    }

    world.updateMood(t, duskAmount, victoryGlow);
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    // Captions synced to current_timeline.json
    let capText = '';
    let capAlpha = 0;
    for (const c of tl.captions) {
      if (t >= c.start - 0.06 && t <= c.end + 0.08) {
        capText = c.text;
        const fi = smoothstep(c.start - 0.06, c.start + 0.08, t);
        const fo = 1.0 - smoothstep(c.end - 0.05, c.end + 0.08, t);
        capAlpha = Math.min(fi, fo);
        break;
      }
    }
    elCaption.textContent = capText;
    elCaption.style.opacity = String(capAlpha);

    // Smooth ending fade to dark
    elFade.style.opacity = String(smoothstep(tl.totalDuration - 0.75, tl.totalDuration - 0.04, t));
  }

  window.__TIMELINE__ = tl;
  window.renderAt = function renderAt(timeSec, mode = 'main') {
    const maxDur = (mode === 'endscreen' && tl.clip1EndScreen)
      ? tl.clip1EndScreen.totalDuration
      : tl.totalDuration;
    const t = THREE.MathUtils.clamp(timeSec, 0, maxDur);
    updateScene(t, mode);
    renderer.render(scene, camera);
    return true;
  };

  window.renderAt(0.0);
  window.__SCENE_READY__ = true;
}

init().catch((err) => {
  console.error('Kids scene init failed:', err);
  window.__SCENE_ERROR__ = String(err);
});
