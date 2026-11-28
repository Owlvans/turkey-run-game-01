// turkey.js — the player: a turkey escaping Thanksgiving dinner.
// Owns its physics (run, jump, duck/slide, hide), feathers (lives) and its
// shaded, hand-drawn look: layered tail, lit body, ground shadow.
(function () {
  'use strict';

  const PAL = {
    body: '#B85C28', bodyLight: '#D98032', bodyDark: '#8A3E1A',
    belly: '#F0B269', wing: '#8A3E1A', wingLight: '#A85A24',
    tailDark: '#8A3E1A', tailMid: '#C85A1E', tailLight: '#F2A541', tailBand: '#7A2E14',
    head: '#FFF3D6', headShade: '#EAD9AE', beak: '#F28C28', beakDark: '#C85A1E',
    wattle: '#C22438', wattleDark: '#8E2A38', leg: '#8A5A30', legLight: '#D98E4A',
    eye: '#392B39', rim: '#FFD08A', plum: '#392B39',
  };

  // One tail-feather shape, built once and reused every frame (Path2D).
  const FEATHER_PATH = new Path2D();
  FEATHER_PATH.moveTo(0, 4);
  FEATHER_PATH.bezierCurveTo(-9, -2, -8.5, -18, 0, -34);
  FEATHER_PATH.bezierCurveTo(8.5, -18, 9, -2, 0, 4);

  function createTurkey(groundY) {
    return {
      x: 250, y: groundY, w: 64, h: 52,
      vy: 0, onGround: true, ducking: false, hidden: false,
      feathers: 3, maxFeathers: 3,
      invulnTimer: 0, runPhase: 0, stumbleTimer: 0,
      squashTimer: 0, stretchTimer: 0,
      groundY,
      reset() {
        this.y = this.groundY; this.vy = 0; this.onGround = true;
        this.ducking = false; this.hidden = false;
        this.feathers = this.maxFeathers;
        this.invulnTimer = 0; this.stumbleTimer = 0; this.runPhase = 0;
        this.squashTimer = 0; this.stretchTimer = 0;
      },
      bounds() {
        const duck = this.ducking && this.onGround;
        return {
          x: this.x - 26, y: duck ? this.y - 30 : this.y - 50,
          w: 54, h: duck ? 30 : 50,
        };
      },
      jump() {
        if (this.onGround && !this.hidden) {
          this.vy = -860; this.onGround = false; this.ducking = false;
          this.stretchTimer = 0.11; this.squashTimer = 0;
          window.GobbleAudio.playJump();
          return true;
        }
        return false;
      },
      loseFeather() {
        if (this.invulnTimer > 0) return false;
        this.feathers -= 1;
        this.invulnTimer = 1.6;
        this.stumbleTimer = 0.55;
        window.GobbleAudio.playHit();
        return true;
      },
      update(dt, input, speedFactor) {
        if (this.invulnTimer > 0) this.invulnTimer -= dt;
        if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
        this.ducking = !!input.down && this.onGround && !this.hidden;
        if (this.squashTimer > 0) this.squashTimer -= dt;
        if (this.stretchTimer > 0) this.stretchTimer -= dt;
        if (!this.onGround) {
          const fastFall = input.down ? 2600 : 1750;
          this.vy += fastFall * dt;
          this.y += this.vy * dt;
          if (this.y >= this.groundY) {
            this.y = this.groundY; this.vy = 0; this.onGround = true;
            this.squashTimer = 0.12; this.stretchTimer = 0;
          }
        }
        this.runPhase += dt * (this.hidden ? 0 : 11 * speedFactor);
      },
      draw(ctx) {
        // Ground shadow on the FLOOR, never on the sprite: a radial ellipse
        // that WIDENS and fades as jump height rises.
        const heightAbove = Math.max(0, this.groundY - this.y);
        const hFrac = Math.min(1, heightAbove / 260);
        const shW = 54 + hFrac * 36, shA = 0.34 * (1 - hFrac * 0.55);
        const shGrad = ctx.createRadialGradient(this.x, this.groundY + 7, 2, this.x, this.groundY + 7, shW);
        shGrad.addColorStop(0, 'rgba(57,43,57,' + shA + ')');
        shGrad.addColorStop(1, 'rgba(57,43,57,0)');
        ctx.save();
        ctx.fillStyle = shGrad;
        ctx.beginPath();
        ctx.ellipse(this.x, this.groundY + 7, shW, 6 + hFrac * 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 12) % 2 === 0 && !this.hidden) {
          ctx.globalAlpha = 0.35;
        }
        const bob = this.onGround && !this.hidden ? Math.sin(this.runPhase) * 3 : 0;
        const baseY = this.y + bob;
        const duck = this.ducking && this.onGround;
        ctx.save();
        ctx.translate(this.x, baseY);
        // V4: render scale only — the turkey reads as a CHARACTER, big on
        // screen. Physics, bounds() and hitboxes are untouched.
        ctx.scale(1.55, 1.55);
        ctx.rotate(0.05); // forward lean — a runner, not a statue
        // Squash & stretch around the feet: takeoff sy 1.06, landing 0.88,
        // horizontal reciprocal, easing back over ~110 ms (the timers).
        if (this.stretchTimer > 0) ctx.scale(0.94, 1.06);
        else if (this.squashTimer > 0) ctx.scale(1.1, 0.88);
        if (this.hidden) ctx.globalAlpha = 0.25;
        // Tail: an asymmetric fan of the shared feather path in three
        // tones, uneven angles and lengths, a dark band near each tip.
        const fan = duck ? 0.3 : 0;
        const tail = [
          [PAL.tailDark, -0.68 + fan, 0.92], [PAL.tailMid, -0.4 + fan, 1.05],
          [PAL.tailLight, -0.1 + fan, 1.12], [PAL.tailMid, 0.22 + fan, 0.98],
          [PAL.tailDark, 0.55 + fan, 0.88],
        ];
        for (const [col, ang, len] of tail) {
          ctx.save(); ctx.translate(-19, -22); ctx.rotate(ang); ctx.scale(1, len);
          ctx.fillStyle = col;
          ctx.fill(FEATHER_PATH);
          ctx.strokeStyle = PAL.tailBand; ctx.lineWidth = 1.4; ctx.stroke(FEATHER_PATH);
          ctx.fillStyle = PAL.tailBand;
          ctx.beginPath(); ctx.ellipse(0, -25 * len + 7, 7.6, 3.8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        // One rim-light stroke on the rearmost feather only.
        ctx.save(); ctx.translate(-19, -22); ctx.rotate(-0.1 + fan);
        ctx.strokeStyle = PAL.rim; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(-6.5, -12); ctx.quadraticCurveTo(-8, -24, -3, -33); ctx.stroke();
        ctx.restore();
        // Legs, two-tone, running scissor (tucked away in a slide).
        if (!duck) {
          const s = Math.sin(this.runPhase) * 10;
          for (const [lx, off] of [[-6, s], [8, -s]]) {
            ctx.strokeStyle = PAL.leg; ctx.lineWidth = 5; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(lx, -6); ctx.lineTo(lx + off * 0.6, -8 + 6); ctx.stroke();
            ctx.strokeStyle = PAL.legLight; ctx.lineWidth = 3.4;
            ctx.beginPath(); ctx.moveTo(lx + off * 0.6, -2); ctx.lineTo(lx + off, 1); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(lx + off, 1); ctx.lineTo(lx + off + 6, 1); ctx.stroke();
          }
        }
        // Body: bean shape, base + ONE broad cel-shadow cut on the
        // underside (cooled toward plum) + a short rim stroke upper-left.
        const bodyGrad = ctx.createLinearGradient(0, -50, 0, 0);
        bodyGrad.addColorStop(0, PAL.bodyLight);
        bodyGrad.addColorStop(0.55, PAL.body);
        bodyGrad.addColorStop(1, PAL.bodyDark);
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.ellipse(0, duck ? -18 : -26, duck ? 32 : 28, duck ? 15 : 21, -0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, duck ? -18 : -26, duck ? 32 : 28, duck ? 15 : 21, -0.08, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = 'rgba(57,43,57,0.28)';
        ctx.beginPath();
        ctx.ellipse(10, duck ? -6 : -12, duck ? 26 : 23, duck ? 10 : 13, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = PAL.rim; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, duck ? -18 : -26, duck ? 32 : 28, duck ? 15 : 21, -0.08, Math.PI * 1.05, Math.PI * 1.38);
        ctx.stroke();
        // Wing with feather separations.
        ctx.fillStyle = PAL.wing;
        ctx.beginPath(); ctx.ellipse(-3, duck ? -18 : -25, 15, 9.5, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PAL.wingLight; ctx.lineWidth = 1.6;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(-8 + i * 5, (duck ? -19 : -26) + i * 1.5, 6 - i, 0.4, 2.4);
          ctx.stroke();
        }
        // Neck + head, cream with a shaded underside. The head rides
        // STEADIER than the torso: it counter-moves half the body's bob.
        ctx.save();
        ctx.translate(0, -bob * 0.55);
        const hx = duck ? 30 : 22, hy = duck ? -26 : -46;
        ctx.strokeStyle = PAL.head; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(14, duck ? -22 : -32); ctx.lineTo(hx, hy + 6); ctx.stroke();
        const headGrad = ctx.createRadialGradient(hx - 3, hy - 4, 2, hx, hy, 13);
        headGrad.addColorStop(0, '#FFF9E8');
        headGrad.addColorStop(1, PAL.headShade);
        ctx.fillStyle = headGrad;
        ctx.beginPath(); ctx.arc(hx, hy, 12.5, 0, Math.PI * 2); ctx.fill();
        // Beak OPEN mid-pant — this bird is fleeing for its life, plus a
        // smile line on the upper beak.
        ctx.fillStyle = PAL.beak;
        ctx.beginPath(); ctx.moveTo(hx + 10, hy - 3); ctx.lineTo(hx + 23, hy + 0.5); ctx.lineTo(hx + 10, hy + 3.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = PAL.beakDark;
        ctx.beginPath(); ctx.moveTo(hx + 10, hy + 3.5); ctx.lineTo(hx + 20, hy + 4.5); ctx.lineTo(hx + 10, hy + 7.5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = PAL.beakDark; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(hx + 11, hy + 0.8); ctx.lineTo(hx + 21, hy + 0.6); ctx.stroke();
        // Wattle: cranberry only, with a small DELAYED bounce (phase-lagged
        // behind the run cycle) and a cream edge for separation.
        const wob = this.onGround && !this.hidden ? Math.sin(this.runPhase - 0.9) * 2.0 : 0;
        ctx.fillStyle = PAL.wattle;
        ctx.beginPath(); ctx.ellipse(hx + 6, hy + 9 + wob, 5, 8.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#FFF2D6'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.ellipse(hx + 6, hy + 9 + wob, 5, 8.5, 0, Math.PI * 0.9, Math.PI * 1.5); ctx.stroke();
        ctx.fillStyle = PAL.wattleDark;
        ctx.beginPath(); ctx.ellipse(hx + 7.5, hy + 11 + wob, 2.4, 4.8, 0, 0, Math.PI * 2); ctx.fill();
        // Big readable eye: dark pupil, strong catchlight, and a worried
        // brow angled down toward the beak — pure fleeing energy.
        ctx.fillStyle = PAL.eye;
        ctx.beginPath(); ctx.arc(hx + 4, hy - 3, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(hx + 5.2, hy - 4.2, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(hx + 2.8, hy - 1.6, 0.8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PAL.plum; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(hx - 1, hy - 9.5); ctx.lineTo(hx + 8, hy - 7.5); ctx.stroke();
        ctx.restore(); // head steady block
        ctx.restore();
        ctx.globalAlpha = 1;
      },
    };
  }

  window.createTurkey = createTurkey;
})();
