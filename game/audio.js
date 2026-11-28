// audio.js — WebAudio sound effects for Gobble Run, all synthesised in code.
// No audio files: every effect is an oscillator / noise burst shaped live.
(function () {
  'use strict';
  let ctx = null;
  let muted = false;

  function ensureAudioContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freqStart, freqEnd, duration, type, volume, delay) {
    const ac = ensureAudioContext();
    if (!ac || muted) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(volume || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noiseBurst(duration, volume, delay) {
    const ac = ensureAudioContext();
    if (!ac || muted) return;
    const t0 = ac.currentTime + (delay || 0);
    const size = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, size, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const gain = ac.createGain();
    gain.gain.value = volume || 0.15;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  const GobbleAudio = {
    unlock: ensureAudioContext,
    hasContext() { return ctx !== null; },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    playWhoosh() { noiseBurst(0.28, 0.16); tone(900, 240, 0.26, 'sine', 0.07); },
    playSpottedSting() { tone(988, 988, 0.08, 'square', 0.12); tone(1318, 1318, 0.16, 'square', 0.12, 0.08); },
    playJump() { tone(320, 720, 0.16, 'square', 0.10); },
    playDuck() { tone(300, 140, 0.12, 'triangle', 0.10); },
    playCorn() { tone(880, 880, 0.07, 'sine', 0.12); tone(1320, 1320, 0.10, 'sine', 0.12, 0.06); },
    playHide() { noiseBurst(0.18, 0.08); tone(220, 180, 0.15, 'triangle', 0.06); },
    playSpotted() { tone(660, 660, 0.09, 'square', 0.13); tone(660, 660, 0.09, 'square', 0.13, 0.12); tone(880, 880, 0.14, 'square', 0.13, 0.24); },
    playHit() { noiseBurst(0.22, 0.20); tone(200, 60, 0.25, 'sawtooth', 0.14); },
    playGobble() { tone(400, 250, 0.08, 'square', 0.10); tone(420, 260, 0.08, 'square', 0.10, 0.09); tone(380, 240, 0.10, 'square', 0.10, 0.18); },
    playCaught() {
      tone(392, 392, 0.22, 'triangle', 0.14);
      tone(370, 370, 0.22, 'triangle', 0.14, 0.24);
      tone(349, 349, 0.22, 'triangle', 0.14, 0.48);
      tone(311, 180, 0.55, 'triangle', 0.15, 0.72);
    },
    playEscaped() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      notes.forEach((n, i) => tone(n, n, 0.16, 'square', 0.11, i * 0.11));
    },
    playStage() { tone(523, 523, 0.10, 'square', 0.10); tone(784, 784, 0.16, 'square', 0.10, 0.10); },
    playClick() { tone(700, 700, 0.05, 'sine', 0.08); },
  };

  window.GobbleAudio = GobbleAudio;
})();
