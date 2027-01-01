// SPDX-License-Identifier: AGPL-3.0-or-later
// A robot plays every level of all twelve games and every test, opens every
// page, and checks the facts lists, saving, quests and achievements.
// Run: node tests/test_engine.js
const fs = require("fs"), path = require("path");
const W = path.join(__dirname, "..", "www"), FILES = ["nations.js", "library.js", "healing.js", "leaders.js", "stories.js", "engine.js", "pages.js", "sounds.js", "voice.js"];
const K = (0, eval)(FILES.map(f => fs.readFileSync(path.join(W, f), "utf8")).join("\n;\n") + "\n;({ NATIONS, PEOPLE, PLACES, THINGS, WORDS, REGIONS, TOPICS, TRIVIA, TRUEFALSE, RECIPES, STORIES, TESTS, POOL, GAMES, LEVELS, ACHIEVEMENTS, PAGES, startRound, roundStart, roundPress, roundKey, roundTick, newSave, fixSave, dailyQuests, questsFor, totalStars, totalLevels, makeRng, dress, SK, MUSIC_LESSONS, TUNES, INSTRUMENTS, REMEDIES, FAMILIES, OLD_SONGS, GROUP_NOTES, CHIEFS, ANIMALS, NALVoice })");
let fails = 0; const ok = (c, m) => { if (!c) { fails++; if (fails < 40) console.log("FAIL " + m); } };
const bad = t => /undefined|NaN|\[object|\.\.|\?\.| ,|  /.test(t);
const heard = new Set();
function check(evs, where) { for (const e of evs) { ok(e && (e.say || e.sound), "event " + where); if (e.sound) { heard.add(e.sound); ok(K.SK.SOUND_NAMES.includes(e.sound), "no sound " + e.sound); } if (e.say) ok(!bad(e.say), "text: " + e.say + " @ " + where); } }
// Data.
const twice = (l, what) => { const s = new Set(); for (const x of l) { ok(!s.has(x.toLowerCase()), what + " twice: " + x); s.add(x.toLowerCase()); } };
twice(K.NATIONS.map(n => n.id), "nation"); twice(K.NATIONS.map(n => n.known), "known"); twice(K.PEOPLE.map(p => p.name), "person"); twice(K.THINGS.map(t => t.a), "thing"); twice(K.THINGS.map(t => t.b), "thing text"); twice(K.WORDS.map(w => w.w), "word"); twice(K.PLACES.map(p => p.name), "place"); twice(K.TRIVIA.map(t => t.q), "question"); twice(K.TRUEFALSE.map(t => t.q), "statement"); twice(K.STORIES.map(s => s.id), "story");
for (const n of K.NATIONS) ok(K.REGIONS[n.region], "region " + n.region);
for (const t of K.TRIVIA) ok(t.wrong.length >= 3 && !t.wrong.includes(t.a) && new Set(t.wrong).size === t.wrong.length, "wrong answers: " + t.q);
for (const w of K.WORDS) ok(/^[a-z ]+$/.test(w.w), "word " + w.w);
for (const q of K.POOL) for (let i = 0; i < 6; i++) { const d = K.dress(q, 4, K.makeRng(i)); ok(d.choices.length === 4 && new Set(d.choices).size === 4 && d.choices.includes(d.a), "choices: " + q.q + " " + d.choices); }
// Play.
function solve(R) {
  let guard = 0; check(K.roundStart(R), R.title);
  while (!R.over && guard++ < 30000) {
    let e = [];
    if (R.game === "match") {
      const open = R.cards.filter(c => !c.done), known = open.filter(c => c.known); let two = null; const by = {};
      for (const c of known) { if (by[c.pair]) two = [by[c.pair], c]; by[c.pair] = c; }
      if (two && !R.first) e = K.roundPress(R, String(two[0].n)).concat(K.roundPress(R, String(two[1].n)));
      else { const c = R.first ? known.find(x => x !== R.first && x.pair === R.first.pair) || open.find(x => !x.known && x !== R.first) : open.find(x => !x.known); e = K.roundPress(R, String(c.n)); c.known = true; }
      K.roundTick(R, 3);
    } else if (R.game === "moccasin") e = K.roundPress(R, String(R.qs[R.qi].end));
    else if (R.game === "spell") e = K.roundKey(R, R.target[R.have.length]);
    else if (R.game === "rice") { e = K.roundTick(R, 0.05); const it = R.falling.slice().sort((a, b) => b.t - a.t).find(x => !x.rock), rock = R.falling.find(x => x.rock && x.lane === R.boat); if (!R.over) { if (it && it.lane !== R.boat) e = e.concat(K.roundPress(R, String(it.lane))); else if (!it && rock) e = e.concat(K.roundPress(R, String((rock.lane + 1) % 3))); } }
    else if (R.game === "drum") { e = K.roundTick(R, 0.05); if (R.phase === "play" && !R.over) e = e.concat(K.roundPress(R, String(R.seq[R.pos]))); }
    else if (R.game === "snake") { e = R.phase === "ready" ? K.roundKey(R, "space") : K.roundTick(R, 0.05); if (R.phase === "swing" && R.power === 10) e = e.concat(K.roundKey(R, "space")); }
    else if (R.game === "lacrosse") { e = R.t === 0 ? K.roundPress(R, "0") : []; e = e.concat(K.roundTick(R, 0.05)); if (R.phase === "shoot") e = e.concat(K.roundPress(R, String([0, 1, 2].find(l => !R.guard.includes(l))))); }
    else { const q = R.qs[R.qi]; ok(q.choices.includes(q.a) && !bad(q.q), "question " + q.q); if (R.hint && R.qi === 0) check(K.roundKey(R, "hint"), "hint"); e = K.roundPress(R, String(q.choices.indexOf(q.a))); }
    check(e, R.title);
  }
}
const save = K.newSave(), sets = {};
for (const g of K.GAMES) for (let L = 1; L <= K.LEVELS; L++) {
  ok(save.games[g.id].unlocked === L, g.id + " unlocked before " + L);
  const R = K.startRound(g.id, L, { save, difficulty: ["Easy", "Normal", "Hard"][L % 3], rng: K.makeRng(L * 13 + g.id.length) });
  const key = R.qs && g.id !== "moccasin" ? R.qs.map(q => q.q).sort().join("|") : R.words ? R.words.map(w => w.w).sort().join("|") : g.id === "match" ? R.cards.map(c => c.face).sort().join("|") : null;
  if (key) { (sets[g.id] = sets[g.id] || new Set()).add(key); if (R.qs) ok(new Set(R.qs.map(q => q.q)).size === R.qs.length, g.id + " " + L + " asks twice"); }
  solve(R); ok(R.over && R.passed && R.stars >= (g.id === "rice" ? 2 : 3), g.id + " level " + L + ": " + R.summary);
  ok(R.buttons.every(b => b.label), "buttons");
}
for (const g in sets) console.log(g + ": " + sets[g].size + " different levels of " + K.LEVELS);
for (const t of K.TESTS) { const R = K.startRound("test", t.id, { save, rng: K.makeRng(9) }); ok(R.qs.length === (t.id === "all" ? 40 : 20), t.id + " has " + R.qs.length); solve(R); ok(R.grade === "A" && save.tests[t.id] === 100, "test " + t.id); check([{ say: K.PAGES.result(save, R).say }], "result"); }
// Every page, reached by following every button from home.
const seen = new Set(), todo = [["home"]]; let pages = 0;
while (todo.length) {
  const go = todo.pop(), id = JSON.stringify(/^story(end|favorite)?$/.test(go[0]) ? go.slice(0, 3 - (go[0] === "storyend")) : go); if (seen.has(id)) continue; seen.add(id); pages++;
  ok(K.PAGES[go[0]], "page " + id); const p = K.PAGES[go[0]](save, ...go.slice(1));
  ok(p.title && p.say, "page words " + id); if (!/^story(favorite)?$/.test(go[0])) check([{ say: p.say }], id); ok(p.buttons.length, "buttons " + id);
  if (p.music) ok(K.SK.MUSIC_NAMES.includes(p.music), "music " + p.music);
  for (const l of p.lines) ok(typeof (l.head || l) === "string" && !/undefined/.test(l.head || l), "line " + id);
  for (const b of p.buttons) { ok(b.label && (b.go || b.play || b.act || b.sound || b.say || "tune" in b), "button " + b.label); if (b.sound) ok(K.SK.SOUND_NAMES.includes(b.sound), "sound " + b.sound); if (b.tune) ok(K.SK.MUSIC_NAMES.includes(b.tune), "tune " + b.tune); if (b.go) todo.push(b.go); if (b.play && b.play[0] !== "test") ok(K.GAMES.some(g => g.id === b.play[0]), "play"); }
  if (p.back) todo.push(p.back);
}
// Songs from long ago: every one has notes, sounds right to the end, and is reached by its page.
twice(K.OLD_SONGS.map(x => x.name), "song"); ok(save.songs.length === K.OLD_SONGS.length, "songs opened");
for (const x of K.OLD_SONGS) { ok(K.SK.MUSIC_NAMES.includes(x.id), "song notes " + x.id); const b = K.SK.makeMusic(x.id), sec = b.l.length / 48000, peak = b.l.reduce((a, v) => Math.max(a, Math.abs(v)), 0); ok(sec > 15 && sec < 75 && peak > 0.25 && peak < 0.93 && b.l.every(Number.isFinite), "song " + x.id + " " + sec.toFixed(1) + " s, peak " + peak.toFixed(2)); }
for (const g in K.GROUP_NOTES) ok(K.STORIES.some(s => s.group === g), "note for no group " + g); ok(K.STORIES.filter(s => s.shelf === "children").length === 40, "children's stories");
// Chiefs and animals: every one is read, has real words, and its story exists.
twice(K.CHIEFS.map(x => x.name), "chief"); twice(K.ANIMALS.map(x => x.name), "animal"); ok(save.chiefs.length === K.CHIEFS.length && save.animals.length === K.ANIMALS.length, "all chiefs and animals read");
for (const c of K.CHIEFS) ok(c.nation && c.years && c.facts.length >= 4 && c.facts.every(f => /\.$/.test(f)), "chief " + c.id); for (const a of K.ANIMALS) ok(a.means.length && a.means.every(m => m.length === 2 && m[0] && /\.$/.test(m[1])), "animal " + a.id);
for (const x of [...K.CHIEFS, ...K.ANIMALS]) if (x.story) ok(K.STORIES.some(s => s.id === x.story), "no story " + x.story);
{ const o = K.newSave(); delete o.chiefs; delete o.animals; const f = K.fixSave(o); ok(K.PAGES.chiefs(f).say.includes("read 0 of") && K.PAGES.animal(f, "owl").say && f.animals.length === 1, "old save, chiefs and animals"); }
// The voices: every page can be said in short pieces, with nothing lost, and years are said as people say them.
{ const sp = t => K.NALVoice.split(t).join(" | "), is = (t, want) => ok(sp(t) === want, "spoken: " + sp(t));
  is("Middle", "Middle!"); is("M", "M!"); is("The Haida and the Shoshones met the Dine there.", "The Hyda and the Shoh-shoh-nees met the Dinneh there."); is("He was born in 1840 in the valley.", "He was born in eighteen forty in the valley."); is("The late 1880s and 1700s were hard.", "The late eighteen eighties and seventeen hundreds were hard."); is("It was 1905 or 2008 or 2022, with 1,000 people.", "It was nineteen oh five or two thousand eight or twenty twenty-two, with 1,000 people."); is("He met Dr. Smith and E. Pauline Johnson there. Then he left them.", "He met Dr. Smith and E. Pauline Johnson there. | Then he left them.");
  let most = 0; const letters = t => t.replace(/[^A-Za-z]/g, ""), all = K.STORIES.flatMap((s, i) => s.pages.map((_p, n) => K.PAGES.story(K.newSave(), s.id, n).say)).concat(Object.keys(K.PAGES).filter(k => ["home", "help", "library", "chiefs", "animals", "progress"].includes(k)).map(k => K.PAGES[k](save).say), K.CHIEFS.map(c => K.PAGES.chief(save, c.id).say), K.ANIMALS.map(a => K.PAGES.animal(save, a.id).say));
  for (const t of all) { const p = K.NALVoice.split(t); most = Math.max(most, p.length); ok(p.every(x => x.length < 330 && /[A-Za-z0-9]/.test(x)), "piece length " + Math.max(...p.map(x => x.length))); ok(letters(K.NALVoice.split(t, true).join("")) === letters(t), "words lost: " + t.slice(0, 80)); }
  ok(most < 400, "a page has " + most + " pieces, more than the helper keeps"); console.log("voices: " + all.length + " pages cut up, the longest has " + most + " pieces"); }
// The listening game: right and wrong answers, always four different choices with the right one among them.
for (let i = 0; i < 300; i++) { const p = K.PAGES.earquiz(save), c = p.buttons.filter(b => b.go && b.go[0] === "earanswer"), id = c[0].go[1], x = K.INSTRUMENTS.find(y => y.id === id); ok(new Set(c.map(b => b.label)).size === 4 && c.some(b => b.go[2] === id) && p.sound === x.sound, "listening game"); const n = save.earRight, a = K.PAGES.earanswer(save, id, id); ok(save.earRight === n + 1 && a.sound === "right" && !bad(a.say), "right answer"); const w = c.find(b => b.go[2] !== id).go, z = K.PAGES.earanswer(save, ...w.slice(1)); ok(save.earRight === n + 1 && z.sound === "wrong" && !bad(z.say), "wrong answer"); }
twice(K.INSTRUMENTS.map(x => x.name), "instrument"); twice(K.INSTRUMENTS.map(x => x.sound), "instrument sound"); twice(K.RECIPES.map(x => x.id), "recipe"); twice(K.REMEDIES.map(x => x.name), "remedy");
for (const x of K.INSTRUMENTS) ok(K.FAMILIES[x.family], "family " + x.family); for (const r of K.REMEDIES) ok(r.then && r.now && r.safe.length > 20 && K.PAGES.remedy(save, r.id).lines[0].startsWith("Safety"), "remedy " + r.id);
for (const n of K.SK.SOUND_NAMES.filter(n => K.INSTRUMENTS.some(x => x.sound === n))) { const s = K.SK.makeSound(n), m = s.l.reduce((a, v) => Math.max(a, Math.abs(v)), 0), tail = Math.abs(s.l[s.l.length - 1]); ok(m > 0.12 && m <= 0.93 && tail < 0.03 && s.l.every(Number.isFinite), "sound " + n + " peak " + m.toFixed(2) + " tail " + tail.toFixed(3)); }
ok(save.instruments.length === K.INSTRUMENTS.length && save.remedies.length === K.REMEDIES.length, "all instruments and remedies"); { const o = K.newSave(); delete o.instruments; delete o.remedies; delete o.earRight; const f = K.fixSave(o); ok(f.earRight === 0 && K.PAGES.instruments(f).say && K.PAGES.remedies(f).say, "old save, new parts"); }
ok(save.storiesRead.length === K.STORIES.length && save.cooked.length === K.RECIPES.length && save.topicsRead.length === K.TOPICS.length, "all learning done");
const missing = K.ACHIEVEMENTS.filter(a => !save.achievements.includes(a.id)).map(a => a.id); ok(missing.join() === "streak3,streak7,streak30,beads100", "missing achievements " + missing);
ok(save.daily.quests.every(q => q.done), "quests done " + JSON.stringify(save.daily.quests)); ok(K.totalLevels(save) === 2400, "levels " + K.totalLevels(save));
// The story library: every story is on a shelf, and found by group, nation, book and letter.
for (const k of ["group", "people", "book"]) { const all = new Set(K.STORIES.map(s => s[k])); let n = 0; for (const v of all) n += K.PAGES.storylist(save, k, v).buttons.length - 1; ok(n === K.STORIES.length, k + " lists hold " + n); }
for (const s of K.STORIES) { ok(["children", "history", "myths", "other"].includes(s.shelf) && s.group && s.people && s.pages.every(p => p.length && p.every(t => t && !/undefined|Project Gutenberg|\[Illus/.test(t))), "story " + s.id); ok(K.STORIES.filter(x => x.group === s.group).every(x => x.shelf === s.shelf), "group on two shelves " + s.group); }
{ const s = K.newSave(), id = K.STORIES[0].id; K.PAGES.story(s, id, 2); ok(K.PAGES.stories(s).buttons[0].label.startsWith("Keep reading"), "keep reading"); K.PAGES.storyfavorite(s, id, 2); ok(s.favorites[0] === id && K.PAGES.storylist(s, "favorites", "").buttons.length === 2, "favorite"); K.PAGES.storyfavorite(s, id, 2); ok(!s.favorites.length, "not favorite"); const old = K.newSave(); delete old.favorites; delete old.lastStory; ok(K.PAGES.stories(K.fixSave(old)).say, "old save"); }
// Losing, broken saves, quests by day.
for (const g of ["trivia", "truth", "whoami", "lands", "count"]) { const s = K.newSave(), R = K.startRound(g, 1, { save: s, rng: K.makeRng(5) }); while (!R.over) { const q = R.qs[R.qi]; K.roundPress(R, String((q.choices.indexOf(q.a) + 1) % q.choices.length)); } ok(!R.passed && s.games[g].unlocked === 1 && !bad(K.PAGES.result(s, R).say), g + " can be lost"); }
for (const g of ["rice", "snake", "lacrosse"]) { const R = K.startRound(g, 60, { save: K.newSave(), rng: K.makeRng(5) }); for (let i = 0; i < 9000 && !R.over; i++) { check(K.roundTick(R, 0.05), g); if (g === "snake" && R.phase === "swing" && R.power === 1) K.roundPress(R, "throw"); } ok(R.over && !R.passed, g + " can be lost"); }
for (const x of [null, 5, {}, { games: { trivia: { unlocked: 999 } }, tests: [], cooked: {} }]) { const s = K.fixSave(x); ok(s.games.trivia.unlocked <= 200 && Array.isArray(s.cooked) && K.PAGES.home(s).say && K.PAGES.progress(s).say, "fixSave"); }
const kinds = new Set(); for (let d = 1; d <= 28; d++) kinds.add(JSON.stringify(K.questsFor("2027-02-" + String(d).padStart(2, "0")))); ok(kinds.size > 20, "quests change: " + kinds.size);
for (let d = 0; d < 366; d++) ok(K.questsFor(new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10)).every(q => q.target <= 2 && q.stat !== "test"), "the daily quests are easy");
{ const s = K.newSave(), hard = have => ({ date: "2027-01-01", games: {}, allDone: false, quests: [{ text: "Earn 10 stars", stat: "stars", target: 10, have: have, done: false }] }); s.daily = hard(0); ok(K.dailyQuests(s, "2027-01-01").quests.length === 3, "old quests are changed"); s.daily = hard(4); ok(K.dailyQuests(s, "2027-01-01").quests[0].have === 4, "begun quests stay"); }
console.log(fails ? fails + " problems" : "OK: 2400 levels, " + K.TESTS.length + " tests, " + pages + " pages, " + K.NATIONS.length + " nations, " + K.PEOPLE.length + " people, " + K.POOL.length + " questions, " + K.TRUEFALSE.length + " statements, " + K.WORDS.length + " words, " + K.TOPICS.reduce((n, t) => n + t.facts.length, 0) + " facts, " + K.STORIES.length + " stories, " + K.ACHIEVEMENTS.length + " achievements, " + K.RECIPES.length + " recipes, " + K.INSTRUMENTS.length + " instruments, " + K.REMEDIES.length + " remedies, " + K.OLD_SONGS.length + " songs, " + K.CHIEFS.length + " chiefs, " + K.ANIMALS.length + " animals");
process.exit(fails ? 1 : 0);
