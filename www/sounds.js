// SPDX-License-Identifier: AGPL-3.0-or-later
// Native American Life: every sound effect and tune is made here, by a small
// synthesizer, at 48,000 samples a second in stereo. The Linux app saves them
// as 24-bit WAV files; the phone and Windows app plays them with Web Audio.
// Copyright (C) 2026 Carol and Josh (jhdrummer3). All tunes are original.
"use strict";
// The whole kit is one function, so the apps can also run it in the background
// (a Web Worker on phones and Windows, a helper process on Linux).
function SonaSoundKit() {
var SOUND_RATE = 48000;

function sbuf(sec) { const n = Math.max(1, Math.ceil(sec * SOUND_RATE)); return { l: new Float32Array(n), r: new Float32Array(n) }; }
function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
var WAVES = {
  square: x => x < 0.5 ? 0.55 : -0.55,
  pulse: x => x < 0.25 ? 0.55 : -0.55,
  tri: x => 4 * Math.abs(x - 0.5) - 1,
  saw: x => 2 * x - 1,
  organ: x => 0.6 * Math.sin(6.2832 * x) + 0.3 * Math.sin(12.566 * x) + 0.15 * Math.sin(25.13 * x),
  sine: x => Math.sin(6.2832 * x)
};
// One note. env: "pluck" fades away, "pad" swells, else short attack and release.
function tone(b, t0, dur, f0, f1, kind, vol, pan, env, vib) {
  const R = SOUND_RATE, s0 = Math.floor(t0 * R), n = Math.min(Math.floor(dur * R), b.l.length - s0);
  if (n <= 0) return;
  const w = WAVES[kind] || WAVES.sine, L = b.l, Rr = b.r;
  const gl = vol * Math.min(1, 1 - (pan || 0)), gr = vol * Math.min(1, 1 + (pan || 0));
  const full = Math.floor(dur * R);
  const att = env === "pad" ? Math.min(0.25, dur / 3) * R : 0.004 * R, rel = Math.min(0.06, dur / 4) * R;
  const decay = env === "pluck" ? Math.exp(-5 / full) : 1, df = (f1 - f0) / full / R;
  let ph = 0, e2 = 1, f = f0 / R, vm = 1;
  for (let i = 0; i < n; i++) {
    if (vib && (i & 31) === 0) vm = 1 + vib * Math.sin(2 * Math.PI * 5.5 * i / R);
    ph += f * vm; if (ph >= 1) ph -= 1;
    f += df;
    let e = e2; e2 *= decay;
    if (i < att) e *= i / att;
    if (i > full - rel) e *= (full - i) / rel;
    const v = w(ph) * e, k = s0 + i;
    L[k] += v * gl; Rr[k] += v * gr;
  }
}
function noise(b, t0, dur, vol, pan, bright, decay) {
  const R = SOUND_RATE, s0 = Math.floor(t0 * R), n = Math.floor(dur * R);
  let last = 0, seed = 12345 + s0;
  const gl = vol * Math.min(1, 1 - (pan || 0)), gr = vol * Math.min(1, 1 + (pan || 0));
  for (let i = 0; i < n; i++) {
    const k = s0 + i; if (k >= b.l.length) break;
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const w = seed / 0x3fffffff - 1;
    const v = bright ? w - last * 0.9 : last * 0.9 + w * 0.1 * 3;
    last = w;
    const e = Math.exp(-(decay || 8) * i / R) * (i < 48 ? i / 48 : 1) * (i > n - 200 ? (n - i) / 200 : 1);
    b.l[k] += v * e * gl; b.r[k] += v * e * gr;
  }
}
function kick(b, t, v) { tone(b, t, 0.18, 120, 40, "sine", v || 0.7, 0, "pluck"); }
function snare(b, t, v, p) { noise(b, t, 0.14, v || 0.25, p || 0, true, 22); tone(b, t, 0.08, 220, 180, "tri", (v || 0.25) * 0.6, 0, "pluck"); }
function hat(b, t, v, p) { noise(b, t, 0.04, v || 0.12, p === undefined ? 0.3 : p, true, 80); }
function arp(b, t0, notes, step, kind, vol, pan, len) { notes.forEach((m, i) => tone(b, t0 + i * step, len || step * 1.6, mtof(m), mtof(m), kind, vol, pan, "pluck")); }

// ---- Drum skin, wooden flute and fiddle -------------------------------------------
var FLUTE = [57, 60, 62, 64, 67, 69];   // A minor pentatonic, the scale of many modern flutes
function skin(b, t, f, dur, vol) { tone(b, t, dur, f * 1.25, f * 0.94, "sine", vol * 0.75, 0, "pluck"); tone(b, t, dur * 0.5, f * 2.1, f * 1.7, "sine", vol * 0.22, 0.1, "pluck"); noise(b, t, 0.05, vol * 0.18, 0, false, 45); }
// A breath of air, a small slide up to the note, and a slow waver that grows. A faint echo gives space.
function fluteNote(b, t0, dur, midi, vol, pan) {
  const R = SOUND_RATE, f = mtof(midi + 12), n = Math.floor(dur * R), s0 = Math.floor(t0 * R); let ph = 0, lp = 0;
  let seed = Math.floor(midi * 977 + t0 * 131) | 1; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
  for (const [delay, g, p] of [[0, 1, pan], [0.23, 0.22, -0.5], [0.41, 0.12, 0.5]]) {
    const o = s0 + Math.floor(delay * R); ph = 0;
    for (let i = 0; i < n && o + i < b.l.length; i++) {
      const t = i / R, left = (n - i) / R, e = Math.min(1, t / 0.07) * Math.min(1, left / 0.16), wave = Math.max(0, Math.min(1, (t - 0.35) / 0.5));
      ph += f * (1 - 0.03 * Math.exp(-t * 28)) * (1 + 0.006 * wave * Math.sin(2 * Math.PI * 4.8 * t)) / R;
      lp += 0.25 * (rnd() - lp);
      const v = (0.62 * Math.sin(2 * Math.PI * ph) + 0.16 * Math.sin(4 * Math.PI * ph) + 0.07 * Math.sin(6 * Math.PI * ph) + lp * (0.05 + 0.22 * Math.exp(-t * 22))) * e * vol * g * (1 + 0.12 * wave * Math.sin(2 * Math.PI * 4.8 * t));
      b.l[o + i] += v * Math.min(1, 1 - p); b.r[o + i] += v * Math.min(1, 1 + p);
    }
  }
}
function fiddleNote(b, t, dur, midi) { const f = mtof(midi); tone(b, t, dur, f, f, "saw", 0.13, -0.1, "pad", 0.008); tone(b, t, dur, f * 2.003, f * 2.003, "saw", 0.05, 0.1, "pad", 0.01); noise(b, t, dur, 0.012, 0, true, 2); }

// ---- Sound effects ---------------------------------------------------------------
var SOUNDS = {
  click: b => tone(b, 0, 0.04, 1400, 1200, "sine", 0.25, 0, "pluck"),
  bump: b => tone(b, 0, 0.12, 160, 110, "square", 0.25, 0, "pluck"),
  right: b => { arp(b, 0, [72, 76, 79, 84], 0.07, "tri", 0.35, 0.2); tone(b, 0.28, 0.35, mtof(88), mtof(88), "sine", 0.18, -0.2, "pluck"); },
  wrong: b => { tone(b, 0, 0.3, 330, 180, "tri", 0.35, 0, "pluck", 0.03); tone(b, 0.05, 0.3, 335, 185, "tri", 0.2, 0.3, "pluck", 0.03); },
  streak: b => { for (let i = 0; i < 8; i++) tone(b, i * 0.05, 0.15, mtof(72 + i * 2), mtof(72 + i * 2), "sine", 0.25, -0.7 + i * 0.2, "pluck"); },
  fanfare: b => { const m = [[67, 0, 0.15], [67, 0.15, 0.1], [72, 0.25, 0.25], [76, 0.5, 0.2], [79, 0.7, 0.5], [76, 1.2, 0.15], [79, 1.35, 0.7]];
    for (const x of m) { tone(b, x[1], x[2], mtof(x[0]), mtof(x[0]), "saw", 0.16, -0.3, "", 0.006); tone(b, x[1], x[2], mtof(x[0] - 12), mtof(x[0] - 12), "square", 0.1, 0.3); }
    kick(b, 0); kick(b, 0.5); snare(b, 0.7); kick(b, 1.35); noise(b, 1.35, 0.9, 0.12, 0, true, 3); },
  star: b => { for (let i = 0; i < 5; i++) tone(b, i * 0.04, 0.3, mtof(96 - i * 3), mtof(96 - i * 3), "sine", 0.15, i % 2 ? 0.5 : -0.5, "pluck"); },
  sticker: b => { tone(b, 0, 0.08, 300, 900, "sine", 0.4, 0, "pluck"); arp(b, 0.08, [84, 88, 91], 0.05, "tri", 0.2, 0.3); },
  match: b => { arp(b, 0, [79, 84, 88, 91, 96], 0.045, "sine", 0.25, 0); noise(b, 0, 0.4, 0.05, 0, true, 6); },
  miss: b => tone(b, 0, 0.35, 220, 160, "tri", 0.3, 0, "pluck", 0.05),
  flip: b => { noise(b, 0, 0.07, 0.15, 0, true, 40); tone(b, 0.02, 0.06, 600, 900, "sine", 0.12, 0, "pluck"); },
  page: b => { noise(b, 0, 0.25, 0.12, -0.6, false, 10); noise(b, 0.1, 0.2, 0.08, 0.6, true, 18); },
  hello: b => { tone(b, 0, 0.6, mtof(76), mtof(76), "sine", 0.3, -0.3, "pluck"); tone(b, 0.3, 0.9, mtof(72), mtof(72), "sine", 0.3, 0.3, "pluck"); },
  levelup: b => { for (let i = 0; i < 12; i++) tone(b, i * 0.06, 0.12, mtof(60 + i * 2), mtof(60 + i * 2), "square", 0.12, -0.8 + i * 0.15, "pluck"); tone(b, 0.72, 0.6, mtof(84), mtof(84), "saw", 0.12, 0, "", 0.01); },
  applause: b => { for (let i = 0; i < 70; i++) { const t = (i * 0.0277) % 1.6 + (i % 7) * 0.005; noise(b, t, 0.05, 0.12, ((i * 37) % 20) / 10 - 1, true, 60); } },
  drum: b => { kick(b, 0, 0.8); noise(b, 0, 0.1, 0.1, 0, false, 30); },
  // Teacher calls.
  woof: b => { tone(b, 0, 0.12, 500, 300, "saw", 0.3, -0.2, "pluck", 0.02); tone(b, 0.18, 0.14, 520, 280, "saw", 0.3, -0.2, "pluck", 0.02); },
  squeak: b => { tone(b, 0, 0.12, 1800, 2400, "sine", 0.2, 0.2); tone(b, 0.14, 0.1, 2400, 1900, "sine", 0.2, 0.2); },
  tweet: b => { for (let i = 0; i < 3; i++) tone(b, i * 0.13, 0.1, 3000, 4200, "sine", 0.2, 0.4, "pluck", 0.02); },
  boing: b => tone(b, 0, 0.45, 180, 520, "sine", 0.35, 0, "pluck", 0.08),
  cork: b => { noise(b, 0, 0.05, 0.35, 0, true, 50); tone(b, 0.01, 0.15, 900, 500, "sine", 0.25, 0, "pluck"); },
  whirl: b => { for (let i = 0; i < 6; i++) noise(b, i * 0.12, 0.2, 0.18, Math.sin(i * 1.6), false, 6); tone(b, 0, 0.8, 200, 900, "tri", 0.1, 0, "pad", 0.05); },
  honk: b => { tone(b, 0, 0.25, 330, 300, "saw", 0.22, 0, "", 0.02); tone(b, 0.3, 0.3, 330, 290, "saw", 0.22, 0, "", 0.02); },
  sparkle: b => { for (let i = 0; i < 7; i++) tone(b, i * 0.06, 0.4, mtof(88 + (i * 5) % 12), mtof(88 + (i * 5) % 12), "sine", 0.12, i % 2 ? 0.6 : -0.6, "pluck"); },
  tick: b => { for (let i = 0; i < 4; i++) { tone(b, i * 0.25, 0.03, 2000, 1800, "square", 0.15, i % 2 ? 0.4 : -0.4, "pluck"); } },
  rustle: b => { noise(b, 0, 0.5, 0.15, -0.4, false, 4); noise(b, 0.15, 0.4, 0.1, 0.4, true, 8); },
  clink: b => { for (let i = 0; i < 2; i++) { tone(b, i * 0.18, 0.5, 2300 + i * 400, 2280 + i * 400, "sine", 0.18, i ? 0.3 : -0.3, "pluck"); tone(b, i * 0.18, 0.4, 3650 + i * 500, 3600 + i * 500, "sine", 0.08, 0, "pluck"); } },
  hoot: b => { tone(b, 0, 0.3, 420, 380, "sine", 0.3, -0.2, "", 0.01); tone(b, 0.38, 0.5, 400, 340, "sine", 0.3, -0.2, "", 0.012); noise(b, 0, 0.8, 0.02, 0, false, 3); },
  splash: b => { noise(b, 0, 0.7, 0.35, 0, false, 5); noise(b, 0.05, 0.5, 0.15, -0.5, true, 9); noise(b, 0.1, 0.5, 0.15, 0.5, true, 9); tone(b, 0, 0.25, 500, 150, "sine", 0.2, 0, "pluck"); },
  pop: b => { noise(b, 0, 0.06, 0.5, 0, true, 60); tone(b, 0, 0.08, 900, 300, "sine", 0.3, 0, "pluck"); },
  drum_snare: b => snare(b, 0, 0.5, 0),
  drum_hat: b => { noise(b, 0, 0.08, 0.3, 0.3, true, 60); },
  drum_clap: b => { for (let i = 0; i < 3; i++) noise(b, i * 0.012, 0.12, 0.3, 0, true, 30); },
  drum_cymbal: b => { noise(b, 0, 1.2, 0.25, 0, true, 2.5); tone(b, 0, 1, 5200, 5100, "square", 0.02, 0.3, "pluck"); },
  drum_cowbell: b => { tone(b, 0, 0.35, 540, 540, "square", 0.15, 0, "pluck"); tone(b, 0, 0.35, 800, 800, "square", 0.12, 0, "pluck"); },
  // ---- Game sounds
  wand: b => { for (let i = 0; i < 10; i++) tone(b, i * 0.05, 0.4, mtof(84 + (i * 7) % 15), mtof(86 + (i * 7) % 15), "sine", 0.13, -0.8 + i * 0.17, "pluck"); noise(b, 0, 0.6, 0.04, 0, true, 5); },
  tap: b => { tone(b, 0, 0.12, mtof(88), mtof(88), "sine", 0.3, 0, "pluck"); tone(b, 0, 0.08, mtof(100), mtof(100), "sine", 0.08, 0, "pluck"); },
  step: b => { noise(b, 0, 0.08, 0.2, 0, false, 30); tone(b, 0, 0.06, 300, 220, "tri", 0.15, 0, "pluck"); },
  beep: b => tone(b, 0, 0.14, mtof(76), mtof(76), "sine", 0.35, 0, "pluck"),
  beep1: b => tone(b, 0, 0.14, mtof(79), mtof(79), "sine", 0.35, 0, "pluck"),
  beep2: b => tone(b, 0, 0.14, mtof(83), mtof(83), "sine", 0.35, 0, "pluck"),
  beep3: b => tone(b, 0, 0.14, mtof(88), mtof(88), "sine", 0.35, 0, "pluck"),
  thud: b => { tone(b, 0, 0.22, 110, 70, "sine", 0.6, 0, "pluck"); noise(b, 0, 0.08, 0.15, 0, false, 30); },
  catch: b => { noise(b, 0, 0.1, 0.18, 0, false, 25); arp(b, 0.03, [84, 88, 91], 0.05, "tri", 0.22, 0); },
  crack: b => { noise(b, 0, 0.04, 0.5, 0, true, 80); noise(b, 0.05, 0.12, 0.15, 0.2, false, 25); tone(b, 0.06, 0.15, 300, 120, "sine", 0.15, 0, "pluck"); },
  clunk: b => { tone(b, 0, 0.3, 160, 90, "square", 0.25, 0, "pluck"); noise(b, 0, 0.1, 0.25, 0, false, 30); },
  pebble: b => { noise(b, 0, 0.05, 0.2, 0, true, 60); tone(b, 0, 0.1, 400, 250, "tri", 0.12, 0, "pluck"); },
  gem: b => { for (let i = 0; i < 4; i++) tone(b, i * 0.07, 0.5, mtof(91 + i * 4), mtof(91 + i * 4), "sine", 0.2, i % 2 ? 0.4 : -0.4, "pluck"); },
  trophy: b => { arp(b, 0, [72, 76, 79, 84, 88, 91], 0.08, "saw", 0.12, 0); tone(b, 0.48, 0.8, mtof(96), mtof(96), "sine", 0.2, 0, "pluck"); noise(b, 0.48, 0.8, 0.06, 0, true, 4); },
  // ---- Native American Life sounds. A drum skin: a deep note that falls a little, with a soft stick.
  drum0: b => { skin(b, 0, 72, 0.9, 0.9); },
  drum1: b => { skin(b, 0, 118, 0.45, 0.7); noise(b, 0, 0.05, 0.12, 0, true, 50); },
  drum2: b => { tone(b, 0, 0.5, 190, 290, "sine", 0.5, 0, "pluck"); tone(b, 0, 0.3, 380, 520, "sine", 0.12, 0, "pluck"); noise(b, 0, 0.03, 0.15, 0, false, 60); },
  rattle: b => { for (let i = 0; i < 9; i++) noise(b, i * 0.022 + (i % 3) * 0.004, 0.09, 0.2 - i * 0.012, Math.sin(i * 2) * 0.3, true, 45); },
  jingle: b => { for (let i = 0; i < 14; i++) { const f = 3100 + ((i * 617) % 2700); tone(b, i * 0.017, 0.3, f, f, "sine", 0.07, Math.sin(i * 3) * 0.4, "pluck"); } noise(b, 0, 0.25, 0.05, 0, true, 20); },
  fiddle: b => { fiddleNote(b, 0, 0.7, 57); fiddleNote(b, 0.7, 0.5, 60); fiddleNote(b, 1.2, 1.1, 57); },
  boxdrum: b => { for (let i = 0; i < 3; i++) { tone(b, i * 0.7, 0.65, 66, 52, "sine", 0.85, 0, "pluck"); tone(b, i * 0.7, 0.2, 170, 120, "tri", 0.3, 0.1, "pluck"); noise(b, i * 0.7, 0.05, 0.25, 0, false, 40); } },
  arcticdrum: b => { for (let i = 0; i < 5; i++) { const t = i * 0.38, p = i % 2 ? 0.35 : -0.35; tone(b, t, 0.32, 205, 180, "sine", 0.42, p, "pluck"); tone(b, t, 0.1, 1250, 1050, "tri", 0.2, p, "pluck"); noise(b, t, 0.2, 0.07, p, true, 18); } },
  footdrum: b => { for (let i = 0; i < 6; i++) { const t = i * 0.32; tone(b, t, 0.28, 92, 58, "sine", i % 2 ? 0.5 : 0.8, i % 2 ? 0.25 : -0.25, "pluck"); noise(b, t, 0.09, 0.3, 0, false, 28); } },
  turtle: b => { for (let k = 0; k < 6; k++) { const t = k * 0.3; for (let i = 0; i < 6; i++) { noise(b, t + i * 0.013, 0.05, 0.16, (k % 2 ? 0.4 : -0.4), true, 70); tone(b, t + i * 0.013, 0.04, 780 + ((i * 173) % 300), 640, "tri", 0.09, k % 2 ? 0.4 : -0.4, "pluck"); } noise(b, t, 0.1, 0.14, 0, false, 30); } },
  hornrattle: b => { for (let k = 0; k < 8; k++) { const t = k * 0.22; tone(b, t, 0.06, 1500, 1200, "tri", 0.22, 0, "pluck"); for (let i = 0; i < 3; i++) noise(b, t + i * 0.012, 0.04, 0.2, 0.1, true, 90); } },
  hooves: b => { for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const f = 1300 + ((i * 431 + k * 97) % 1500); tone(b, k * 0.45 + i * 0.021, 0.05, f, f * 0.9, "tri", 0.5, Math.sin(i * 2.3 + k) * 0.5, "pluck"); noise(b, k * 0.45 + i * 0.021, 0.02, 0.12, 0, true, 90); } },
  clapper: b => { for (let i = 0; i < 6; i++) { const t = i * 0.3; tone(b, t, 0.09, 620, 520, "square", 0.2, 0, "pluck"); tone(b, t, 0.12, 1180, 1050, "tri", 0.22, 0, "pluck"); noise(b, t, 0.05, 0.4, 0, true, 60); noise(b, t + 0.045, 0.03, 0.14, 0.2, true, 80); } },
  rasp: b => { for (let k = 0; k < 4; k++) { const n = k % 2 ? 13 : 20, step = k % 2 ? 0.018 : 0.015; for (let i = 0; i < n; i++) { noise(b, k * 0.48 + i * step, 0.02, k % 2 ? 0.2 : 0.38, 0, true, 120); tone(b, k * 0.48 + i * step, 0.02, 420 + i * 12, 380, "saw", 0.16, 0, "pluck"); } } },
  spoons: b => { for (const t of [0, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 1.0, 1.1, 1.2, 1.4]) { tone(b, t, 0.05, 2650, 2550, "sine", 0.24, -0.1, "pluck"); tone(b, t, 0.04, 4300, 4200, "sine", 0.14, 0.2, "pluck"); noise(b, t, 0.02, 0.35, 0, true, 120); } },
  flutetune: b => { [[69, 0, 0.9], [67, 0.9, 0.45], [64, 1.35, 1.1], [62, 2.5, 0.45], [60, 2.95, 0.45], [57, 3.4, 1.4]].forEach(x => fluteNote(b, x[1], x[2], x[0], 0.5, 0)); },
  shell: b => { for (const [t, d] of [[0, 0.7], [0.85, 1.5]]) { tone(b, t, d, 268, 294, "saw", 0.16, -0.1, "pad", 0.004); tone(b, t, d, 268, 294, "sine", 0.34, 0.1, "pad", 0.004); tone(b, t, d, 536, 588, "tri", 0.12, 0, "pad", 0.004); noise(b, t, d, 0.05, 0, false, 1.5); } },
  mouthbow: b => { [1, 3, 4, 5, 4, 3, 4, 6].forEach((h, i) => { const t = i * 0.32; tone(b, t, 0.5, 98, 97, "saw", 0.2, 0, "pluck"); tone(b, t, 0.4, 98 * h, 97 * h, "sine", 0.3, 0.1, "pluck"); }); },
  paddle: b => { noise(b, 0, 0.25, 0.22, 0, false, 9); tone(b, 0.02, 0.18, 420, 200, "sine", 0.14, 0, "pluck"); },
  plop: b => { tone(b, 0, 0.14, 300, 760, "sine", 0.3, 0, "pluck"); noise(b, 0, 0.12, 0.08, 0, false, 20); },
  loon: b => { tone(b, 0, 0.45, 620, 640, "sine", 0.25, -0.2, "pad", 0.005); tone(b, 0.42, 0.6, 940, 900, "sine", 0.28, -0.2, "pad", 0.012); tone(b, 1.0, 0.7, 640, 590, "sine", 0.22, -0.2, "pad", 0.006); },
  slide: b => { noise(b, 0, 2.2, 0.2, -0.3, false, 1.5); noise(b, 0.1, 2.0, 0.12, 0.5, true, 2); tone(b, 0, 1.8, 900, 240, "sine", 0.06, 0, "pluck"); },
  goalie: b => { for (let i = 0; i < 3; i++) { tone(b, i * 0.12, 0.09, 1050, 820, "tri", 0.4, 0, "pluck"); noise(b, i * 0.12, 0.03, 0.25, 0, true, 70); } },
  stamp: b => { for (let i = 0; i < 2; i++) { tone(b, 0.05 + i * 0.2, 0.16, 140, 80, "sine", 0.6, 0, "pluck"); noise(b, 0.05 + i * 0.2, 0.08, 0.2, 0, false, 30); } },
  whistle: b => { tone(b, 0, 0.35, 2350, 2350, "sine", 0.22, 0, "", 0.03); tone(b, 0, 0.35, 2480, 2480, "sine", 0.14, 0, "", 0.03); },
  goal: b => { noise(b, 0, 0.18, 0.2, 0, false, 14); arp(b, 0.12, [69, 72, 76, 81], 0.08, "tri", 0.3, 0); },
  block: b => { tone(b, 0, 0.12, 700, 420, "square", 0.22, 0, "pluck"); tone(b, 0.1, 0.3, 200, 130, "tri", 0.3, 0, "pluck"); }
};
// One tone per card in the Matching Game.
for (let i = 0; i < 6; i++) SOUNDS["flute" + i] = (j => b => fluteNote(b, 0, 1.5, FLUTE[j], 0.5, 0))(i);
for (let i = 0; i <= 10; i++) SOUNDS["pow" + i] = (j => b => { tone(b, 0, 0.09, mtof(57 + j * 2.4), mtof(57 + j * 2.4), "tri", 0.4, 0, "pluck"); if (j === 10) tone(b, 0, 0.16, mtof(93), mtof(93), "sine", 0.3, 0, "pluck"); })(i);
for (let i = 0; i < 8; i++) SOUNDS["card" + i] = (j => b => { noise(b, 0, 0.05, 0.1, 0, true, 40); tone(b, 0.03, 0.25, mtof(72 + [0, 2, 4, 7, 9, 12, 14, 16][j]), mtof(72 + [0, 2, 4, 7, 9, 12, 14, 16][j]), "sine", 0.3, 0, "pluck"); })(i);
var SOUND_LEN = { boxdrum: 2.2, arcticdrum: 2.0, footdrum: 2.0, turtle: 1.9, hornrattle: 1.8, hooves: 1.7, clapper: 1.8, rasp: 1.9, spoons: 1.6, flutetune: 5.4, shell: 2.5, mouthbow: 2.9, drum0: 1.1, drum1: 0.7, drum2: 0.6, jingle: 0.7, fiddle: 2.5, loon: 1.8, slide: 2.4, goal: 0.8, flute0: 1.9, flute1: 1.9, flute2: 1.9, flute3: 1.9, flute4: 1.9, flute5: 1.9, pow10: 0.25, wand: 1.0, trophy: 1.4, gem: 0.8, bell0: 0.8, bell1: 0.7, bell2: 0.5, thud: 0.3, clunk: 0.4, drum_cymbal: 1.3, splash: 0.8, pop: 0.3, hoot: 0.95, fanfare: 2.3, applause: 1.8, whirl: 0.9, levelup: 1.4, hello: 1.3, tick: 1.0, rustle: 0.6, streak: 0.6, star: 0.5, wrong: 0.4, right: 0.7, boing: 0.5, honk: 0.65, knock: 0.5, sparkle: 0.9, page: 0.35, match: 0.5 };
var SOUND_NAMES = Object.keys(SOUNDS);
function makeSound(name) {
  const b = sbuf(SOUND_LEN[name] || 0.6);
  if (SOUNDS[name]) SOUNDS[name](b);
  return finish(b);
}
function finish(b) { for (const ch of [b.l, b.r]) for (let i = 0; i < ch.length; i++) ch[i] = Math.tanh(ch[i] * 1.1) * 0.92; return b; }

