// SPDX-License-Identifier: AGPL-3.0-or-later
// Native American Life for Linux: GTK 3, run with GJS. Copyright (C) 2026 Carol and Josh (jhdrummer3).
// Twelve games with 200 levels each, stories, facts, tests, cooking and music. The games,
// pages, sounds and pictures are shared with the phone, Windows and web app (in ../www).
imports.gi.versions.Gtk = "3.0";
imports.gi.versions.Gdk = "3.0";
imports.gi.versions.Atk = "1.0";
const { Gtk, Gdk, GLib, Gio, Atk } = imports.gi;
const Cairo = imports.cairo;
const System = imports.system;
let Gst = null;
try { imports.gi.versions.Gst = "1.0"; Gst = imports.gi.Gst; Gst.init(null); } catch (e) { Gst = null; }

const APP_ID = "org.sona.NativeAmericanLife";
const NAME = "Native American Life";
const HERE = GLib.path_get_dirname(System.programPath || System.programInvocationName);
const WWW = GLib.getenv("NATIVE_AMERICAN_LIFE_WWW") || GLib.build_filenamev([HERE, "..", "www"]);
const SILENT = !!GLib.getenv("NATIVE_AMERICAN_LIFE_SILENT");   // tests: no speech, no sound
const FAKE_SINK = !!GLib.getenv("NATIVE_AMERICAN_LIFE_FAKE_SINK");   // tests: the voices are made and played, but not to the speakers
function readText(path) { const [, bytes] = GLib.file_get_contents(path); return new TextDecoder().decode(bytes); }
const FILES = ["nations.js", "library.js", "healing.js", "leaders.js", "stories.js", "engine.js", "pages.js", "sounds.js", "voice.js", "draw.js"];
const NS = (0, eval)(FILES.map(f => readText(GLib.build_filenamev([WWW, f]))).join("\n;\n") +
  "\n;({ VERSION, GAMES, GAME, DIFFICULTY, PAGES, WELCOME, newSave, fixSave, startRound, roundStart, roundPress, roundKey, roundTick, totalStars, makeRng, plural, drawRound, SK, NALVoice })");

// ---- Settings and players ---------------------------------------------------------------
const CONFIG_DIR = GLib.build_filenamev([GLib.get_user_config_dir(), "native-american-life"]);
const PROFILES = GLib.build_filenamev([CONFIG_DIR, "profiles.json"]);
const DEFAULTS = { speech: true, speakMenus: null, voice: "kristin", rate: 165, sounds: true, effectsVolume: 90, music: true, musicVolume: 30,
  difficulty: "Normal", sayLanes: true, pictures: true, large: false, contrast: false };
function loadStore() { try { const st = JSON.parse(readText(PROFILES)); st.users = st.users || {}; return st; } catch (e) { return { last: null, users: {} }; } }
function saveStore(st) { try { GLib.mkdir_with_parents(CONFIG_DIR, 0o700); GLib.file_set_contents(PROFILES, JSON.stringify(st)); GLib.chmod(PROFILES, 0o600); } catch (e) { /* not saved */ } }
function hashPin(pin, salt) { return GLib.compute_checksum_for_string(GLib.ChecksumType.SHA256, salt + ":" + pin, -1); }
function screenReaderRunning() { try { const [, out] = GLib.spawn_command_line_sync("pgrep -f -i -c /linda-|orca"); return parseInt(new TextDecoder().decode(out), 10) > 0; } catch (e) { return false; } }
function fillSettings(s) {
  s = s || {};
  for (const k in DEFAULTS) if (!(k in s)) s[k] = DEFAULTS[k];
  for (const k of Object.keys(s)) if (!(k in DEFAULTS)) delete s[k];
  // Instructions are always spoken (unless the voice is off). Reading each button
  // as you move is on, unless a screen reader already does that.
  if (s.speakMenus === null) s.speakMenus = !screenReaderRunning();
  if (!NS.DIFFICULTY[s.difficulty]) s.difficulty = "Normal";
  if (!NS.NALVoice.VOICES[s.voice]) s.voice = "kristin";
  return s;
}

