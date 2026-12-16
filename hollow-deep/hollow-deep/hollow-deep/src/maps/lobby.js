import * as THREE from 'three';
import { all } from '../core/registry.js';
import { createMonkey } from '../avatars/Monkey.js';
import { textTexture } from '../ui/text.js';

const R = 8, WALL_H = 4.2, TAU = Math.PI * 2;
const lam = c => new THREE.MeshLambertMaterial({ color: c });
const basic = c => new THREE.MeshBasicMaterial({ color: c });
const tick = () => new Promise(r => setTimeout(r, 0));
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };

export const lobbyMap = {
  id: 'lobby',
  async create(game, progress = () => {}) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffe3c2); scene.fog = new THREE.Fog(0xffe3c2, 14, 34);
    scene.add(new THREE.HemisphereLight(0xfff4e6, 0xf0b08a, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1); sun.position.set(3, 8, 4); scene.add(sun);
    const solids = [], boxes = [];

    // ---- Room: floor, rainbow rings, colourful walls, dome ceiling ----
    scene.add(mesh(new THREE.CircleGeometry(R, 64).rotateX(-Math.PI / 2), lam(0xe8b27a)));
    [0xff7a8a, 0xffb86b, 0xffe27a, 0x8fd9a8, 0x7cc4ff, 0xb69cff].forEach((c, i) =>
      scene.add(mesh(new THREE.RingGeometry(1.2 + i * .35, 1.5 + i * .35, 64).rotateX(-Math.PI / 2), basic(c), 0, .01, 0)));
    scene.add(mesh(new THREE.CircleGeometry(1.2, 48).rotateX(-Math.PI / 2), basic(0xfff3df), 0, .012, 0));
    const seg = TAU / 8;
    [0xff9eb1, 0xffcf8a, 0xfff0a0, 0xa8e6b5, 0x9fd8ff, 0xc9b5ff, 0xffb5e0, 0xffd9a0].forEach((c, i) =>
      scene.add(mesh(new THREE.CylinderGeometry(R, R, WALL_H, 8, 1, true, i * seg, seg),
        new THREE.MeshLambertMaterial({ color: c, side: THREE.BackSide }), 0, WALL_H / 2, 0)));
    const dome = mesh(new THREE.SphereGeometry(R, 32, 12, 0, TAU, 0, Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: 0xfff1dc, side: THREE.BackSide }), 0, WALL_H, 0);
    dome.scale.y = .45; scene.add(dome);
    progress(.2); await tick();

    // ---- String lights (one draw call) ----
    const N = 72, lights = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 8, 6), basic(0xffffff), N);
    const pal = [0xff7a8a, 0xffd36b, 0x8fd9a8, 0x7cc4ff, 0xc9b5ff].map(c => new THREE.Color(c)), m4 = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU;
      m4.setPosition(Math.cos(a) * (R - .35), WALL_H - .3 - .45 * Math.abs(Math.sin(a * 3)), Math.sin(a) * (R - .35));
      lights.setMatrixAt(i, m4); lights.setColorAt(i, pal[i % pal.length]);
    }
    scene.add(lights);

    // ---- Props ----
    const stools = [];
    const mushroom = (x, z, capCol) => {
      const g = new THREE.Group();
      g.add(mesh(new THREE.CylinderGeometry(.16, .2, .4, 12), lam(0xfff3df), 0, .2, 0));
      const cap = mesh(new THREE.SphereGeometry(.42, 16, 8, 0, TAU, 0, Math.PI / 2), lam(capCol), 0, .38, 0); cap.scale.y = .6; g.add(cap);
      [[.2, .6, .1], [-.18, .58, .2], [.0, .63, -.22]].forEach(([sx, sy, sz]) => { const s = mesh(new THREE.SphereGeometry(.05, 8, 6), basic(0xffffff), sx, sy, sz); s.scale.y = .4; g.add(s); });
      g.position.set(x, 0, z); scene.add(g); solids.push(g); stools.push(g); return g;
    };
    const seats = [[-3, -2, 0xff7a8a], [-1.1, -3.3, 0xffb86b], [1.1, -3.3, 0x7cc4ff], [3, -2, 0xb69cff]];
    seats.forEach(([x, z, c]) => mushroom(x, z, c));
    mushroom(5.6, 3.2, 0xff9eb1); mushroom(-5.6, 3.2, 0x8fd9a8);

    const couch = new THREE.Group(), cm = lam(0xff8fa3);
    [[2.2, .4, .9, 0, .2, 0], [2.2, .6, .25, 0, .6, -.35], [.25, .55, .9, -1.1, .42, 0], [.25, .55, .9, 1.1, .42, 0]]
      .forEach(([w, h, d, x, y, z]) => { const b = mesh(new THREE.BoxGeometry(w, h, d), cm, x, y, z); couch.add(b); solids.push(b); });
    couch.position.set(-5.2, 0, -2); couch.rotation.y = Math.atan2(5.2, 2); scene.add(couch);
    [[4.8, -2.5, 0x7cc4ff], [5.4, -1.2, 0xffe27a]].forEach(([x, z, c]) => {
      const b = mesh(new THREE.SphereGeometry(.5, 14, 10), lam(c), x, .3, z); b.scale.y = .6; scene.add(b); solids.push(b);
    });
    for (let i = 0; i < 6; i++) { // glowing lamp posts
      const a = (i + .5) / 6 * TAU, g = new THREE.Group();
      g.add(mesh(new THREE.CylinderGeometry(.04, .05, 1.8, 8), lam(0x8a5a2b), 0, .9, 0), mesh(new THREE.SphereGeometry(.16, 10, 8), basic(0xfff0b0), 0, 1.9, 0));
      g.position.set(Math.cos(a) * (R - .5), 0, Math.sin(a) * (R - .5)); scene.add(g);
    }
    progress(.5); await tick();

    // ---- Signs ----
    const sign = new THREE.Group(), wood = lam(0x8a5a2b);
    sign.add(mesh(new THREE.BoxGeometry(.14, 2.3, .14), wood, -1.6, 1.15, 0), mesh(new THREE.BoxGeometry(.14, 2.3, .14), wood, 1.6, 1.15, 0),
      mesh(new THREE.BoxGeometry(3.7, 1.75, .12), lam(0xc98f55), 0, 1.75, 0));
    const signTex = textTexture(1024, 480, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9a066'); g.addColorStop(1, '#b97d45'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#8a5a2b'; c.lineWidth = 18; c.strokeRect(9, 9, w - 18, h - 18);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 128px system-ui,sans-serif';
      c.fillStyle = '#7a4a22'; c.fillText('COMING SOON', w / 2 + 4, 155); c.fillStyle = '#fff3d6'; c.fillText('COMING SOON', w / 2, 150);
      c.font = '500 50px system-ui,sans-serif'; c.fillText('New maps & game modes', w / 2, 270);
      c.font = '500 40px system-ui,sans-serif'; c.fillStyle = '#ffe0a8'; c.fillText(all('modes').map(m => m.name).join('  •  '), w / 2, 360);
    });
    sign.add(mesh(new THREE.PlaneGeometry(3.5, 1.64), basic(0xffffff), 0, 1.75, .07)); sign.children.at(-1).material.map = signTex;
    const banner = textTexture(1024, 256, (c, w, h) => {
      const t = 'HOLLOW DEEP', cols = ['#ff7a8a', '#ffb86b', '#ffe27a', '#8fd9a8', '#7cc4ff', '#b69cff'];
      c.font = 'bold 170px system-ui,sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = '#3a2250';
      const ws = [...t].map(ch => c.measureText(ch).width + 6), total = ws.reduce((a, b) => a + b, 0); let x = (w - total) / 2;
      [...t].forEach((ch, i) => { c.strokeText(ch, x, h / 2); c.fillStyle = cols[i % cols.length]; c.fillText(ch, x, h / 2); x += ws[i]; });
    });
    const bm = mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshBasicMaterial({ map: banner, transparent: true }), 0, 3.25, .02); sign.add(bm);
    sign.position.set(0, 0, -R + 1.2); scene.add(sign); solids.push(sign.children[0], sign.children[1]);
    progress(.75); await tick();

    // ---- Friendly idle monkeys sitting on the front stools ----
    const furs = all('cosmetics').filter(c => c.slot === 'fur');
    const monkeys = seats.slice(0, 4).map(([x, z], i) => {
      const m = createMonkey({ fur: furs[(i + 1) % furs.length].color });
      m.root.position.set(x, 0, z); m.root.rotation.y = Math.atan2(x, z - 3); scene.add(m.root); return { m, ph: i * 1.7 };
    });
    const hp = new THREE.Vector3(), lh = new THREE.Vector3(), rh = new THREE.Vector3(), q = new THREE.Quaternion();

    scene.updateMatrixWorld(true);
    solids.forEach(o => boxes.push(new THREE.Box3().setFromObject(o)));
    // Portal to the abandoned facility (west wall)
    const portal = new THREE.Group();
    portal.add(mesh(new THREE.TorusGeometry(.8, .06, 8, 32), basic(0x6fe0d0)), mesh(new THREE.CircleGeometry(.76, 24), new THREE.MeshBasicMaterial({ color: 0x103038, transparent: true, opacity: .7, side: THREE.DoubleSide })));
    const ptex = textTexture(512, 128, (c, w, h) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 64px system-ui,sans-serif'; c.fillStyle = '#8ff5e6'; c.fillText('FACILITY', w / 2, h / 2); });
    portal.add(mesh(new THREE.PlaneGeometry(1.2, .3), new THREE.MeshBasicMaterial({ map: ptex, transparent: true }), 0, 1.15, 0));
    portal.position.set(-7.2, 1.2, 0); portal.rotation.y = Math.PI / 2; scene.add(portal);

    progress(1);

    return {
      scene, spawn: new THREE.Vector3(0, 0, 3), radius: R,
      portals: [{ pos: new THREE.Vector3(-7.2, 1.2, 0), r: .7, to: 'facility' }],
      // Sphere vs floor / outer wall / prop boxes: used for "pushing off" with hands.
      collide(p, r) {
        if (p.y < r || Math.hypot(p.x, p.z) > R - r) return true;
        for (const b of boxes) {
          const dx = Math.max(b.min.x - p.x, 0, p.x - b.max.x), dy = Math.max(b.min.y - p.y, 0, p.y - b.max.y), dz = Math.max(b.min.z - p.z, 0, p.z - b.max.z);
          if (dx * dx + dy * dy + dz * dz < r * r) return true;
        }
        return false;
      },
      update(dt, t) {
        for (const { m, ph } of monkeys) {
          const s = Math.sin(t * 2 + ph);
          hp.set(0, 1.2 + .015 * s, 0); q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, .35 * Math.sin(t * .7 + ph));
          lh.set(-.3, .78, -.18); rh.set(.38 + .05 * Math.sin(t * 5 + ph), 1.2 + .15 * Math.sin(t * 4 + ph), -.1);
          m.update(hp, q, lh, rh, dt);
        }
      },
      dispose() { scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); },
    };
  },
};
