// ui.js — every screen drawn on canvas: title menu, HUD with the farmer
// alert meter and route bar, pause overlay, how-to-play, and end screens.
// One coherent autumn palette across all screens, menus and HUD.
(function () {
  'use strict';

  const PAL = {
    ink: '#392B39', cream: '#FFF2D6', amber: '#F2A541', gold: '#F2C14E',
    orange: '#D96C27', rust: '#B33A2B', brown: '#7A3B1E', dark: '#3B2314',
    olive: '#6B7C3A', panel: '#302533', honey: '#F7BF71', honeyLip: '#C98F3D',
  };
  let hoverPos = null;
  const ALERT_STYLES = {
    CALM: { bg: '#6B7C3A', label: 'FARMER: CALM' },
    SEARCHING: { bg: '#F2C14E', label: 'SEARCHING…' },
    CHASING: { bg: '#D96C27', label: 'CHASING!' },
    SPRINT: { bg: '#B33A2B', label: 'SPRINT!' },
  };

  function panel(ctx, x, y, w, h) {
    ctx.save();
    ctx.shadowColor = 'rgba(57,43,57,0.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
    ctx.fillStyle = 'rgba(48,37,51,0.96)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
    ctx.restore();
    // One restrained warm top edge, 1px.
    ctx.strokeStyle = 'rgba(255,208,138,0.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 12, y + 0.5); ctx.lineTo(x + w - 12, y + 0.5); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,208,138,0.25)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
  }

  function button(ctx, btn, label, primary) {
    const hover = hoverPos && hoverPos.x >= btn.x && hoverPos.x <= btn.x + btn.w &&
      hoverPos.y >= btn.y && hoverPos.y <= btn.y + btn.h;
    ctx.save();
    ctx.shadowColor = 'rgba(57,43,57,0.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
    if (primary) {
      // Honey face, dark type, a darker bottom lip.
      ctx.fillStyle = PAL.honeyLip;
      ctx.beginPath(); ctx.roundRect(btn.x, btn.y + 3, btn.w, btn.h, 12); ctx.fill();
      const g = ctx.createLinearGradient(0, btn.y, 0, btn.y + btn.h);
      g.addColorStop(0, hover ? '#FFD08A' : PAL.honey); g.addColorStop(1, hover ? PAL.honey : '#EFAF55');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(btn.x, btn.y, btn.w, btn.h - 3, 12); ctx.fill();
    } else {
      const g = ctx.createLinearGradient(0, btn.y, 0, btn.y + btn.h);
      g.addColorStop(0, hover ? '#4A3850' : '#3A2B40'); g.addColorStop(1, '#2A1F2E');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,208,138,0.6)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(btn.x + 10, btn.y + 1.5); ctx.lineTo(btn.x + btn.w - 10, btn.y + 1.5); ctx.stroke();
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12); ctx.stroke();
    ctx.fillStyle = primary ? PAL.ink : PAL.cream; ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
  }

  // A real feather: tapered vane, central shaft and diagonal barbs.
  function drawFeather(ctx, x, y, filled) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.42);
    ctx.fillStyle = filled ? PAL.gold : 'rgba(255,243,214,0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 13);
    ctx.quadraticCurveTo(-7.5, 2, -4.5, -8);
    ctx.quadraticCurveTo(-2, -13.5, 0, -14);
    ctx.quadraticCurveTo(2.5, -13, 4.5, -7);
    ctx.quadraticCurveTo(7, 2, 0, 13);
    ctx.fill();
    ctx.strokeStyle = filled ? PAL.brown : 'rgba(255,243,214,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, 13); ctx.lineTo(0, -13); ctx.stroke();
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const by = 7 - i * 5;
      ctx.beginPath(); ctx.moveTo(0, by); ctx.lineTo(-4.6, by - 3.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, by); ctx.lineTo(4.6, by - 3.4); ctx.stroke();
    }
    ctx.restore();
  }

  function drawCornIcon(ctx, x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = PAL.gold;
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.orange; ctx.lineWidth = 1.3;
    for (let r = -7; r <= 7; r += 5) { ctx.beginPath(); ctx.moveTo(-6, r); ctx.lineTo(6, r); ctx.stroke(); }
    ctx.fillStyle = PAL.olive;
    ctx.beginPath(); ctx.ellipse(-6, 8, 5, 3, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function dinnerBellRating(world, escaped) {
    if (escaped) return 'FREE BIRD!';
    if (world.distance >= 900) return 'SO CLOSE!';
    if (world.distance >= 450) return 'CLOSE CALL!';
    return 'STILL ON THE MENU…';
  }

  const UI = {
    setHover(p) { hoverPos = p; },
    playButton: { x: 726, y: 392, w: 210, h: 40 },
    helpButton: { x: 726, y: 442, w: 210, h: 34 },
    backButton: { x: 330, y: 462, w: 300, h: 48 },
    resumeButton: { x: 330, y: 218, w: 300, h: 50 },
    pauseRestartButton: { x: 330, y: 280, w: 300, h: 50 },
    pauseHelpButton: { x: 330, y: 342, w: 300, h: 50 },
    restartButton: { x: 330, y: 404, w: 300, h: 54 },

    drawTitle(ctx, W, H, game) {
      const { turkey, farmer } = game;
      // Scene first: the chase itself, drawn LARGE in the foreground —
      // a hero turkey mid-run with the farmer closing in behind it.
      const heroTurkeyX = 430, heroFarmerX = 218, gy = turkey.groundY;
      // Soft ground shadows under the heroes, same as gameplay — nobody floats.
      ctx.fillStyle = 'rgba(57,43,57,0.32)';
      ctx.beginPath(); ctx.ellipse(heroFarmerX + 2, gy + 8, 120, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(heroTurkeyX, gy + 8, 110, 12, 0, 0, Math.PI * 2); ctx.fill();
      const savedGap = farmer.gap, savedTurkeyX = turkey.x;
      const savedTPhase = turkey.runPhase, savedFPhase = farmer.runPhase;
      farmer.gap = heroTurkeyX - heroFarmerX;
      turkey.x = heroTurkeyX; // turkey.draw paints at turkey.x — move the hero
      turkey.runPhase = 2.4; // mid-stride: legs split, full sprint pose
      farmer.runPhase = 1.1;
      ctx.save(); ctx.translate(heroFarmerX, gy); ctx.scale(1.15, 1.15); ctx.translate(-heroFarmerX, -gy);
      farmer.draw(ctx, heroTurkeyX);
      ctx.restore();
      ctx.save(); ctx.translate(heroTurkeyX, gy); ctx.scale(2.75, 2.75); ctx.translate(-heroTurkeyX, -gy);
      turkey.draw(ctx);
      ctx.restore();
      farmer.gap = savedGap;
      turkey.x = savedTurkeyX;
      turkey.runPhase = savedTPhase; farmer.runPhase = savedFPhase;
      // Big logo type across the top: deep offset shadow + gradient fill.
      ctx.textAlign = 'center';
      ctx.font = 'bold 86px Georgia, serif'; // the one serif in the game: the title
      ctx.fillStyle = 'rgba(62,32,12,0.85)';
      ctx.fillText('GOBBLE RUN', W / 2 + 4, 148 + 4);
      const logoGrad = ctx.createLinearGradient(0, 72, 0, 150);
      logoGrad.addColorStop(0, '#FFE9B8'); logoGrad.addColorStop(0.55, '#F2C14E'); logoGrad.addColorStop(1, '#D96C27');
      ctx.fillStyle = logoGrad;
      ctx.fillText('GOBBLE RUN', W / 2, 148);
      ctx.strokeStyle = 'rgba(62,32,12,0.6)'; ctx.lineWidth = 1.6;
      ctx.strokeText('GOBBLE RUN', W / 2, 148);
      // Slim ribbon subtitle.
      ctx.fillStyle = PAL.rust;
      ctx.beginPath(); ctx.roundRect(W / 2 - 168, 164, 336, 40, 20); ctx.fill();
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(W / 2 - 168, 164, 336, 40, 20); ctx.stroke();
      ctx.fillStyle = PAL.cream; ctx.font = 'bold 23px system-ui, sans-serif';
      ctx.fillText('Escape the Feast!', W / 2, 192);
      ctx.font = '17px system-ui, sans-serif';
      ctx.fillStyle = PAL.ink;
      ctx.fillText('Farmer Bramble wants YOU for Thanksgiving dinner — run 1,200 m to freedom!', W / 2, 228);
      // Route badges over the scene.
      const badges = ['FARMYARD', 'OLD BARN', 'KITCHEN', 'FREEDOM'];
      badges.forEach((label, i) => {
        const bx = 196 + i * 148, by = 238;
        ctx.fillStyle = i === 3 ? PAL.olive : 'rgba(46,26,15,0.82)';
        ctx.beginPath(); ctx.roundRect(bx, by, 132, 30, 15); ctx.fill();
        ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.roundRect(bx, by, 132, 30, 15); ctx.stroke();
        ctx.fillStyle = PAL.cream; ctx.font = 'bold 13.5px system-ui, sans-serif';
        ctx.fillText(label, bx + 66, by + 20);
        if (i < 3) {
          ctx.fillStyle = PAL.ink; ctx.font = 'bold 17px system-ui, sans-serif';
          ctx.fillText('›', bx + 140, by + 21);
        }
      });
      button(ctx, this.playButton, '▶  START RUN', true);
      button(ctx, this.helpButton, 'HOW TO PLAY', false);
      // Best run this session, on a slim pill over the ground.
      const best = game.best;
      const bestText = best.distance > 0
        ? 'Best run yet: ' + Math.floor(best.distance) + ' m' + (best.escaped ? ' — ESCAPED!' : ' — the farmer remembers…')
        : 'No runs yet — dinner is waiting. Outrun it!';
      ctx.font = 'bold 15.5px system-ui, sans-serif';
      const tw = ctx.measureText(bestText).width + 36;
      ctx.fillStyle = 'rgba(46,26,15,0.82)';
      ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, 472, tw, 30, 15); ctx.fill();
      ctx.fillStyle = PAL.cream;
      ctx.fillText(bestText, W / 2, 492);
    },

    drawHUD(ctx, W, game) {
      const { world, turkey, farmer } = game;
      ctx.fillStyle = 'rgba(48,37,51,0.88)'; ctx.fillRect(0, 0, W, 62);
      ctx.fillStyle = 'rgba(255,208,138,0.5)'; ctx.fillRect(0, 61, W, 1.2);
      // Small-caps muted labels over large warm-white numbers.
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,243,214,0.62)'; ctx.font = 'bold 10.5px system-ui, sans-serif';
      ctx.fillText('S C O R E', 16, 20);
      ctx.fillStyle = '#FFF9E8'; ctx.font = 'bold 23px system-ui, sans-serif';
      ctx.fillText(String(world.score), 16, 47);
      drawCornIcon(ctx, 158, 34);
      ctx.fillStyle = 'rgba(255,243,214,0.62)'; ctx.font = 'bold 10.5px system-ui, sans-serif';
      ctx.fillText('C O R N', 178, 20);
      ctx.fillStyle = '#FFF9E8'; ctx.font = 'bold 23px system-ui, sans-serif';
      ctx.fillText('× ' + world.cornCollected, 178, 47);
      ctx.textAlign = 'center';
      ctx.fillStyle = PAL.cream; ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillText(world.stage().name, 452, 40);
      // Feathers (lives) — real feather shapes now.
      ctx.fillStyle = 'rgba(255,243,214,0.62)'; ctx.font = 'bold 10.5px system-ui, sans-serif';
      ctx.textAlign = 'left'; ctx.fillText('F E A T H E R S', 566, 20);
      for (let i = 0; i < turkey.maxFeathers; i++) drawFeather(ctx, 578 + i * 27, 38, i < turkey.feathers);
      // FARMER ALERT METER: a drawn status dot + label — no emoji.
      const level = farmer.alertLevel(turkey);
      const style = ALERT_STYLES[level];
      ctx.fillStyle = style.bg;
      ctx.beginPath(); ctx.roundRect(692, 13, 252, 37, 9); ctx.fill();
      ctx.strokeStyle = 'rgba(255,243,214,0.8)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(692, 13, 252, 37, 9); ctx.stroke();
      const pulse = level === 'SPRINT' ? 1 + Math.sin(game.tick * 10) * 0.18 : 1;
      ctx.fillStyle = level === 'SEARCHING' ? PAL.ink : PAL.cream;
      ctx.beginPath(); ctx.arc(716, 31.5, 6.5 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(46,26,15,0.5)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(716, 31.5, 9.5 * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = level === 'SEARCHING' ? PAL.ink : PAL.cream;
      ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(style.label, 830, 38);
      // Route bar, recipe version: stage NAMES as text above a 12px
      // recessed track; the fill is clipped + rounded, dividers drawn OVER
      // it, and the displayed fill eases toward true progress but snaps
      // exact the moment a stage completes.
      const barX = 16, barW = W - 32, barY = 84, barH = 12;
      const stages = window.TURKEY_STAGES;
      const truePct = Math.min(1, world.distance / window.TURKEY_TOTAL_DISTANCE);
      if (this._barStage !== world.stageIndex) { this._barStage = world.stageIndex; this._barPct = truePct; }
      if (this._barPct === undefined) this._barPct = truePct;
      this._barPct += (truePct - this._barPct) * 0.18;
      if (Math.abs(truePct - this._barPct) < 0.0005) this._barPct = truePct;
      ctx.textAlign = 'center';
      ctx.font = 'bold 10.5px system-ui, sans-serif';
      for (let i = 0; i < 3; i++) {
        const sx = barX + (barW * i) / 3;
        // Names ride on small plum pills so they read on ANY stage backdrop
        // (cream text straight on the peach sky washed out).
        const label = stages[i].short;
        const lw = ctx.measureText(label).width + 16;
        ctx.fillStyle = 'rgba(48,37,51,0.62)';
        ctx.beginPath(); ctx.roundRect(sx + barW / 6 - lw / 2, barY - 19, lw, 15, 7); ctx.fill();
        ctx.fillStyle = i === world.stageIndex ? PAL.honey : 'rgba(255,242,214,0.85)';
        ctx.fillText(label, sx + barW / 6, barY - 8);
      }
      ctx.fillStyle = 'rgba(48,37,51,0.55)';
      ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 6); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 6); ctx.clip();
      const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      fillGrad.addColorStop(0, '#77704A'); fillGrad.addColorStop(0.4, PAL.amber); fillGrad.addColorStop(1, PAL.honey);
      ctx.fillStyle = fillGrad;
      ctx.fillRect(barX, barY, barW * this._barPct, barH);
      ctx.restore();
      ctx.strokeStyle = 'rgba(57,43,57,0.85)'; ctx.lineWidth = 2;
      for (let i = 1; i < 3; i++) {
        const dx = barX + (barW * i) / 3;
        ctx.beginPath(); ctx.moveTo(dx, barY - 1); ctx.lineTo(dx, barY + barH + 1); ctx.stroke();
      }
      const mx = barX + barW * this._barPct;
      ctx.fillStyle = PAL.rust;
      ctx.beginPath(); ctx.moveTo(mx - 6, barY - 4); ctx.lineTo(mx + 6, barY - 4); ctx.lineTo(mx, barY + 3); ctx.closePath(); ctx.fill();
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.fillStyle = PAL.cream; ctx.textAlign = 'left';
      const dLabel = Math.floor(world.distance) + ' m';
      ctx.strokeText(dLabel, barX + 2, barY + 30); ctx.fillText(dLabel, barX + 2, barY + 30);
      ctx.textAlign = 'right';
      ctx.strokeText('FREEDOM 1,200 m', barX + barW - 2, barY + 30);
      ctx.fillText('FREEDOM 1,200 m', barX + barW - 2, barY + 30);
      // Stage transition banner.
      if (world.bannerTimer > 0) {
        ctx.globalAlpha = Math.min(1, world.bannerTimer);
        ctx.fillStyle = PAL.panel;
        ctx.beginPath(); ctx.roundRect(W / 2 - 260, 122, 520, 54, 12); ctx.fill();
        ctx.strokeStyle = PAL.amber; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(W / 2 - 260, 122, 520, 54, 12); ctx.stroke();
        ctx.fillStyle = PAL.gold; ctx.font = 'bold 27px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.fillText(world.stage().name, W / 2, 158);
        ctx.globalAlpha = 1;
      }
      // "RUN!" at the start of a run.
      if (game.runTimer > 0) {
        ctx.fillStyle = PAL.rust; ctx.font = 'bold 54px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.fillText('RUN!', W / 2, 248);
      }
      // SPOTTED! — unmissable, scales in and holds.
      if (game.spottedTimer > 0) {
        const t = game.spottedTimer / 0.8;
        const scale = 1 + Math.max(0, t - 0.75) * 1.6;
        ctx.save();
        ctx.translate(W / 2, 216); ctx.scale(scale, scale);
        ctx.globalAlpha = Math.min(1, t * 2);
        ctx.fillStyle = PAL.rust;
        ctx.beginPath(); ctx.roundRect(-130, -30, 260, 58, 12); ctx.fill();
        ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(-130, -30, 260, 58, 12); ctx.stroke();
        ctx.fillStyle = PAL.cream; ctx.font = 'bold 34px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.fillText('SPOTTED!', 0, 12);
        ctx.restore();
        ctx.globalAlpha = 1;
      }
      // Feather-loss vignette flash.
      if (game.flashTimer > 0) {
        const a = game.flashTimer * 0.4;
        const vg = ctx.createRadialGradient(W / 2, 270, 180, W / 2, 270, 560);
        vg.addColorStop(0, 'rgba(179,58,43,0)');
        vg.addColorStop(1, 'rgba(179,58,43,' + a + ')');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, W, 540);
      }
    },

    drawPaused(ctx, W, H) {
      ctx.fillStyle = 'rgba(46,26,15,0.62)'; ctx.fillRect(0, 0, W, H);
      panel(ctx, 240, 96, 480, 330);
      ctx.fillStyle = PAL.gold; ctx.font = 'bold 42px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('PAUSED', W / 2, 158);
      ctx.fillStyle = PAL.cream; ctx.font = '17px system-ui, sans-serif';
      ctx.fillText('The farmer waits. He is patient. You should not be.', W / 2, 190);
      button(ctx, this.resumeButton, '▶  RESUME  (P)', true);
      button(ctx, this.pauseRestartButton, '↻  RESTART  (R)', false);
      button(ctx, this.pauseHelpButton, 'HOW TO PLAY', false);
    },

    drawHelp(ctx, W, H, game) {
      ctx.fillStyle = 'rgba(46,26,15,0.55)'; ctx.fillRect(0, 0, W, H);
      panel(ctx, 110, 36, 740, 412);
      ctx.textAlign = 'center';
      ctx.fillStyle = PAL.gold; ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillText('HOW TO PLAY', W / 2, 84);
      ctx.fillStyle = PAL.cream; ctx.font = '18px system-ui, sans-serif';
      const lines = [
        'You are the turkey. Dinner is at the end of the road — run 1,200 m!',
        'SPACE / ↑ / CLICK — jump fences, crates and the hot oven',
        '↓ — duck under beams & knife racks · slide (slower: he gains!)',
        '↓ inside hay, corn rows & cabinets — HIDE and break his chase',
        'But never hide with the farmer right on you — he will grab you.',
        'Corn = +50. A stumble costs a feather; 3 lost feathers = caught.',
      ];
      lines.forEach((line, i) => ctx.fillText(line, W / 2, 126 + i * 30));
      // Alert meter legend.
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText('THE FARMER ALERT METER', W / 2, 322);
      const levels = ['CALM', 'SEARCHING', 'CHASING', 'SPRINT'];
      levels.forEach((lv, i) => {
        const x = 196 + i * 148;
        ctx.fillStyle = ALERT_STYLES[lv].bg;
        ctx.beginPath(); ctx.roundRect(x, 336, 136, 30, 8); ctx.fill();
        ctx.fillStyle = lv === 'SEARCHING' ? PAL.ink : PAL.cream;
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.fillText(lv, x + 68, 356);
      });
      ctx.fillStyle = PAL.cream; ctx.font = '16px system-ui, sans-serif';
      ctx.fillText('P / ESC pause · R restart · M mute', W / 2, 402);
      button(ctx, this.backButton, '←  BACK', true);
    },

    drawEnd(ctx, W, H, game) {
      const escaped = game.state === 'escaped';
      const { world, turkey } = game;
      ctx.fillStyle = 'rgba(46,26,15,0.5)'; ctx.fillRect(0, 0, W, H);
      panel(ctx, 180, 56, 600, 330);
      ctx.textAlign = 'center';
      ctx.fillStyle = escaped ? PAL.gold : PAL.rust;
      ctx.font = 'bold 46px system-ui, sans-serif';
      ctx.fillText(escaped ? 'YOU ESCAPED!' : 'CAUGHT!', W / 2, 118);
      ctx.fillStyle = PAL.cream; ctx.font = '20px system-ui, sans-serif';
      ctx.fillText(
        escaped ? 'Free as a bird — the farmer is having salad tonight.' : 'Gravy happens. Shake it off and run it back!',
        W / 2, 152);
      // Thanksgiving dinner bell rating, with a small drawn bell (no emoji).
      ctx.fillStyle = PAL.gold; ctx.font = 'bold 25px system-ui, sans-serif';
      const bellText = 'DINNER BELL: ' + dinnerBellRating(world, escaped);
      const bellW = ctx.measureText(bellText).width;
      ctx.fillText(bellText, W / 2 + 16, 192);
      ctx.save(); ctx.translate(W / 2 - bellW / 2 - 2, 184);
      ctx.fillStyle = PAL.gold;
      ctx.beginPath();
      ctx.moveTo(0, -11); ctx.quadraticCurveTo(9, -11, 9, 1);
      ctx.lineTo(12, 7); ctx.lineTo(-12, 7); ctx.lineTo(-9, 1);
      ctx.quadraticCurveTo(-9, -11, 0, -11); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 10.5, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // Stats block.
      ctx.fillStyle = PAL.cream; ctx.font = '19px system-ui, sans-serif';
      const secs = Math.floor(game.time);
      const timeText = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
      const rows = [
        'Distance   ' + Math.floor(world.distance) + ' m of 1,200 m',
        'Score   ' + world.score + '      Corn   ' + world.cornCollected,
        'Time   ' + timeText + '      Near misses   ' + game.nearMisses,
        'Feathers left   ' + Math.max(0, turkey.feathers) + '      Best   ' + Math.floor(game.best.distance) + ' m',
      ];
      rows.forEach((row, i) => ctx.fillText(row, W / 2, 232 + i * 32));
      button(ctx, this.restartButton, '↻  RUN AGAIN  (R)', true);
      // Spotlight: a circular un-dimmed window on the REAL turkey in the
      // scene below the panel — no duplicate turkey vignette in the panel.
      const sx = turkey.x, sy = turkey.groundY - 30;
      ctx.save();
      ctx.beginPath(); ctx.arc(sx, sy, 80, 0, Math.PI * 2); ctx.clip();
      world.drawBackground(ctx);
      game.farmer.draw(ctx, turkey.x);
      turkey.draw(ctx);
      ctx.restore();
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(sx, sy, 80, 0, Math.PI * 2); ctx.stroke();
    },

    hitButton(btn, mx, my) {
      return mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h;
    },
  };

  window.GobbleUI = UI;
  window.dinnerBellRating = dinnerBellRating;
})();
