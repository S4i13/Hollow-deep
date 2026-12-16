// Central content registry. New maps, modes and cosmetics are added by
// calling register() from src/content/index.js - no engine changes needed.
export const registry = { maps: new Map(), modes: new Map(), cosmetics: new Map() };
export const register = (kind, def) => { registry[kind].set(def.id, def); return def; };
export const all = kind => [...registry[kind].values()];
