// Sprout Hollow — the entry point: canvas, game loop and wiring.
// One file, one job: start the world, run the frame loop and hand input,
// sound and rendering to the modules that own them. `?shot=<name>&seed=<n>`
// stages a deterministic scene for screenshots; `?seed=<n>` starts a fresh
// garden from that seed.
import { VIEW } from './config.js';
import { createWorld } from './world.js';
import { attachInput, uiRects } from './input.js';
import { drawGame } from './render.js';
import { playSound } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const game = createWorld(seed);
game.muted = false;

const rects = uiRects();
attachInput(canvas, game, { play: (name) => playSound(game, name) });

const shot = params.get('shot');
if (shot) applyShot(game, shot);

// Surface any load-time error in the page title, so a headless run can see it.
window.addEventListener('error', (e) => {
  document.title = `ERROR: ${e.message}`;
});
// A handle for play-testing from the console.
window.__sproutHollow = game;

/** Fit the fixed 1280x800 stage into the window, keeping its proportions. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  // The night overlay fades on its own clock; in a staged shot it is frozen.
  if (game.night > 0 && !game.shot) game.night = Math.max(0, game.night - dt * 1.4);
  const time = game.shot ? game.shotTime : now / 1000;
  drawGame(ctx, game, rects, time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
