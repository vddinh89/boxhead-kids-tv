import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function makeLimbSegment(length, thickness, mat, tipSize = null) {
  const pivot = new THREE.Group();
  const geo = new THREE.BoxGeometry(thickness, length, thickness);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -length * 0.5;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  pivot.add(mesh);

  const joint = new THREE.Group();
  joint.position.y = -length;
  pivot.add(joint);

  let tip = null;
  if (tipSize) {
    const [tx, ty, tz] = tipSize;
    tip = new THREE.Mesh(new THREE.BoxGeometry(tx, ty, tz), mat);
    tip.position.set(0, -ty * 0.45, tz * 0.25);
    tip.castShadow = true;
    joint.add(tip);
  }
  return { pivot, joint, mesh, tip };
}

/**
 * Canonical A9 Voxel Sandbox Stickman:
 * - Matte solid white slightly-beveled cube head (0.58 x 0.54 x 0.54)
 * - Two short black angled hair tufts forming a V on top
 * - ONLY two flat black vertical-rectangle eyes on planar front face (+Z local)
 * - ZERO nose, ZERO mouth — fixed across every shot, turn, cut, and ending
 * - Thin matte charcoal-black square-section torso rod & 2-segment square limbs
 */
export class StickmanRig {
  constructor() {
    this.root = new THREE.Group();

    const limbMat = new THREE.MeshStandardMaterial({
      color: 0x17171b,
      roughness: 0.88,
      metalness: 0.05,
    });
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xf4f2ec,
      roughness: 0.90,
      metalness: 0.0,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111114 });

    // Hips anchor (local +Z = facing direction)
    this.hips = new THREE.Group();
    this.hips.position.y = 0.64;
    this.root.add(this.hips);

    // Solid thin square-section torso rod
    this.torsoPivot = new THREE.Group();
    this.hips.add(this.torsoPivot);
    const torsoH = 0.44;
    const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, torsoH, 0.14), limbMat);
    torsoMesh.position.y = torsoH * 0.5;
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    this.torsoPivot.add(torsoMesh);

    // Neck & matte white cube head
    this.headPivot = new THREE.Group();
    this.headPivot.position.y = torsoH + 0.04;
    this.torsoPivot.add(this.headPivot);

    const headGeo = new RoundedBoxGeometry(0.58, 0.54, 0.54, 3, 0.048);
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.position.y = 0.27;
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    this.headPivot.add(headMesh);

    // Two flat black vertical-rectangle eyes ONLY (no nose, no mouth)
    const eyeGeo = new THREE.BoxGeometry(0.074, 0.148, 0.012);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.118, 0.265, 0.269);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.118, 0.265, 0.269);
    this.headPivot.add(leftEye, rightEye);

    // Two short black angled hair tufts forming a V on top of head (visible from front AND side)
    const tuftGeo = new THREE.BoxGeometry(0.062, 0.17, 0.062);
    const tuftL = new THREE.Mesh(tuftGeo, limbMat);
    tuftL.position.set(-0.048, 0.585, 0.05);
    tuftL.rotation.z = 0.44;
    tuftL.rotation.x = 0.36;
    tuftL.castShadow = true;
    const tuftR = new THREE.Mesh(tuftGeo, limbMat);
    tuftR.position.set(0.048, 0.585, -0.05);
    tuftR.rotation.z = -0.44;
    tuftR.rotation.x = -0.36;
    tuftR.castShadow = true;
    this.headPivot.add(tuftL, tuftR);

    // Arms (2-segment square profile + block hands)
    this.upperArmLen = 0.29;
    this.foreArmLen = 0.28;
    const shoulderY = torsoH - 0.05;
    this.leftArm = makeLimbSegment(this.upperArmLen, 0.078, limbMat);
    this.leftArm.pivot.position.set(-0.115, shoulderY, 0);
    this.leftFore = makeLimbSegment(this.foreArmLen, 0.072, limbMat, [0.095, 0.095, 0.095]);
    this.leftArm.joint.add(this.leftFore.pivot);
    this.torsoPivot.add(this.leftArm.pivot);

    this.rightArm = makeLimbSegment(this.upperArmLen, 0.078, limbMat);
    this.rightArm.pivot.position.set(0.115, shoulderY, 0);
    this.rightFore = makeLimbSegment(this.foreArmLen, 0.072, limbMat, [0.095, 0.095, 0.095]);
    this.rightArm.joint.add(this.rightFore.pivot);
    this.torsoPivot.add(this.rightArm.pivot);

    // Legs (2-segment square profile + block feet)
    this.thighLen = 0.31;
    this.shinLen = 0.31;
    this.leftLeg = makeLimbSegment(this.thighLen, 0.088, limbMat);
    this.leftLeg.pivot.position.set(-0.088, 0.02, 0);
    this.leftShin = makeLimbSegment(this.shinLen, 0.080, limbMat, [0.10, 0.075, 0.19]);
    this.leftLeg.joint.add(this.leftShin.pivot);
    this.hips.add(this.leftLeg.pivot);

    this.rightLeg = makeLimbSegment(this.thighLen, 0.088, limbMat);
    this.rightLeg.pivot.position.set(0.088, 0.02, 0);
    this.rightShin = makeLimbSegment(this.shinLen, 0.080, limbMat, [0.10, 0.075, 0.19]);
    this.rightLeg.joint.add(this.rightShin.pivot);
    this.hips.add(this.rightLeg.pivot);
  }

  /** Reset rotations before applying a frame pose */
  resetPose() {
    this.hips.position.set(0, 0.64, 0);
    this.torsoPivot.rotation.set(0, 0, 0);
    this.headPivot.rotation.set(0, 0, 0);
    this.leftArm.pivot.rotation.set(0, 0, 0.08);
    this.leftFore.pivot.rotation.set(-0.18, 0, 0);
    this.rightArm.pivot.rotation.set(0, 0, -0.08);
    this.rightFore.pivot.rotation.set(-0.18, 0, 0);
    this.leftLeg.pivot.rotation.set(0, 0, 0);
    this.leftShin.pivot.rotation.set(0, 0, 0);
    this.rightLeg.pivot.rotation.set(0, 0, 0);
    this.rightShin.pivot.rotation.set(0, 0, 0);
  }

  /**
   * 2-bone arm IK aiming a hand toward a WORLD target point (keeps hands locked to core / lever handle).
   * side: 'left' | 'right'
   */
  aimArmToWorld(side, targetWorld, elbowBendOut = 0.25) {
    this.root.updateMatrixWorld(true);
    const arm = side === 'left' ? this.leftArm : this.rightArm;
    const fore = side === 'left' ? this.leftFore : this.rightFore;

    const shoulderLocal = arm.pivot.position.clone();
    const targetLocal = this.torsoPivot.worldToLocal(targetWorld.clone());
    const delta = targetLocal.sub(shoulderLocal);

    const L1 = this.upperArmLen;
    const L2 = this.foreArmLen;
    const maxR = L1 + L2 - 0.015;
    const minR = 0.14;
    let d = delta.length();
    const dir = d > 1e-4 ? delta.clone().divideScalar(d) : new THREE.Vector3(0, -1, 0.5).normalize();
    d = Math.max(minR, Math.min(maxR, d));

    // Law of cosines for elbow angle
    const cosA = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
    const cosB = Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)));
    const bendDown = Math.acos(cosA);
    const elbowFlex = Math.PI - Math.acos(cosB);

    // Choose bend axis slightly downward & outward so elbows read naturally
    const sideSign = side === 'left' ? -1 : 1;
    const hint = new THREE.Vector3(sideSign * elbowBendOut, -1, -0.35).normalize();
    let bendAxis = new THREE.Vector3().crossVectors(dir, hint);
    if (bendAxis.lengthSq() < 1e-4) bendAxis.set(1, 0, 0);
    bendAxis.normalize();

    const upperDir = dir.clone().applyAxisAngle(bendAxis, bendDown).normalize();
    const qUpper = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), upperDir);
    arm.pivot.quaternion.copy(qUpper);

    // Forearm aims from elbow to clamped target in upper-arm local space
    this.root.updateMatrixWorld(true);
    const elbowPos = new THREE.Vector3(0, -L1, 0).applyQuaternion(qUpper).add(shoulderLocal);
    const desiredForeDir = targetLocal.clone().add(shoulderLocal).sub(elbowPos).normalize();
    const foreLocalDir = desiredForeDir.applyQuaternion(qUpper.clone().invert()).normalize();
    const qFore = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), foreLocalDir);
    fore.pivot.quaternion.copy(qFore);
    return elbowFlex;
  }

  getHandWorld(side, out = new THREE.Vector3()) {
    this.root.updateMatrixWorld(true);
    const fore = side === 'left' ? this.leftFore : this.rightFore;
    if (fore.tip) return fore.tip.getWorldPosition(out);
    return fore.joint.getWorldPosition(out);
  }
}

