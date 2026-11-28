// farmer.js — the chaser AI: Farmer Bramble chases, searches and corners.
// He presses from the left. When the turkey hides he loses the trail,
// slows and searches ("?"); when it pops out he is SPOTTED and sprints.
// His look: straw hat, rust shirt, olive overalls, boots — and a carving
// knife drawn as a tapered blade with a glint, not a grey rectangle.
(function () {
  'use strict';

  const PAL = {
    skin: '#EFB287', skinShade: '#D1915C', shirt: '#C85A1E', shirtDark: '#9E4210',
    overalls: '#66743C', overallsDark: '#4C5729', pants: '#55652E',
    hat: '#F2C14E', hatShade: '#D9A62E', hatBand: '#B33A2B', boot: '#4A2C14',
    bootLight: '#6E4520', knife: '#EDEAE2', knifeEdge: '#B9B4A4',
    knifeHandle: '#6E4520', ink: '#2E1A0F',
  };

  function createFarmer(groundY) {
    return {
      gap: 215,            // pixels behind the turkey
      mode: 'chase',       // chase | search | sprint
      searchTimer: 0, sprintTimer: 0, runPhase: 0,
      wasHidden: false, groundY,
      reset() {
        this.gap = 215; this.mode = 'chase';
        this.searchTimer = 0; this.sprintTimer = 0; this.runPhase = 0;
        this.wasHidden = false;
      },
      x(turkeyX) { return turkeyX - this.gap; },
      // The alert level the HUD meter shows: the AI's state, made legible.
      alertLevel(turkey) {
        if (turkey.hidden || this.mode === 'search') return 'SEARCHING';
        if (this.mode === 'sprint') return 'SPRINT';
        if (this.gap > 305) return 'CALM';
        return 'CHASING';
      },
      update(dt, turkey, worldSpeed) {
        // State transitions driven by the turkey's visibility.
        if (turkey.hidden) {
          if (this.mode !== 'search') { this.mode = 'search'; this.searchTimer = 0; }
          this.searchTimer += dt;
          this.wasHidden = true;
        } else if (this.wasHidden) {
          this.wasHidden = false;
          this.mode = 'sprint'; this.sprintTimer = 1.15;
          // boot.js watches this transition: it fires the SPOTTED! banner
          // and the spotted sting, so the feedback lands in one place.
        }
        if (this.mode === 'sprint') {
          this.sprintTimer -= dt;
          if (this.sprintTimer <= 0) this.mode = 'chase';
        }
        // Gap dynamics: the heart of the chase tuning.
        let drift;
        if (turkey.hidden) {
          // Searching: he creeps forward slowly, then stalls, puzzled.
          drift = this.searchTimer < 1.4 ? -14 : 26;
        } else if (this.mode === 'sprint') {
          drift = -88;                       // spotted! he lunges
        } else if (turkey.stumbleTimer > 0) {
          drift = -120;                      // a stumble lets him close fast
        } else if (turkey.ducking) {
          drift = -34;                       // sliding is slower than running
        } else {
          drift = 7;                         // clean running wins a little ground
        }
        // Rubber-band: far behind, he finds a second wind; close up, he tires.
        if (this.mode === 'chase' && !turkey.hidden) drift += (225 - this.gap) * 0.055;
        // Late stages he is relentless: the gap closes a touch faster.
        drift -= worldSpeed * 0.012;
        this.gap += drift * dt;
        if (this.gap > 380) this.gap = 380;
        this.runPhase += dt * (this.mode === 'search' ? 3 : 12);
        return this.gap <= 58; // caught when he reaches the turkey
      },
      draw(ctx, turkeyX) {
        const x = this.x(turkeyX);
        const y = this.groundY;
        const s = Math.sin(this.runPhase) * 9;
        // Soft ground shadow (sized for the V4 render scale).
        ctx.save();
        ctx.globalAlpha = 0.26; ctx.fillStyle = PAL.ink;
        ctx.beginPath(); ctx.ellipse(x + 2, y + 7, 78, 11, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.translate(x, y);
        // V4: render scale only — a looming chaser, readable at thumbnail
        // size. His gap/physics logic is untouched.
        ctx.scale(2.5, 2.5);
        // Legs in overalls, boots with a highlight.
        ctx.strokeStyle = PAL.pants; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-4, -44); ctx.lineTo(-4 + s, -6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(10, -44); ctx.lineTo(10 - s, -6); ctx.stroke();
        for (const bx of [-10 + s, 4 - s]) {
          ctx.fillStyle = PAL.boot;
          ctx.beginPath(); ctx.roundRect(bx, -9, 16, 7, 2); ctx.fill();
          ctx.fillStyle = PAL.bootLight; ctx.fillRect(bx + 2, -9, 12, 2.4);
        }
        // Torso: rust shirt under olive overalls (bib + straps + buttons).
        const shirtGrad = ctx.createLinearGradient(0, -96, 0, -40);
        shirtGrad.addColorStop(0, '#D96C27'); shirtGrad.addColorStop(1, PAL.shirtDark);
        ctx.fillStyle = shirtGrad;
        ctx.beginPath(); ctx.roundRect(-17, -96, 36, 58, 8); ctx.fill();
        ctx.fillStyle = PAL.overalls;
        ctx.beginPath(); ctx.roundRect(-13, -68, 28, 32, 4); ctx.fill();
        ctx.fillStyle = PAL.overallsDark;
        ctx.fillRect(-13, -52, 28, 4);
        ctx.fillRect(-11, -96, 6, 30); ctx.fillRect(7, -96, 6, 30);
        ctx.fillStyle = PAL.hat;
        ctx.beginPath(); ctx.arc(-8, -70, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(10, -70, 2.2, 0, Math.PI * 2); ctx.fill();
        // Back arm swinging.
        ctx.strokeStyle = PAL.skinShade; ctx.lineWidth = 7.5;
        ctx.beginPath(); ctx.moveTo(-12, -88); ctx.lineTo(-22 - s * 0.6, -54); ctx.stroke();
        ctx.strokeStyle = PAL.shirtDark; ctx.lineWidth = 8.5;
        ctx.beginPath(); ctx.moveTo(-12, -88); ctx.lineTo(-17 - s * 0.4, -70); ctx.stroke();
        // Head: face with a determined brow, nose, set mouth.
        const headGrad = ctx.createRadialGradient(-2, -112, 3, 2, -106, 15);
        headGrad.addColorStop(0, '#F7C79B'); headGrad.addColorStop(1, PAL.skinShade);
        ctx.fillStyle = headGrad;
        ctx.beginPath(); ctx.arc(2, -106, 13.5, 0, Math.PI * 2); ctx.fill();
        // Face, comic-determined and readable at play size: a nose line,
        // two eyes under angled brows, and a broad moustache.
        ctx.strokeStyle = PAL.skinShade; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(11, -108); ctx.quadraticCurveTo(15.5, -102, 11.5, -99); ctx.stroke(); // nose
        ctx.fillStyle = PAL.ink;
        ctx.beginPath(); ctx.arc(6.5, -106, 2.5, 0, Math.PI * 2); ctx.fill();        // near eye
        ctx.beginPath(); ctx.arc(-3.5, -106.5, 2, 0, Math.PI * 2); ctx.fill();       // far eye
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(7.3, -107, 1, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2.6;                              // brows, angled down-in
        ctx.beginPath(); ctx.moveTo(0.5, -114.5); ctx.lineTo(11, -111); ctx.stroke();
        ctx.lineWidth = 2.1;
        ctx.beginPath(); ctx.moveTo(-8, -114); ctx.lineTo(0, -111.5); ctx.stroke();
        // Moustache: two swept lobes under the nose, walnut brown.
        ctx.fillStyle = '#623F3B';
        ctx.beginPath(); ctx.ellipse(3.5, -95.5, 6.4, 3.1, 0.28, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(11.5, -95, 5.2, 2.7, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.5;                              // mouth line under the 'stache
        ctx.beginPath(); ctx.moveTo(5, -91.5); ctx.lineTo(11, -91.8); ctx.stroke();
        // Straw hat: shaded crown + wide brim + rust band.
        ctx.fillStyle = PAL.hatShade;
        ctx.beginPath(); ctx.ellipse(2, -117, 21, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PAL.hat;
        ctx.beginPath(); ctx.ellipse(2, -119, 21, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.roundRect(-9, -134, 23, 17, 5); ctx.fill();
        ctx.fillStyle = PAL.hatShade; ctx.fillRect(-9, -124, 23, 3);
        ctx.fillStyle = PAL.hatBand; ctx.fillRect(-9, -121.5, 23, 4.5);
        // Front arm RAISED overhead + the carving knife: the blade angles
        // up across the sky — a chopper about to come down.
        ctx.strokeStyle = PAL.skin; ctx.lineWidth = 7.5;
        ctx.beginPath(); ctx.moveTo(15, -86); ctx.lineTo(28, -106); ctx.stroke();
        ctx.strokeStyle = PAL.shirt; ctx.lineWidth = 8.5;
        ctx.beginPath(); ctx.moveTo(15, -86); ctx.lineTo(22, -97); ctx.stroke();
        ctx.save();
        ctx.translate(29, -107); ctx.rotate(-0.85);
        ctx.fillStyle = PAL.knifeHandle;
        ctx.beginPath(); ctx.roundRect(-3, -3.5, 13, 7, 3); ctx.fill();
        ctx.fillStyle = PAL.hat;
        ctx.beginPath(); ctx.arc(2, 0, 1.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(7, 0, 1.3, 0, Math.PI * 2); ctx.fill();
        const bladeGrad = ctx.createLinearGradient(0, -6, 0, 5);
        bladeGrad.addColorStop(0, '#FFFFFF'); bladeGrad.addColorStop(0.5, PAL.knife); bladeGrad.addColorStop(1, PAL.knifeEdge);
        ctx.fillStyle = bladeGrad;
        ctx.beginPath();
        ctx.moveTo(10, -4.5); ctx.lineTo(38, -5.5); ctx.quadraticCurveTo(46, -2, 39, 2.5);
        ctx.lineTo(10, 4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(13, -2.4); ctx.lineTo(36, -3.2); ctx.stroke();
        ctx.restore();
        // Speech cue: "?" while searching, "!" while sprinting.
        if (this.mode === 'search' || this.mode === 'sprint') {
          const searching = this.mode === 'search';
          ctx.fillStyle = searching ? '#FFF3D6' : '#B33A2B';
          ctx.beginPath(); ctx.arc(4, -156, 13, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.6; ctx.stroke();
          ctx.fillStyle = searching ? '#7A3B1E' : '#FFF3D6';
          ctx.font = 'bold 17px system-ui, sans-serif';
          ctx.textAlign = 'center'; ctx.fillText(searching ? '?' : '!', 4, -150);
        }
        ctx.restore();
      },
    };
  }

  window.createFarmer = createFarmer;
})();
