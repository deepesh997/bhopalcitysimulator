// Lightweight 2-bone analytical Inverse Kinematics (IK) helper inspired by
// Three.js webgl_animation_skinning_ik. Keeps articulated arms/legs connected
// cleanly at shoulders/elbows/hips/knees across vehicles and walk cycles.

import * as THREE from "three";

const _dir = new THREE.Vector3();

/**
 * Solves joint angles for a 2-bone limb (upper + lower) targeting a point
 * in the limb root's local space using the law of cosines.
 *
 * @param {THREE.Group} upperPivot - Shoulder or hip pivot group
 * @param {THREE.Group} lowerPivot - Elbow or knee pivot group (positioned at -upperLen on Y)
 * @param {THREE.Vector3} targetLocal - Desired end-effector position in upperPivot's parent space
 * @param {number} upperLen - Upper bone length
 * @param {number} lowerLen - Lower bone length
 * @param {number} bendSign - +1 for knee (bends backward), -1 for elbow (bends forward)
 */
export function solveTwoBoneIK(upperPivot, lowerPivot, targetLocal, upperLen, lowerLen, bendSign = -1) {
  _dir.copy(targetLocal).sub(upperPivot.position);
  const rawDist = _dir.length();
  const minDist = Math.abs(upperLen - lowerLen) + 0.02;
  const maxDist = upperLen + lowerLen - 0.02;
  const dist = Math.max(minDist, Math.min(maxDist, rawDist));

  // Law of cosines for upper & lower hinge angles
  const cosUpper = (upperLen * upperLen + dist * dist - lowerLen * lowerLen) / (2 * upperLen * dist);
  const cosElbow = (upperLen * upperLen + lowerLen * lowerLen - dist * dist) / (2 * upperLen * lowerLen);

  const upperOffset = Math.acos(Math.max(-1, Math.min(1, cosUpper)));
  const elbowAngle = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosElbow)));

  // Aim upper segment pitch toward target in YZ plane (+ subtle X yaw)
  const targetPitch = Math.atan2(-_dir.z, -_dir.y);
  const yaw = Math.atan2(_dir.x, Math.max(0.05, Math.hypot(_dir.y, _dir.z)));

  upperPivot.rotation.set(targetPitch + bendSign * upperOffset * 0.55, 0, yaw * 0.35);
  lowerPivot.rotation.set(-bendSign * elbowAngle * 0.85, 0, 0);
}

/**
 * Applies smooth articulated walking or idle breathing pose.
 */
export function applyWalkGait(userData, walkPhase, amp = 0.5, isMoving = true) {
  if (!userData.legL || !userData.legR || !userData.armL || !userData.armR) return;
  if (!isMoving) {
    userData.legL.rotation.x *= 0.84;
    userData.legR.rotation.x *= 0.84;
    userData.armL.rotation.x *= 0.84;
    userData.armR.rotation.x *= 0.84;
    if (userData.kneeL) userData.kneeL.rotation.x *= 0.84;
    if (userData.kneeR) userData.kneeR.rotation.x *= 0.84;
    if (userData.elbowL) userData.elbowL.rotation.x = THREE.MathUtils.lerp(userData.elbowL.rotation.x, 0.14, 0.12);
    if (userData.elbowR) userData.elbowR.rotation.x = THREE.MathUtils.lerp(userData.elbowR.rotation.x, 0.14, 0.12);
    return;
  }

  const s = Math.sin(walkPhase);
  userData.legL.rotation.x = s * amp;
  userData.legR.rotation.x = -s * amp;
  // Knees bend backward on swing-through (realistic articulated stride!)
  if (userData.kneeL) userData.kneeL.rotation.x = -Math.max(0, -Math.cos(walkPhase)) * amp * 0.9;
  if (userData.kneeR) userData.kneeR.rotation.x = -Math.max(0, Math.cos(walkPhase)) * amp * 0.9;

  userData.armL.rotation.x = -s * amp * 0.72;
  userData.armR.rotation.x = s * amp * 0.72;
  // Elbows hold natural relaxed slight bend
  if (userData.elbowL) userData.elbowL.rotation.x = 0.25 + Math.max(0, s) * 0.35;
  if (userData.elbowR) userData.elbowR.rotation.x = 0.25 + Math.max(0, -s) * 0.35;
}
