import * as THREE from 'three';
import { createMonkey } from '../avatars/Monkey.js';
import { textTexture } from '../ui/text.js';

const H = 2.8, T = .2, DOOR = 1.2, DOOR_H = 2;
const AMBIENT = 1.2, FOG = 0x030405;          // tweak for darker/lighter
const tick = () => new Promise(r => setTimeout(r, 0));
const V = (...a) => new THREE.Vector3(...a);

function grime(base) {
  const t = textTexture(256, 256, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { const v = Math.random() * 60 - 30, k = v > 0 ? 255 : 0; c.fillStyle = `rgba(${k},${k},${k},${Math.abs(v) / 160})`; c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); }
    for (let i = 0; i < 14; i++) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(20,15,10,.35)'); g.addColorStop(1, 'rgba(20,15,10,0)'); c.fillStyle = g; c.fillRect(Math.random() * w, 0, 2 + Math.random() * 10, h); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function tile(g, w, h, d) {   // texture repeats every 2m instead of stretching over long walls
  const uv = g.attributes.uv, s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) { const [a, b] = s[i >> 2]; uv.setXY(i, uv.getX(i) * a / 2, uv.getY(i) * b / 2); }
  return g;
}

export const facilityMap = {
  id: 'facility', playerModel: 'hollow',
  async create(game, progress = () => {}) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(FOG); scene.fog = new THREE.Fog(FOG, .5, 13);
    scene.add(new THREE.HemisphereLight(0x8aa0c0, 0x2a2a30, AMBIENT));
    const red = new THREE.PointLight(0xff2a1a, 8, 9, 2); red.position.set(-5.5, 2.5, 0); scene.add(red);          // emergency light
    const tubeLight = new THREE.PointLight(0xcfe6ee, 0, 8, 2); tubeLight.position.set(0, 2.5, 0); scene.add(tubeLight); // flickering corridor tube
    const wallM = new THREE.MeshLambertMaterial({ map: grime('#7d8288') }), floorM = new THREE.MeshLambertMaterial({ map: grime('#5a5e63') });
    const cache = new Map(), mat = c => typeof c !== 'number' ? c : (cache.get(c) ?? (cache.set(c, new THREE.MeshLambertMaterial({ color: c })), cache.get(c)));
    const solids = [], boxes = [];

    function box(x, y, z, w, h, d, m, { solid = true, ry = 0, tiled = false } = {}) {
      const g = new THREE.BoxGeometry(w, h, d); if (tiled) tile(g, w, h, d);
      const o = new THREE.Mesh(g, mat(m)); o.position.set(x, y, z); o.rotation.y = ry;
      o.castShadow = o.receiveShadow = true; scene.add(o); if (solid) solids.push(o); return o;
    }
    const glow = (x, y, z, w, h, d, c) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c })); o.position.set(x, y, z); scene.add(o); return o; };
    // Wall with door gaps (each gap gets a lintel so the doorway has a proper frame)
    const wall = (alongX, fixed, a0, a1, gaps = []) => {
      let a = a0;
      for (const g of [...gaps, a1 + DOOR / 2].sort((p, q) => p - q)) {
        const b = Math.min(g - DOOR / 2, a1), len = b - a, mid = (a + b) / 2;
        if (len > .01) alongX ? box(mid, H / 2, fixed, len, H, T, wallM, { tiled: true }) : box(fixed, H / 2, mid, T, H, len, wallM, { tiled: true });
        if (g <= a1) { const y = DOOR_H + (H - DOOR_H) / 2; alongX ? box(g, y, fixed, DOOR, H - DOOR_H, T, wallM, { tiled: true }) : box(fixed, y, g, T, H - DOOR_H, DOOR, wallM, { tiled: true }); a = g + DOOR / 2; }
      }
    };

    // ---- Shell: floor, ceiling, outer walls, corridor, six rooms ----
    box(0, -.05, 0, 14.4, .1, 12.4, floorM, { solid: false, tiled: true });
    box(0, H + .05, 0, 14.4, .1, 12.4, 0x1c1e20, { solid: false });
    wall(true, -6, -7, 7); wall(true, 6, -7, 7); wall(false, -7, -6, 6); wall(false, 7, -6, 6);
    wall(true, -1, -7, 7, [-4.25, 0, 4.25]); wall(true, 1, -7, 7, [-5.25, 0, 5.25]);   // corridor walls (z = ±1)
    wall(false, -3.5, 1, 6); wall(false, 3.5, 1, 6); wall(false, -1.5, -6, -1); wall(false, 1.5, -6, -1);
    progress(.3); await tick();

    // ---- Props: x, y(centre), z, w, h, d, colour[, rotY] ----
    [[0, .45, 3.2, 2.4, .9, .8, 0x4a3a2c], [-2.4, .25, 1.8, 1.4, .5, .5, 0x3a3f45], [1.5, .2, 4.6, .5, .4, .5, 0x2a2a2e, .6],        // reception
     [-6.6, 1, 2.6, .5, 2, 2.2, 0x3d3a33], [-6.6, 1, 5.1, .5, 2, 1.6, 0x3d3a33], [-4.5, .4, 5.3, .8, .8, .8, 0x6b5a3a],              // storage
     [-4.5, .4, 4.4, .8, .8, .8, 0x5f4f33, .3], [-4.5, 1.15, 5.2, .7, .7, .7, 0x6b5a3a, .5],
     [5.6, .7, 4.2, 2.2, 1.4, 1.2, 0x3a4a3a], [5.2, 2.4, 3, 3.2, .15, .15, 0x555a5e], [6.85, 1.3, 2.5, .1, 1, 1.2, 0x25282b],     // generator room
     [-5.5, .45, -4.6, 2.6, .9, .8, 0x6a6f73], [-3, .45, -2.3, .8, .9, 2.2, 0x6a6f73], [-6, .25, -2.3, .5, .5, 1.4, 0x444444],     // lab
     [-6, .55, -2.3, .8, .12, 1.9, 0x7a6a66, .1], [-6.7, 1, -5, .5, 2, 1.6, 0x3a3f44],
     [-1.2, 1, -3.5, .4, 2, 2.5, 0x3d3a33], [.6, .3, -5.3, .5, .6, .5, 0x2f4f5f],                                                   // closet
     ...[2.5, 3.7, 4.9, 6.1].map(x => [x, 1.1, -5.3, .9, 2.2, .7, 0x1b1e22]), ...[2.3, 6.3].map(x => [x, 1.1, -2.2, .9, 2.2, .7, 0x1b1e22]), // servers
     [2.2, 2.6, .3, .6, .04, .6, 0x777777, .4]]                                                                                      // hanging ceiling tile
      .forEach(([x, y, z, w, h, d, c, ry]) => box(x, y, z, w, h, d, c, { ry }));
    for (let i = 0; i < 12; i++) box(-5 + Math.random() * 10, .01, -5 + Math.random() * 10, .3, .01, .22, 0xbdb7a8, { solid: false, ry: Math.random() * 3 });  // scattered papers
    glow(-.6, 1.05, 3.2, .5, .4, .05, 0x1d4d33); glow(6.78, 1.5, 2.5, .04, .06, .06, 0xff2a1a);
    progress(.55); await tick();

    // ---- Server LEDs (one instanced mesh), tubes, hint sign, exit portal, dust ----
    const ledPos = [];
    [[2.5, -4.94, 1], [3.7, -4.94, 1], [4.9, -4.94, 1], [6.1, -4.94, 1], [2.3, -2.56, -1], [6.3, -2.56, -1]].forEach(([x, z]) => { for (let i = 0; i < 8; i++) ledPos.push([x + (Math.random() - .5) * .6, .3 + Math.random() * 1.7, z]); });
    const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(.04, .02, .01), new THREE.MeshBasicMaterial(), ledPos.length), col = new THREE.Color(), m4 = new THREE.Matrix4();
    const ledCols = [0x2cff6a, 0xffb02c, 0xff2c2c, 0x2cff6a].map(c => new THREE.Color(c));
    ledPos.forEach((p, i) => { m4.setPosition(...p); leds.setMatrixAt(i, m4); leds.setColorAt(i, ledCols[i % 4]); }); scene.add(leds);

    const tubes = [[-4.5, 0, 1], [0, 0, 1], [4.5, 0, 2], [0, 4, 1], [-4, -3.5, 0], [4.2, -3.5, 1]].map(([x, z, mode], i) => {
      const o = glow(x, H - .06, z, 1.2, .05, .15, 0x0f1315); return { o, mode, i };
    });
    const sign = (txt, sub, w, h, x, y, z, ry, tint) => {
      const t = textTexture(512, 128, (c, W, Hh) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#9fe8c0'; c.font = 'bold 56px system-ui,sans-serif'; c.fillText(txt, W / 2, 48); c.font = '34px system-ui,sans-serif'; c.fillText(sub, W / 2, 98); });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: tint })); p.position.set(x, y, z); p.rotation.y = ry; scene.add(p);
    };
    sign('[B] FLASHLIGHT', 'swing your arms to move', 1.4, .35, 1.9, 1.6, 1.12, 0, 0x779988);
    const portal = new THREE.Group();
    portal.add(new THREE.Mesh(new THREE.TorusGeometry(.8, .06, 8, 32), new THREE.MeshBasicMaterial({ color: 0x6fe0d0 })),
      new THREE.Mesh(new THREE.CircleGeometry(.76, 24), new THREE.MeshBasicMaterial({ color: 0x103038, transparent: true, opacity: .7, side: THREE.DoubleSide })));
    portal.position.set(6.75, 1.2, 0); portal.rotation.y = -Math.PI / 2; scene.add(portal);
    sign('EXIT', 'back to the lobby', 1.4, .35, 6.8, 2.35, 0, -Math.PI / 2, 0xffffff);

    const N = 150, dp = new Float32Array(N * 3), dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: .025, color: 0x8a9096, transparent: true, opacity: .45, depthWrite: false }));
    for (let i = 0; i < N; i++) dp.set([(Math.random() - .5) * 14, .2 + Math.random() * 2.4, (Math.random() - .5) * 2], i * 3);
    dust.geometry.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dust.frustumCulled = false; scene.add(dust);
    progress(.8); await tick();

    // ---- Two slumped Hollow monkeys (shows off the new model) ----
    const npc = (x, y, z, ry, headY, q, l, r) => { const m = createMonkey({ style: 'hollow', fur: 0x66777d }); m.root.position.set(x, y, z); m.root.rotation.y = ry; scene.add(m.root); return { m, headY, q, l: V(...l), r: V(...r), hp: V(0, headY, 0), k: Math.random() * 6 }; };
    const npcs = [npc(-2.4, .5, 1.8, Math.PI, .65, new THREE.Quaternion().setFromEuler(new THREE.Euler(-.35, 0, .15)), [-.3, .1, -.2], [.3, .1, -.2]),
      npc(-6.3, 0, -5.4, -3 * Math.PI / 4, .62, new THREE.Quaternion().setFromEuler(new THREE.Euler(-.55, 0, .3)), [-.3, .08, -.25], [.3, .08, -.25])];

    scene.updateMatrixWorld(true); solids.forEach(o => boxes.push(new THREE.Box3().setFromObject(o)));
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    progress(1);

    return {
      scene, spawn: V(0, 0, 4.5), radius: 30, maxY: .9, playerModel: 'hollow',
      portals: [{ pos: V(6.75, 1.2, 0), r: .7, to: 'lobby' }],
      collide(p, r) {   // hands: floor, ceiling and every solid
        if (p.y < r || p.y > H - r) return true;
        for (const b of boxes) { const dx = Math.max(b.min.x - p.x, 0, p.x - b.max.x), dy = Math.max(b.min.y - p.y, 0, p.y - b.max.y), dz = Math.max(b.min.z - p.z, 0, p.z - b.max.z); if (dx * dx + dy * dy + dz * dz < r * r) return true; }
        return false;
      },
      constrain(p, r) { // body (head position): can't walk through walls or tall props
        for (const b of boxes) {
          if (p.y < b.min.y || p.y > b.max.y) continue;
          const dx = p.x - clamp(p.x, b.min.x, b.max.x), dz = p.z - clamp(p.z, b.min.z, b.max.z), d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          if (d2 > 1e-8) { const k = (r - Math.sqrt(d2)) / Math.sqrt(d2); p.x += dx * k; p.z += dz * k; }
          else { const l = p.x - b.min.x, rr = b.max.x - p.x, t = p.z - b.min.z, bt = b.max.z - p.z, m = Math.min(l, rr, t, bt);
            if (m === l) p.x = b.min.x - r; else if (m === rr) p.x = b.max.x + r; else if (m === t) p.z = b.min.z - r; else p.z = b.max.z + r; }
        }
      },
      update(dt, t) {
        let tubeOn = 0;
        for (const { o, mode, i } of tubes) {
          const on = mode === 2 ? true : mode === 1 && (Math.sin(t * 23 + i * 5) > .1 || Math.sin(t * 3.1 + i) > .85);
          o.material.color.setHex(mode === 2 ? 0x7f8f8f : on ? 0xcfe0e6 : 0x0f1315); if (i === 1) tubeOn = on ? 1 : 0;
        }
        tubeLight.intensity = tubeOn * 4; red.intensity = 8 * (.7 + .3 * Math.sin(t * 9) * Math.sin(t * 2.3));
        for (let i = 1; i < N * 3; i += 3) dp[i] += Math.sin(t + i) * .0008 * (dt * 60); dust.geometry.attributes.position.needsUpdate = true;
        if (Math.floor(t * 3) !== this._b) { this._b = Math.floor(t * 3); const i = Math.floor(Math.random() * ledPos.length); leds.setColorAt(i, Math.random() < .4 ? col.setHex(0x050505) : ledCols[Math.floor(Math.random() * 4)]); leds.instanceColor.needsUpdate = true; }
        for (const n of npcs) { n.hp.y = n.headY + Math.sin(t * 1.3 + n.k) * .004; n.m.update(n.hp, n.q, n.l, n.r, dt); }
      },
    };
  },
};
