import './style.css';
import { H, STEP_MS, W } from './constants';
import { Sound } from './audio';
import { Game } from './game';
import { Input } from './input';
import { render } from './render';

const MUTE_KEY = 'asteroids.muted';

const canvas = document.getElementById('screen') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const stage = document.getElementById('stage')!;
const pauseBtn = document.getElementById('btn-pause') as HTMLButtonElement;
const muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;

const touch = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
document.body.classList.toggle('touch', touch);

let storedMute = false;
try {
  storedMute = localStorage.getItem(MUTE_KEY) === '1';
} catch {
  /* storage unavailable */
}

const sound = new Sound(storedMute);
const input = new Input({
  onPause: () => togglePause(),
  onMute: () => toggleMute(),
  onGesture: () => sound.unlock(),
});
const game = new Game(input, sound);
if (import.meta.env.DEV) (window as unknown as { game: Game }).game = game;

function updateButtons(): void {
  pauseBtn.textContent = game.paused ? 'RESUME' : 'PAUSE';
  pauseBtn.setAttribute('aria-label', game.paused ? 'Resume' : 'Pause');
  muteBtn.textContent = sound.muted ? 'SOUND OFF' : 'SOUND ON';
  muteBtn.setAttribute('aria-pressed', String(sound.muted));
}

function togglePause(): void {
  game.togglePause();
  updateButtons();
}

function toggleMute(): void {
  sound.setMuted(!sound.muted);
  try {
    localStorage.setItem(MUTE_KEY, sound.muted ? '1' : '0');
  } catch {
    /* storage unavailable */
  }
  updateButtons();
}

pauseBtn.addEventListener('click', () => {
  sound.unlock();
  togglePause();
  pauseBtn.blur();
});
muteBtn.addEventListener('click', () => {
  sound.unlock();
  toggleMute();
  muteBtn.blur();
});

input.bindButton(document.getElementById('btn-left')!, 'left');
input.bindButton(document.getElementById('btn-right')!, 'right');
input.bindButton(document.getElementById('btn-thrust')!, 'thrust');
input.bindButton(document.getElementById('btn-hyper')!, 'hyper');
input.bindButton(document.getElementById('btn-fire')!, 'fire');
canvas.addEventListener('pointerdown', () => sound.unlock());

document.addEventListener('visibilitychange', () => {
  if (document.hidden && !game.paused) togglePause();
});

/** Keeps the 4:3 screen as large as fits, with a backing store at device resolution so the vectors stay sharp. */
function fit(): void {
  const r = stage.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  const cssW = Math.max(1, Math.floor(W * scale));
  const cssH = Math.max(1, Math.floor(H * scale));
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
}
new ResizeObserver(fit).observe(stage);
fit();

let last = performance.now();
let acc = 0;
function frame(now: number): void {
  acc += Math.min(now - last, 250);
  last = now;
  while (acc >= STEP_MS) {
    game.update();
    acc -= STEP_MS;
  }
  render(ctx, game, touch);
  requestAnimationFrame(frame);
}
updateButtons();
requestAnimationFrame(frame);
