/* =========================================================================
   audio.js — WebAudio chiptune + sfx. All procedural (no asset files).
   Music: a small step sequencer plays a melody + bass per "mood".
   Moods: title, level, chase (dramatic violins-ish), chicken (ridiculous),
   ending. Plus one-shot sfx. Everything guarded so a missing AudioContext
   never breaks the game.
   ========================================================================= */
'use strict';

const Audio2 = (() => {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let started = false;

  let seqTimer = 0;
  let step = 0;
  let bpm = 120;
  let mood = 'title';
  let activeVoices = [];

  // note name -> frequency
  const A4 = 440;
  function noteFreq(n) {
    // n like "C4","D#5","-" (rest)
    if (!n || n === '-') return 0;
    const names = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
    const m = n.match(/^([A-G]#?)(\d)$/);
    if (!m) return 0;
    const semis = names[m[1]] + (parseInt(m[2], 10) - 4) * 12 - 9; // relative to A4
    return A4 * Math.pow(2, semis / 12);
  }

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.5;
      musicGain.connect(master);
      return true;
    } catch (e) { return false; }
  }

  // Songs: arrays of steps. Each step: [melodyNote, bassNote].
  const SONGS = {
    title: {
      bpm: 108, wave: 'triangle',
      melody: ['E5', '-', 'G5', 'A5', '-', 'G5', 'E5', '-', 'D5', 'E5', '-', '-', 'C5', '-', '-', '-'],
      bass: ['A2', '-', '-', '-', 'F2', '-', '-', '-', 'C3', '-', '-', '-', 'G2', '-', '-', '-'],
    },
    level: {
      bpm: 132, wave: 'square',
      melody: ['C5', 'E5', 'G5', 'E5', 'A4', 'C5', 'E5', 'C5', 'F4', 'A4', 'C5', 'A4', 'G4', 'B4', 'D5', 'B4'],
      bass: ['C3', '-', 'C3', '-', 'A2', '-', 'A2', '-', 'F2', '-', 'F2', '-', 'G2', '-', 'G2', '-'],
    },
    chase: {
      bpm: 156, wave: 'sawtooth',
      melody: ['E4', 'F4', 'G4', 'A4', 'A#4', 'A4', 'G4', 'F4', 'E4', 'F4', 'G4', 'A4', 'A#4', 'C5', 'D5', 'D#5'],
      bass: ['E2', 'E2', 'E2', 'E2', 'D2', 'D2', 'D2', 'D2', 'C2', 'C2', 'C2', 'C2', 'B1', 'B1', 'B1', 'B1'],
    },
    chicken: {
      bpm: 168, wave: 'square',
      melody: ['C5', 'C5', 'G5', 'G5', 'A5', 'A5', 'G5', '-', 'F5', 'F5', 'E5', 'E5', 'D5', 'D5', 'C5', '-'],
      bass: ['C3', 'C3', 'C3', 'C3', 'F3', 'F3', 'G3', 'G3', 'C3', 'C3', 'C3', 'C3', 'G2', 'G2', 'C3', '-'],
    },
    ending: {
      bpm: 92, wave: 'triangle',
      melody: ['A4', '-', 'C5', '-', 'E5', '-', 'D5', '-', 'C5', '-', 'B4', '-', 'A4', '-', '-', '-'],
      bass: ['A2', '-', '-', '-', 'F2', '-', '-', '-', 'G2', '-', '-', '-', 'A2', '-', '-', '-'],
    },
    overlove: {
      bpm: 188, wave: 'sawtooth',
      melody: ['A4', 'C5', 'E5', 'A5', 'G5', 'E5', 'C5', 'E5', 'F4', 'A4', 'C5', 'F5', 'E5', 'C5', 'A4', 'C5'],
      bass: ['A1', 'A1', 'A1', 'A1', 'F1', 'F1', 'F1', 'F1', 'G1', 'G1', 'G1', 'G1', 'E1', 'E1', 'E1', 'E1'],
    },
    dream: {
      bpm: 76, wave: 'sine',
      melody: ['C5', '-', 'E5', '-', 'G5', '-', 'F5', '-', 'E5', '-', 'D5', '-', 'C5', '-', '-', '-'],
      bass: ['C3', '-', '-', '-', 'A2', '-', '-', '-', 'F2', '-', '-', '-', 'G2', '-', '-', '-'],
    },
  };

  function blip(freq, dur, type, vol, dest) {
    if (!ctx || !freq) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dest || musicGain);
    o.start(t); o.stop(t + dur + 0.02);
    return o;
  }

  function tickSequencer(dt) {
    if (!ctx || muted) return;
    const song = SONGS[mood];
    if (!song) return;
    const stepDur = 60 / song.bpm / 2; // 8th notes
    seqTimer -= dt;
    if (seqTimer <= 0) {
      seqTimer += stepDur;
      const i = step % song.melody.length;
      const mel = noteFreq(song.melody[i]);
      const bas = noteFreq(song.bass[i]);
      if (mel) blip(mel, stepDur * 0.9, song.wave, 0.16);
      if (bas) blip(bas, stepDur * 1.2, 'triangle', 0.22);
      // chase mood adds a tense high shimmer
      if (mood === 'chase' && i % 2 === 0) blip(mel * 2, stepDur * 0.4, 'sawtooth', 0.05);
      step++;
    }
  }

  // ---- public sfx ----
  function sfx(name) {
    if (!ctx || muted) return;
    switch (name) {
      case 'jump': {
        const o = blip(420, 0.16, 'square', 0.2, master);
        if (o) o.frequency.exponentialRampToValueAtTime(820, ctx.currentTime + 0.14);
        break;
      }
      case 'land': blip(180, 0.08, 'triangle', 0.15, master); break;
      case 'pickup': {
        blip(660, 0.08, 'square', 0.2, master);
        setTimeout(() => blip(990, 0.12, 'square', 0.2, master), 60);
        setTimeout(() => blip(1320, 0.16, 'square', 0.2, master), 130);
        break;
      }
      case 'heart': blip(300, 0.2, 'sine', 0.18, master); break;
      case 'hit': {
        const o = blip(300, 0.2, 'sawtooth', 0.2, master);
        if (o) o.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.18);
        break;
      }
      case 'singe': {
        // cartoon monkey "ook" — wobble
        const o = blip(500, 0.4, 'sawtooth', 0.22, master);
        if (o) {
          o.frequency.setValueAtTime(500, ctx.currentTime);
          o.frequency.linearRampToValueAtTime(900, ctx.currentTime + 0.12);
          o.frequency.linearRampToValueAtTime(400, ctx.currentTime + 0.3);
        }
        break;
      }
      case 'goal': {
        [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => blip(f, 0.25, 'square', 0.2, master), k * 110));
        break;
      }
      case 'select': blip(740, 0.06, 'square', 0.18, master); break;
      case 'bounce': {
        const o = blip(300, 0.2, 'sine', 0.2, master);
        if (o) o.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + 0.18);
        break;
      }
      case 'djump': {
        const o = blip(620, 0.14, 'triangle', 0.18, master);
        if (o) o.frequency.exponentialRampToValueAtTime(1240, ctx.currentTime + 0.13);
        setTimeout(() => blip(1500, 0.08, 'sine', 0.12, master), 40);
        break;
      }
      case 'dash': {
        const o = blip(900, 0.18, 'sawtooth', 0.16, master);
        if (o) o.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.16);
        break;
      }
      case 'banana': {
        const o = blip(520, 0.12, 'square', 0.18, master);
        if (o) o.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 0.1);
        break;
      }
      case 'splat': {
        const o = blip(220, 0.22, 'square', 0.22, master);
        if (o) o.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 0.2);
        break;
      }
      case 'confuse': {
        [400, 360, 420, 340].forEach((f, k) => setTimeout(() => blip(f, 0.14, 'sine', 0.14, master), k * 90));
        break;
      }
      case 'overlove': {
        [330, 392, 494, 660].forEach((f, k) => setTimeout(() => blip(f, 0.3, 'sawtooth', 0.18, master), k * 80));
        break;
      }
      case 'cringe': {
        const o = blip(220, 0.5, 'sine', 0.2, master);
        if (o) o.frequency.linearRampToValueAtTime(160, ctx.currentTime + 0.45);
        break;
      }
    }
  }

  return {
    init() { /* lazy */ },
    // must be called after a user gesture
    unlock() {
      if (ensure()) {
        if (ctx.state === 'suspended') ctx.resume();
        started = true;
      }
    },
    update(dt) { if (started) tickSequencer(dt); },
    setMood(m) {
      if (m === mood) return;
      mood = m; step = 0; seqTimer = 0;
    },
    sfx,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.9;
      return muted;
    },
    isMuted() { return muted; },
  };
})();
