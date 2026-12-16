// HOLLOW DEEP multiplayer: serves the game files AND relays player poses over WebSocket.
// One process, one port. The server never trusts clients with anything but cosmetic poses.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PORT = process.env.PORT || 8080, MAX_PLAYERS = 16;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

const server = http.createServer(async (req, res) => {
  try {
    let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (p === '/' || p === '\\') p = '/index.html';
    if (p.includes('..') || !/^[\\/](index\.html|style\.css|sw\.js|manifest\.webmanifest|icons[\\/]|\.well-known[\\/]assetlinks\.json|src[\\/]|vendor[\\/])/.test(p)) throw 0;
    res.writeHead(200, { 'Content-Type': MIME[extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(await readFile(join(ROOT, p)));
  } catch { res.writeHead(404); res.end('Not found'); }
});

const wss = new WebSocketServer({ server, maxPayload: 2048 });
const players = new Map(); // ws -> { id, name, fur }
let nextId = 1;
const send = (ws, m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
const broadcast = (m, except) => { const s = JSON.stringify(m); for (const ws of players.keys()) if (ws !== except && ws.readyState === 1) ws.send(s); };
const vec = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite) ? a : null;
const clean = s => String(s ?? '').replace(/[^\w \-]/g, '').trim().slice(0, 16) || 'Monkey';

wss.on('connection', ws => {
  if (players.size >= MAX_PLAYERS) { send(ws, { t: 'full' }); ws.close(); return; }
  let me = null;
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'join' && !me) {
      me = { id: nextId++, name: clean(m.name), fur: String(m.fur ?? 'fur_choco').slice(0, 32) };
      send(ws, { t: 'welcome', id: me.id, players: [...players.values()] });
      players.set(ws, me); broadcast({ t: 'join', ...me }, ws);
    } else if (m.t === 'pose' && me && vec(m.h, 7)) {
      broadcast({ t: 'pose', id: me.id, h: m.h, l: vec(m.l, 3), r: vec(m.r, 3) }, ws);
    }
  });
  ws.on('close', () => { if (me) { players.delete(ws); broadcast({ t: 'leave', id: me.id }); } });
});
setInterval(() => wss.clients.forEach(c => c.ping()), 25000); // keep connections alive behind proxies
server.listen(PORT, () => console.log(`HOLLOW DEEP on http://localhost:${PORT}  (max ${MAX_PLAYERS} players)`));
