// SPDX-License-Identifier: AGPL-3.0-or-later
// Native American Life for phones (Android), Windows and web browsers (iPhone too).
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
// The games, pages, sounds and pictures are the same files the Linux app uses.
"use strict";
const NAME = "Native American Life";
const $ = id => document.getElementById(id);
const native = window.AppNative || null;
const PIPER = !!(native && native.make);      // Windows and Android make Piper voices; a web page uses the device's voice
if (PIPER) NALVoice.setup(native);
const KEY = "nativeamericanlife";
function load() { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && v.users) return v; } catch (e) { /* none yet */ } return { last: null, users: {} }; }
const P = load();
function persist() { if (!user) return; try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { say("Could not save. The storage for this app may be full.", true); } }
const DEFAULTS = { speech: true, voice: "kristin", rate: 1, sounds: true, effectsVolume: 90, music: true, musicVolume: 30, difficulty: "Normal", sayLanes: true, pictures: true, big: false, contrast: false };
function fillSettings(s) { s = s || {}; for (const k in DEFAULTS) if (!(k in s)) s[k] = DEFAULTS[k]; for (const k of Object.keys(s)) if (!(k in DEFAULTS)) delete s[k]; if (!DIFFICULTY[s.difficulty]) s.difficulty = "Normal"; if (!NALVoice.VOICES[s.voice]) s.voice = "kristin"; return s; }
let user = null, signedIn = false, S = fillSettings({}), guestSave = newSave();
const prof = () => user ? P.users[user] : null;
function save() { const p = prof(); if (!p) return guestSave; p.save = fixSave(p.save); return p.save; }
async function hashPin(pin, salt) {
  const text = salt + ":" + pin;
  if (window.crypto && crypto.subtle) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
  let h = 2166136261; for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return "f" + h.toString(16);
}
const newSalt = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

// ---- Speech: Piper, or the device's voice on a web page, speaks every instruction (unless turned off).
let lastText = "", alt = false;
function say(text, urgent, short) {
  if (!text) return;
  lastText = text; alt = !alt;
  $("status").textContent = (short || text) + (alt ? "" : " ");
  if (!S.speech) return;
  if (PIPER) NALVoice.say(text, !!urgent, S.rate, S.voice);
  else if (window.speechSynthesis) { if (urgent) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = S.rate; u.lang = "en-US"; speechSynthesis.speak(u); }
}
function hush() { if (PIPER) NALVoice.stop(); else if (window.speechSynthesis) speechSynthesis.cancel(); }

