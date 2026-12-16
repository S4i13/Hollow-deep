import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { registry } from './registry.js';
import { Player } from '../player/Player.js';
import { Net } from '../net/Net.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));

export class Game {
  constructor(host) {
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(innerWidth, innerHeight);
    r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor'); r.xr.setFoveation(1);
    host.appendChild(r.domElement);
    this.camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, .05, 80);
    this.rig = new THREE.Group(); this.rig.add(this.camera);   // player space: rig > camera/controllers/avatar
    this.clock = new THREE.Clock(); this.maps = new Map(); this.map = null; this.nav = 0;
    this.player = new Player(this);
    this.net = new Net(this); this.inLobby = false;
    addEventListener('resize', () => {
      this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix();
      if (!r.xr.isPresenting) r.setSize(innerWidth, innerHeight);
    });
    r.xr.addEventListener('sessionstart', () => { document.body.classList.add('in-vr'); this.rig.rotation.set(0, 0, 0); this.enterLobby(); });
    r.xr.addEventListener('sessionend', () => { document.body.classList.remove('in-vr'); this.enterLobby(); });
    document.getElementById('buttons').appendChild(VRButton.createButton(r));
  }

  // Maps are built once and cached.
  load(id, onProgress) {
    if (!this.maps.has(id)) this.maps.set(id, registry.maps.get(id).create(this, onProgress));
    return this.maps.get(id);
  }

  show(map, lobby = false) {
    this.map?.scene.remove(this.rig, this.net.group);
    this.map = map; this.inLobby = lobby; map.scene.add(this.rig);
    if (lobby) map.scene.add(this.net.group);   // other players only appear in the lobby
    this.rig.position.copy(map.spawn); this.player.vel.set(0, 0, 0);
  }

  // Loading screen -> lobby. Safe to call repeatedly (latest call wins).
  async enterLobby() {
    const id = ++this.nav;
    const loading = await this.load('loading'); if (id !== this.nav) return;
    loading.reset(); this.show(loading);
    const lobby = await this.load('lobby', p => loading.setProgress(p));
    loading.setProgress(1);
    while (!loading.finished) { await sleep(50); if (id !== this.nav) return; }
    await sleep(300); if (id !== this.nav) return;
    this.show(lobby, true);
  }

  start() {
    this.renderer.setAnimationLoop(() => this.frame());
    this.enterLobby();
  }

  frame() {
    const dt = Math.min(this.clock.getDelta(), .05), t = this.clock.elapsedTime;
    if (!this.map) return;
    if (!this.renderer.xr.isPresenting) { this.rig.rotation.y += dt * .12; this.camera.position.set(0, 1.6, 0); } // desktop preview
    this.player.update(dt, this.map);
    this.map.update?.(dt, t);
    this.net.update(dt);
    this.renderer.render(this.map.scene, this.camera);
  }
}
