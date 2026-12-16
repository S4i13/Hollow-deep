import * as THREE from 'three';

// "Hollow" monkey: an original mix of a stocky gorilla build (hunched shoulders, heavy brow, big hands)
// and a pale stitched mask face with hollow eyes. Adds parts onto the same head/body rig as the classic monkey.
const SPH = new THREE.SphereGeometry(1, 14, 10);
const lam = c => new THREE.MeshLambertMaterial({ color: c });
const ell = (m, [sx, sy, sz], [x, y, z]) => { const o = new THREE.Mesh(SPH, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); return o; };

export function buildHollow(head, body, furM) {
  const dark = lam(0x14171a), fur2 = lam(0x3f4b50), mask = lam(0xe6e1d2), hand = lam(0x2a2f33);
  const glow = new THREE.MeshBasicMaterial({ color: 0xb8ffe9 });
  head.add(ell(furM, [.15, .14, .15], [0, -.015, .09]), ell(fur2, [.125, .03, .055], [0, .05, -.03]),      // skull + heavy brow
    ell(mask, [.105, .1, .06], [0, -.035, -.03]), ell(dark, [.004, .045, .003], [0, -.03, -.093]),        // mask + centre stitch
    ell(dark, [.05, .004, .003], [0, -.088, -.088]), ell(fur2, [.03, .06, .03], [0, .125, .06]));         // mouth line + tuft
  for (const x of [-.03, -.01, .01, .03]) head.add(ell(dark, [.002, .013, .003], [x, -.088, -.089]));     // mouth stitches
  for (const s of [-1, 1]) head.add(
    ell(dark, [.032, .042, .014], [s * .045, 0, -.086]), ell(glow, [.007, .007, .004], [s * .045, 0, -.099]), // hollow eyes
    ell(dark, [.006, .01, .004], [s * .014, -.058, -.089]),
    ell(furM, [.022, .045, .045], [s * .152, -.01, .09]), ell(fur2, [.012, .03, .03], [s * .165, -.01, .09]),
    ell(fur2, [.03, .05, .03], [s * .035, .115, .065]));
  body.add(ell(furM, [.17, .21, .13], [0, 0, 0]), ell(fur2, [.14, .12, .1], [0, .1, .07]), ell(mask, [.1, .15, .05], [0, -.02, -.08]));
  for (const y of [.05, 0, -.05]) body.add(ell(dark, [.07, .004, .003], [0, y, -.129]));                  // belly stitches
  return { armR: .042, handR: .075, handMat: hand };
}