// ---- Sound: effects made when first needed; tunes made in the background (a Web Worker).
let ac = null; const buffers = {}; let musicSrc = null, musicGain = null, song = null; const pending = {};
function audio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: SK.SOUND_RATE }); } catch (e) { try { ac = new AudioContext(); } catch (e2) { ac = null; } } }
  if (ac && ac.state === "suspended") ac.resume();
  return ac;
}
function toBuffer(b) { const a = audio(); if (!a) return null; const buf = a.createBuffer(2, b.l.length, SK.SOUND_RATE); buf.copyToChannel(b.l, 0); buf.copyToChannel(b.r, 1); return buf; }
let worker = null, songLoud = false;
try {
  const src = "var SKIT=(" + SonaSoundKit.toString() + ")();onmessage=function(e){var b=SKIT.makeMusic(e.data);postMessage({name:e.data,l:b.l,r:b.r},[b.l.buffer,b.r.buffer]);};";
  worker = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
  worker.onmessage = e => { buffers["m:" + e.data.name] = toBuffer(e.data); delete pending[e.data.name]; if (song === e.data.name) { song = null; music(e.data.name, songLoud); } };
} catch (e) { worker = null; }
function play(name, pan, vol) {
  if (!S.sounds) return; const a = audio(); if (!a) return;
  if (!buffers[name]) buffers[name] = toBuffer(SK.makeSound(name));
  if (!buffers[name]) return;
  const src = a.createBufferSource(); src.buffer = buffers[name];
  const g = a.createGain(); g.gain.value = (vol === undefined ? 1 : vol) * S.effectsVolume / 100;
  let node = src.connect(g);
  if (pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); node = node.connect(p); }
  node.connect(a.destination); src.start();
}
function stopMusic() { if (musicSrc) { try { musicSrc.stop(); } catch (e) { /* already stopped */ } musicSrc = null; } }
// loud: a song the player chose to hear, not music in the background.
function music(name, loud) {
  if (song === name && musicSrc) return;
  stopMusic(); song = name; songLoud = !!loud;
  if (!name || !S.music) return;
  const a = audio(); if (!a) return;
  const b = buffers["m:" + name];
  if (!b) { if (worker) { if (!pending[name]) { pending[name] = 1; worker.postMessage(name); } } else setTimeout(() => { if (song === name) { buffers["m:" + name] = toBuffer(SK.makeMusic(name)); song = null; music(name, songLoud); } }, 400); return; }
  musicSrc = a.createBufferSource(); musicSrc.buffer = b; musicSrc.loop = true;
  musicGain = a.createGain(); musicGain.gain.value = Math.max(S.musicVolume, songLoud ? 80 : 0) / 100;
  musicSrc.connect(musicGain).connect(a.destination); musicSrc.start();
}
function refreshMusic() { const s = song; stopMusic(); song = null; music(s, songLoud); }
function canvasPen(c) {
  const col = a => "rgb(" + a.map(v => Math.round(v * 255)).join(",") + ")";
  return {
    rect(x, y, w, h, a) { c.fillStyle = col(a); c.fillRect(x, y, w, h); },
    circle(x, y, r, a) { c.fillStyle = col(a); c.beginPath(); c.arc(x, y, Math.max(0.5, r), 0, 2 * Math.PI); c.fill(); },
    ring(x, y, r, a, w) { c.strokeStyle = col(a); c.lineWidth = w || 2; c.beginPath(); c.arc(x, y, Math.max(0.5, r), 0, 2 * Math.PI); c.stroke(); },
    line(x1, y1, x2, y2, a, w) { c.strokeStyle = col(a); c.lineWidth = w || 2; c.lineCap = "round"; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); },
    poly(pts, a) { c.fillStyle = col(a); c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]); c.closePath(); c.fill(); },
    text(s, x, y, size, a, align) { c.fillStyle = col(a); c.font = "bold " + Math.max(8, size) + "px sans-serif"; c.textAlign = align === "center" ? "center" : "left"; c.fillText(s, x, y); }
  };
}
function applyLooks() { document.body.classList.toggle("contrast", !!S.contrast); document.body.classList.toggle("big", !!S.big); document.body.classList.toggle("nopic", !S.pictures); }

// ---- Building pages -----------------------------------------------------------------------
let backFn = null, pageId = "";
function el(tag, props, kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) { if (k === "text") e.textContent = props[k]; else if (k === "cls") e.className = props[k]; else e.setAttribute(k, props[k]); }
  for (const kid of kids || []) if (kid) e.appendChild(kid);
  return e;
}
function btn(label, fn, desc, aria) {
  const b = el("button", { type: "button", text: label });
  if (aria || desc) b.setAttribute("aria-label", (aria || label) + (desc ? ". " + desc : ""));
  b.addEventListener("click", () => { audio(); play("click", 0, 0.5); fn(); });
  return b;
}
const p_ = (text, cls) => el("p", { text: text, cls: cls || "" });
function page(id, title, kids, focus, back) {
  if (id !== "play") stopRound();
  digitButtons = null; pageCount++;
  pageId = id; backFn = back || null;
  const m = $("main"); m.innerHTML = "";
  const h = el("h1", { text: title, tabindex: "-1" }); m.appendChild(h);
  for (const k of kids) if (k) m.appendChild(k);
  document.title = title.startsWith(NAME) ? title : title + " - " + NAME; (focus || h).focus(); window.scrollTo(0, 0);
}
function select(id, label, options, value, onChange) {
  const s = el("select", { id: id });
  options.forEach((o, i) => { const opt = el("option", { value: String(i), text: o }); if (i === value) opt.selected = true; s.appendChild(opt); });
  s.addEventListener("change", () => onChange(parseInt(s.value, 10)));
  return [el("label", { for: id, text: label }), s];
}

