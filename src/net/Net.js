import * as THREE from 'three';
import { registry } from '../core/registry.js';
import { createMonkey } from '../avatars/Monkey.js';
import { textTexture } from '../ui/text.js';

// Another player: a monkey + name tag, smoothed toward the latest network pose (world space).
class Remote {
  constructor(info) {
    this.m = createMonkey({ fur: registry.cosmetics.get(info.fur)?.color ?? 0x8b5a3c });
    const tex = textTexture(256, 64, (c, w, h) => {
      c.fillStyle = '#1a1030aa'; c.beginPath(); c.roundRect(0, 0, w, h, 28); c.fill();
      c.fillStyle = '#fff3d6'; c.font = 'bold 36px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(info.name, w / 2, h / 2 + 2);
    });
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true })); this.tag.scale.set(.5, .125, 1);
    this.m.root.visible = this.tag.visible = false;
    this.head = new THREE.Vector3(); this.hq = new THREE.Quaternion(); this.l = new THREE.Vector3(); this.r = new THREE.Vector3();
    this.th = new THREE.Vector3(); this.thq = new THREE.Quaternion(); this.tl = new THREE.Vector3(); this.tr = new THREE.Vector3();
    this.hasL = this.hasR = this.gotL = this.gotR = this.seen = false;
  }
  set(m) {
    this.th.set(m.h[0], m.h[1], m.h[2]); this.thq.set(m.h[3], m.h[4], m.h[5], m.h[6]).normalize();
    this.gotL = !!m.l; this.gotR = !!m.r;
    if (m.l) this.tl.set(...m.l); if (m.r) this.tr.set(...m.r);
    if (!this.seen) { this.seen = true; this.head.copy(this.th); this.hq.copy(this.thq); this.m.root.visible = this.tag.visible = true; }
  }
  update(dt) {
    if (!this.seen) return;
    const k = 1 - Math.exp(-dt * 14);
    this.head.lerp(this.th, k); this.hq.slerp(this.thq, k);
    for (const s of ['l', 'r']) {
      const has = 'has' + s.toUpperCase(), got = 'got' + s.toUpperCase();
      if (this[got]) { if (this[has]) this[s].lerp(this['t' + s], k); else this[s].copy(this['t' + s]); }
      this[has] = this[got];
    }
    this.m.update(this.head, this.hq, this.hasL ? this.l : null, this.hasR ? this.r : null, dt);
    this.tag.position.set(this.head.x, this.head.y + .3, this.head.z);
  }
}

export class Net {
  constructor(game) {
    this.game = game; this.remotes = new Map(); this.group = new THREE.Group(); this.acc = 0; this.ws = null;
    try { this.name = localStorage.getItem('hd.name') || 'Monkey' + (1000 + Math.floor(Math.random() * 9000)); localStorage.setItem('hd.name', this.name); }
    catch { this.name = 'Monkey' + (1000 + Math.floor(Math.random() * 9000)); }
    this.connect();
  }
  connect() {
    let ws; try { ws = new WebSocket(window.HD_SERVER || (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host); } catch { return; }
    this.ws = ws;
    ws.onopen = () => ws.send(JSON.stringify({ t: 'join', name: this.name, fur: this.game.player.loadout.fur }));
    ws.onmessage = e => { try { this.onMsg(JSON.parse(e.data)); } catch {} };
    ws.onclose = () => { this.clear(); setTimeout(() => this.connect(), 3000); };   // auto-reconnect
  }
  clear() { this.remotes.forEach(r => this.group.remove(r.m.root, r.tag)); this.remotes.clear(); }
  add(info) {
    if (this.remotes.has(info.id)) return;
    const r = new Remote(info); this.group.add(r.m.root, r.tag); this.remotes.set(info.id, r);
  }
  onMsg(m) {
    if (m.t === 'welcome') { this.clear(); m.players.forEach(p => this.add(p)); }
    else if (m.t === 'join') this.add(m);
    else if (m.t === 'leave') { const r = this.remotes.get(m.id); if (r) { this.group.remove(r.m.root, r.tag); this.remotes.delete(m.id); } }
    else if (m.t === 'pose') this.remotes.get(m.id)?.set(m);
  }
  get playerCount() { return this.remotes.size + 1; }
  update(dt) {
    this.remotes.forEach(r => r.update(dt));
    this.acc += dt;
    if (this.acc >= 1 / 15 && this.ws?.readyState === 1 && this.game.inLobby && this.game.renderer.xr.isPresenting) {
      this.acc = 0; this.ws.send(JSON.stringify({ t: 'pose', ...this.game.player.worldPose() }));
    }
  }
}
