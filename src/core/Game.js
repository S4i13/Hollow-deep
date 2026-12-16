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
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;   // only the flashlight casts shadows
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
    r.xr.addEventListener('sessionstart', () => { document.body.classList.add('in-vr'); this.rig.rotation.set(0, 0, 0); this.enterMap('facility'); });   // VR button -> abandoned facility
    r.xr.addEventListener('sessionend', () => { document.body.classList.remove('in-vr'); this.enterMap('lobby'); });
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
    this.rig.position.copy(map.spawn); this.rig.rotation.set(0, 0, 0); this.player.vel.set(0, 0, 0);
    const model = map.playerModel ?? (lobby ? 'classic' : null); if (model) this.player.setModel(model);
  }

  // Loading screen -> any registered map. Safe to call repeatedly (latest call wins).
  async enterMap(id) {
    const n = ++this.nav;
    const loading = await this.load('loading'); if (n !== this.nav) return;
    loading.reset(); this.show(loading);
    const map = await this.load(id, p => loading.setProgress(p));
    loading.setProgress(1);
    while (!loading.finished) { await sleep(50); if (n !== this.nav) return; }
    await sleep(300); if (n !== this.nav) return;
    this.show(map, id === 'lobby');
  }

  start() {
    this.renderer.setAnimationLoop(() => this.frame());
    this.enterMap('lobby');
  }

  frame() {
    const dt = Math.min(this.clock.getDelta(), .05), t = this.clock.elapsedTime;
    if (!this.map) return;
    if (!this.renderer.xr.isPresenting) { this.rig.rotation.y += dt * .12; this.camera.position.set(0, 1.6, 0); } // desktop preview
    this.player.update(dt, this.map);
    for (const p of this.map.portals ?? []) if (this.player.head().distanceToSquared(p.pos) < p.r * p.r) { this.enterMap(p.to); break; }
    this.map.update?.(dt, t);
    this.net.update(dt);
    this.renderer.render(this.map.scene, this.camera);
  }
}