/**
 * Companion Voxel Dog — "Chú Chó Vàng Việt Nam"
 */
export class DogRig {
  constructor() {
    this.root = new THREE.Group();

    const furMain = new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.90 });
    const furDark = new THREE.MeshStandardMaterial({ color: 0xa66a22, roughness: 0.92 });
    const furCream = new THREE.MeshStandardMaterial({ color: 0xf3d8ac, roughness: 0.90 });
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x1d1612 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xc62d26, roughness: 0.65 });

    this.bodyGroup = new THREE.Group();
    this.bodyGroup.position.y = 0.34;
    this.root.add(this.bodyGroup);

    // Body (+Z is forward)
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.25, 0.50), furMain);
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.bodyGroup.add(torso);

    // Cream chest patch
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.10), furCream);
    chest.position.set(0, -0.02, 0.23);
    this.bodyGroup.add(chest);

    // Red traditional collar with tiny gold bell
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.09), collarMat);
    collar.position.set(0, 0.06, 0.21);
    this.bodyGroup.add(collar);
    const bell = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.6, roughness: 0.3 })
    );
    bell.position.set(0, -0.01, 0.27);
    this.bodyGroup.add(bell);

    // Head
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.16, 0.26);
    this.bodyGroup.add(this.headGroup);

    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.25, 0.26), furMain);
    skull.position.set(0, 0.05, 0.04);
    skull.castShadow = true;
    this.headGroup.add(skull);

    // Snout & nose
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.13), furCream);
    snout.position.set(0, -0.01, 0.20);
    this.headGroup.add(snout);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.04), darkMat);
    nose.position.set(0, 0.025, 0.265);
    this.headGroup.add(nose);

    // Eyes
    const eyeGeo = new THREE.BoxGeometry(0.045, 0.055, 0.015);
    const eL = new THREE.Mesh(eyeGeo, darkMat);
    eL.position.set(-0.075, 0.085, 0.172);
    const eR = new THREE.Mesh(eyeGeo, darkMat);
    eR.position.set(0.075, 0.085, 0.172);
    this.headGroup.add(eL, eR);

    // Pointed village-dog ears
    const earGeo = new THREE.BoxGeometry(0.075, 0.11, 0.06);
    const earL = new THREE.Mesh(earGeo, furDark);
    earL.position.set(-0.095, 0.20, 0.02);
    earL.rotation.z = 0.22;
    const earR = new THREE.Mesh(earGeo, furDark);
    earR.position.set(0.095, 0.20, 0.02);
    earR.rotation.z = -0.22;
    this.headGroup.add(earL, earR);

    // Curly wagging tail
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.10, -0.24);
    this.bodyGroup.add(this.tailPivot);
    const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.19, 0.065), furDark);
    tail1.position.set(0, 0.09, -0.05);
    tail1.rotation.x = -0.45;
    this.tailPivot.add(tail1);
    const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.12), furCream);
    tail2.position.set(0, 0.18, -0.03);
    this.tailPivot.add(tail2);

    // 4 articulated legs
    const legGeo = new THREE.BoxGeometry(0.082, 0.24, 0.082);
    const legSpecs = [
      ['fl', -0.095, -0.08, 0.17],
      ['fr', 0.095, -0.08, 0.17],
      ['bl', -0.095, -0.08, -0.17],
      ['br', 0.095, -0.08, -0.17],
    ];
    this.legs = {};
    for (const [k, lx, ly, lz] of legSpecs) {
      const p = new THREE.Group();
      p.position.set(lx, ly, lz);
      const m = new THREE.Mesh(legGeo, furMain);
      m.position.y = -0.12;
      m.castShadow = true;
      p.add(m);
      this.bodyGroup.add(p);
      this.legs[k] = p;
    }
  }

  setTrot(phase, amp = 0.65, wagTime = 0) {
    this.bodyGroup.position.y = 0.34 + Math.abs(Math.sin(phase)) * 0.04 * (amp / 0.65);
    this.bodyGroup.rotation.set(0, 0, 0);
    this.headGroup.rotation.set(0.04 * Math.sin(phase * 2), 0, 0);
    this.legs.fl.rotation.x = Math.sin(phase) * amp;
    this.legs.br.rotation.x = Math.sin(phase) * amp;
    this.legs.fr.rotation.x = -Math.sin(phase) * amp;
    this.legs.bl.rotation.x = -Math.sin(phase) * amp;
    this.tailPivot.rotation.z = Math.sin(wagTime * 11) * 0.42;
    this.tailPivot.rotation.x = 0;
  }

  setSit(wagTime = 0, lookUp = 0.12) {
    this.bodyGroup.position.y = 0.25;
    this.bodyGroup.rotation.x = -0.18;
    this.headGroup.rotation.set(0.16 - lookUp, 0, 0);
    this.legs.fl.rotation.x = 0.16;
    this.legs.fr.rotation.x = 0.16;
    this.legs.bl.rotation.x = 0.95;
    this.legs.br.rotation.x = 0.95;
    this.tailPivot.rotation.z = Math.sin(wagTime * 6.5) * 0.28;
    this.tailPivot.rotation.x = 0.2;
  }
}
