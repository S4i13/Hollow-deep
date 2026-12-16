// All game content is registered here. To ship an update, add entries.
import { register } from '../core/registry.js';
import { loadingMap } from '../maps/loading.js';
import { lobbyMap } from '../maps/lobby.js';
import { facilityMap } from '../maps/facility.js';

// Maps: { id, create(game, onProgress) -> { scene, spawn, radius, collide(p,r), update?(dt,t) } }
[loadingMap, lobbyMap, facilityMap].forEach(m => register('maps', m));

// Game modes (status 'soon' shows on the lobby COMING SOON sign; use 'live' later)
[
  { id: 'tag',  name: 'Monkey Tag' },
  { id: 'hide', name: 'Hide & Seek' },
  { id: 'race', name: 'Treetop Race' },
].forEach(m => register('modes', { ...m, status: 'soon' }));

// Cosmetics: { id, slot, name, color }  (slots: 'fur' now; 'hat', 'face'... later)
[['choco', 0x8b5a3c], ['honey', 0xe0a64a], ['berry', 0xc7578f],
 ['mint', 0x5fc4a0], ['sky', 0x5aa7e0], ['cloud', 0xf2efe9]]
  .forEach(([n, color]) => register('cosmetics', { id: 'fur_' + n, slot: 'fur', name: n, color }));
