// farmer.js — the chaser AI: Farmer Bramble chases, searches and corners.
// He presses from the left. When the turkey hides he loses the trail,
// slows and searches ("?"); when it pops out he is SPOTTED and sprints.
(function () {
  'use strict';

  const PAL = {
    skin: '#E8A878', shirt: '#6B7C3A', shirtDark: '#55652E', pants: '#7A3B1E',
    hat: '#F2A541', hatBand: '#B33A2B', boot: '#2E1A0F', knife: '#E8E4DA',
    knifeHandle: '#7A3B1E', skinShade: '#C9854F',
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
      update(dt, turkey, worldSpeed) {
        // State transitions driven by the turkey's visibility.
        if (turkey.hidden) {
          if (this.mode !== 'search') { this.mode = 'search'; this.searchTimer = 0; }
          this.searchTimer += dt;
          this.wasHidden = true;
        } else if (this.wasHidden) {
          this.wasHidden = false;
          this.mode = 'sprint'; this.sprintTimer = 1.15;
          window.GobbleAudio.playSpotted();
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
        ctx.save();
        ctx.translate(x, y);
        // Legs in boots, pumping.
        ctx.strokeStyle = PAL.pants; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-4, -42); ctx.lineTo(-4 + s, -4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(10, -42); ctx.lineTo(10 - s, -4); ctx.stroke();
        ctx.fillStyle = PAL.boot;
        ctx.fillRect(-10 + s, -8, 14, 6); ctx.fillRect(4 - s, -8, 14, 6);
        // Torso in a plaid-green work shirt.
        ctx.fillStyle = PAL.shirt;
        ctx.beginPath(); ctx.roundRect(-16, -92, 34, 54, 7); ctx.fill();
        ctx.fillStyle = PAL.shirtDark;
        ctx.fillRect(-16, -70, 34, 5); ctx.fillRect(-2, -92, 5, 54);
        // Back arm swinging.
        ctx.strokeStyle = PAL.skinShade; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(-10, -84); ctx.lineTo(-20 - s * 0.6, -52); ctx.stroke();
        // Head, straw hat, determined face.
        ctx.fillStyle = PAL.skin;
        ctx.beginPath(); ctx.arc(2, -104, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PAL.hat;
        ctx.fillRect(-16, -118, 38, 6);
        ctx.beginPath(); ctx.roundRect(-9, -132, 24, 16, 4); ctx.fill();
        ctx.fillStyle = PAL.hatBand; ctx.fillRect(-9, -120, 24, 4);
        ctx.fillStyle = PAL.boot;
        ctx.beginPath(); ctx.arc(7, -104, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PAL.boot; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(2, -94); ctx.lineTo(12, -94); ctx.stroke();
        // Front arm brandishing the carving knife.
        ctx.strokeStyle = PAL.skin; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(14, -84); ctx.lineTo(30, -66); ctx.stroke();
        ctx.fillStyle = PAL.knifeHandle; ctx.fillRect(28, -70, 6, 12);
        ctx.fillStyle = PAL.knife;
        ctx.beginPath();
        ctx.moveTo(31, -70); ctx.lineTo(52, -76); ctx.lineTo(53, -68); ctx.lineTo(32, -62);
        ctx.closePath(); ctx.fill();
        // Speech cue: "?" while searching, "!" while sprinting.
        if (this.mode === 'search') {
          ctx.fillStyle = '#FFF3D6';
          ctx.beginPath(); ctx.arc(4, -152, 13, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#7A3B1E'; ctx.font = 'bold 17px Georgia, serif';
          ctx.textAlign = 'center'; ctx.fillText('?', 4, -146);
        } else if (this.mode === 'sprint') {
          ctx.fillStyle = '#B33A2B';
          ctx.beginPath(); ctx.arc(4, -152, 13, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FFF3D6'; ctx.font = 'bold 17px Georgia, serif';
          ctx.textAlign = 'center'; ctx.fillText('!', 4, -146);
        }
        ctx.restore();
      },
    };
  }

  window.createFarmer = createFarmer;
})();