// ---- Pages shared with the Linux app (pages.js) -----------------------------------------------
let here = ["home"], flip = "";
function show(spec) {
  persist(); here = spec.here || here;
  const buttons = spec.buttons.map(b => { const e = btn(b.label, () => doButton(b), b.desc); e._spec = b; return e; });
  const back = spec.back ? () => open(...spec.back) : spec.backAct ? () => act_(spec.backAct) : null;
  const words = spec.lines.map(l => p_(l.head || l, l.head ? "big" : "pagetext"));
  page(spec.id || here[0], spec.title, words.concat(buttons), spec.reading && !S.speech ? null : buttons[0], back);
  if (spec.digits) digitButtons = buttons;
  if (spec.music !== undefined) music(spec.music);
  if (spec.sound) later(spec.soundWait, () => play(spec.sound));
  if (spec.sayWait) hush();
  later(S.sounds ? spec.sayWait : 0, () => say(spec.say, true, spec.short));
}
// A page may hold back its sound or its words, so they do not talk over each other. Leaving the page stops both.
let pageCount = 0;
function later(ms, fn) { if (!ms) { fn(); return; } const n = pageCount; setTimeout(() => { if (n === pageCount) fn(); }, ms); }
let digitButtons = null;
function open(name, ...args) { const spec = PAGES[name](save(), ...args); spec.here = [name, ...args]; show(spec); }
function act_(name) { ({ account: accountPage, settings: settingsPage, signin: () => signInPage() })[name](); }
function doButton(b) {
  if (b.sound) play(b.sound);
  if ("tune" in b) { hush(); stopMusic(); song = null; music(b.tune, b.loud); if (b.tune && !S.music) { say("Music is off. Press F4 to turn it on.", true); return; } }
  if (b.say) say(b.say, true, b.short);
  if (b.go) { if (b.go[0] === "home") homePage(); else open(...b.go); } else if (b.play) startGame(b.play[0], b.play[1]); else if (b.act) act_(b.act);
}
function homePage(greet) { const spec = PAGES.home(save(), user, greet); spec.here = ["home"]; show(spec); backFn = null; }

// ---- Sign in ------------------------------------------------------------------------------------
const names = () => Object.keys(P.users).sort((a, b) => (b === P.last) - (a === P.last) || a.localeCompare(b));
function nameTaken(n, except) { return Object.keys(P.users).some(k => k !== except && k.toLowerCase() === n.toLowerCase()); }
function badName(n, except) { return !n ? "Please type a name first." : n === "__proto__" || n.length > 40 ? "Please choose a shorter name." : nameTaken(n, except) ? "There is already a player called " + n + ". Choose another name, or sign in as " + n + "." : ""; }
function field(id, label, type, auto) { const e = el("input", { type: type, id: id, autocomplete: auto || "off" }); if (type === "text") e.maxLength = 40; return [el("label", { for: id, text: label }), e]; }
const onEnter = (inputs, go) => inputs.forEach(i => i.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); go(); } }));
function problem(text, input) { play("wrong"); say(text, true); if (input) input.focus(); }
function signInPage(first) {
  user = null; signedIn = false; music("river");
  const people = names().map(n => btn("Play as " + n, () => signIn(n), (P.users[n].salt ? "Has a password. " : "") + plural(totalStars(fixSave(P.users[n].save)), "star")));
  const fresh = btn("New player", () => newPlayerPage(), "Make a player to save your progress");
  page("signin", "Welcome to " + NAME, [p_(WELCOME), p_(people.length ? "Choose your name to sign in, or make a new player." : "Make a new player to save your progress, or play as a guest."),
    ...people, fresh, btn("Play as a guest", () => useProfile(null), "Nothing is saved"), btn("Help", () => helpPage())], people[0] || fresh);
  say((first ? NAME + ". " + WELCOME + " " : "") + (people.length ? "Choose your name to sign in, make a new player, or play as a guest." : "Make a new player to save your progress, or play as a guest."), true);
}
function signIn(n) {
  const u = P.users[n]; if (!u.salt) { useProfile(n); return; }
  const [l, inp] = field("pw", "Password", "password", "current-password");
  const go = async () => { if (await hashPin(inp.value, u.salt) === u.hash) useProfile(n); else { inp.value = ""; problem("That password is not right. Try again.", inp); } };
  onEnter([inp], go);
  page("password", "Password for " + n, [l, inp, btn("Sign in", go), btn("Back", () => signInPage())], inp, () => signInPage());
  say("Type the password for " + n + ", then press Sign in.", true);
}
function newPlayerPage(keepGuest) {
  const [l0, nm] = field("nm", "Your name", "text", "nickname"), [l1, pw] = field("p1", "Password (you can leave it empty)", "password", "new-password"), [l2, pw2] = field("p2", "Type the password again", "password", "new-password");
  const go = async () => {
    const n = nm.value.trim().replace(/\s+/g, " "), err = badName(n);
    if (err) { problem(err, nm); return; }
    if (pw.value !== pw2.value) { problem("The two passwords are not the same.", pw); return; }
    const salt = pw.value ? newSalt() : "";
    P.users[n] = { salt: salt, hash: salt ? await hashPin(pw.value, salt) : "", settings: keepGuest ? S : fillSettings({}), save: keepGuest ? guestSave : newSave() };
    useProfile(n, true);
  };
  onEnter([nm, pw, pw2], go);
  page("newplayer", "New player", [p_("Your progress is saved on this device only. If you forget a password, it cannot be found again."), l0, nm, l1, pw, l2, pw2, btn("Make my player", go), btn("Back", () => signedIn ? accountPage() : signInPage())], nm, () => signedIn ? accountPage() : signInPage());
  say("New player. Type your name. A password is only needed if you want one. Then press Make my player.", true);
}
function changeNamePage() {
  const [l, nm] = field("nm", "New name", "text"); nm.value = user;
  const go = () => { const n = nm.value.trim().replace(/\s+/g, " "); if (n === user) { accountPage(); return; } const err = badName(n, user); if (err) { problem(err, nm); return; } P.users[n] = P.users[user]; delete P.users[user]; P.last = user = n; persist(); accountPage("Your name is now " + n + "."); };
  onEnter([nm], go);
  page("rename", "Change my name", [l, nm, btn("Use this name", go), btn("Back", () => accountPage())], nm, () => accountPage());
  say("Type your new name, then press Use this name.", true);
}
function useProfile(n, fresh) {
  user = n; signedIn = true;
  if (n) { const u = P.users[n]; u.settings = fillSettings(u.settings); u.save = fixSave(u.save); S = u.settings; P.last = n; persist(); }
  else { S = fillSettings({}); guestSave = newSave(); }
  applyLooks(); refreshMusic(); play("hello");
  homePage(n ? (fresh ? "Welcome, " + n + "!" : "Welcome back, " + n + "!") : "Hello, guest! Your progress will not be saved.");
}

