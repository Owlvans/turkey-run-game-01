// ui.js — every screen drawn on canvas: title, HUD, pause, caught, escaped.
// One coherent autumn palette across all screens, menus and HUD.
(function () {
  'use strict';

  const PAL = {
    ink: '#2E1A0F', cream: '#FFF3D6', amber: '#F2A541', gold: '#F2C14E',
    orange: '#D96C27', rust: '#B33A2B', brown: '#7A3B1E', dark: '#3B2314',
    olive: '#6B7C3A', panel: 'rgba(46,26,15,0.88)',
  };

  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = PAL.panel;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = PAL.amber; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.stroke();
  }

  function button(ctx, btn, label, primary) {
    ctx.fillStyle = primary ? PAL.rust : PAL.brown;
    ctx.beginPath(); ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12); ctx.stroke();
    ctx.fillStyle = PAL.cream; ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
  }

  function drawFeather(ctx, x, y, filled) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.5);
    ctx.fillStyle = filled ? PAL.gold : 'rgba(255,243,214,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = filled ? PAL.orange : 'rgba(255,243,214,0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -12); ctx.stroke();
    ctx.restore();
  }

  const UI = {
    playButton: { x: 330, y: 356, w: 300, h: 58 },
    restartButton: { x: 330, y: 392, w: 300, h: 56 },

    drawTitle(ctx, W, H, turkey, tick) {
      ctx.fillStyle = 'rgba(46,26,15,0.35)'; ctx.fillRect(0, 0, W, H);
      panel(ctx, 150, 52, 660, 300);
      ctx.textAlign = 'center';
      ctx.fillStyle = PAL.gold; ctx.font = 'bold 62px Georgia, serif';
      ctx.fillText('GOBBLE RUN', W / 2, 138);
      ctx.fillStyle = PAL.cream; ctx.font = 'bold 25px Georgia, serif';
      ctx.fillText('Escape the Feast!', W / 2, 178);
      ctx.fillStyle = PAL.amber; ctx.font = '19px Georgia, serif';
      ctx.fillText('Farmer Bramble wants YOU for Thanksgiving dinner.', W / 2, 216);
      ctx.fillText('Run 1,200 m — farmyard, barn and kitchen — to FREEDOM!', W / 2, 244);
      ctx.fillStyle = PAL.cream; ctx.font = '17px Georgia, serif';
      ctx.fillText('SPACE / CLICK  jump      ↓  duck, slide & hide      P  pause      R  restart', W / 2, 284);
      ctx.fillText('Grab corn for points. Hide in hay & cabinets to break his chase!', W / 2, 312);
      // The hero turkey struts under the panel.
      ctx.save(); ctx.translate(0, 28); turkey.draw(ctx); ctx.restore();
      button(ctx, this.playButton, '▶  RUN FOR IT!', true);
      ctx.fillStyle = PAL.cream; ctx.font = '15px Georgia, serif';
      ctx.fillText('or press SPACE to start', W / 2, 446);
    },

    drawHUD(ctx, W, game) {
      const { world, turkey, farmer } = game;
      // Top bar.
      ctx.fillStyle = PAL.panel; ctx.fillRect(0, 0, W, 64);
      ctx.fillStyle = PAL.amber; ctx.fillRect(0, 62, W, 3);
      ctx.textAlign = 'left';
      ctx.fillStyle = PAL.gold; ctx.font = 'bold 21px Georgia, serif';
      ctx.fillText('SCORE ' + world.score, 18, 40);
      ctx.fillStyle = PAL.cream; ctx.font = 'bold 18px Georgia, serif';
      ctx.fillText(world.stage().name, 205, 40);
      // Feathers (lives).
      ctx.fillStyle = PAL.cream; ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText('FEATHERS', 560, 40);
      for (let i = 0; i < turkey.maxFeathers; i++) drawFeather(ctx, 662 + i * 26, 32, i < turkey.feathers);
      // Status: SPOTTED / HIDDEN / CHASE.
      const status = turkey.hidden ? 'HIDDEN…' : farmer.mode === 'sprint' ? 'SPOTTED!' : 'CHASED!';
      ctx.fillStyle = turkey.hidden ? PAL.gold : PAL.rust;
      ctx.beginPath(); ctx.roundRect(772, 14, 168, 36, 9); ctx.fill();
      ctx.fillStyle = PAL.cream; ctx.font = 'bold 19px Georgia, serif';
      ctx.textAlign = 'center'; ctx.fillText(status, 856, 39);
      // Distance bar to FREEDOM.
      const pct = Math.min(1, world.distance / window.TURKEY_TOTAL_DISTANCE);
      ctx.fillStyle = 'rgba(255,243,214,0.25)';
      ctx.beginPath(); ctx.roundRect(18, 76, W - 36, 16, 8); ctx.fill();
      ctx.fillStyle = PAL.olive;
      ctx.beginPath(); ctx.roundRect(18, 76, (W - 36) * pct, 16, 8); ctx.fill();
      ctx.font = 'bold 13px Georgia, serif';
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.fillStyle = PAL.cream;
      ctx.textAlign = 'left';
      ctx.strokeText(Math.floor(world.distance) + ' m', 26, 89);
      ctx.fillText(Math.floor(world.distance) + ' m', 26, 89);
      ctx.textAlign = 'right';
      ctx.strokeText('FREEDOM · 1,200 m', W - 26, 89);
      ctx.fillText('FREEDOM · 1,200 m', W - 26, 89);
      // Stage banner.
      if (world.bannerTimer > 0) {
        ctx.globalAlpha = Math.min(1, world.bannerTimer);
        ctx.fillStyle = PAL.panel;
        ctx.beginPath(); ctx.roundRect(W / 2 - 250, 118, 500, 52, 12); ctx.fill();
        ctx.fillStyle = PAL.gold; ctx.font = 'bold 26px Georgia, serif';
        ctx.textAlign = 'center'; ctx.fillText(world.stage().name, W / 2, 153);
        ctx.globalAlpha = 1;
      }
      if (game.flashTimer > 0) {
        ctx.fillStyle = 'rgba(179,58,43,' + (game.flashTimer * 0.35) + ')';
        ctx.fillRect(0, 0, W, 540);
      }
    },

    drawPaused(ctx, W, H) {
      ctx.fillStyle = 'rgba(46,26,15,0.6)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = PAL.gold; ctx.font = 'bold 44px Georgia, serif';
      ctx.textAlign = 'center'; ctx.fillText('PAUSED', W / 2, 250);
      ctx.fillStyle = PAL.cream; ctx.font = '19px Georgia, serif';
      ctx.fillText('Press P to keep running', W / 2, 292);
    },

    drawEnd(ctx, W, H, game) {
      const escaped = game.state === 'escaped';
      ctx.fillStyle = 'rgba(46,26,15,0.55)'; ctx.fillRect(0, 0, W, H);
      panel(ctx, 190, 92, 580, 282);
      ctx.textAlign = 'center';
      ctx.fillStyle = escaped ? PAL.gold : PAL.rust;
      ctx.font = 'bold 46px Georgia, serif';
      ctx.fillText(escaped ? 'YOU ESCAPED!' : 'CAUGHT!', W / 2, 162);
      ctx.fillStyle = PAL.cream; ctx.font = '21px Georgia, serif';
      ctx.fillText(
        escaped ? 'Free as a bird — no dinner table for this turkey!' : 'Farmer Bramble got his Thanksgiving dinner…',
        W / 2, 202);
      ctx.font = 'bold 24px Georgia, serif'; ctx.fillStyle = PAL.gold;
      ctx.fillText('Score  ' + game.world.score, W / 2, 252);
      ctx.fillStyle = PAL.cream; ctx.font = '20px Georgia, serif';
      ctx.fillText('Distance  ' + Math.floor(game.world.distance) + ' m  of  1,200 m', W / 2, 288);
      ctx.fillText('Corn gathered  ' + game.world.score / 50 + '  ·  Feathers left  ' + Math.max(0, game.turkey.feathers), W / 2, 322);
      button(ctx, this.restartButton, '↻  RUN AGAIN  (R)', true);
    },

    hitButton(btn, mx, my) {
      return mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h;
    },
  };

  window.GobbleUI = UI;
})();
