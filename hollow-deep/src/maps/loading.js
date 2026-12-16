import * as THREE from 'three';
import { textTexture } from '../ui/text.js';

const TIPS = ['Swing your arms to move!', 'Push off the floor to jump', 'Right stick: snap turn', 'New game modes coming soon'];

export const loadingMap = {
  id: 'loading',
  async create() {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1a1030);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a1a47 }));
    scene.add(floor);

    let target = 0, shown = 0, drawn = -1, tip = TIPS[0];
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
    const ctx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const draw = p => {
      ctx.clearRect(0, 0, 1024, 512);
      ctx.fillStyle = '#2b1750ee'; ctx.beginPath(); ctx.roundRect(8, 8, 1008, 496, 48); ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 130px system-ui,sans-serif'; ctx.fillStyle = '#7a3b5e'; ctx.fillText('HOLLOW DEEP', 518, 158);
      ctx.fillStyle = '#ffd36b'; ctx.fillText('HOLLOW DEEP', 512, 150);
      ctx.fillStyle = '#4a3578'; ctx.beginPath(); ctx.roundRect(112, 280, 800, 44, 22); ctx.fill();
      ctx.fillStyle = '#ff7a8a'; ctx.beginPath(); ctx.roundRect(112, 280, Math.max(44, 800 * p), 44, 22); ctx.fill();
      ctx.font = '500 40px system-ui,sans-serif'; ctx.fillStyle = '#fff3d6';
      ctx.fillText(p >= 1 ? 'Ready!' : 'Loading…', 512, 380);
      ctx.font = '500 34px system-ui,sans-serif'; ctx.fillStyle = '#c9b5ff'; ctx.fillText(tip, 512, 445);
      tex.needsUpdate = true;
    };
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    panel.position.set(0, 1.6, -2.4); scene.add(panel);

    const cols = [0xff7a8a, 0xffb86b, 0xffe27a, 0x8fd9a8, 0x7cc4ff, 0xb69cff];
    const orbs = cols.concat(cols).map((c, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: c })); scene.add(m); return m;
    });

    return {
      scene, spawn: new THREE.Vector3(0, 0, 0), radius: 20,
      collide: (p, r) => p.y < r,
      setProgress: p => { target = Math.max(target, p); },
      reset() { target = 0; shown = 0; drawn = -1; tip = TIPS[Math.floor(Math.random() * TIPS.length)]; },
      get finished() { return shown >= 1; },
      update(dt, t) {
        shown = Math.min(target, shown + dt / 2.2);   // bar takes >= ~2.2s so the screen is readable
        if (Math.abs(shown - drawn) > .01 || (shown >= 1 && drawn < 1)) { drawn = shown; draw(shown); }
        orbs.forEach((o, i) => { const a = t * .8 + i * Math.PI / 6; o.position.set(Math.cos(a) * 2.2, 1.6 + Math.sin(a * 2 + i) * .5, -2.4 + Math.sin(a) * 1.2); });
      },
    };
  },
};