// ---- Speech and sound ---------------------------------------------------------------------
// The voices: voice_helper.py makes each piece with Piper, and one player plays them in order.
class Speaker {
  constructor(settings) {
    this.settings = settings; this.id = 0; this.queue = []; this.now = null; this.said = []; this.failed = 0; this.kind = "";
    if ((SILENT && !FAKE_SINK) || !Gst) return;
    try {
      this.dir = GLib.dir_make_tmp("native-american-life-XXXXXX");
      let argv = ["python3", GLib.build_filenamev([HERE, "voice_helper.py"]), this.dir];
      try { const c = {}; readText(GLib.build_filenamev([HERE, "natural_voices.cfg"])).split("\n").forEach(l => { const i = l.indexOf("="); if (i > 0) c[l.slice(0, i)] = l.slice(i + 1); }); if (c.helper) argv = [c.helper, this.dir, c.kristin, c.joe]; } catch (e) { /* no Piper here: eSpeak talks */ }
      this.proc = Gio.Subprocess.new(argv, Gio.SubprocessFlags.STDIN_PIPE | Gio.SubprocessFlags.STDOUT_PIPE);
      this.pipe = this.proc.get_stdin_pipe(); this.lines = new Gio.DataInputStream({ base_stream: this.proc.get_stdout_pipe() }); this.listen();
      this.pb = Gst.ElementFactory.make("playbin", null); if (FAKE_SINK) this.pb.set_property("audio-sink", Gst.ElementFactory.make("fakesink", null));
      this.bus = this.pb.get_bus(); this.bus.add_signal_watch();
      this.bus.connect("message", (_b, m) => { if (m.type === Gst.MessageType.EOS || m.type === Gst.MessageType.ERROR) { if (m.type === Gst.MessageType.ERROR) this.failed++; this.pb.set_state(Gst.State.NULL); if (this.now) this.said.push(this.now.text); if (this.said.length > 200) this.said.shift(); this.now = null; this.next(); } });
    } catch (e) { logError(e); this.pipe = null; }
  }
  listen() {
    this.lines.read_line_async(0, null, (src, res) => {
      let line = null; try { [line] = src.read_line_finish_utf8(res); } catch (e) { return; }
      if (line === null || this.closed) return;
      try { const m = JSON.parse(line); if (m.voices) this.kind = m.voices; else { const q = this.queue.find(q => q.id === m.id); if (q) { q.path = m.path; q.ready = true; this.next(); } } } catch (e) { logError(e); }
      this.listen();
    });
  }
  next() {
    if (this.now || !this.queue.length || !this.queue[0].ready) return;
    const q = this.queue.shift(); if (!q.path) { this.failed++; this.next(); return; }
    this.now = q; this.pb.set_property("uri", GLib.filename_to_uri(q.path, null)); this.pb.set_state(Gst.State.PLAYING);
  }
  send(o) { if (!this.pipe) return; try { this.pipe.write_all(new TextEncoder().encode(JSON.stringify(o) + "\n"), null); } catch (e) { this.pipe = null; } }
  // rate: 165 is normal.
  say(text, urgent, rate) { if (!this.pipe) return; if (urgent) this.stop(); for (const t of NS.NALVoice.split(text)) { const q = { id: ++this.id, text: t }; this.queue.push(q); this.send({ id: q.id, who: this.settings().voice, speed: Math.round((rate || 165) / 1.65), text: t }); } }
  stop() { if (!this.pipe) return; this.queue = []; this.now = null; this.pb.set_state(Gst.State.NULL); this.send({ drop: this.id }); }
  close() { this.stop(); this.closed = true; if (this.bus) this.bus.remove_signal_watch(); if (this.pipe) try { this.pipe.close(null); } catch (e) { /* gone */ } }
}
class Audio {
  constructor(settings) {
    this.settings = settings; this.players = []; this.count = 0; this.musicBin = null; this.song = null; this.wait = 0;
    this.dir = GLib.build_filenamev([GLib.get_user_cache_dir(), "native-american-life", "sounds-" + NS.VERSION]);
    this.ok = Gst !== null && Gst.ElementFactory.find("playbin") !== null;
    if (this.ok) { if (SILENT) this.ok = false; try { this.maker = Gio.Subprocess.new(["gjs", GLib.build_filenamev([HERE, "makesounds.js"]), this.dir, WWW], Gio.SubprocessFlags.NONE); } catch (e) { this.maker = null; } }
  }
  path(name) { return GLib.build_filenamev([this.dir, name + ".wav"]); }
  has(name) { return GLib.file_test(this.path(name), GLib.FileTest.EXISTS); }
  bin(name, vol) {
    const pb = Gst.ElementFactory.make("playbin", null); if (!pb) return null;
    pb.set_property("uri", GLib.filename_to_uri(this.path(name), null)); pb.set_property("volume", Math.max(0, Math.min(1.5, vol))); return pb;
  }
  // A few players, used again and again. (A new one for every sound leaks open files, and after a while the app goes silent.)
  player() {
    let p = this.players.find(q => !q.busy);
    if (!p && this.players.length < 10) {
      const pb = Gst.ElementFactory.make("playbin", null); if (!pb) return null;
      p = { pb: pb, busy: false, at: 0, pan: Gst.ElementFactory.make("audiopanorama", null), bus: pb.get_bus() };
      if (p.pan) pb.set_property("audio-filter", p.pan);
      const me = p; p.bus.add_signal_watch();
      p.bus.connect("message", (_b, msg) => { if (msg.type === Gst.MessageType.EOS || msg.type === Gst.MessageType.ERROR) { me.pb.set_state(Gst.State.NULL); me.busy = false; } });
      this.players.push(p);
    }
    return p || this.players.reduce((a, b) => (a.at < b.at ? a : b));   // all are playing: take the oldest
  }
  play(name, pan, vol) {
    if (!this.ok || !this.settings.sounds || !this.has(name)) return;
    const p = this.player(); if (!p) return;
    p.pb.set_state(Gst.State.NULL); p.busy = true; p.at = ++this.count;
    p.pb.set_property("uri", GLib.filename_to_uri(this.path(name), null)); p.pb.set_property("volume", Math.max(0, Math.min(1.5, (vol === undefined ? 1 : vol) * this.settings.effectsVolume / 100)));
    if (p.pan) p.pan.set_property("panorama", Math.max(-1, Math.min(1, pan || 0)));
    p.pb.set_state(Gst.State.PLAYING);
  }
  // loud: a song the player chose to hear, not music in the background.
  music(name, loud) {
    if (!this.ok) return;
    if (this.song === name && this.musicBin) return;
    this.stopMusic(); this.song = name; this.loud = !!loud;
    if (!name || !this.settings.music) return;
    if (!this.has("music_" + name)) { if (!this.wait) this.wait = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 700, () => { this.wait = 0; const s = this.song; this.song = null; if (s) this.music(s, this.loud); return false; }); return; }
    const pb = this.bin("music_" + name, Math.max(this.settings.musicVolume, this.loud ? 80 : 0) / 100); if (!pb) return;
    const bus = pb.get_bus(); bus.add_signal_watch();
    bus.connect("message", (_b, msg) => { if (msg.type === Gst.MessageType.EOS) pb.seek_simple(Gst.Format.TIME, Gst.SeekFlags.FLUSH, 0); });
    this.musicBin = pb; this.musicBus = bus; pb.set_state(Gst.State.PLAYING);
  }
  musicVolume() { if (this.musicBin) this.musicBin.set_property("volume", this.settings.musicVolume / 100); }
  stopMusic() { if (this.musicBin) { this.musicBin.set_state(Gst.State.NULL); this.musicBus.remove_signal_watch(); this.musicBin = null; } }
  refreshMusic() { const s = this.song; this.stopMusic(); this.song = null; if (s) this.music(s, this.loud); }
  stopAll() { this.ok = false; if (this.wait) { GLib.source_remove(this.wait); this.wait = 0; } for (const p of this.players) { p.pb.set_state(Gst.State.NULL); p.bus.remove_signal_watch(); } this.players = []; this.stopMusic(); if (this.maker) this.maker.force_exit(); }
}
function cairoPen(cr) {
  const set = c => cr.setSourceRGB(c[0], c[1], c[2]);
  return {
    rect(x, y, w, h, c) { set(c); cr.rectangle(x, y, w, h); cr.fill(); },
    circle(x, y, r, c) { set(c); cr.newSubPath(); cr.arc(x, y, Math.max(0.5, r), 0, 2 * Math.PI); cr.fill(); },
    ring(x, y, r, c, w) { set(c); cr.setLineWidth(w || 2); cr.newSubPath(); cr.arc(x, y, Math.max(0.5, r), 0, 2 * Math.PI); cr.stroke(); },
    line(x1, y1, x2, y2, c, w) { set(c); cr.setLineWidth(w || 2); cr.setLineCap(Cairo.LineCap.ROUND); cr.moveTo(x1, y1); cr.lineTo(x2, y2); cr.stroke(); },
    poly(pts, c) { set(c); cr.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) cr.lineTo(p[0], p[1]); cr.closePath(); cr.fill(); },
    text(s, x, y, size, c, align) { set(c); cr.selectFontFace("Sans", Cairo.FontSlant.NORMAL, Cairo.FontWeight.BOLD); cr.setFontSize(Math.max(8, size)); const ext = cr.textExtents(s); cr.moveTo(align === "center" ? x - ext.width / 2 : x, y); cr.showText(s); }
  };
}

