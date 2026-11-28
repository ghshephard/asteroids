import { H, W, rand, wrapDelta, wrapDist } from './constants';
import type { Sound } from './audio';
import type { Input } from './input';
import { ROCK_SCORE, createWave, moveRock, splitRock, type Rock } from './asteroids';
import { createBullet, updateBullets, type Bullet } from './bullets';
import { burst, shatterShip, updatePieces, updateSparks, type Piece, type Spark } from './debris';
import { SAUCER_SCORE, Saucer } from './saucer';
import { SHIP_R, Ship } from './ship';

export type State = 'title' | 'playing' | 'dying' | 'gameover';

const HISCORE_KEY = 'asteroids.hiscore';
const START_LIVES = 3;
const EXTRA_LIFE_EVERY = 10000;
const MAX_SHOTS = 4;
const SHOT_SPEED = 9;
const SHOT_LIFE = 55;
const SAUCER_SHOT_SPEED = 6;
const SAUCER_SHOT_LIFE = 70;
const MAX_SAUCER_SHOTS = 2;
const DEATH_STEPS = 150;
const WAVE_GAP_STEPS = 120;
const SAFE_RADIUS = 140;
const BEAT_START = 60;
const BEAT_MIN = 16;

function loadHiscore(): number {
  try {
    return Number(localStorage.getItem(HISCORE_KEY)) || 0;
  } catch {
    return 0;
  }
}

export class Game {
  state: State = 'title';
  paused = false;
  tick = 0;
  /** Steps spent in the current state. */
  stateTime = 0;

  score = 0;
  hiscore = loadHiscore();
  lives = START_LIVES;
  wave = 0;

  ship: Ship | null = null;
  rocks: Rock[] = [];
  shots: Bullet[] = [];
  saucerShots: Bullet[] = [];
  saucer: Saucer | null = null;
  sparks: Spark[] = [];
  pieces: Piece[] = [];

  private waveGap = 0;
  private saucerTimer = 0;
  private beatTimer = BEAT_START;
  private beatInterval = BEAT_START;

  constructor(
    private input: Input,
    private sound: Sound,
  ) {
    this.rocks = createWave(5);
  }

  togglePause(): void {
    if (this.state === 'title') return;
    this.paused = !this.paused;
    if (this.paused) this.sound.suspend();
    else this.sound.resume();
  }

  private setState(s: State): void {
    this.state = s;
    this.stateTime = 0;
  }

  private start(): void {
    this.score = 0;
    this.lives = START_LIVES;
    this.wave = 0;
    this.shots = [];
    this.saucerShots = [];
    this.saucer = null;
    this.sparks = [];
    this.pieces = [];
    this.nextWave();
    this.ship = new Ship();
    this.setState('playing');
  }

  private nextWave(): void {
    this.wave++;
    this.rocks = createWave(Math.min(4 + (this.wave - 1) * 2, 11));
    this.saucerTimer = Math.floor(rand(600, 900));
    this.resetBeat();
  }

  private resetBeat(): void {
    this.beatInterval = this.beatTimer = BEAT_START;
    this.sound.resetBeat();
  }

  update(): void {
    if (this.paused) return;
    this.tick++;
    this.stateTime++;

    switch (this.state) {
      case 'title':
        if (this.input.consumeFire()) {
          this.start();
          return;
        }
        break;
      case 'playing':
        this.updateShip();
        this.updateBeat();
        break;
      case 'dying':
        if (this.stateTime >= DEATH_STEPS) {
          if (this.lives === 0) this.endGame();
          else if (this.centerIsClear()) {
            this.ship = new Ship();
            this.resetBeat();
            this.setState('playing');
          }
        }
        break;
      case 'gameover':
        if (this.stateTime > 90 && this.input.consumeFire()) {
          this.start();
          return;
        }
        if (this.stateTime > 60 * 15) this.setState('title');
        break;
    }
    if (this.state !== 'playing') {
      this.input.consumeFire();
      this.input.consumeHyper();
    }

    for (const r of this.rocks) moveRock(r);
    updateBullets(this.shots);
    updateBullets(this.saucerShots);
    updateSparks(this.sparks);
    updatePieces(this.pieces);
    if (this.state !== 'title') this.updateSaucer();
    this.collide();
    this.updateWave();
    this.sound.setThrust(this.state === 'playing' && !!this.ship?.thrusting);
    this.sound.setSaucer(this.saucer ? (this.saucer.small ? 'small' : 'large') : null);
  }

  private updateShip(): void {
    const ship = this.ship;
    if (!ship) return;
    ship.update(this.input);
    if (this.input.consumeHyper() && ship.visible) {
      ship.jump();
      this.sound.hyperspace();
    }
    if (this.input.consumeFire() && ship.visible && this.shots.length < MAX_SHOTS) {
      this.shots.push(createBullet(ship.noseX(), ship.noseY(), ship.angle, SHOT_SPEED, SHOT_LIFE, ship.vx, ship.vy));
      this.sound.fire();
    }
  }

  private updateBeat(): void {
    if (this.rocks.length === 0) return;
    if (--this.beatTimer <= 0) {
      this.sound.beat();
      this.beatInterval = Math.max(BEAT_MIN, this.beatInterval - 1);
      this.beatTimer = this.beatInterval;
    }
  }

