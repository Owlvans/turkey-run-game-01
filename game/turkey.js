// turkey.js — the player: a turkey escaping Thanksgiving dinner.
// Owns its physics (run, jump, duck/slide, hide), feathers (lives) and drawing.
(function () {
  'use strict';

  const PAL = {
    body: '#B85C28', bodyDark: '#8A3E1A', wing: '#8A3E1A', tail1: '#D96C27',
    tail2: '#B33A2B', tail3: '#F2A541', head: '#FFF3D6', beak: '#F2A541',
    wattle: '#B33A2B', leg: '#7A3B1E', eye: '#2E1A0F',
  };

  function createTurkey(groundY) {
    return {
      x: 250, y: groundY, w: 64, h: 52,
      vy: 0, onGround: true, ducking: false, hidden: false,
      feathers: 3, maxFeathers: 3,
      invulnTimer: 0, runPhase: 0, stumbleTimer: 0,
      groundY,
      reset() {
        this.y = this.groundY; this.vy = 0; this.onGround = true;
        this.ducking = false; this.hidden = false;
        this.feathers = this.maxFeathers;
        this.invulnTimer = 0; this.stumbleTimer = 0; this.runPhase = 0;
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
        if (!this.onGround) {
          const fastFall = input.down ? 2600 : 1750;
          this.vy += fastFall * dt;
          this.y += this.vy * dt;
          if (this.y >= this.groundY) {
            this.y = this.groundY; this.vy = 0; this.onGround = true;
          }
        }
        this.runPhase += dt * (this.hidden ? 0 : 11 * speedFactor);
      },
      draw(ctx) {
        if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 12) % 2 === 0 && !this.hidden) {
          ctx.globalAlpha = 0.35;
        }
        const bob = this.onGround && !this.hidden ? Math.sin(this.runPhase) * 3 : 0;
        const baseY = this.y + bob;
        const duck = this.ducking && this.onGround;
        ctx.save();
        ctx.translate(this.x, baseY);
        if (this.hidden) ctx.globalAlpha = 0.25;
        // Tail feathers: three autumn fans anchored at the body's rear,
        // each drawn outward from the anchor so the fan always points up-back.
        const fan = duck ? 0.35 : 0;
        [[PAL.tail2, -0.55 + fan], [PAL.tail3, fan], [PAL.tail1, 0.55 + fan]].forEach(([col, ang]) => {
          ctx.save(); ctx.translate(-20, -22); ctx.rotate(ang); ctx.fillStyle = col;
          ctx.beginPath(); ctx.ellipse(0, -15, 9, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        });
        // Legs (running scissor) — hidden when ducking into a slide.
        ctx.strokeStyle = PAL.leg; ctx.lineWidth = 4; ctx.lineCap = 'round';
        if (!duck) {
          const s = Math.sin(this.runPhase) * 10;
          ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-6 + s, 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(8, -4); ctx.lineTo(8 - s, 2); ctx.stroke();
        }
        // Body.
        ctx.fillStyle = PAL.body;
        ctx.beginPath(); ctx.ellipse(0, duck ? -18 : -26, duck ? 32 : 28, duck ? 15 : 21, 0, 0, Math.PI * 2); ctx.fill();
        // Wing.
        ctx.fillStyle = PAL.wing;
        ctx.beginPath(); ctx.ellipse(-2, duck ? -18 : -24, 15, 9, -0.3, 0, Math.PI * 2); ctx.fill();
        // Neck + head.
        const hx = duck ? 30 : 22, hy = duck ? -26 : -46;
        ctx.strokeStyle = PAL.head; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(14, duck ? -22 : -32); ctx.lineTo(hx, hy + 6); ctx.stroke();
        ctx.fillStyle = PAL.head;
        ctx.beginPath(); ctx.arc(hx, hy, 11, 0, Math.PI * 2); ctx.fill();
        // Beak + wattle + eye.
        ctx.fillStyle = PAL.beak;
        ctx.beginPath(); ctx.moveTo(hx + 9, hy - 2); ctx.lineTo(hx + 21, hy + 1); ctx.lineTo(hx + 9, hy + 5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = PAL.wattle;
        ctx.beginPath(); ctx.ellipse(hx + 6, hy + 8, 4, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PAL.eye;
        ctx.beginPath(); ctx.arc(hx + 4, hy - 3, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.globalAlpha = 1;
      },
    };
  }

  window.createTurkey = createTurkey;
})();
