// Copies three.js into /vendor so the game runs with no build step and no CDN.
import { cpSync, mkdirSync } from 'node:fs';
mkdirSync('vendor/addons/webxr', { recursive: true });
for (const f of ['three.module.js', 'three.core.js']) {
  try { cpSync(`node_modules/three/build/${f}`, `vendor/${f}`); } catch {}
}
cpSync('node_modules/three/examples/jsm/webxr/VRButton.js', 'vendor/addons/webxr/VRButton.js');