  private updateWave(): void {
    if (this.state !== 'playing' && this.state !== 'dying') return;
    if (this.rocks.length > 0) return;
    if (this.waveGap === 0) this.waveGap = WAVE_GAP_STEPS;
    else if (--this.waveGap === 0) this.nextWave();
  }

  private updateSaucer(): void {
    const s = this.saucer;
    if (!s) {
      if (this.state === 'gameover' || this.rocks.length === 0) return;
      if (--this.saucerTimer <= 0) {
        const smallChance = this.score < 10000 ? 0 : Math.min(0.9, this.score / 40000);
        this.saucer = new Saucer(Math.random() < smallChance || this.score >= 40000);
      }
      return;
    }
    if (!s.update()) {
      this.removeSaucer();
      return;
    }
    if (--s.fireTimer <= 0) {
      s.fireTimer = s.small ? 40 : 55;
      if (this.saucerShots.length < MAX_SAUCER_SHOTS) {
        let angle = Math.random() * Math.PI * 2;
        const ship = this.ship;
        if (s.small && ship?.visible) {
          const err = this.score < 35000 ? 0.35 : 0.12;
          angle = Math.atan2(wrapDelta(s.y, ship.y, H), wrapDelta(s.x, ship.x, W)) + rand(-err, err);
        }
        this.saucerShots.push(createBullet(s.x, s.y, angle, SAUCER_SHOT_SPEED, SAUCER_SHOT_LIFE));
        this.sound.saucerFire();
      }
    }
  }

  private removeSaucer(): void {
    this.saucer = null;
    this.saucerTimer = Math.floor(rand(420, 720));
  }

  private collide(): void {
    const scoring = this.state !== 'title';
    const ship = this.ship?.visible ? this.ship : null;

    for (const list of [this.shots, this.saucerShots]) {
      const fromPlayer = list === this.shots;
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i];
        const rock = this.rocks.find((r) => wrapDist(b.x, b.y, r.x, r.y) < r.r);
        if (rock) {
          list.splice(i, 1);
          this.destroyRock(rock, fromPlayer && scoring);
          continue;
        }
        const s = this.saucer;
        if (fromPlayer && s && wrapDist(b.x, b.y, s.x, s.y) < s.r) {
          list.splice(i, 1);
          this.destroySaucer(true);
          continue;
        }
        if (!fromPlayer && ship && wrapDist(b.x, b.y, ship.x, ship.y) < SHIP_R + 2) {
          list.splice(i, 1);
          this.killShip();
          return;
        }
      }
    }

    const s = this.saucer;
    if (s) {
      const rock = this.rocks.find((r) => wrapDist(s.x, s.y, r.x, r.y) < r.r + s.r * 0.7);
      if (rock) {
        this.destroyRock(rock, false);
        this.destroySaucer(false);
      }
    }

    if (!ship) return;
    const rock = this.rocks.find((r) => wrapDist(ship.x, ship.y, r.x, r.y) < r.r * 0.85 + SHIP_R);
    if (rock) {
      this.destroyRock(rock, true);
      this.killShip();
      return;
    }
    if (this.saucer && wrapDist(ship.x, ship.y, this.saucer.x, this.saucer.y) < this.saucer.r + SHIP_R) {
      this.destroySaucer(true);
      this.killShip();
    }
  }

  private destroyRock(rock: Rock, award: boolean): void {
    this.rocks.splice(this.rocks.indexOf(rock), 1);
    this.rocks.push(...splitRock(rock));
    burst(this.sparks, rock.x, rock.y, 6 + rock.size * 3, 1 + rock.size * 0.5);
    this.sound.explode(rock.size);
    if (award) this.addScore(ROCK_SCORE[rock.size]);
  }

  private destroySaucer(award: boolean): void {
    const s = this.saucer;
    if (!s) return;
    burst(this.sparks, s.x, s.y, 16, 2.5);
    this.sound.explode(s.small ? 1 : 2);
    if (award) this.addScore(s.small ? SAUCER_SCORE.small : SAUCER_SCORE.large);
    this.removeSaucer();
  }

  private killShip(): void {
    const ship = this.ship;
    if (!ship) return;
    shatterShip(this.pieces, ship.x, ship.y, ship.angle, ship.vx, ship.vy);
    burst(this.sparks, ship.x, ship.y, 10, 1.5);
    this.sound.shipExplode();
    this.ship = null;
    this.lives--;
    this.setState('dying');
  }

  private addScore(n: number): void {
    if (this.state === 'title' || this.state === 'gameover') return;
    const before = Math.floor(this.score / EXTRA_LIFE_EVERY);
    this.score += n;
    if (Math.floor(this.score / EXTRA_LIFE_EVERY) > before) {
      this.lives++;
      this.sound.extraLife();
    }
  }

  private centerIsClear(): boolean {
    const near = (x: number, y: number, r: number) => wrapDist(W / 2, H / 2, x, y) < SAFE_RADIUS + r;
    if (this.rocks.some((r) => near(r.x, r.y, r.r))) return false;
    if (this.saucer && near(this.saucer.x, this.saucer.y, this.saucer.r)) return false;
    return !this.saucerShots.some((b) => near(b.x, b.y, 0));
  }

  private endGame(): void {
    if (this.score > this.hiscore) {
      this.hiscore = this.score;
      try {
        localStorage.setItem(HISCORE_KEY, String(this.hiscore));
      } catch {
        /* storage unavailable */
      }
    }
    this.removeSaucer();
    this.saucerShots = [];
    this.setState('gameover');
  }
}