// ---- The window --------------------------------------------------------------------------------
class Win {
  constructor(app) {
    this.store = loadStore(); this.user = null; this.signedIn = false; this.guestSave = NS.newSave();
    this.settings = fillSettings({});
    this.speaker = new Speaker(() => this.settings); this.audio = new Audio(this.settings);
    this.win = new Gtk.ApplicationWindow({ application: app, title: NAME, default_width: 1000, default_height: 780 });
    this.css = new Gtk.CssProvider();
    Gtk.StyleContext.add_provider_for_screen(Gdk.Screen.get_default(), this.css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION);
    const outer = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });
    this.stack = new Gtk.Stack({ vexpand: true });
    this.status = new Gtk.Label({ label: "", wrap: true, xalign: 0, margin: 8, selectable: true });
    this.status.get_style_context().add_class("status");
    outer.pack_start(this.stack, true, true, 0); outer.pack_start(this.status, false, false, 0);
    this.win.add(outer);
    this.win.connect("key-press-event", (_w, ev) => this.onKey(ev));
    this.win.connect("set-focus", (_w, widget) => this.onFocus(widget));
    this.win.connect("delete-event", () => { this.quit(); return false; });
    this.applyStyle();
    this.signInPage(true);
    this.win.show_all();
  }
  say(text, urgent, short) {
    if (!text) return;
    this.status.set_text(short || text);
    if (!this.settings.speech) return;
    this.speaker.say(text, urgent, this.settings.rate);
  }
  name(widget, name, desc) {
    const acc = widget.get_accessible();
    if (acc) { if (name) Atk.Object.prototype.set_name.call(acc, name); if (desc) Atk.Object.prototype.set_description.call(acc, desc); }
    if (desc) widget.set_tooltip_text(desc);
    return widget;
  }
  button(label, fn, desc, spoken) {
    const b = Gtk.Button.new_with_mnemonic(label);
    b.connect("clicked", () => { this.audio.play("click", 0, 0.5); fn(); });
    this.name(b, spoken || label.replace(/_/g, ""), desc);
    return b;
  }
  // A button whose words come from the game or the save: no mnemonic underscores.
  plain(label, fn, desc) { return this.button(label.replace(/_/g, "__"), fn, desc, label); }
  label(text, cls) { const l = new Gtk.Label({ label: text, wrap: true, xalign: 0 }); if (cls) l.get_style_context().add_class(cls); return l; }
  page(id, title, widgets, focus) {
    if (id !== "play") this.stopRound();
    const old = this.stack.get_child_by_name(id); if (old) this.stack.remove(old);
    const box = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, spacing: 8, margin: 18 });
    box.pack_start(this.label(title, "title"), false, false, 0);
    for (const w of widgets) if (w) box.pack_start(w, false, false, 0);
    const scroll = new Gtk.ScrolledWindow({ hscrollbar_policy: Gtk.PolicyType.NEVER }); scroll.add(box);
    this.stack.add_named(scroll, id); scroll.show_all(); this.stack.set_visible_child_name(id);
    for (const n of this.stack.get_children()) if (n !== scroll) this.stack.remove(n);
    this.pageCount = (this.pageCount || 0) + 1; this.pageId = id; this.backFn = null; this.digits = null; this.win.set_title(title.startsWith(NAME) ? title : title + " - " + NAME);
    if (focus) { this.quiet = true; focus.grab_focus(); this.quiet = false; }
  }
  onFocus(widget) {
    if (!widget || this.quiet || !this.settings.speech || !this.settings.speakMenus) return;
    const acc = widget.get_accessible(); let text = acc ? Atk.Object.prototype.get_name.call(acc) || "" : "";
    if (widget instanceof Gtk.CheckButton) text += widget.get_active() ? ", on" : ", off";
    if (widget instanceof Gtk.Scale) text += ", " + Math.round(widget.get_value());
    if (widget instanceof Gtk.ComboBox && widget.get_active_text) text += ", " + (widget.get_active_text() || "");
    const desc = acc ? Atk.Object.prototype.get_description.call(acc) : ""; if (desc) text += ". " + desc;
    if (text) { this.audio.play("click", 0, 0.3); this.speaker.say(text, true, this.settings.rate); }
  }
  applyStyle() {
    const size = this.settings.large ? 24 : 17;
    const colors = this.settings.contrast
      ? "window, scrolledwindow, viewport, box, label { background: #000; color: #fff; } button { background: #000; color: #ff0; border: 3px solid #ff0; } button:focus { background: #ff0; color: #000; } button label { background: transparent; color: inherit; }"
      : "window, viewport { background: #f4f7f3; } button { background: #ffffff; border: 2px solid #1f6f6b; border-radius: 14px; } button:focus { background: #ffe7a3; outline: 4px solid #1c71d8; } .status { background: #dcebe6; }";
    this.css.load_from_data(`* { font-size: ${size}px; } .title { font-size: ${size + 10}px; font-weight: bold; } button { padding: 10px; } .big { font-size: ${size + 4}px; font-weight: bold; } ${colors}`);
  }
  persist() { if (this.user) saveStore(this.store); }
  profile() { return this.user ? this.store.users[this.user] : null; }
  save() { const p = this.profile(); if (!p) return this.guestSave; p.save = NS.fixSave(p.save); return p.save; }
  entry(labelText, secret) {
    const box = new Gtk.Box({ spacing: 8 }), e = new Gtk.Entry({ visibility: !secret }), l = Gtk.Label.new_with_mnemonic(labelText);
    l.set_mnemonic_widget(e); this.name(e, labelText.replace(/_/g, "").replace(/:$/, ""));
    box.pack_start(l, false, false, 0); box.pack_start(e, true, true, 0); return [box, e];
  }
  combo(labelText, options, value, onChange) {
    const box = new Gtk.Box({ spacing: 8 }), c = new Gtk.ComboBoxText(), l = Gtk.Label.new_with_mnemonic(labelText);
    options.forEach(o => c.append_text(o)); c.set_active(value); l.set_mnemonic_widget(c); this.name(c, labelText.replace(/_/g, "").replace(/:$/, ""));
    c.connect("changed", () => onChange(c.get_active()));
    box.pack_start(l, false, false, 0); box.pack_start(c, false, false, 0); return [box, c];
  }
  // ---- pages shared with the phone and web app (pages.js)
  show(spec, here) {
    this.persist(); this.here = here;
    const text = spec.lines.map(l => { const w = this.label(l.head || l, l.head ? "big" : null); if (spec.reading) w.set_selectable(true); return w; });
    const buttons = spec.buttons.map(b => this.plain(b.label, () => this.doButton(b), b.desc));
    this.page(spec.id || here[0], spec.title, text.concat(buttons), buttons[0]);
    this.backFn = spec.back ? () => this.open(...spec.back) : spec.backAct ? () => this.job(spec.backAct) : null;
    this.digits = spec.digits ? spec.buttons : null;
    if (spec.music !== undefined) this.audio.music(spec.music);
    if (spec.sound) this.later(spec.soundWait, () => this.audio.play(spec.sound));
    if (spec.sayWait) this.speaker.stop();
    this.later(this.settings.sounds ? spec.sayWait : 0, () => this.say(spec.say, true, spec.short));
  }
  // A page may hold back its sound or its words, so they do not talk over each other. Leaving the page stops both.
  later(ms, fn) { if (!ms) { fn(); return; } const n = this.pageCount; GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => { if (n === this.pageCount) fn(); return false; }); }
  open(name, ...args) { if (name === "home") this.homePage(); else this.show(NS.PAGES[name](this.save(), ...args), [name, ...args]); }
  job(name) { if (name === "account") this.accountPage(); else if (name === "settings") this.settingsPage(); else this.signInPage(); }
  doButton(b) {
    if (b.sound) this.audio.play(b.sound);
    if ("tune" in b) { this.speaker.stop(); this.audio.stopMusic(); this.audio.music(b.tune, b.loud); if (b.tune && !this.settings.music) { this.say("Music is off. Press F4 to turn it on.", true); return; } }
    if (b.say) this.say(b.say, true, b.short);
    if (b.go) this.open(...b.go); else if (b.play) this.startGame(b.play[0], b.play[1]); else if (b.act) this.job(b.act);
  }
  homePage(greet) { this.show(NS.PAGES.home(this.save(), this.user, greet), ["home"]); this.backFn = null; }
  // ---- sign in
  nameTaken(n, except) { return Object.keys(this.store.users).some(k => k !== except && k.toLowerCase() === n.toLowerCase()); }
  badName(n, except) { return !n ? "Please type a name first." : n === "__proto__" || n.length > 40 ? "Please choose a shorter name." : this.nameTaken(n, except) ? "There is already a player called " + n + ". Choose another name, or sign in as " + n + "." : ""; }
  problem(text, entry) { this.audio.play("wrong"); this.say(text, true); if (entry) { this.quiet = true; entry.grab_focus(); this.quiet = false; } }
  signInPage(first) {
    this.signedIn = false; this.user = null; this.audio.music("river");
    const names = Object.keys(this.store.users).sort((a, b) => (b === this.store.last) - (a === this.store.last) || a.localeCompare(b));
    const people = names.map(n => this.plain("Play as " + n, () => this.signIn(n), (this.store.users[n].salt ? "Has a password. " : "") + NS.plural(NS.totalStars(NS.fixSave(this.store.users[n].save)), "star")));
    const fresh = this.button("_New player", () => this.newPlayerPage(), "Make a player to save your progress"), how = names.length ? "Choose your name to sign in, make a new player, or play as a guest." : "Make a new player to save your progress, or play as a guest.";
    this.page("signin", "Welcome to " + NAME, [this.label(NS.WELCOME), this.label(how), ...people, fresh, this.button("Play as a _guest", () => this.useProfile(null), "Nothing is saved"), this.button("_Help", () => this.helpPage()), this.button("_Quit", () => this.quit())], people[0] || fresh);
    this.say((first ? NAME + ". " + NS.WELCOME + " " : "") + how + " Use Tab or the arrow keys to move, and Enter to choose.", !first);
  }
  signIn(name) {
    const u = this.store.users[name]; if (!u.salt) { this.useProfile(name); return; }
    const [box, e] = this.entry("_Password:", true);
    const go = () => { if (hashPin(e.get_text(), u.salt) === u.hash) this.useProfile(name); else { e.set_text(""); this.problem("That password is not right. Try again.", e); } };
    e.connect("activate", go);
    this.page("password", "Password for " + name, [box, this.button("_Sign in", go), this.button("_Back", () => this.signInPage())], e); this.backFn = () => this.signInPage();
    this.say("Type the password for " + name + ", then press Enter.", true);
  }
  newPlayerPage(keepGuest) {
    const [nb, nm] = this.entry("Your _name:"), [pb, pin] = this.entry("_Password (you can leave it empty):", true), [pb2, pin2] = this.entry("_Type the password again:", true); nm.set_max_length(40);
    const back = () => this.signedIn ? this.accountPage() : this.signInPage();
    const go = () => {
      const n = nm.get_text().trim().replace(/\s+/g, " "), err = this.badName(n);
      if (err) { this.problem(err, nm); return; }
      if (pin.get_text() !== pin2.get_text()) { this.problem("The two passwords are not the same.", pin); return; }
      const salt = pin.get_text() ? GLib.uuid_string_random() : "";
      this.store.users[n] = { salt: salt, hash: salt ? hashPin(pin.get_text(), salt) : "", settings: keepGuest ? this.settings : fillSettings({}), save: keepGuest ? this.guestSave : NS.newSave() };
      this.useProfile(n, true);
    };
    for (const e of [nm, pin, pin2]) e.connect("activate", go);
    this.page("newplayer", "New player", [this.label("Your progress is saved on this computer only. If you forget a password, it cannot be found again."), nb, pb, pb2, this.button("_Make my player", go), this.button("_Back", back)], nm); this.backFn = back;
    this.say("New player. Type your name. A password is only needed if you want one. Then press Enter.", true);
  }
  changeNamePage() {
    const [nb, nm] = this.entry("New _name:"); nm.set_max_length(40); nm.set_text(this.user);
    const go = () => {
      const n = nm.get_text().trim().replace(/\s+/g, " "); if (n === this.user) { this.accountPage(); return; }
      const err = this.badName(n, this.user); if (err) { this.problem(err, nm); return; }
      this.store.users[n] = this.store.users[this.user]; delete this.store.users[this.user]; this.store.last = this.user = n; this.persist(); this.accountPage("Your name is now " + n + ".");
    };
    nm.connect("activate", go);
    this.page("rename", "Change my name", [nb, this.button("_Use this name", go), this.button("_Back", () => this.accountPage())], nm); this.backFn = () => this.accountPage();
    this.say("Type your new name, then press Enter.", true);
  }
  useProfile(name, fresh) {
    this.user = name; this.signedIn = true;
    if (name) { const u = this.store.users[name]; u.settings = fillSettings(u.settings); u.save = NS.fixSave(u.save); this.settings = u.settings; this.store.last = name; this.persist(); }
    else { this.settings = fillSettings({}); this.guestSave = NS.newSave(); }
    this.audio.settings = this.settings; this.audio.refreshMusic(); this.applyStyle(); this.audio.play("hello");
    this.homePage(name ? (fresh ? "Welcome, " + name + "!" : "Welcome back, " + name + "!") : "Hello, guest! Your progress will not be saved.");
  }
  // ---- playing a level
  startGame(gid, level) {
    this.stopRound();
    const R = NS.startRound(gid, level, { save: this.save(), difficulty: this.settings.difficulty, sayLanes: this.settings.sayLanes, rng: NS.makeRng((Date.now() ^ (Math.random() * 1e9)) >>> 0) });
    const da = new Gtk.DrawingArea({ height_request: 260, hexpand: true });
    da.connect("draw", (_w, cr) => { if (this.settings.pictures) NS.drawRound(R, cairoPen(cr), da.get_allocated_width(), da.get_allocated_height(), this.settings.contrast); cr.$dispose(); return false; });
    this.promptLabel = this.label(R.prompt, "big");
    this.grid = new Gtk.Grid({ row_spacing: 8, column_spacing: 8, column_homogeneous: true });
    const row = new Gtk.Box({ spacing: 8 });
    row.pack_start(this.button("_Repeat", () => this.act("repeat"), R.letters ? "F5" : "Key R or F5"), false, false, 0);
    if (R.hint) row.pack_start(this.button("Hin_t", () => this.act("hint"), R.letters ? "F6" : "Key H or F6"), false, false, 0);
    row.pack_start(this.button("_Stop and go back", () => this.leaveRound(), "Escape"), false, false, 0);
    this.page("play", R.title, [this.settings.pictures ? da : null, this.promptLabel, this.grid, row]); this.backFn = () => this.leaveRound();
    this.R = R; this.area = da; this.btns = []; this.shownVer = -1; this.ending = false; this.audio.music(null);
    const tune = gid === "test" ? "mesa" : NS.GAME[gid].music;
    if (tune) GLib.timeout_add(GLib.PRIORITY_DEFAULT, 600, () => { if (this.R === R) this.audio.music(tune); return false; });
    this.draw(true); this.say(NS.roundStart(R).map(e => e.say).join(" "), true);
    this.last = GLib.get_monotonic_time();
    if (!this.timer) this.timer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 25, () => this.tick());
  }
  tick() {
    if (!this.R) { this.timer = 0; return false; }
    const now = GLib.get_monotonic_time(), dt = Math.min(0.2, (now - this.last) / 1e6); this.last = now;
    this.run(NS.roundTick(this.R, dt)); this.draw();
    return true;
  }
  act(a) { if (!this.R) return; this.run(NS.roundKey(this.R, a)); this.draw(); }
  press(id) { if (!this.R) return; this.run(NS.roundPress(this.R, id)); this.draw(); }
  run(evs) { for (const e of evs) { if (e.sound) this.audio.play(e.sound, e.pan); if (e.say) this.say(e.say, e.urgent); } }
  draw(first) {
    const R = this.R; if (!R) return;
    if (this.promptLabel.get_text() !== R.prompt) this.promptLabel.set_text(R.prompt);
    if (R.ver !== this.shownVer) {
      this.shownVer = R.ver;
      const focused = this.btns.indexOf(this.win.get_focus());
      // The text of the label inside changes. (Button.set_label crashes GTK when a screen reader is on.)
      if (this.btns.length === R.buttons.length && this.btnCols === R.cols) R.buttons.forEach((b, i) => { const w = this.btns[i]; w._id = b.id; if (w._text.get_text() !== b.label) { w._text.set_text(b.label); this.name(w, b.label); } });
      else {
        for (const w of this.btns) this.grid.remove(w);
        this.btnCols = R.cols;
        this.btns = R.buttons.map((b, i) => {
          const w = new Gtk.Button({ hexpand: true, height_request: 56 }), l = new Gtk.Label({ label: b.label, wrap: true, justify: Gtk.Justification.CENTER }); w.add(l); w._text = l; w._id = b.id; this.name(w, b.label);
          w.connect("clicked", () => this.press(w._id));
          this.grid.attach(w, i % R.cols, Math.floor(i / R.cols), 1, 1); return w;
        });
        this.grid.show_all();
        if (this.btns.length && (first || focused >= 0)) { this.quiet = true; this.btns[0].grab_focus(); this.quiet = false; }
      }
    }
    if (this.area && this.settings.pictures) this.area.queue_draw();
    if (R.over && !this.ending) {
      this.ending = true; this.persist();
      GLib.timeout_add(GLib.PRIORITY_DEFAULT, 1500, () => { if (this.R === R) this.resultPage(R); return false; });
    }
  }
  stopRound() { this.R = null; }
  resultPage(R) { const spec = NS.PAGES.result(this.save(), R, !!this.user); spec.id = "result"; this.show(spec, ["result"]); }
  leaveRound() { const R = this.R; this.stopRound(); if (R && R.game !== "test") this.open("levels", R.game); else this.open("tests"); }
  // ---- account, settings, help
  accountPage(note) {
    const items = []; let text;
    if (this.user) {
      text = "You are signed in as " + this.user + ". Your progress saves by itself.";
      items.push(this.button("_Save now", () => { this.persist(); this.audio.play("gem"); this.say("Saved!", true); }), this.button("Change my _name", () => this.changeNamePage()), this.button("_Change my password", () => this.passwordPage()), this.button("S_witch player", () => this.signInPage()), this.button("_Make a new player", () => this.newPlayerPage()));
    } else {
      text = "You are playing as a guest, so nothing is saved yet. Make a player to keep your progress.";
      items.push(this.button("_Make a player and keep my progress", () => this.newPlayerPage(true)), this.button("Sign _in", () => this.signInPage()));
    }
    items.push(this.button("_Back", () => this.homePage()));
    this.page("account", "Sign in and save progress", [this.label(text), ...items], items[0]); this.backFn = () => this.homePage();
    this.say((note ? note + " " : "") + "Sign in and save progress. " + text, true);
  }
  passwordPage() {
    const u = this.store.users[this.user];
    const [ob, old] = this.entry("_Old password:", true), [pb, pin] = this.entry("_New password (empty for none):", true), [pb2, pin2] = this.entry("_Type the new password again:", true);
    const ok = this.button("C_hange password", () => {
      if (u.salt && hashPin(old.get_text(), u.salt) !== u.hash) { this.audio.play("wrong"); this.say("The old password is not right.", true); return; }
      if (pin.get_text() !== pin2.get_text()) { this.audio.play("wrong"); this.say("The two new passwords are not the same.", true); return; }
      u.salt = pin.get_text() ? GLib.uuid_string_random() : ""; u.hash = u.salt ? hashPin(pin.get_text(), u.salt) : "";
      saveStore(this.store); this.accountPage(u.salt ? "Your new password is saved." : "Your password is removed.");
    });
    this.page("password2", "Change my password", (u.salt ? [ob] : []).concat([pb, pb2, ok, this.button("_Back", () => this.accountPage())]), u.salt ? old : pin); this.backFn = () => this.accountPage();
    this.say("Change your password. " + (u.salt ? "Type your old password first." : "Type a new password, twice."), true);
  }
  settingsPage() {
    const st = this.settings;
    const check = (label, key, after) => { const c = Gtk.CheckButton.new_with_mnemonic(label); c.set_active(!!st[key]); this.name(c, label.replace(/_/g, "")); c.connect("toggled", () => { st[key] = c.get_active(); this.persist(); if (after) after(); this.audio.play("click"); }); return c; };
    const scale = (label, key, lo, hi, after) => { const box = new Gtk.Box({ spacing: 8 }), sc = Gtk.Scale.new_with_range(Gtk.Orientation.HORIZONTAL, lo, hi, 5); sc.set_value(st[key]); sc.set_hexpand(true);
      const l = Gtk.Label.new_with_mnemonic(label); l.set_mnemonic_widget(sc); this.name(sc, label.replace(/_/g, "").replace(/:$/, ""));
      sc.connect("value-changed", () => { st[key] = Math.round(sc.get_value()); this.persist(); if (after) after(); }); box.pack_start(l, false, false, 0); box.pack_start(sc, true, true, 0); return box; };
    const names = Object.keys(NS.DIFFICULTY);
    const [dbox, combo] = this.combo("_Speed of the listening games:", names.map(n => n + (n === "Easy" ? ", slower" : n === "Hard" ? ", faster" : "")), names.indexOf(st.difficulty), v => { st.difficulty = names[v]; this.persist(); this.say("Speed: " + st.difficulty + ".", true); });
    const who = Object.keys(NS.NALVoice.VOICES), [vbox] = this.combo("Voice, _who talks:", who.map(k => NS.NALVoice.VOICES[k]), who.indexOf(st.voice), v => { st.voice = who[v]; this.persist(); this.say("Hello, my name is " + NS.NALVoice.VOICES[st.voice].split(",")[0] + ". I will read to you.", true); });
    this.page("settings", "Settings", [dbox, check("Say left, middle and _right in the listening games", "sayLanes"),
      check("The app's own _voice", "speech", () => { if (!st.speech) this.speaker.stop(); }), vbox, check("Read _buttons aloud as I move", "speakMenus"), scale("Voice s_peed:", "rate", 90, 300),
      check("Sound _effects", "sounds"), scale("Effects _volume:", "effectsVolume", 0, 100), check("_Music", "music", () => this.audio.refreshMusic()), scale("M_usic volume:", "musicVolume", 0, 100, () => this.audio.musicVolume()),
      check("Show p_ictures", "pictures"), check("_Large text", "large", () => this.applyStyle()), check("_High contrast", "contrast", () => this.applyStyle()),
      this.label(this.user ? "Settings are saved for " + this.user + "." : "You are a guest: settings are not saved."), this.button("_Back", () => this.homePage())], combo); this.backFn = () => this.homePage();
    this.say("Settings. Game speed, voice, sounds, music, pictures and text size. Press Escape when you are done.", true);
  }
  helpPage() { this.show(NS.PAGES.help(this.save(), !this.signedIn), ["help"]); }
  // ---- keys
  keyName(ev) { return Gdk.keyval_name(ev.get_keyval()[1]) || ""; }
  onKey(ev) {
    const name = this.keyName(ev), st = this.settings;
    if (name === "F1") { if (this.pageId !== "help") this.helpPage(); return true; }
    if (name === "F2") { st.speech = !st.speech; this.persist(); if (!st.speech) this.speaker.stop(); this.speaker.say(st.speech ? "Voice on." : "Voice off.", true, st.rate); return true; }
    if (name === "F3") { st.sounds = !st.sounds; this.persist(); this.say(st.sounds ? "Sound effects on." : "Sound effects off.", true); return true; }
    if (name === "F4") { st.music = !st.music; this.persist(); this.audio.refreshMusic(); this.say(st.music ? "Music on." : "Music off.", true); return true; }
    if (name === "Escape") {
      this.speaker.stop(); if (this.backFn) this.backFn();
      return true;
    }
    if (this.win.get_focus() instanceof Gtk.Entry) return false;
    if (this.digits && /^(KP_)?[1-9]$/.test(name)) { const b = this.digits[name.slice(-1) - 1]; if (b && b.sound) this.audio.play(b.sound); else if (b && b.digit) this.doButton(b); return true; }
    if (this.pageId === "play" && this.R) {
      if (ev.get_state()[1] & (Gdk.ModifierType.CONTROL_MASK | Gdk.ModifierType.MOD1_MASK)) return false;
      const R = this.R; let a = null;
      if (name === "F5") a = "repeat"; else if (name === "F6") a = "hint";
      else if ((R.game === "rice" || R.game === "lacrosse") && /^(Left|Right|Down)$/.test(name)) a = name.toLowerCase();
      else if (R.game === "snake" && name === "space") a = "space";
      else if (/^(KP_)?[1-9]$/.test(name)) a = name.slice(-1);
      else if (/^[a-zA-Z]$/.test(name)) { const k = name.toLowerCase(); a = R.letters ? k : k === "r" ? "repeat" : k === "h" ? "hint" : null; }
      if (a) { this.act(a); return true; }
    }
    return false;
  }
  quit() { this.stopRound(); this.audio.stopAll(); this.speaker.close(); this.persist(); this.win.destroy(); }
}

