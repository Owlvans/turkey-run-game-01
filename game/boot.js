// boot.js — entry point: canvas, input, game loop and the state machine.
// States: title -> help / playing <-> paused -> caught | escaped -> restart.
// Also owns the feel layer: dust, sparkles, floating score text, near-miss
// slow-motion and the SPOTTED! banner timing.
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
    time: 0, nearMisses: 0, nearMissArmed: false,
    spottedTimer: 0, runTimer: 0, slowmoTimer: 0,
    helpReturn: 'title',
    best: { distance: 0, escaped: false },
    particles: [], floats: [], dustTimer: 0,
    prevFarmerMode: 'chase',
  };

  const input = { down: false };

  function startRun() {
    turkey.reset(); farmer.reset(); world.reset();
    game.flashTimer = 0; game.shakeTimer = 0;
    game.time = 0; game.nearMisses = 0; game.nearMissArmed = false;
    game.spottedTimer = 0; game.slowmoTimer = 0;
    game.runTimer = 1.0;
    game.particles = []; game.floats = [];
    game.prevFarmerMode = 'chase';
    game.state = 'playing';
    audio.unlock(); audio.playGobble();
  }

  function endRun(escaped) {
    game.state = escaped ? 'escaped' : 'caught';
    if (world.distance > game.best.distance) game.best.distance = world.distance;
    if (escaped) game.best.escaped = true;
    if (escaped) audio.playEscaped(); else audio.playCaught();
  }

  function openHelp(from) {
    game.helpReturn = from;
    game.state = 'help';
  }

  // --- Input: keyboard + mouse -------------------------------------------
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    audio.unlock();
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.down = true;
    if (game.state === 'title') {
      if (e.code === 'Space' || e.code === 'Enter') startRun();
      if (e.code === 'KeyH') openHelp('title');
    } else if (game.state === 'help') {
      if (e.code === 'Escape' || e.code === 'Enter') game.state = game.helpReturn;
    } else if (game.state === 'caught' || game.state === 'escaped') {
      if (e.code === 'KeyR') startRun();
    } else if (game.state === 'playing') {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') turkey.jump();
      if (e.code === 'KeyP' || e.code === 'Escape') game.state = 'paused';
      if (e.code === 'KeyM') audio.toggleMute();
    } else if (game.state === 'paused') {
      if (e.code === 'KeyP' || e.code === 'Escape') game.state = 'playing';
      if (e.code === 'KeyR') startRun();
      if (e.code === 'KeyH') openHelp('paused');
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.down = false;
  });

  function canvasPoint(evt) {
    const r = canvas.getBoundingClientRect();
    return { x: (evt.clientX - r.left) * (W / r.width), y: (evt.clientY - r.top) * (H / r.height) };
  }
  canvas.addEventListener('mousemove', (e) => UI.setHover(canvasPoint(e)));
  canvas.addEventListener('mousedown', (e) => {
    audio.unlock();
    const p = canvasPoint(e);
    if (game.state === 'title') {
      if (UI.hitButton(UI.playButton, p.x, p.y)) { audio.playClick(); startRun(); }
      else if (UI.hitButton(UI.helpButton, p.x, p.y)) { audio.playClick(); openHelp('title'); }
    } else if (game.state === 'help') {
      if (UI.hitButton(UI.backButton, p.x, p.y)) { audio.playClick(); game.state = game.helpReturn; }
    } else if (game.state === 'paused') {
      if (UI.hitButton(UI.resumeButton, p.x, p.y)) { audio.playClick(); game.state = 'playing'; }
      else if (UI.hitButton(UI.pauseRestartButton, p.x, p.y)) { audio.playClick(); startRun(); }
      else if (UI.hitButton(UI.pauseHelpButton, p.x, p.y)) { audio.playClick(); openHelp('paused'); }
    } else if (game.state === 'caught' || game.state === 'escaped') {
      if (UI.hitButton(UI.restartButton, p.x, p.y)) { audio.playClick(); startRun(); }
    } else if (game.state === 'playing') turkey.jump();
  });
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault(); audio.unlock();
    if (game.state === 'title') startRun();
    else if (game.state === 'caught' || game.state === 'escaped') startRun();
    else if (game.state === 'playing') turkey.jump();
  }, { passive: false });

  // --- Feel helpers ---------------------------------------------------------
  function spawnDust(x, y, n, spread) {
    for (let i = 0; i < n; i++) {
      game.particles.push({
        x: x + (Math.random() - 0.5) * 18, y: y - Math.random() * 4,
        vx: -(30 + Math.random() * 60), vy: -(15 + Math.random() * (spread || 30)),
        life: 0.45 + Math.random() * 0.3, maxLife: 0.7,
        size: 3 + Math.random() * 5, color: '216,164,94',
      });
    }
  }
  function spawnSparkle(x, y) {
    for (let i = 0; i < 7; i++) {
      game.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 90,
        life: 0.4 + Math.random() * 0.25, maxLife: 0.6,
        size: 2 + Math.random() * 3, color: '242,193,78',
      });
    }
  }
  function addFloat(x, y, text, color) {
    game.floats.push({ x, y, text, color: color || '#FFF3D6', timer: 0.9 });
  }

  // --- Simulation -------------------------------------------------------------
  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function updatePlaying(dt) {
    game.time += dt;
    if (game.runTimer > 0) game.runTimer -= dt;
    if (game.spottedTimer > 0) game.spottedTimer -= dt;
    const baseSpeed = world.speed();
    // Hiding: the turkey stops inside a hide spot while DOWN is held —
    // but never when the farmer is right on top of it (gap <= 90): at that
    // range he can see straight into the hay, and hiding must not work.
    let inHideSpot = false;
    for (const it of world.items) {
      if (it.type === 'hide' && turkey.x + 20 > it.x && turkey.x - 20 < it.x + it.w) inHideSpot = true;
    }
    const wasHidden = turkey.hidden;
    turkey.hidden = inHideSpot && input.down && turkey.onGround && farmer.gap > 90;
    if (turkey.hidden && !wasHidden) audio.playHide();

    const runSpeed = turkey.hidden ? 0 : baseSpeed * (turkey.stumbleTimer > 0 ? 0.45 : turkey.ducking ? 0.62 : 1);
    const reachedFreedom = world.update(dt, runSpeed);
    const wasOnGround = turkey.onGround;
    turkey.update(dt, input, runSpeed / 265);
    if (!wasOnGround && turkey.onGround) spawnDust(turkey.x - 6, GROUND_Y, 6, 22); // landing puff
    if (turkey.onGround && !turkey.hidden && runSpeed > 0) {
      game.dustTimer -= dt;
      if (game.dustTimer <= 0) { spawnDust(turkey.x - 22, GROUND_Y, 2, 16); game.dustTimer = 0.13; }
    }

    // Collisions and pickups, using this frame's fresh bounds.
    const tb = turkey.bounds();
    for (const it of world.items) {
      if (it.type === 'corn' && !it.taken) {
        if (overlaps(tb, { x: it.x, y: it.y, w: it.w, h: it.h })) {
          it.taken = true; world.score += 50; world.cornCollected += 1;
          audio.playCorn();
          addFloat(it.x + 4, it.y - 12, '+50', '#F2C14E');
          spawnSparkle(it.x + 11, it.y + 12);
        }
      } else if (it.type === 'obstacle' && !it.hit && !turkey.hidden) {
        const spec = window.TURKEY_KINDS[it.kind];
        let box;
        if (spec.action === 'duck') {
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
    // SPOTTED! feedback fires once, on the search -> sprint transition.
    if (game.prevFarmerMode !== 'sprint' && farmer.mode === 'sprint') {
      game.spottedTimer = 0.8;
      audio.playSpottedSting();
    }
    game.prevFarmerMode = farmer.mode;
    // Near miss: his grab came close (gap < 95) and the turkey got away
    // (gap back over 150) — reward it with a CLOSE! beat and slow-motion.
    if (!caughtByFarmer) {
      if (farmer.gap < 95) game.nearMissArmed = true;
      else if (game.nearMissArmed && farmer.gap > 150) {
        game.nearMissArmed = false;
        game.nearMisses += 1;
        game.slowmoTimer = 0.25;
        audio.playWhoosh();
        addFloat(turkey.x + 10, turkey.y - 92, 'CLOSE!', '#F2C14E');
      }
    }

    // Particles and floating texts ride the same clock.
    for (const p of game.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt; p.life -= dt;
    }
    game.particles = game.particles.filter((p) => p.life > 0);
    for (const f of game.floats) { f.y -= 34 * dt; f.timer -= dt; }
    game.floats = game.floats.filter((f) => f.timer > 0);

    if (reachedFreedom) endRun(true);
    else if (turkey.feathers <= 0) endRun(false);
    else if (caughtByFarmer) endRun(false);
  }

  function registerHit() {
    if (turkey.loseFeather()) {
      game.flashTimer = 0.5; game.shakeTimer = 0.35;
      addFloat(turkey.x + 6, turkey.y - 96, '-1 FEATHER', '#FFF3D6');
      return true;
    }
    return turkey.invulnTimer > 0;
  }

  // --- Rendering ---------------------------------------------------------------
  function draw() {
    ctx.save();
    if (game.shakeTimer > 0) {
      ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 7);
    }
    // On the title screen the UI draws hero-sized characters itself;
    // drawing the normal-sized ones here too would double them up.
    const onTitle = game.state === 'title' || (game.state === 'help' && game.helpReturn === 'title');
    world.cloudLift = onTitle; // clouds ride high on title, clear of the route bar in play
    world.drawBackground(ctx);
    for (const it of world.items) {
      if (it.type === 'hide') world.drawItem(ctx, it);
    }
    if (!onTitle) farmer.draw(ctx, turkey.x);
    for (const it of world.items) {
      if (it.type !== 'hide') world.drawItem(ctx, it);
    }
    // Dust and sparkles under the turkey, floating texts above it.
    for (const p of game.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.8;
      ctx.fillStyle = 'rgba(' + p.color + ',1)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (!onTitle) turkey.draw(ctx);
    world.drawForeground(ctx);
    // Finish: a transparent-centre vignette, plum at the corners, drawn
    // before the HUD so it never dims the interface.
    const vig = ctx.createRadialGradient(480, 270, 330, 480, 270, 700);
    vig.addColorStop(0, 'rgba(57,43,57,0)');
    vig.addColorStop(1, 'rgba(57,43,57,0.16)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
    ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (const f of game.floats) {
      ctx.globalAlpha = Math.min(1, f.timer * 2);
      ctx.strokeStyle = '#2E1A0F'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    if (game.state === 'title') UI.drawTitle(ctx, W, H, game);
    else if (game.state === 'help') {
      if (game.helpReturn === 'title') UI.drawTitle(ctx, W, H, game);
      else UI.drawHUD(ctx, W, game);
      UI.drawHelp(ctx, W, H, game);
    } else {
      UI.drawHUD(ctx, W, game);
      if (game.state === 'paused') UI.drawPaused(ctx, W, H);
      if (game.state === 'caught' || game.state === 'escaped') UI.drawEnd(ctx, W, H, game);
    }
  }

  let last = performance.now();
  function frame(now) {
    const rawDt = Math.min(0.033, (now - last) / 1000);
    last = now;
    let dt = rawDt;
    if (game.slowmoTimer > 0) { game.slowmoTimer -= rawDt; dt = rawDt * 0.4; }
    game.tick += dt;
    if (game.state === 'title' || game.state === 'help') {
      turkey.runPhase += dt * 4; // idle bob & strut on the menu screens
    }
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
    setSpotted() { game.spottedTimer = 0.8; },
    addFloat(x, y, text) { addFloat(x, y, text, '#F2C14E'); },
  };
})();