// ---- Playing a level -----------------------------------------------------------------------------
let R = null, timer = 0, lastT = 0, btnBox = null, promptEl = null, picture = null, shownVer = -1, ending = false;
function stopRound() { R = null; if (timer) { clearInterval(timer); timer = 0; } }
function startGame(gid, level) {
  stopRound();
  const r = startRound(gid, level, { save: save(), difficulty: S.difficulty, sayLanes: S.sayLanes, rng: makeRng((Date.now() ^ (Math.random() * 1e9)) >>> 0) });
  picture = el("canvas", { id: "picture", "aria-hidden": "true" });
  promptEl = el("p", { cls: "big prompt" });
  btnBox = el("div", { cls: "acts", role: "group", "aria-label": "Game buttons" });
  const row = el("div", { cls: "row" }, [btn("Repeat", () => act("repeat"), r.letters ? "F5" : "Key R or F5"), r.hint ? btn("Hint", () => act("hint"), r.letters ? "F6" : "Key H or F6") : null, btn("Stop and go back", () => leaveRound(), "Escape")]);
  page("play", r.title, [picture, promptEl, btnBox, row], null, () => leaveRound());
  R = r; shownVer = -1; ending = false;
  music(null); const tune = gid === "test" ? "mesa" : GAME[gid].music; if (tune) setTimeout(() => { if (R === r) music(tune); }, 600);
  draw(); say(roundStart(r).map(e => e.say).join(" "), true);
  const first = btnBox.querySelector("button"); if (first) first.focus();
  lastT = performance.now();
  timer = setInterval(() => { if (!R) return; const now = performance.now(), dt = Math.min(0.2, (now - lastT) / 1000); lastT = now; run(roundTick(R, dt)); draw(); }, 25);
}
function act(a) { if (!R) return; run(roundKey(R, a)); draw(); }
function press(id) { if (!R) return; audio(); run(roundPress(R, id)); draw(); }
function run(evs) { for (const e of evs) { if (e.sound) play(e.sound, e.pan); if (e.say) say(e.say, e.urgent); } }
function draw() {
  const r = R; if (!r) return;
  if (promptEl.textContent !== r.prompt) promptEl.textContent = r.prompt;
  if (r.ver !== shownVer) {
    shownVer = r.ver;
    const old = [...btnBox.querySelectorAll("button")], had = old.indexOf(document.activeElement);
    const cols = window.innerWidth < 600 && r.cols > 3 ? (r.cols === 5 ? 3 : 2) : r.cols;   // narrow phones
    btnBox.style.gridTemplateColumns = "repeat(" + cols + ", minmax(0, 1fr))";
    if (old.length === r.buttons.length) r.buttons.forEach((b, i) => { if (old[i].textContent !== b.label) old[i].textContent = b.label; old[i].dataset.id = b.id; });
    else {
      btnBox.innerHTML = "";
      r.buttons.forEach(b => { const e = el("button", { type: "button", text: b.label }); e.dataset.id = b.id; e.addEventListener("click", () => press(e.dataset.id)); btnBox.appendChild(e); });
      if (had >= 0 || document.activeElement === document.body) { const f = btnBox.querySelector("button"); if (f) f.focus(); }
    }
  }
  if (S.pictures && picture) {
    const w = picture.clientWidth || 600, h = Math.round(Math.min(340, Math.max(170, w * 0.42))), d = window.devicePixelRatio || 1;
    if (picture.width !== Math.round(w * d) || picture.height !== Math.round(h * d)) { picture.width = Math.round(w * d); picture.height = Math.round(h * d); picture.style.height = h + "px"; }
    const c = picture.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0); drawRound(r, canvasPen(c), w, h, S.contrast);
  }
  if (r.over && !ending) { ending = true; persist(); setTimeout(() => { if (R === r) resultPage(r); }, 1500); }
}
function resultPage(r) { const spec = PAGES.result(save(), r, !!user); spec.id = "result"; show(spec); }
function leaveRound() { const r = R; stopRound(); if (r && r.game !== "test") open("levels", r.game); else open("tests"); }