// ---- Tunes: new ones, made for this app. Not traditional songs of any nation. -------
// Each is a flute melody in phrases, with quiet between them, over a soft beat.
var MUSIC = {
  river: { beat: 0.72, seed: 11, low: 0, bars: 12, drum: "", pad: true }, cedar: { beat: 0.62, seed: 23, low: 0, bars: 12, drum: "r.r.r.r.", pad: true }, mesa: { beat: 0.85, seed: 37, low: -5, bars: 10, drum: "", pad: true },
  prairie: { beat: 0.56, seed: 41, low: 0, bars: 14, drum: "d...d...", pad: false }, harvest: { beat: 0.44, seed: 59, low: 3, bars: 16, drum: "d.r.d.r.", pad: false }, stars: { beat: 0.8, seed: 61, low: 5, bars: 10, drum: "", pad: true },
  canoe: { beat: 0.5, seed: 73, low: 0, bars: 14, drum: "d.d.d.d.", pad: true }, snow: { beat: 0.9, seed: 89, low: 2, bars: 10, drum: "", pad: true }, celebrate: { beat: 0.38, seed: 97, low: 5, bars: 12, drum: "drrrdrrr", pad: true }
};
// ---- Songs from long ago: real tunes, written down from Native singers before 1900.
// [note, start, length, grace note], in seconds, played here on the app's flute.
// SONGS begin (made by tools/build_songs.py)
var SONGS = {"lovecall":[[69,0.0,0.6],[69,0.6,0.6],[69,1.2,0.6],[69,1.8,0.6],[73,2.4,0.2],[71,2.6,0.2],[69,2.8,0.2],[69,3.0,0.6],[69,3.6,0.6],[76,4.2,0.6],[78,4.8,0.2],[76,5.0,0.2],[71,5.2,0.2],[76,5.4,0.6],[81,6.0,0.6],[81,6.6,0.2],[78,6.8,0.2],[76,7.0,0.2],[78,7.2,0.2],[76,7.4,0.2],[73,7.6,0.2],[76,7.8,0.6],[76,8.4,0.2],[75,8.6,0.2],[71,8.8,0.2],[76,9.0,0.2],[71,9.2,0.2],[69,9.4,0.2],[69,9.6,0.6],[71,10.2,0.6],[75,10.8,0.6],[73,11.4,0.2],[71,11.6,0.2],[69,11.8,0.2],[69,12.0,0.6],[69,12.6,0.6],[69,13.2,0.6],[69,13.8,0.6]],"trysting":[[77,0.163,0.163],[72,0.326,0.163],[72,0.489,0.163],[77,0.652,0.978],[79,1.63,0.163],[74,1.793,0.163],[77,1.957,0.163],[74,2.12,0.163],[72,2.283,0.326],[77,2.609,0.326],[77,2.935,0.163],[74,3.098,0.163],[72,3.261,0.489],[74,3.75,0.163],[72,3.913,0.489],[74,4.402,0.163],[72,4.565,0.978],[74,5.543,0.163],[72,5.707,0.163],[72,5.87,0.163],[69,6.033,0.163],[67,6.196,0.326],[69,6.522,0.326],[69,6.848,0.163],[67,7.011,0.163],[65,7.174,0.489],[67,7.663,0.163],[65,7.826,0.489],[65,8.315,0.163],[65,8.478,0.978],[67,9.457,0.163],[65,9.62,0.163],[65,9.783,0.163],[62,9.946,0.163],[60,10.109,0.326],[65,10.435,0.326],[65,10.761,0.163],[62,10.924,0.163],[60,11.087,0.489],[62,11.576,0.163],[60,11.739,0.489],[60,12.228,0.163],[60,12.391,0.978],[60,13.37,0.326],[77,13.859,0.163],[69,14.022,0.163],[69,14.185,0.163],[77,14.348,0.978],[79,15.326,0.163],[77,15.489,0.163],[77,15.652,0.163],[74,15.815,0.163],[72,15.978,0.326],[77,16.304,0.326],[77,16.63,0.163],[74,16.793,0.163],[72,16.957,0.489],[72,17.446,0.163],[72,17.609,0.489],[72,18.098,0.163],[72,18.261,0.978],[74,19.239,0.163],[72,19.402,0.163],[72,19.565,0.163],[69,19.728,0.163],[67,19.891,0.326],[69,20.217,0.326],[70,20.543,0.163],[69,20.707,0.163],[65,20.87,0.489],[67,21.359,0.163],[65,21.522,0.489],[65,22.011,0.163],[65,22.174,0.652]],"dawn":[[76,0.0,0.9],[73,0.9,0.3],[76,1.2,0.9],[76,2.1,0.3],[76,2.4,1.2],[76,3.6,1.2],[74,4.8,0.9],[71,5.7,0.3],[71,6.0,0.9],[71,6.9,0.3],[69,7.2,1.2],[71,8.4,0.3],[69,8.7,0.3],[69,9.0,1.8],[71,10.8,0.3],[69,11.1,0.3],[69,11.4,1.8],[74,13.2,0.9],[71,14.1,0.3],[74,14.4,0.9],[74,15.3,0.3],[74,15.6,1.2],[74,16.8,1.2],[71,18.0,0.9],[69,18.9,0.3],[69,19.2,0.6],[69,19.8,0.6],[69,20.4,1.2],[67,21.6,0.9],[64,22.5,0.3],[64,22.8,0.6],[64,23.4,0.6],[62,24.0,3.6],[67,27.6,0.9],[64,28.5,0.3],[64,28.8,0.6],[64,29.4,0.6],[64,30.0,2.4],[62,32.4,0.2],[62,32.6,0.2],[62,32.8,0.4],[59,33.2,0.6],[62,33.8,0.4],[59,34.2,0.8],[57,35.0,0.2],[57,35.2,0.2],[57,35.4,0.4],[57,35.8,0.4],[57,36.2,3.0],[74,41.0,0.9],[71,41.9,0.3],[74,42.2,0.6],[74,42.8,0.6],[74,43.4,1.2],[74,44.6,1.2],[71,45.8,0.9],[69,46.7,0.3],[69,47.0,0.6],[69,47.6,0.6],[69,48.2,1.2],[67,49.4,0.9],[64,50.3,0.3],[64,50.6,1.2],[62,51.8,1.2],[62,53.0,2.4],[67,55.4,0.9],[64,56.3,0.3],[64,56.6,0.6],[64,57.2,0.6],[64,57.8,2.4],[62,60.2,0.2],[62,60.4,0.2],[62,60.6,0.4],[59,61.0,0.4],[62,61.4,0.4],[59,61.8,0.8],[57,62.6,0.8],[57,63.4,0.4],[57,63.8,1.8],[57,65.6,0.6],[57,66.2,0.6]],"oldman":[[76,0.0,0.682],[74,0.682,0.682],[71,1.364,0.682],[76,2.045,0.682],[74,2.727,0.682],[71,3.409,0.682],[71,4.091,0.682],[69,4.773,0.682],[69,5.455,1.023],[71,6.477,0.341],[69,6.818,0.682],[69,7.5,0.682],[69,8.182,0.341],[71,8.523,0.341],[69,8.864,0.682],[69,9.545,0.682],[76,12.273,0.341],[74,12.614,1.705],[76,14.318,0.341],[74,14.659,1.705],[76,16.364,0.341],[74,16.705,0.341],[71,17.045,0.341],[69,17.386,1.023],[69,18.409,0.682],[67,19.091,0.682],[64,19.773,0.682],[64,20.455,0.682],[62,21.136,1.023],[64,22.159,0.341],[62,22.5,0.682],[62,23.182,1.023],[62,24.205,0.341],[62,24.545,1.364],[62,25.909,0.341],[64,26.42,0.17],[64,26.591,2.045],[64,28.636,0.682],[62,29.318,0.682],[59,30.0,0.682],[64,30.682,0.682],[62,31.364,0.682],[59,32.045,0.682],[59,32.727,0.682,62],[57,33.409,0.682],[57,34.091,0.682],[57,34.773,1.364],[57,36.136,0.341],[76,36.818,0.435],[74,37.253,2.174],[76,39.427,0.435],[74,39.862,2.174],[76,42.036,0.435],[74,42.47,0.435],[71,42.905,0.435],[69,43.34,1.304],[69,44.644,0.87,71],[67,45.514,0.87],[64,46.383,0.87],[64,47.253,0.87,66],[62,48.123,1.304],[64,49.427,0.435],[62,49.862,0.87],[62,50.731,1.304],[62,52.036,0.435],[62,52.47,2.609]],"teasing":[[74,0.0,0.25],[69,0.25,0.5],[74,0.75,0.75],[74,1.5,0.75,76],[74,2.25,0.25],[71,2.5,0.5],[69,3.0,1.5],[66,4.5,0.25],[69,4.75,0.5],[71,5.25,0.25],[69,5.5,0.5],[69,6.0,0.25],[67,6.25,0.5],[67,6.75,1.5],[74,8.25,0.25],[69,8.5,0.25],[69,8.75,0.25],[74,9.0,0.25],[71,9.25,0.25],[69,9.5,0.25],[67,9.75,0.75],[64,10.5,0.25],[64,10.75,0.25],[62,11.0,0.25],[62,11.25,0.75],[64,12.0,0.75],[67,12.75,0.75],[64,13.5,0.5],[62,14.0,0.25],[62,14.25,1.5],[62,15.75,0.25]],"pawnee":[[70,0.0,0.6],[70,0.6,0.6],[75,1.2,0.4],[77,1.6,0.2],[70,1.8,0.6],[70,2.4,0.6],[70,3.0,0.6],[70,3.6,0.2],[75,4.2,0.2],[72,4.4,0.2],[70,4.6,0.2],[75,4.8,0.4],[72,5.2,0.2],[70,5.4,0.2],[65,5.6,0.2],[65,5.8,0.2],[67,6.0,0.4],[65,6.4,0.2],[63,6.6,0.2],[60,6.8,0.2],[60,7.0,0.2],[63,7.2,0.4],[60,7.6,0.2],[58,7.8,0.6],[58,8.4,0.6],[58,9.0,0.6],[58,9.6,0.2],[58,10.2,0.2],[58,10.4,0.2],[55,10.6,0.2],[58,10.8,0.4],[58,11.2,0.2],[63,11.4,0.4],[60,11.8,0.2],[58,12.0,0.6],[63,12.6,0.4],[65,13.0,0.2],[58,13.2,0.2],[58,13.6,0.2],[58,13.8,0.4],[58,14.2,0.2],[58,14.4,0.6],[58,15.0,0.6],[58,15.6,0.2]],"bonegame":[[69,0.0,0.75],[64,0.75,0.25],[66,1.0,0.5],[64,1.5,0.5],[73,5.5,0.75],[71,6.25,0.25],[73,6.5,0.5],[69,7.0,0.25],[64,7.25,0.25],[71,7.5,1.0],[73,8.5,0.5],[69,9.0,0.5],[69,9.5,0.75],[64,10.25,0.25],[66,10.5,0.5],[64,11.0,0.5],[71,15.0,0.75],[66,15.75,0.25],[69,16.0,0.25],[66,16.25,0.25],[64,16.5,0.25],[61,16.75,0.25],[69,17.0,1.0],[71,18.0,0.25],[69,18.25,0.25],[66,18.5,0.5],[66,19.0,0.5],[64,19.5,0.5],[64,23.5,0.75],[61,24.25,0.25],[61,24.5,0.25],[57,24.75,0.25]]};
// SONGS end
var MUSIC_NAMES = Object.keys(MUSIC).concat(Object.keys(SONGS));
function makeSong(name) {
  const N = SONGS[name], last = N[N.length - 1], b = sbuf(last[1] + last[2] + 3.5);
  for (const [m, at, d, grace] of N) { if (grace) fluteNote(b, at, 0.09, grace - 12, 0.3, 0); fluteNote(b, at + (grace ? 0.08 : 0), Math.max(0.12, d * 0.96 - (grace ? 0.08 : 0)), m - 12, 0.5, 0); }
  // The singers of the bone game struck boards on the floor in a steady beat.
  if (name === "bonegame") for (let t = 0; t < last[1] + last[2] - 0.1; t += 0.5) { tone(b, t, 0.1, 230, 150, "tri", 0.3, 0.2, "pluck"); noise(b, t, 0.05, 0.16, -0.2, false, 40); }
  return finish(b);
}
function songRng(seed) { let a = seed * 9301 + 49297; return () => { a = (a * 9301 + 49297) % 233280; return a / 233280; }; }
function makeMusic(name) {
  if (SONGS[name]) return makeSong(name);
  const S = MUSIC[name]; if (!S) return sbuf(0.1);
  const rng = songRng(S.seed), bt = S.beat, bar = 4 * bt, b = sbuf(S.bars * bar + 1.2), scale = [0, 3, 5, 7, 10, 12, 15], root = 57 + S.low;
  // Two phrases of two bars, A and B: long notes at the ends, so the flute can breathe.
  const RH = [[1, 1, 2, 3], [2, 1, 1, 3], [1.5, 0.5, 2, 3], [3, 1, 3], [1, 1, 1, 1, 3]];
  function phrase(start, end) { const r = RH[Math.floor(rng() * RH.length)]; let d = start; return r.map((len, i) => { if (i) d = Math.max(0, Math.min(6, d + [-1, 1, -1, 1, 2, -2][Math.floor(rng() * 6)])); if (i === r.length - 1) d = end; return [d, len]; }); }
  const A = phrase(4, 3), A2 = phrase(4, 0), B = phrase(5, 4), plan = [A, A2, B, A2];
  for (let p = 0; p * 2 < S.bars; p++) { let t = p * 2 * bar; for (const [d, len] of plan[p % 4]) { const m = root + scale[d]; if (len >= 2 && d < 6) fluteNote(b, t, 0.07, root + scale[d + 1], 0.2, 0.1); fluteNote(b, t + (len >= 2 ? 0.06 : 0), len * bt * 0.95, m, 0.4, 0.1); t += len * bt; } }
  for (let k = 0; k < S.bars; k++) {
    const t = k * bar;
    if (S.pad && k % 2 === 0) for (const [m, p] of [[root - 12, -0.4], [root - 5, 0.4]]) tone(b, t, bar * 2, mtof(m), mtof(m), "sine", 0.05, p, "pad", 0.002);
    for (let i = 0; i < S.drum.length; i++) { const c = S.drum[i], ts = t + i * bt / 2; if (c === "d") skin(b, ts, 86, 0.5, 0.32); else if (c === "r") for (let q = 0; q < 4; q++) noise(b, ts + q * 0.02, 0.06, 0.05, 0.3, true, 50); }
  }
  return finish(b);
}

