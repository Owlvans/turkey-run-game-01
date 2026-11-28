// boot.js — entry point: canvas, input, game loop and the state machine.
// States: title -> playing <-> paused -> caught | escaped -> restart.
(function () {
  'use strict';

  const W = 960, H = 540, GROUND_Y = 462;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const turkey = window.createTurkey(GROUND_Y);
  const farmer = window.createFarmer(GROUND_Y);
  const world = window.createWorld(W, GROUND_Y);
  const UI = window.GobbleUI;
  const audio = window.GobbleAudio;

  const game = {
    state: 'title',
    world, turkey, farmer,
    flashTimer: 0, shakeTimer: 0, tick: 0,
  };

  const input = { down: false };

  function startRun() {
    turkey.reset(); farmer.reset(); world.reset();
    game.flashTimer = 0; game.shakeTimer = 0;
    game.state = 'playing';
    audio.unlock(); audio.playGobble();
  }

  function endRun(escaped) {
    game.state = escaped ? 'escaped' : 'caught';
    if (escaped) audio.playEscaped(); else audio.playCaught();
  }

  // --- Input: keyboard + mouse -------------------------------------------
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    audio.unlock();
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.down = true;
    if (game.state === 'title' && (e.code === 'Space' || e.code === 'Enter')) startRun();
    else if ((game.state === 'caught' || game.state === 'escaped') && e.code === 'KeyR') startRun();
    else if (game.state === 'playing') {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') turkey.jump();
      if (e.code === 'KeyP') game.state = 'paused';
      if (e.code === 'KeyM') audio.toggleMute();
    } else if (game.state === 'paused' && e.code === 'KeyP') game.state = 'playing';
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.down = false;
  });

  function canvasPoint(evt) {
    const r = canvas.getBoundingClientRect();
    return { x: (evt.clientX - r.left) * (W / r.width), y: (evt.clientY - r.top) * (H / r.height) };
  }
  canvas.addEventListener('mousedown', (e) => {
    audio.unlock();
    const p = canvasPoint(e);
    if (game.state === 'title' && UI.hitButton(UI.playButton, p.x, p.y)) { audio.playClick(); startRun(); }
    else if ((game.state === 'caught' || game.state === 'escaped') && UI.hitButton(UI.restartButton, p.x, p.y)) { audio.playClick(); startRun(); }
    else if (game.state === 'playing') turkey.jump();
  });
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault(); audio.unlock();
    if (game.state === 'title') startRun();
    else if (game.state === 'caught' || game.state === 'escaped') startRun();
    else if (game.state === 'playing') turkey.jump();
  }, { passive: false });

  // --- Simulation ----------------------------------------------------------
  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function updatePlaying(dt) {
    const baseSpeed = world.speed();
    // Hiding: the turkey stops inside a hide spot while DOWN is held.
    const tb = turkey.bounds();
    let inHideSpot = false;
    for (const it of world.items) {
      if (it.type === 'hide' && turkey.x + 20 > it.x && turkey.x - 20 < it.x + it.w) inHideSpot = true;
    }
    const wasHidden = turkey.hidden;
    turkey.hidden = inHideSpot && input.down && turkey.onGround;
    if (turkey.hidden && !wasHidden) audio.playHide();

    const runSpeed = turkey.hidden ? 0 : baseSpeed * (turkey.stumbleTimer > 0 ? 0.45 : turkey.ducking ? 0.62 : 1);
    const reachedFreedom = world.update(dt, runSpeed);
    turkey.update(dt, input, runSpeed / 265);

    // Collisions and pickups.
    for (const it of world.items) {
      if (it.type === 'corn' && !it.taken) {
        if (overlaps(tb, { x: it.x, y: it.y, w: it.w, h: it.h })) {
          it.taken = true; world.score += 50; audio.playCorn();
        }
      } else if (it.type === 'obstacle' && !it.hit && !turkey.hidden) {
        const spec = window.TURKEY_KINDS[it.kind];
        let box;
        if (spec.action === 'duck') {
          // Hanging hazards live overhead: they only hit a standing turkey.
          box = { x: it.x + 4, y: GROUND_Y - 92, w: it.w - 8, h: 48 };
          if (!turkey.ducking && turkey.onGround && overlaps(tb, box)) it.hit = registerHit(it);
          else if (!turkey.onGround && overlaps(tb, box)) it.hit = registerHit(it);
        } else {
          box = { x: it.x + 5, y: GROUND_Y - it.h + 6, w: it.w - 10, h: it.h - 6 };
          if (overlaps(tb, box)) it.hit = registerHit(it);
        }
      }
    }

    if (game.flashTimer > 0) game.flashTimer -= dt;
    if (game.shakeTimer > 0) game.shakeTimer -= dt;

    const caughtByFarmer = farmer.update(dt, turkey, baseSpeed);
    if (reachedFreedom) endRun(true);
    else if (turkey.feathers <= 0) endRun(false);
    else if (caughtByFarmer) endRun(false);
  }

  function registerHit() {
    if (turkey.loseFeather()) {
      game.flashTimer = 0.5; game.shakeTimer = 0.35;
      return true;
    }
    return turkey.invulnTimer > 0;
  }

  // --- Rendering -------------------------------------------------------------
  function draw() {
    ctx.save();
    if (game.shakeTimer > 0) {
      ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 7);
    }
    world.drawBackground(ctx);
    for (const it of world.items) {
      if (it.type === 'hide') world.drawItem(ctx, it);
    }
    farmer.draw(ctx, turkey.x);
    for (const it of world.items) {
      if (it.type !== 'hide') world.drawItem(ctx, it);
    }
    turkey.draw(ctx);
    ctx.restore();

    if (game.state === 'title') UI.drawTitle(ctx, W, H, turkey, game.tick);
    else {
      UI.drawHUD(ctx, W, game);
      if (game.state === 'paused') UI.drawPaused(ctx, W, H);
      if (game.state === 'caught' || game.state === 'escaped') UI.drawEnd(ctx, W, H, game);
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    game.tick += dt;
    if (game.state === 'playing') updatePlaying(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Honest test hooks: scripted states for screenshots and self-checks only.
  window.__GOBBLE__ = {
    game, startRun,
    setDistance(m) {
      world.distance = m;
      world.stageIndex = m >= 800 ? 2 : m >= 400 ? 1 : 0;
      world.bannerTimer = 0;
    },
    forceEnd(escaped) { if (game.state === 'playing') endRun(escaped); },
    addItem(item) { world.items.push(item); },
    clearItems() { world.items = []; },
  };
})();
