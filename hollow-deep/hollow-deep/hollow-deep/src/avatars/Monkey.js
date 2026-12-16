import * as THREE from 'three';
import { buildHollow } from './HollowMonkey.js';

// Procedural, original monkey: ~15 meshes, shared geometry, Lambert materials.
const SPH = new THREE.SphereGeometry(1, 14, 10);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 8);
const UP = new THREE.Vector3(0, 1, 0);
const lam = c => new THREE.MeshLambertMaterial({ color: c });
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

function ell(mat, [sx, sy, sz], [x, y, z]) {
  const m = new THREE.Mesh(SPH, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); return m;
}

// Positions are in the parent's local space (the XR rig for the player).
export function createMonkey({ fur = 0x8b5a3c, hideHead = false, style = 'classic' } = {}) {
  const root = new THREE.Group();
  const furM = lam(fur), faceM = lam(0xf6d7ab), skinM = lam(0xe3b98a), pinkM = lam(0xf59aa5);
  const darkM = lam(0x2b1b16), whiteM = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // Head origin = the eyes (the headset camera), so it lines up with the player.
  const head = new THREE.Group(); head.visible = !hideHead; root.add(head);
  head.add(ell(furM, [.14, .135, .14], [0, -.02, .09]), ell(faceM, [.1, .085, .07], [0, -.035, -.02]),
    ell(skinM, [.05, .04, .035], [0, -.075, -.075]), ell(darkM, [.012, .009, .01], [0, -.058, -.108]));
  for (const s of [-1, 1]) head.add(
    ell(darkM, [.022, .026, .012], [s * .042, .012, -.082]), ell(whiteM, [.007, .008, .005], [s * .047, .02, -.092]),
    ell(pinkM, [.018, .012, .008], [s * .07, -.04, -.085]),
    ell(furM, [.02, .05, .05], [s * .14, -.005, .09]), ell(pinkM, [.012, .032, .032], [s * .155, -.005, .09]));

  const body = new THREE.Group(); root.add(body);
  body.add(ell(furM, [.15, .2, .12], [0, 0, 0]), ell(faceM, [.1, .14, .05], [0, -.02, -.075]));
  const tail = new THREE.CatmullRomCurve3([[0, -.1, .1], [0, -.15, .28], [0, 0, .38], [0, .12, .3]].map(p => new THREE.Vector3(...p)));
  body.add(new THREE.Mesh(new THREE.TubeGeometry(tail, 12, .022, 6), furM));

  // style 'hollow' swaps in the new model's head/torso (see HollowMonkey.js); the classic monkey is untouched.
  const P = style === 'hollow' ? (head.clear(), body.clear(), buildHollow(head, body, furM)) : { armR: .032, handR: .055, handMat: furM };
  const arms = [-1, 1].map(s => {
    const arm = new THREE.Mesh(CYL, furM), hand = ell(P.handMat, [P.handR, P.handR, P.handR], [0, 0, 0]);
    root.add(arm, hand); return { s, arm, hand };
  });

  let yaw = 0;
  function limb(a, shoulder, hand) {
    _a.copy(hand).sub(shoulder);
    const len = _a.length() || 1e-3;
    a.arm.position.copy(shoulder).addScaledVector(_a, .5);
    a.arm.quaternion.setFromUnitVectors(UP, _a.multiplyScalar(1 / len));
    a.arm.scale.set(P.armR, len, P.armR);
    a.hand.position.copy(hand);
  }

  return {
    root,
    setFur: c => furM.color.set(c),
    // headPos/headQuat/leftHand/rightHand are Vector3/Quaternion; hands may be null.
    update(headPos, headQuat, leftHand, rightHand, dt = .016) {
      head.position.copy(headPos); head.quaternion.copy(headQuat);
      _a.set(0, 0, -1).applyQuaternion(headQuat);
      let d = Math.atan2(-_a.x, -_a.z) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      yaw += d * Math.min(1, dt * 6);
      body.position.set(headPos.x, headPos.y - .42, headPos.z); body.rotation.y = yaw;
      arms.forEach((a, i) => {
        _b.set(a.s * .18, .1, 0).applyAxisAngle(UP, yaw).add(body.position);
        const h = i ? rightHand : leftHand;
        limb(a, _b, h || _c.set(a.s * .25, -.5, -.1).applyAxisAngle(UP, yaw).add(_b));
      });
    },
  };
}