// 24-bit PCM WAV, 48,000 Hz, two channels.
function wavBytes(b) {
  const n = b.l.length, data = n * 6, out = new Uint8Array(44 + data), v = new DataView(out.buffer);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) out[o + i] = s.charCodeAt(i); };
  str(0, "RIFF"); v.setUint32(4, 36 + data, true); str(8, "WAVE"); str(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, SOUND_RATE, true); v.setUint32(28, SOUND_RATE * 6, true); v.setUint16(32, 6, true); v.setUint16(34, 24, true);
  str(36, "data"); v.setUint32(40, data, true);
  let o = 44;
  for (let i = 0; i < n; i++) for (const ch of [b.l, b.r]) {
    let s = Math.round(Math.max(-1, Math.min(1, ch[i])) * 8388607); if (s < 0) s += 16777216;
    out[o++] = s & 255; out[o++] = (s >> 8) & 255; out[o++] = (s >> 16) & 255;
  }
  return out;
}

return { SOUND_RATE: SOUND_RATE, SOUND_LEN: SOUND_LEN, SOUND_NAMES: SOUND_NAMES, MUSIC_NAMES: MUSIC_NAMES, makeSound: makeSound, makeMusic: makeMusic, wavBytes: wavBytes };
}
var SK = SonaSoundKit();
