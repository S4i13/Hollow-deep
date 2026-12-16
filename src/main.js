import './content/index.js';
import { Game } from './core/Game.js';

const game = new Game(document.body);
game.start();
document.getElementById('status').textContent = 'Put on your headset and tap Enter VR';
