import * as THREE from 'three';
import { registry } from '../core/registry.js';
import { createMonkey } from '../avatars/Monkey.js';
import { Flashlight } from './Flashlight.js';

const HAND_R = 0.07, MAX_SPEED = 7, GRAVITY = 9.8, SNAP = Math.PI / 6, MAX_Y = 4;
const Y = new THREE.Vector3(0, 1, 0);

// Owns the player's monkey avatar and gorilla-style locomotion:
// when a hand touches a surface, the whole body is pulled opposite to the
// hand's motion; letting go keeps your momentum (so you can launch/jump).
export class Player {
  constructor(game) {
    this.game = game;
    const { renderer, rig } = game;
    this.loadout = { fur: 'fur_choco' };
    this.avatar = createMonkey({ fur: this.cosmeticColor('fur'), hideHead: true });
    rig.add(this.avatar.root);
    this.vel = new THREE.Vector3(); this.w = new THREE.Vector3(); this.d = new THREE.Vector3(); this.move = new THREE.Vector3();
    this.turnLatch = false; this.bLatch = false; this.model = 'classic'; this.hw = new THREE.Vector3();
    this.flashlight = new Flashlight();
    this.hands = [0, 1].map(i => {
      const grip = renderer.xr.getControllerGrip(i), ctrl = renderer.xr.getController(i);
      rig.add(grip, ctrl);
      const h = { grip, ctrl, hand: 'none', src: null, prev: null };
      ctrl.addEventListener('connected', e => { h.src = e.data; h.hand = e.data.handedness; if (h.hand === 'right') this.flashlight.attach(ctrl); });
      ctrl.addEventListener('disconnected', () => { if (h.hand === 'right') this.flashlight.detach(); h.src = null; h.hand = 'none'; h.prev = null; });
      return h;
    });
  }

  cosmeticColor(slot) { return registry.cosmetics.get(this.loadout[slot])?.color ?? 0x8b5a3c; }
  setCosmetic(slot, id) { this.loadout[slot] = id; if (slot === 'fur' && this.model === 'classic') this.avatar.setFur(this.cosmeticColor('fur')); }
  // Swap the avatar model ('classic' | 'hollow'); maps choose via map.playerModel.
  setModel(style) {
    if (style === this.model) return;
    const { rig } = this.game; rig.remove(this.avatar.root); this.model = style;
    this.avatar = createMonkey({ style, fur: style === 'hollow' ? 0x66777d : this.cosmeticColor('fur'), hideHead: true }); rig.add(this.avatar.root);
  }
  head() { const { rig, camera } = this.game; return this.hw.copy(camera.position).applyQuaternion(rig.quaternion).add(rig.position); }


  update(dt, map) {
    const { rig, camera, renderer } = this.game;
    if (renderer.xr.isPresenting) {
      this.move.set(0, 0, 0); let n = 0;
      for (const h of this.hands) {
        if (!h.grip.visible) { h.prev = null; continue; }
        const p = h.grip.position; // rig-local, so rig motion doesn't pollute it
        if (h.prev) {
          this.w.copy(p).applyQuaternion(rig.quaternion).add(rig.position);
          if (map.collide(this.w, HAND_R)) {
            this.move.add(this.d.copy(p).sub(h.prev).applyQuaternion(rig.quaternion).negate()); n++;
          }
          h.prev.copy(p);
        } else h.prev = p.clone();
      }
      if (n) {
        this.move.divideScalar(n); rig.position.add(this.move);
        this.vel.lerp(this.move.divideScalar(Math.max(dt, 1e-3)).clampLength(0, MAX_SPEED), 0.6);
      } else {
        this.vel.y -= GRAVITY * dt; rig.position.addScaledVector(this.vel, dt);
      }
      const r = Math.hypot(rig.position.x, rig.position.z), max = map.radius - 0.3;
      if (r > max) { rig.position.x *= max / r; rig.position.z *= max / r; this.vel.x = this.vel.z = 0; }
      if (map.constrain) {   // maps can block the body (walls/props), judged from the head
        const hx = this.head().x, hz = this.hw.z; map.constrain(this.hw, .25);
        const dx = this.hw.x - hx, dz = this.hw.z - hz;
        if (dx || dz) { rig.position.x += dx; rig.position.z += dz; this.vel.x = this.vel.z = 0; }
      }
      const top = map.maxY ?? MAX_Y;
      if (rig.position.y > top) { rig.position.y = top; this.vel.y = Math.min(0, this.vel.y); }
      if (rig.position.y <= 0) {
        rig.position.y = 0; if (this.vel.y < 0) this.vel.y = 0;
        const f = Math.exp(-5 * dt); this.vel.x *= f; this.vel.z *= f;
      }
      // Comfort: right-stick snap turn around the player's head
      const rh = this.hands.find(h => h.hand === 'right'), x = rh?.src?.gamepad?.axes?.[2] ?? 0;
      if (Math.abs(x) > .7) { if (!this.turnLatch) { this.turnLatch = true; this.snap(-Math.sign(x) * SNAP); } }
      else if (Math.abs(x) < .3) this.turnLatch = false;
      // Right controller B (xr-standard button 5) toggles the flashlight
      const b = !!rh?.src?.gamepad?.buttons?.[5]?.pressed; if (b && !this.bLatch) this.flashlight.toggle(); this.bLatch = b;
    }
    const L = this.hands.find(h => h.hand === 'left'), R = this.hands.find(h => h.hand === 'right');
    this.avatar.update(camera.position, camera.quaternion,
      L?.grip.visible ? L.grip.position : null, R?.grip.visible ? R.grip.position : null, dt);
  }

  // Head + hands in WORLD space (what other players need to draw this monkey).
  worldPose() {
    const { rig, camera } = this.game, f = n => Math.round(n * 1000) / 1000;
    const wp = p => this.w.copy(p).applyQuaternion(rig.quaternion).add(rig.position);
    const hq = rig.quaternion.clone().multiply(camera.quaternion), hv = wp(camera.position);
    const h = [f(hv.x), f(hv.y), f(hv.z), f(hq.x), f(hq.y), f(hq.z), f(hq.w)];
    const hand = side => { const x = this.hands.find(k => k.hand === side); if (!x?.grip.visible) return null; const v = wp(x.grip.position); return [f(v.x), f(v.y), f(v.z)]; };
    return { h, l: hand('left'), r: hand('right') };
  }

  snap(a) {
    const { rig, camera } = this.game;
    this.w.copy(camera.position).applyQuaternion(rig.quaternion).add(rig.position);
    this.d.copy(rig.position).sub(this.w).applyAxisAngle(Y, a);
    rig.position.copy(this.w).add(this.d); rig.rotation.y += a;
  }
}