// ---- Account, settings, help ---------------------------------------------------------------------------
function accountPage(note) {
  const kids = []; let text;
  if (user) {
    text = "You are signed in as " + user + ". Your progress saves by itself.";
    kids.push(btn("Save now", () => { persist(); play("gem"); say("Saved!", true); }), btn("Change my name", changeNamePage), btn("Change my password", passwordPage), btn("Switch player", () => signInPage()), btn("Make a new player", () => newPlayerPage()));
  } else {
    text = "You are playing as a guest, so nothing is saved yet. Make a player to keep your progress.";
    kids.push(btn("Make a player and keep my progress", () => newPlayerPage(true)), btn("Sign in", () => signInPage()));
  }
  kids.push(btn("Back", () => homePage()));
  page("account", "Sign in and save progress", [p_(text)].concat(kids), kids[0], () => homePage());
  say((note ? note + " " : "") + "Sign in and save progress. " + text, true);
}
function passwordPage() {
  const u = P.users[user], [lo, old] = field("op", "Old password", "password", "current-password"), [l1, p1] = field("np1", "New password (empty for none)", "password", "new-password"), [l2, p2] = field("np2", "Type the new password again", "password", "new-password");
  const go = async () => {
    if (u.salt && await hashPin(old.value, u.salt) !== u.hash) { problem("The old password is not right.", old); return; }
    if (p1.value !== p2.value) { problem("The two new passwords are not the same.", p1); return; }
    u.salt = p1.value ? newSalt() : ""; u.hash = u.salt ? await hashPin(p1.value, u.salt) : "";
    persist(); accountPage(u.salt ? "Your new password is saved." : "Your password is removed.");
  };
  onEnter([old, p1, p2], go);
  page("password2", "Change my password", (u.salt ? [lo, old] : []).concat([l1, p1, l2, p2, btn("Change password", go), btn("Back", () => accountPage())]), u.salt ? old : p1, () => accountPage());
  say("Change your password. " + (u.salt ? "Type your old password first." : "Type a new password, twice."), true);
}
function settingsPage() {
  const keep = () => { persist(); applyLooks(); };
  const check = (label, key, after) => { const id = "s_" + key, c = el("input", { type: "checkbox", id: id }); c.checked = !!S[key]; c.addEventListener("change", () => { S[key] = c.checked; keep(); if (after) after(); play("click"); }); return el("label", { for: id }, [c, document.createTextNode(" " + label)]); };
  const range = (label, key, lo, hi, step, after) => { const id = "s_" + key, r = el("input", { type: "range", id: id, min: String(lo), max: String(hi), step: String(step) }); r.value = S[key]; r.addEventListener("change", () => { S[key] = parseFloat(r.value); keep(); if (after) after(); }); return el("label", { for: id }, [document.createTextNode(label + " "), r]); };
  const speeds = Object.keys(DIFFICULTY);
  const [dl, ds] = select("s_difficulty", "Speed of the listening games", speeds.map(n => n + (n === "Easy" ? ", slower" : n === "Hard" ? ", faster" : "")), speeds.indexOf(S.difficulty), v => { S.difficulty = speeds[v]; keep(); say("Speed: " + S.difficulty + ".", true); });
  const who = Object.keys(NALVoice.VOICES), voices = PIPER ? select("s_voice", "Voice, who talks", who.map(k => NALVoice.VOICES[k]), who.indexOf(S.voice), v => { S.voice = who[v]; keep(); say("Hello, my name is " + NALVoice.VOICES[S.voice].split(",")[0] + ". I will read to you.", true); }) : [];
  page("settings", "Settings", [dl, ds, check("Say left, middle and right in the listening games", "sayLanes"),
    check("The app's own voice", "speech", () => { if (!S.speech) hush(); }), ...voices, range("Voice speed", "rate", 0.5, 2, 0.1),
    check("Sound effects", "sounds"), range("Effects volume", "effectsVolume", 0, 100, 5), check("Music", "music", refreshMusic), range("Music volume", "musicVolume", 0, 100, 5, () => { if (musicGain) musicGain.gain.value = S.musicVolume / 100; }),
    check("Show pictures", "pictures"), check("Large text", "big"), check("High contrast", "contrast"),
    p_(user ? "Settings are saved for " + user + "." : "You are a guest: settings are not saved."), btn("Back", () => homePage())], ds, () => homePage());
  say("Settings. Game speed, voice, sounds, music, pictures and text size.", true);
}
function helpPage() { const spec = PAGES.help(save(), !signedIn); spec.here = ["help"]; show(spec); }