// A check for tests: open every page on a hidden screen, play every game, then quit.
function selfTest(w) {
  const fail = m => { printerr("SELFTEST FAIL " + m); System.exit(3); }, part = GLib.getenv("NATIVE_AMERICAN_LIFE_SELFTEST");
  const settle = () => { while (Gtk.events_pending()) Gtk.main_iteration(); }; let n = 0;
  try {
    w.useProfile(null);
    if (part === "pages") {
      const seen = new Set(), todo = [["home"]], count = {};
      while (todo.length) {
        const go = todo.pop(), id = JSON.stringify(go); if (seen.has(id)) continue; seen.add(id);
        // A few of each kind of page: tests/test_engine.js opens every one.
        count[go[0]] = (count[go[0]] || 0) + 1; if (count[go[0]] > 4 && go[0] !== "topic") continue;
        w.open(...go); settle(); n++; for (const b of NS.PAGES[go[0]](w.save(), ...go.slice(1)).buttons) if (b.go) todo.push(b.go);
      }
      w.open("storyend", "zit-iktomi-and-the-ducks"); settle(); count.storyend = 1;
      for (const k in NS.PAGES) if (!count[k] && k !== "result" && k !== "help") fail("page never opened: " + k);
    } else if (part === "games") {
      for (const g of NS.GAMES) for (const L of [1, 200]) { w.startGame(g.id, L); for (let i = 0; i < 6; i++) { w.tick(); settle(); } for (const k of ["repeat", "hint", "1", "left", "space", "a"]) w.act(k); n++; }
      w.leaveRound(); w.startGame("trivia", 1); const T = w.R; while (!T.over) { const q = T.qs[T.qi]; w.press(String(q.choices.indexOf(q.a))); }
      w.resultPage(T); if (w.save().games.trivia.unlocked !== 2) fail("trivia did not open level 2");
      w.startGame("test", "all"); w.leaveRound(); if (w.pageId !== "tests") fail("tests page");
    } else {
      w.accountPage(); w.settingsPage(); w.helpPage(); w.newPlayerPage(true); w.signInPage();
      // A real player with a password, saved and read back.
      w.store.users["Test Person"] = { salt: "s", hash: hashPin("pw", "s"), settings: {}, save: NS.newSave() }; w.signInPage(); w.signIn("Test Person"); w.useProfile("Test Person"); w.open("cook", "stew", 7); w.changeNamePage(); w.passwordPage(); w.accountPage();
      const back = loadStore().users["Test Person"]; if (!back || back.save.cooked[0] !== "stew") fail("not saved"); n = 8;
    }
    print("SELFTEST OK " + part + " " + n);
    w.quit();
  } catch (e) { fail(e + "\n" + e.stack); }
}
// A second check: the real voices, played into nowhere.
function voiceTest(w) {
  const sp = w.speaker, t0 = () => GLib.get_monotonic_time() / 1000, began = t0(); let step = 0, t = 0, first = 0;
  GLib.timeout_add(GLib.PRIORITY_DEFAULT, 20, () => {
    const fail = m => { print("VOICE FAILED " + m + " said " + JSON.stringify(sp.said)); w.quit(); return false; };
    if (t0() - began > 45000) return fail("too slow, step " + step);
    if (step === 0 && sp.kind) { if (sp.kind !== "natural") return fail("not Piper"); w.settings.voice = "joe"; sp.said = []; sp.say("Welcome. This is Joe, and he reads a whole sentence.", true); w.settings.voice = "kristin"; sp.say("Now Kristin reads another whole sentence.", false); step = 1; }
    else if (step === 1 && sp.said.length === 2) { sp.said = []; for (let i = 0; i < 60; i++) sp.say("Line number " + i + " that nobody waits for.", true); t = t0(); sp.say("Middle.", true); step = 2; }
    else if (step === 2 && sp.said.indexOf("Middle!") >= 0) { first = t0() - t; if (sp.said.length > 3) return fail("old lines were not dropped"); sp.said = []; t = t0(); sp.say("Middle.", true); step = 3; }
    else if (step === 3 && sp.said.length) { const again = t0() - t; if (sp.failed) return fail(sp.failed + " pieces failed"); print("VOICE OK Piper, both voices, a new word in " + Math.round(first) + " ms, a known word in " + Math.round(again) + " ms"); w.quit(); return false; }
    return true;
  });
}
const app = new Gtk.Application({ application_id: APP_ID, flags: Gio.ApplicationFlags.FLAGS_NONE });
let main = null;
app.connect("activate", () => {
  if (main) { main.win.present(); return; }
  main = new Win(app);
  if (GLib.getenv("NATIVE_AMERICAN_LIFE_VOICETEST")) voiceTest(main);
  if (GLib.getenv("NATIVE_AMERICAN_LIFE_SELFTEST")) GLib.timeout_add(GLib.PRIORITY_DEFAULT, 500, () => { selfTest(main); return false; });
});
app.run([System.programInvocationName].concat(ARGV));
