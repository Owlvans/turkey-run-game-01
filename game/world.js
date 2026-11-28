// world.js — stages, scrolling scenery, obstacles, hide spots and corn.
// Farmyard -> Barn -> Kitchen. Speed and obstacle density rise per stage.
(function () {
  'use strict';

  const STAGES = [
    { name: 'STAGE 1 · THE FARMYARD', until: 400, skyTop: '#F7C873', skyBot: '#F2A541', ground: '#C9854F', dark: '#7A3B1E' },
    { name: 'STAGE 2 · THE OLD BARN', until: 800, skyTop: '#E8A05C', skyBot: '#D96C27', ground: '#A8642F', dark: '#5E2C12' },
    { name: 'STAGE 3 · THE KITCHEN', until: 1200, skyTop: '#D98E4A', skyBot: '#C85A1E', ground: '#8A5A30', dark: '#3B2314' },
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
      distance: 0, score: 0, scroll: 0,
      items: [], spawnIn: 320, stageIndex: 0, bannerTimer: 0, lastStage: 0,
      reset() {
        seed = 987654321;
        this.distance = 0; this.score = 0; this.scroll = 0;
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
        const g = ctx.createLinearGradient(0, 0, 0, this.groundY);
        g.addColorStop(0, st.skyTop); g.addColorStop(1, st.skyBot);
        ctx.fillStyle = g; ctx.fillRect(0, 0, this.width, this.groundY + 2);
        // Sun, kept clear of the HUD distance bar above it.
        ctx.fillStyle = '#FFF3D6';
        ctx.beginPath(); ctx.arc(this.width - 108, 138, 27, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#F2C14E';
        ctx.beginPath(); ctx.arc(this.width - 108, 138, 21, 0, Math.PI * 2); ctx.fill();
        const off = -(this.scroll * 0.35 % 240);
        ctx.fillStyle = st.dark;
        if (this.stageIndex === 0) {
          // Distant barn silhouette + fence line.
          for (let x = off; x < this.width + 240; x += 240) {
            ctx.globalAlpha = 0.5;
            ctx.fillRect(x + 130, this.groundY - 120, 90, 120);
            ctx.beginPath(); ctx.moveTo(x + 122, this.groundY - 120); ctx.lineTo(x + 175, this.groundY - 158); ctx.lineTo(x + 228, this.groundY - 120); ctx.closePath(); ctx.fill();
            ctx.globalAlpha = 1;
          }
        } else if (this.stageIndex === 1) {
          // Barn planks and a high window.
          ctx.globalAlpha = 0.45;
          for (let x = off; x < this.width + 240; x += 240) {
            ctx.fillRect(x + 60, this.groundY - 190, 130, 190);
            ctx.fillStyle = '#FFF3D6'; ctx.fillRect(x + 105, this.groundY - 165, 40, 40);
            ctx.fillStyle = st.dark;
          }
          ctx.globalAlpha = 1;
        } else {
          // Kitchen wall tiles + hanging pans.
          ctx.globalAlpha = 0.4;
          for (let x = off; x < this.width + 240; x += 240) {
            ctx.fillRect(x + 40, this.groundY - 200, 170, 200);
            ctx.beginPath(); ctx.arc(x + 90, this.groundY - 130, 17, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(x + 150, this.groundY - 110, 13, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        // Ground.
        ctx.fillStyle = st.ground; ctx.fillRect(0, this.groundY, this.width, 540 - this.groundY);
        ctx.fillStyle = st.dark; ctx.fillRect(0, this.groundY, this.width, 5);
        ctx.globalAlpha = 0.25; ctx.fillStyle = st.dark;
        const goff = -(this.scroll % 90);
        for (let x = goff; x < this.width + 90; x += 90) ctx.fillRect(x, this.groundY + 34, 44, 5);
        ctx.globalAlpha = 1;
      },
      drawItem(ctx, it) {
        const gy = this.groundY;
        if (it.type === 'corn') return drawCorn(ctx, it);
        if (it.type === 'hide') return drawHideSpot(ctx, it, gy);
        return drawObstacle(ctx, it, gy);
      },
    };
  }

  function drawCorn(ctx, it) {
    ctx.save(); ctx.translate(it.x + 11, it.y + 15);
    ctx.fillStyle = '#F2C14E';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#D96C27'; ctx.lineWidth = 1.5;
    for (let r = -9; r <= 9; r += 6) { ctx.beginPath(); ctx.moveTo(-8, r); ctx.lineTo(8, r); ctx.stroke(); }
    ctx.fillStyle = '#6B7C3A';
    ctx.beginPath(); ctx.ellipse(-8, 10, 7, 4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, 10, 7, 4, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawHideSpot(ctx, it, gy) {
    ctx.save(); ctx.translate(it.x, gy);
    if (it.kind === 'hay') {
      ctx.fillStyle = '#F2C14E';
      ctx.beginPath(); ctx.roundRect(0, -66, 96, 66, 14); ctx.fill();
      ctx.strokeStyle = '#D96C27'; ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(10 + i * 18, -58); ctx.lineTo(16 + i * 18, -10); ctx.stroke(); }
      ctx.fillStyle = '#7A3B1E'; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('HIDE ↓', 48, -76);
    } else if (it.kind === 'cornRow') {
      ctx.strokeStyle = '#6B7C3A'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const x = 10 + i * 20;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, -78); ctx.stroke();
        ctx.fillStyle = '#F2C14E'; ctx.beginPath(); ctx.ellipse(x + 5, -46, 5, 9, 0.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#FFF3D6'; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('HIDE ↓', 48, -88);
    } else {
      ctx.fillStyle = '#8A5A30'; ctx.fillRect(0, -84, 96, 84);
      ctx.fillStyle = '#7A3B1E'; ctx.fillRect(6, -78, 38, 72); ctx.fillRect(52, -78, 38, 72);
      ctx.fillStyle = '#F2C14E';
      ctx.beginPath(); ctx.arc(38, -42, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(58, -42, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF3D6'; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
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
      ctx.fillStyle = '#FFF3D6'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('DUCK!', 35, -92);
    } else if (it.kind === 'knifeRack') {
      ctx.fillStyle = '#5E2C12'; ctx.fillRect(0, -88, 64, 10);
      for (let i = 0; i < 3; i++) {
        const x = 10 + i * 20;
        ctx.fillStyle = '#7A3B1E'; ctx.fillRect(x, -78, 5, 10);
        ctx.fillStyle = '#E8E4DA';
        ctx.beginPath(); ctx.moveTo(x - 2, -68); ctx.lineTo(x + 7, -68); ctx.lineTo(x + 2, -46); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#FFF3D6'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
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
      ctx.fillStyle = '#FFF3D6'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('HOT OVEN!', 39, -72);
    }
    ctx.restore();
  }

  window.createWorld = createWorld;
  window.TURKEY_STAGES = STAGES;
  window.TURKEY_TOTAL_DISTANCE = TOTAL_DISTANCE;
  window.TURKEY_KINDS = KINDS;
})();
