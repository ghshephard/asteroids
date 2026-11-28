# Asteroids

Classic 1979-style vector Asteroids in TypeScript + HTML5 Canvas, built with Vite. No game framework.

- `src/main.ts` – bootstrap, 60 Hz fixed-timestep loop, canvas scaling (backing store sized to devicePixelRatio), pause/mute buttons
- `src/game.ts` – state machine (title, playing, gameover), waves, collisions, scoring, lives, respawn when the center is clear
- `src/ship.ts`, `src/bullets.ts`, `src/asteroids.ts`, `src/saucer.ts`, `src/debris.ts` – entities on a wrap-around
  1024x768 playfield; rocks split large -> medium -> small; large saucer fires at random, small saucer aims
- `src/render.ts`, `src/font.ts` – white vector lines with a slight glow; stroke font for score and messages
- `src/audio.ts` – Web Audio synthesized effects (heartbeat, fire, thrust, explosions, saucer siren)
- `src/input.ts` – keyboard plus on-screen touch buttons (shown when the device has a coarse pointer/touch)

High score and mute live in `localStorage` (`asteroids.hiscore`, `asteroids.muted`).
In dev builds the game object is exposed as `window.game` for debugging.

## Source control

Committed to GitHub: https://github.com/ghshephard/asteroids (branch `main`). This site is deployed,
so commit and push every change.

## Local development

`bun install` (first time), then `bun run dev` and open http://localhost:5173/.

## Deploying

Live at https://asteroids.vorga.org (also https://asteroids-4i9.pages.dev).

- Host: Cloudflare Pages, project `asteroids` (account gordon@shephard.org). `asteroids.vorga.org` is a CNAME at
  DigitalOcean to `asteroids-4i9.pages.dev`, attached to the project as a custom domain.
- Steps: `bun run deploy` (type-checks, builds into `dist/`, then runs `wrangler pages deploy dist --branch main`).
- Verify: `curl -s https://asteroids.vorga.org/ | grep assets/`

Linked from the vorga.org homepage (`~/vorga`, Pages project `vorga`) by an Asteroids card.
