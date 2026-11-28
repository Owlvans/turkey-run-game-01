// world.js — stages, scrolling scenery, obstacles, hide spots and corn.
// Farmyard -> Barn -> Kitchen. Speed and obstacle density rise per stage.
(function () {
  'use strict';

  const STAGES = [
    { name: 'Stage 1 — The Farmyard', short: 'FARMYARD', until: 400, skyTop: '#F7C873', skyBot: '#F2A541', ground: '#C9854F', dark: '#7A3B1E' },
    { name: 'Stage 2 — The Old Barn', short: 'OLD BARN', until: 800, skyTop: '#E8A05C', skyBot: '#D96C27', ground: '#A8642F', dark: '#5E2C12' },
    { name: 'Stage 3 — The Kitchen', short: 'KITCHEN', until: 1200, skyTop: '#D98E4A', skyBot: '#C85A1E', ground: '#8A5A30', dark: '#3B2314' },
  ];
  const TOTAL_DISTANCE = 1200;

  // Obstacle kinds: jump over, duck under, or an oven that must be jumped.
  const KINDS = {
    fence: { w: 54, h: 44, action: 'jump' },
    crate: { w: 46, h: 46, action: 'jump' },
    beam: { w: 70, h: 30, action: 'duck', topGap: 34 },
    knifeRack: { w: 64, h: 36, action: 'duck', topGap: 30 },
    oven: { w: 78, h: 64, action: 'jump' },
    barrel: { w: 44, h: 52, action: 'jump' },
  };
  const STAGE_KINDS = [
    ['fence', 'crate', 'fence', 'beam'],
    ['crate', 'beam', 'barrel', 'fence', 'knifeRack'],
    ['oven', 'knifeRack', 'oven', 'beam', 'crate'],
  ];
  const HIDE_KINDS = ['hay', 'cornRow', 'cabinet'];

  function createWorld(width, groundY) {
    let seed = 1234567;
    function rand() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

    return {
      width, groundY,
      distance: 0, score: 0, cornCollected: 0, scroll: 0,
      items: [], spawnIn: 320, stageIndex: 0, bannerTimer: 0, lastStage: 0,
      reset() {
        seed = 987654321;
        this.distance = 0; this.score = 0; this.cornCollected = 0; this.scroll = 0;
        this.items = []; this.spawnIn = 430;
        this.stageIndex = 0; this.lastStage = 0; this.bannerTimer = 2.2;
      },
      stage() { return STAGES[this.stageIndex]; },
      speed() { return 265 + this.stageIndex * 45 + Math.min(60, this.distance * 0.03); },
      update(dt, runSpeed) {
        this.scroll += runSpeed * dt;
        this.distance += (runSpeed * dt) / 9;
        const idx = this.distance >= 800 ? 2 : this.distance >= 400 ? 1 : 0;
        if (idx !== this.stageIndex) {
          this.stageIndex = idx; this.bannerTimer = 2.2;
          window.GobbleAudio.playStage();
        }
        if (this.bannerTimer > 0) this.bannerTimer -= dt;
        // Spawn ahead of the right edge in mixed groups.
        this.spawnIn -= runSpeed * dt;
        if (this.spawnIn <= 0) {
          const roll = rand();
          const x = this.width + 60;
          if (roll < 0.20) {
            const kind = HIDE_KINDS[Math.min(2, this.stageIndex + (rand() < 0.4 ? 0 : 0))];
            this.items.push({ type: 'hide', kind: this.stageIndex === 2 ? 'cabinet' : (rand() < 0.5 ? 'hay' : 'cornRow'), x, w: 96, h: 74 });
            this.spawnIn = 340 + rand() * 260;
          } else if (roll < 0.34) {
            this.items.push({ type: 'corn', x, y: this.groundY - 58 - rand() * 66, w: 22, h: 30, taken: false });
            this.items.push({ type: 'corn', x: x + 38, y: this.groundY - 58 - rand() * 66, w: 22, h: 30, taken: false });
            this.spawnIn = 300 + rand() * 240;
          } else {
            const pool = STAGE_KINDS[this.stageIndex];
            const kind = pool[Math.floor(rand() * pool.length)];
            const spec = KINDS[kind];
            this.items.push({ type: 'obstacle', kind, x, w: spec.w, h: spec.h, hit: false });
            const density = 300 - this.stageIndex * 42;
            this.spawnIn = density + rand() * 250;
          }
        }
        for (const it of this.items) it.x -= runSpeed * dt;
        this.items = this.items.filter((it) => it.x + (it.w || 60) > -90 && !it.taken);
        return this.distance >= TOTAL_DISTANCE;
      },
      drawBackground(ctx) {
        const st = this.stage();
        const W = this.width, gy = this.groundY;
        if (this.stageIndex === 0) this.drawFarmyard(ctx, st);
        else if (this.stageIndex === 1) this.drawBarnInterior(ctx, st);
        else this.drawKitchen(ctx, st);
        // Ground: textured dirt strip with a soft shadow band at its top.
        const gg = ctx.createLinearGradient(0, gy, 0, 540);
        gg.addColorStop(0, st.ground); gg.addColorStop(1, st.dark);
        ctx.fillStyle = gg; ctx.fillRect(0, gy, W, 540 - gy);
        const band = ctx.createLinearGradient(0, gy, 0, gy + 16);
        band.addColorStop(0, 'rgba(46,26,15,0.35)'); band.addColorStop(1, 'rgba(46,26,15,0)');
        ctx.fillStyle = band; ctx.fillRect(0, gy, W, 16);
        ctx.fillStyle = 'rgba(255,243,214,0.5)'; ctx.fillRect(0, gy, W, 2);
        // Deterministic texture: strokes, tufts and stones keyed to scroll.
        const goff = -(this.scroll % 90);
        for (let x = goff - 90, i = Math.floor(this.scroll / 90); x < W + 90; x += 90, i++) {
          const h1 = Math.abs(Math.sin(i * 37.7)) , h2 = Math.abs(Math.sin(i * 91.3));
          ctx.strokeStyle = 'rgba(46,26,15,0.28)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x + 12 + h1 * 30, gy + 40); ctx.lineTo(x + 34 + h1 * 30, gy + 40); ctx.stroke();
          ctx.strokeStyle = 'rgba(107,124,58,0.55)';
          ctx.beginPath();
          ctx.moveTo(x + 52 + h2 * 22, gy + 18); ctx.lineTo(x + 49 + h2 * 22, gy + 10);
          ctx.moveTo(x + 55 + h2 * 22, gy + 18); ctx.lineTo(x + 56 + h2 * 22, gy + 9);
          ctx.stroke();
          ctx.fillStyle = 'rgba(46,26,15,0.3)';
          ctx.beginPath(); ctx.ellipse(x + 24 + h2 * 40, gy + 58, 4.5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
        }
      },
      // Near foreground (parallax 1.15): sparse grass clumps and leaf piles
      // along the very bottom edge only — they never enter the running lane
      // and never cover a hazard.
      drawForeground(ctx) {
        const off = -(this.scroll * 1.15 % 300);
        ctx.save();
        for (let x = off - 300, i = Math.floor(this.scroll * 1.15 / 300); x < this.width + 300; x += 300, i++) {
          const h = Math.abs(Math.sin(i * 53.3));
          ctx.strokeStyle = 'rgba(57,43,57,0.35)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
          for (let b = 0; b < 4; b++) {
            const bx = x + 30 + h * 120 + b * 7;
            ctx.beginPath(); ctx.moveTo(bx, 540); ctx.lineTo(bx - 3 + b * 2, 540 - 13 - (b % 3) * 3); ctx.stroke();
          }
          ctx.fillStyle = 'rgba(163,83,57,0.4)';
          ctx.beginPath(); ctx.ellipse(x + 190 + h * 60, 534, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(215,108,39,0.4)';
          ctx.beginPath(); ctx.ellipse(x + 182 + h * 60, 531, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
          // V4 foreground props (bottom edge only): pumpkins + a hay bale,
          // so no gameplay frame has an empty foreground band.
          const px = x + 96 + h * 90;
          ctx.fillStyle = '#D96C27';
          ctx.beginPath(); ctx.ellipse(px, 528, 17, 12, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(px + 24, 532, 12, 9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(122,59,30,0.7)'; ctx.lineWidth = 2;
          for (const dx of [-8, 0, 8]) {
            ctx.beginPath(); ctx.moveTo(px + dx, 518); ctx.quadraticCurveTo(px + dx * 1.2, 528, px + dx, 538); ctx.stroke();
          }
          ctx.fillStyle = '#7A4A22'; ctx.fillRect(px - 2, 514, 4, 5);
          ctx.fillStyle = '#C29350';
          ctx.beginPath(); ctx.ellipse(x + 258, 530, 24, 11, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(98,63,59,0.55)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(x + 258, 530, 24, 11, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x + 240, 524); ctx.quadraticCurveTo(x + 258, 530, x + 276, 524); ctx.stroke();
        }
        ctx.restore();
      },
      // Stage 1 exterior: lit sky, glowing sun, clouds, hazy hills, a barn
      // with silo and windmill, autumn trees and a fence line — 3 layers.
      drawFarmyard(ctx, st) {
        const W = this.width, gy = this.groundY;
        const sky = ctx.createLinearGradient(0, 0, 0, gy);
        sky.addColorStop(0, '#E88B2E'); sky.addColorStop(0.55, '#F2A541'); sky.addColorStop(1, '#FBD9A0');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, W, gy + 2);
        // Sun: full disc with a soft radial glow, low in the west. The glow
        // is pre-rendered ONCE to a cached offscreen canvas with a smooth
        // multi-stop falloff, so no banding steps ever show.
        const sunX = W - 148, sunY = 168;
        if (!this._sunGlow) {
          const c = document.createElement('canvas'); c.width = c.height = 256;
          const g2 = c.getContext('2d');
          const rg = g2.createRadialGradient(128, 128, 4, 128, 128, 128);
          rg.addColorStop(0, 'rgba(255,240,200,0.5)');
          rg.addColorStop(0.25, 'rgba(255,240,200,0.32)');
          rg.addColorStop(0.5, 'rgba(255,240,200,0.17)');
          rg.addColorStop(0.75, 'rgba(255,240,200,0.07)');
          rg.addColorStop(1, 'rgba(255,240,200,0)');
          g2.fillStyle = rg; g2.fillRect(0, 0, 256, 256);
          this._sunGlow = c;
        }
        ctx.drawImage(this._sunGlow, sunX - 128, sunY - 128);
        ctx.fillStyle = '#F7BF71';
        ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFF2D6';
        ctx.beginPath(); ctx.arc(sunX, sunY, 19, 0, Math.PI * 2); ctx.fill();
        // Fluffy clouds: 6 overlapping circles, flat bottoms, warm cream at
        // 85%. During gameplay they stay BELOW the top 110px band so the
        // route bar zone stays clean; on the title they ride high.
        ctx.fillStyle = 'rgba(255,242,214,0.85)';
        const cloudY = this.cloudLift ? 92 : 158;
        const coff = -(this.scroll * 0.08 % 460);
        for (let x = coff - 460; x < W + 460; x += 460) {
          ctx.beginPath();
          for (const [cx, cy, r] of [[70, 6, 17], [92, -4, 24], [118, -10, 28], [146, -4, 22], [168, 5, 16], [120, 8, 24], [88, 9, 18]]) {
            ctx.moveTo(x + cx + r, cloudY + cy);
            ctx.arc(x + cx, cloudY + cy, r, 0, Math.PI * 2);
          }
          ctx.fill();
          ctx.fillRect(x + 58, cloudY + 2, 128, 12);
        }
        // Far layer: rolling hills mixed ~65% toward the peach/rose haze.
        ctx.fillStyle = 'rgba(183,120,115,0.55)';
        ctx.beginPath(); ctx.moveTo(0, gy);
        const hoff = -(this.scroll * 0.18 % 480);
        for (let x = hoff - 480; x < W + 480; x += 480) {
          ctx.quadraticCurveTo(x + 120, gy - 120, x + 240, gy - 58);
          ctx.quadraticCurveTo(x + 360, gy - 108, x + 480, gy - 52);
        }
        ctx.lineTo(W, gy); ctx.closePath(); ctx.fill();
        // Far silhouettes: barn + silo + windmill — rust mixed toward haze.
        ctx.fillStyle = 'rgba(163,83,57,0.5)';
        const boff = -(this.scroll * 0.3 % 620);
        for (let x = boff - 620; x < W + 620; x += 620) {
          ctx.fillRect(x + 60, gy - 92, 104, 92);
          ctx.beginPath(); ctx.moveTo(x + 52, gy - 92); ctx.lineTo(x + 112, gy - 128); ctx.lineTo(x + 172, gy - 92); ctx.closePath(); ctx.fill();
          ctx.fillRect(x + 176, gy - 118, 26, 118);
          ctx.beginPath(); ctx.arc(x + 189, gy - 118, 13, Math.PI, 0); ctx.fill();
          // Windmill: tower + four blades.
          ctx.strokeStyle = 'rgba(163,83,57,0.6)'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(x + 268, gy); ctx.lineTo(x + 282, gy - 132); ctx.stroke();
          ctx.save(); ctx.translate(x + 282, gy - 136);
          for (let b = 0; b < 4; b++) {
            ctx.rotate(Math.PI / 2);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(5, -30); ctx.lineTo(-5, -30); ctx.closePath();
            ctx.fillStyle = 'rgba(163,83,57,0.5)'; ctx.fill();
          }
          ctx.restore();
          ctx.fillStyle = 'rgba(163,83,57,0.5)';
          // Scarecrow guarding the crop rows, same haze tone.
          ctx.strokeStyle = 'rgba(163,83,57,0.65)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x + 430, gy); ctx.lineTo(x + 430, gy - 96); ctx.stroke();
          ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(x + 402, gy - 74); ctx.lineTo(x + 458, gy - 80); ctx.stroke();
          ctx.fillStyle = 'rgba(163,83,57,0.6)';
          ctx.beginPath(); ctx.arc(x + 430, gy - 106, 11, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(x + 416, gy - 118, 28, 5);
          ctx.fillStyle = 'rgba(163,83,57,0.5)';
        }
        // Mid layer: autumn trees + split-rail fence, faster parallax.
        const moff = -(this.scroll * 0.55 % 300);
        for (let x = moff - 300, i = Math.floor(this.scroll * 0.55 / 300); x < W + 300; x += 300, i++) {
          const tones = ['#C85A1E', '#D96C27', '#B33A2B'];
          const c = tones[Math.abs(i) % 3];
          ctx.fillStyle = '#7A3B1E'; ctx.fillRect(x + 36, gy - 58, 9, 58);
          ctx.fillStyle = c;
          for (const [cx, cy, r] of [[40, -84, 27], [18, -68, 19], [62, -68, 20], [40, -100, 18]]) {
            ctx.beginPath(); ctx.arc(x + cx, gy + cy, r, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = 'rgba(242,165,65,0.65)';
          ctx.beginPath(); ctx.arc(x + 30, gy - 88, 12, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(122,59,30,0.8)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        const foff = -(this.scroll * 0.55 % 76);
        for (let x = foff - 76; x < W + 76; x += 76) {
          ctx.beginPath(); ctx.moveTo(x, gy - 34); ctx.lineTo(x + 76, gy - 30); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, gy - 14); ctx.lineTo(x + 76, gy - 17); ctx.stroke();
          ctx.fillStyle = 'rgba(122,59,30,0.9)'; ctx.fillRect(x - 3, gy - 40, 7, 40);
        }
      },
      // Stage 2 interior: plank walls with light from a high window, beams,
      // a lantern, hay bales — a real barn, not brown boxes.
      drawBarnInterior(ctx, st) {
        const W = this.width, gy = this.groundY;
        const wall = ctx.createLinearGradient(0, 0, 0, gy);
        wall.addColorStop(0, '#7A5548'); wall.addColorStop(1, '#623F3B');
        ctx.fillStyle = wall; ctx.fillRect(0, 0, W, gy + 2);
        // Horizontal planks + seams, scrolling slowly.
        const poff = -(this.scroll * 0.4 % 190);
        ctx.strokeStyle = 'rgba(62,32,12,0.4)'; ctx.lineWidth = 2;
        for (let y = 58; y < gy; y += 46) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        for (let x = poff - 190; x < W + 190; x += 190) {
          ctx.strokeStyle = 'rgba(62,32,12,0.3)';
          ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, gy); ctx.stroke();
        }
        // Heavy beams.
        ctx.fillStyle = '#5E2C12';
        for (let x = poff - 190; x < W + 190; x += 380) ctx.fillRect(x + 60, 58, 20, gy - 58);
        ctx.fillRect(0, 96, W, 14);
        // High window with a light shaft.
        ctx.fillStyle = '#3B2314'; ctx.fillRect(648, 128, 108, 108);
        ctx.fillStyle = '#FBD9A0'; ctx.fillRect(656, 136, 92, 92);
        ctx.strokeStyle = '#3B2314'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(702, 136); ctx.lineTo(702, 228); ctx.moveTo(656, 182); ctx.lineTo(748, 182); ctx.stroke();
        ctx.fillStyle = 'rgba(255,200,121,0.18)';
        ctx.beginPath(); ctx.moveTo(656, 228); ctx.lineTo(748, 228); ctx.lineTo(806, gy); ctx.lineTo(618, gy); ctx.closePath(); ctx.fill();
        // Dust motes inside the beam only — fixed seeded spots, no random.
        ctx.fillStyle = 'rgba(255,224,161,0.55)';
        for (const [mx, my, mr] of [[688, 262, 2], [716, 308, 1.6], [700, 356, 2.2], [742, 392, 1.5], [668, 402, 1.4], [730, 262, 1.3]]) {
          ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
        }
        // A warm pool where the shaft lands.
        ctx.fillStyle = 'rgba(255,200,121,0.13)';
        ctx.beginPath(); ctx.ellipse(712, gy - 2, 96, 10, 0, 0, Math.PI * 2); ctx.fill();
        // Hanging lantern.
        ctx.strokeStyle = '#3B2314'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(300, 110); ctx.lineTo(300, 140); ctx.stroke();
        ctx.fillStyle = '#3B2314'; ctx.fillRect(288, 140, 24, 30);
        ctx.fillStyle = '#F2C14E'; ctx.fillRect(293, 146, 14, 18);
        // Mid silhouettes: straw bales and a barrel row, mixed to the mauve haze.
        ctx.fillStyle = 'rgba(156,118,109,0.5)';
        const moff = -(this.scroll * 0.55 % 340);
        for (let x = moff - 340; x < W + 340; x += 340) {
          ctx.beginPath(); ctx.roundRect(x + 30, gy - 52, 96, 52, 14); ctx.fill();
          ctx.beginPath(); ctx.roundRect(x + 210, gy - 40, 52, 40, 10); ctx.fill();
        }
      },
      // Stage 3 interior: warm plaster + tile band, a window with light,
      // a shelf of jars, hanging pans with rims and highlights, a counter.
      drawKitchen(ctx, st) {
        const W = this.width, gy = this.groundY;
        const wall = ctx.createLinearGradient(0, 0, 0, gy);
        wall.addColorStop(0, '#CDB6A4'); wall.addColorStop(0.6, '#B8A296'); wall.addColorStop(1, '#A68B7A');
        ctx.fillStyle = wall; ctx.fillRect(0, 0, W, gy + 2);
        // One broad butter-light beam from the window, feathered: bright at
        // the glass, fading along its length to nothing at the floor pool,
        // and the pool itself is a soft ellipse gradient.
        const beam = ctx.createLinearGradient(160, 232, 250, gy);
        beam.addColorStop(0, 'rgba(255,224,161,0.30)');
        beam.addColorStop(0.6, 'rgba(255,224,161,0.13)');
        beam.addColorStop(1, 'rgba(255,224,161,0)');
        ctx.fillStyle = beam;
        ctx.beginPath(); ctx.moveTo(104, 232); ctx.lineTo(220, 232); ctx.lineTo(330, gy); ctx.lineTo(150, gy); ctx.closePath(); ctx.fill();
        const pool = ctx.createRadialGradient(240, gy - 2, 4, 240, gy - 2, 110);
        pool.addColorStop(0, 'rgba(255,224,161,0.20)'); pool.addColorStop(1, 'rgba(255,224,161,0)');
        ctx.fillStyle = pool;
        ctx.beginPath(); ctx.ellipse(240, gy - 2, 110, 12, 0, 0, Math.PI * 2); ctx.fill();
        // Tile band with grout lines (cream enamel).
        ctx.fillStyle = 'rgba(232,207,172,0.55)'; ctx.fillRect(0, 268, W, 74);
        ctx.strokeStyle = 'rgba(122,59,30,0.35)'; ctx.lineWidth = 1.6;
        for (let y = 268; y <= 342; y += 24.5) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        const toff = -(this.scroll * 0.4 % 49);
        for (let x = toff - 49; x < W + 49; x += 49) { ctx.beginPath(); ctx.moveTo(x, 268); ctx.lineTo(x, 342); ctx.stroke(); }
        // Window with curtains and daylight.
        ctx.fillStyle = '#7A3B1E'; ctx.fillRect(96, 118, 132, 122);
        ctx.fillStyle = '#FCE9BC'; ctx.fillRect(104, 126, 116, 106);
        ctx.fillStyle = 'rgba(242,165,65,0.5)'; ctx.fillRect(104, 126, 116, 30);
        ctx.strokeStyle = '#7A3B1E'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(162, 126); ctx.lineTo(162, 232); ctx.stroke();
        ctx.fillStyle = '#B33A2B';
        ctx.beginPath(); ctx.moveTo(104, 126); ctx.lineTo(128, 126); ctx.lineTo(122, 190); ctx.lineTo(104, 200); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(220, 126); ctx.lineTo(196, 126); ctx.lineTo(202, 190); ctx.lineTo(220, 200); ctx.closePath(); ctx.fill();
        // Shelf with jars and a plant, neat and small, soft shadow under it.
        const soff = -(this.scroll * 0.4 % 460);
        for (let x = soff - 460; x < W + 460; x += 460) {
          ctx.fillStyle = 'rgba(57,43,57,0.22)'; ctx.fillRect(x + 304, 206, 190, 7);
          ctx.fillStyle = '#7A3B1E'; ctx.fillRect(x + 300, 196, 190, 8);
          const jarCols = ['#C85A1E', '#F2C14E', '#B33A2B'];
          jarCols.forEach((c, j) => {
            ctx.fillStyle = 'rgba(255,249,232,0.85)';
            ctx.beginPath(); ctx.roundRect(x + 314 + j * 34, 168, 24, 28, 4); ctx.fill();
            ctx.fillStyle = c; ctx.fillRect(x + 314 + j * 34, 178, 24, 12);
            ctx.fillStyle = '#7A3B1E'; ctx.fillRect(x + 318 + j * 34, 162, 16, 6);
          });
          ctx.fillStyle = '#6B7C3A';
          ctx.beginPath(); ctx.ellipse(x + 448, 172, 15, 10, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#B33A2B'; ctx.beginPath(); ctx.roundRect(x + 440, 178, 17, 18, 3); ctx.fill();
        }
        // Mid-height shelf row across the tile band: jars all the way.
        const moff2 = -(this.scroll * 0.4 % 480);
        for (let x = moff2 - 480; x < W + 480; x += 480) {
          ctx.fillStyle = 'rgba(57,43,57,0.20)'; ctx.fillRect(x + 4, 322, 440, 6);
          ctx.fillStyle = '#7A3B1E'; ctx.fillRect(x, 314, 440, 8);
          const jarCols2 = ['#C85A1E', '#F2C14E', '#B33A2B', '#48736B', '#C85A1E', '#F2C14E', '#B33A2B', '#48736B', '#C85A1E', '#F2C14E'];
          jarCols2.forEach((c, j) => {
            const jx = x + 14 + j * 43;
            ctx.fillStyle = 'rgba(255,249,232,0.88)';
            ctx.beginPath(); ctx.roundRect(jx, 288, 26, 26, 4); ctx.fill();
            ctx.fillStyle = c; ctx.fillRect(jx, 297, 26, 11);
            ctx.fillStyle = '#7A3B1E'; ctx.fillRect(jx + 4, 282, 18, 6);
          });
        }
        // Hanging rail across the FULL width: pans and ladles at even
        // intervals, no empty stretch of wall up top.
        ctx.fillStyle = '#4A2E33'; ctx.fillRect(0, 98, W, 5);
        const poff = -(this.scroll * 0.4 % 170);
        for (let x = poff - 170, pi = Math.floor(this.scroll * 0.4 / 170); x < W + 170; x += 170, pi++) {
          if (Math.abs(pi) % 3 === 2) {
            // A ladle in this slot instead of a pan.
            ctx.strokeStyle = '#4A2E33'; ctx.lineWidth = 3; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(x + 85, 103); ctx.lineTo(x + 85, 138); ctx.stroke();
            ctx.fillStyle = '#8A6A4A';
            ctx.beginPath(); ctx.ellipse(x + 85, 147, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#3E2415';
            ctx.beginPath(); ctx.ellipse(x + 85, 147, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
            continue;
          }
          for (const [px, r] of [[85, Math.abs(pi) % 2 ? 15 : 19]]) {
            // Hook on the rail + a flat handle with a hanging hole.
            ctx.strokeStyle = '#4A2E33'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(x + px, 106, 5, Math.PI * 0.9, Math.PI * 2.05); ctx.stroke();
            ctx.fillStyle = '#4A2E33';
            ctx.beginPath(); ctx.roundRect(x + px - 3.5, 108, 7, 22, 3); ctx.fill();
            ctx.fillStyle = '#B8A296';
            ctx.beginPath(); ctx.arc(x + px, 114, 1.8, 0, Math.PI * 2); ctx.fill();
            // Pan body: bronze rim ring, darker interior well.
            const pg = ctx.createRadialGradient(x + px - 5, 130 + r - 6, 3, x + px, 130 + r, r + 3);
            pg.addColorStop(0, '#9A6A38'); pg.addColorStop(1, '#5E2C12');
            ctx.fillStyle = pg;
            ctx.beginPath(); ctx.arc(x + px, 130 + r, r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#3E2415';
            ctx.beginPath(); ctx.arc(x + px, 130 + r, r * 0.68, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(255,224,161,0.75)'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.arc(x + px, 130 + r, r - 2, Math.PI * 1.08, Math.PI * 1.6); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,224,161,0.35)'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(x + px, 130 + r, r * 0.68, Math.PI * 1.1, Math.PI * 1.5); ctx.stroke();
          }
        }
        // Counter line along the back wall.
        ctx.fillStyle = 'rgba(122,59,30,0.5)'; ctx.fillRect(0, gy - 64, W, 10);
        ctx.fillStyle = 'rgba(90,48,18,0.4)'; ctx.fillRect(0, gy - 54, W, 54);
      },
      drawItem(ctx, it) {
        const gy = this.groundY;
        if (it.type === 'corn') return drawCorn(ctx, it);
        // Soft contact shadow under everything that stands on the ground.
        ctx.save();
        ctx.globalAlpha = 0.18; ctx.fillStyle = '#2E1A0F';
        ctx.beginPath();
        ctx.ellipse(it.x + (it.w || 60) / 2, gy + 6, (it.w || 60) / 2, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (it.type === 'hide') return drawHideSpot(ctx, it, gy);
        return drawObstacle(ctx, it, gy);
      },
    };
  }

  function drawCorn(ctx, it) {
    // A clear cob, drawn a touch larger: golden body, a kernel dot grid,
    // and two husk leaves swept back — the HUD icon's bigger sibling.
    ctx.save(); ctx.translate(it.x + 11, it.y + 15); ctx.scale(1.25, 1.25);
    ctx.fillStyle = '#5F7031';
    ctx.beginPath(); ctx.moveTo(-6, 6); ctx.quadraticCurveTo(-16, 10, -13, 20); ctx.quadraticCurveTo(-6, 16, -3, 10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, 6); ctx.quadraticCurveTo(16, 10, 13, 20); ctx.quadraticCurveTo(6, 16, 3, 10); ctx.closePath(); ctx.fill();
    const cob = ctx.createLinearGradient(-9, 0, 9, 0);
    cob.addColorStop(0, '#E8A83E'); cob.addColorStop(0.5, '#F7CE68'); cob.addColorStop(1, '#E8A83E');
    ctx.fillStyle = cob;
    ctx.beginPath(); ctx.ellipse(0, 0, 9.5, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(200,120,30,0.55)';
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        const dx = (col - 1) * 5.4 + (row % 2 ? 1.4 : -1.4);
        const dy = -11 + row * 5.6;
        if (Math.abs(dx) > 7.6) continue;
        ctx.beginPath(); ctx.arc(dx, dy, 1.35, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#6B7C3A';
    ctx.beginPath(); ctx.ellipse(-7, 13, 6.5, 3.6, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, 13, 6.5, 3.6, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawHideSpot(ctx, it, gy) {
    ctx.save(); ctx.translate(it.x, gy);
    if (it.kind === 'hay') {
      ctx.fillStyle = '#F2C14E';
      ctx.beginPath(); ctx.roundRect(0, -66, 96, 66, 14); ctx.fill();
      ctx.strokeStyle = '#D96C27'; ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(10 + i * 18, -58); ctx.lineTo(16 + i * 18, -10); ctx.stroke(); }
      ctx.fillStyle = '#7A3B1E'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('HIDE ↓', 48, -76);
    } else if (it.kind === 'cornRow') {
      ctx.strokeStyle = '#6B7C3A'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const x = 10 + i * 20;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, -78); ctx.stroke();
        ctx.fillStyle = '#F2C14E'; ctx.beginPath(); ctx.ellipse(x + 5, -46, 5, 9, 0.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#FFF3D6'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('HIDE ↓', 48, -88);
    } else {
      ctx.fillStyle = '#48736B'; ctx.fillRect(0, -84, 96, 84);
      ctx.fillStyle = '#3A5E57'; ctx.fillRect(6, -78, 38, 72); ctx.fillRect(52, -78, 38, 72);
      ctx.fillStyle = '#FFE0A1';
      ctx.beginPath(); ctx.arc(38, -42, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(58, -42, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF3D6'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('HIDE ↓', 48, -94);
    }
    ctx.restore();
  }

  function drawObstacle(ctx, it, gy) {
    ctx.save(); ctx.translate(it.x, gy);
    if (it.kind === 'fence') {
      ctx.fillStyle = '#FFF3D6';
      ctx.fillRect(2, -44, 8, 44); ctx.fillRect(24, -44, 8, 44); ctx.fillRect(44, -44, 8, 44);
      ctx.fillRect(0, -38, 54, 8); ctx.fillRect(0, -18, 54, 8);
      ctx.fillStyle = '#D96C27';
      ctx.beginPath(); ctx.moveTo(2, -44); ctx.lineTo(6, -52); ctx.lineTo(10, -44); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(44, -44); ctx.lineTo(48, -52); ctx.lineTo(52, -44); ctx.closePath(); ctx.fill();
    } else if (it.kind === 'crate') {
      ctx.fillStyle = '#C9854F'; ctx.fillRect(0, -46, 46, 46);
      ctx.strokeStyle = '#7A3B1E'; ctx.lineWidth = 4; ctx.strokeRect(2, -44, 42, 42);
      ctx.beginPath(); ctx.moveTo(2, -44); ctx.lineTo(44, -2); ctx.moveTo(44, -44); ctx.lineTo(2, -2); ctx.stroke();
    } else if (it.kind === 'barrel') {
      ctx.fillStyle = '#8A3E1A';
      ctx.beginPath(); ctx.roundRect(2, -52, 40, 52, 9); ctx.fill();
      ctx.fillStyle = '#5E2C12'; ctx.fillRect(2, -40, 40, 5); ctx.fillRect(2, -16, 40, 5);
    } else if (it.kind === 'beam') {
      ctx.fillStyle = '#5E2C12'; ctx.fillRect(0, -86, 70, 14);
      ctx.fillStyle = '#7A3B1E'; ctx.fillRect(4, -72, 8, 20); ctx.fillRect(58, -72, 8, 20);
      ctx.fillStyle = '#FFF3D6'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('DUCK!', 35, -92);
    } else if (it.kind === 'knifeRack') {
      ctx.fillStyle = '#5E2C12'; ctx.fillRect(0, -88, 64, 10);
      for (let i = 0; i < 3; i++) {
        const x = 10 + i * 20;
        ctx.fillStyle = '#7A3B1E'; ctx.fillRect(x, -78, 5, 10);
        ctx.fillStyle = '#E8E4DA';
        ctx.beginPath(); ctx.moveTo(x - 2, -68); ctx.lineTo(x + 7, -68); ctx.lineTo(x + 2, -46); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#FFF3D6'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('KNIVES — DUCK!', 32, -96);
    } else if (it.kind === 'oven') {
      ctx.fillStyle = '#3B2314'; ctx.beginPath(); ctx.roundRect(0, -64, 78, 64, 6); ctx.fill();
      ctx.fillStyle = '#E85D1E';
      ctx.beginPath(); ctx.roundRect(12, -48, 54, 34, 4); ctx.fill();
      ctx.fillStyle = '#F2C14E';
      ctx.beginPath(); ctx.roundRect(18, -42, 42, 22, 3); ctx.fill();
      ctx.fillStyle = '#FFF3D6';
      ctx.beginPath(); ctx.arc(16, -56, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(30, -56, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(44, -56, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF3D6'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('HOT OVEN!', 39, -72);
      // Light steam wisps curling off the hot oven.
      ctx.strokeStyle = 'rgba(255,249,232,0.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const sx of [18, 39, 60]) {
        ctx.beginPath(); ctx.moveTo(sx, -80);
        ctx.bezierCurveTo(sx - 6, -92, sx + 6, -100, sx - 2, -114);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  window.createWorld = createWorld;
  window.TURKEY_STAGES = STAGES;
  window.TURKEY_TOTAL_DISTANCE = TOTAL_DISTANCE;
  window.TURKEY_KINDS = KINDS;
})();