// ---- Keys (Windows, or a keyboard on a phone or tablet) ---------------------------------------------------
document.addEventListener("keydown", e => {
  wakeUp();
  if (e.key === "Escape") { hush(); if (backFn) { e.preventDefault(); backFn(); } return; }
  if (e.key === "F1") { e.preventDefault(); if (pageId !== "help") helpPage(); return; }
  if (e.key === "F2") { e.preventDefault(); S.speech = !S.speech; persist(); if (!S.speech) hush(); $("status").textContent = S.speech ? "Voice on." : "Voice off."; if (S.speech) say("Voice on.", true); return; }
  if (e.key === "F3") { e.preventDefault(); S.sounds = !S.sounds; persist(); say(S.sounds ? "Sound effects on." : "Sound effects off.", true); return; }
  if (e.key === "F4") { e.preventDefault(); S.music = !S.music; persist(); refreshMusic(); say(S.music ? "Music on." : "Music off.", true); return; }
  if (e.ctrlKey || e.altKey || e.metaKey || /INPUT|SELECT/.test(document.activeElement && document.activeElement.tagName)) return;
  if (digitButtons && /^[1-9]$/.test(e.key)) { const b = digitButtons[e.key - 1]; if (b && (b._spec.sound || b._spec.digit) && !e.repeat) { e.preventDefault(); if (b._spec.sound) play(b._spec.sound); else doButton(b._spec); } return; }
  if (pageId !== "play" || !R) return;
  let a = null;
  if (e.key === "F5") a = "repeat"; else if (e.key === "F6") a = "hint";
  else if (/^Arrow/.test(e.key) && (R.game === "rice" || R.game === "lacrosse")) a = e.key.slice(5).toLowerCase();
  else if (e.key === " " && R.game === "snake") a = "space";
  else if (/^[1-9]$/.test(e.key)) a = e.key;
  else if (/^[a-zA-Z]$/.test(e.key)) { const k = e.key.toLowerCase(); a = R.letters ? k : k === "r" ? "repeat" : k === "h" ? "hint" : null; }
  if (a) { e.preventDefault(); if (!e.repeat) act(a); }
});
// Phone browsers only speak after the first touch or key, so the first one repeats the welcome.
let firstTouch = true;
function wakeUp() { audio(); if (firstTouch) { firstTouch = false; if (!native && pageId === "signin" && lastText) say(lastText, true); } }
document.addEventListener("pointerdown", wakeUp, { once: true });
// Android: the Back button, and leaving the app.
window.appBack = () => { if (backFn) { hush(); backFn(); return true; } return false; };
window.appPause = () => { persist(); hush(); stopMusic(); song = null; if (R && !R.over && R.game !== "test") leaveRound(); };

applyLooks();
signInPage(true);
