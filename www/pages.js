// SPDX-License-Identifier: AGPL-3.0-or-later
// Native American Life: every page that is the same in all the apps.
// PAGES.name(save, ...) returns { title, lines, buttons, say, back, music }.
// A line is text, or { head: text }. A button is { label, desc } and one of:
//   go: [page, ...]   play: [game, level]   act: a job for the app (sign in, settings)
//   sound: name       tune: name            say: text to speak
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
"use strict";
function dayNumber(d) { d = d || new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }
function factOfDay(d) { var all = []; TOPICS.forEach(function (t) { all = all.concat(t.facts); }); return inOrder(all, "facts")[dayNumber(d) % all.length]; }
function listWords(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
function article(name) { return /^[AEIOU]/i.test(name) ? "an" : "a"; }
function back(to, label) { return { label: label || "Back", go: to }; }
var WELCOME = "Hello, and welcome. North America is the home of many nations, each with its own language, stories and ways of living.";

var SHELVES = {
  history: { name: "History and true lives", about: "True stories of leaders, childhood, school days and long ago, told by people who knew them." },
  myths: { name: "Myths and legends", about: "How the world came to be, spirits, monsters, stars and storms." },
  other: { name: "Animal tales and other stories", about: "Tricksters, talking animals, and stories of family and village life." }
};
function onShelf(k) { return STORIES.filter(function (s) { return s.shelf === k; }); }
function sortTitle(s) { return s.title.replace(/^(The|An?) /, ""); }
function storiesIn(save, kind, v) {
  if (kind === "favorites" || kind === "read") return (kind === "read" ? save.storiesRead : save.favorites).map(function (id) { return STORY[id]; }).filter(Boolean);
  if (kind === "letter") return STORIES.filter(function (s) { return sortTitle(s)[0] === v; }).sort(function (a, b) { return sortTitle(a) < sortTitle(b) ? -1 : 1; });
  return STORIES.filter(function (s) { return s[kind] === v; });
}

var PAGES = {
  home: function (save, who, greet) {
    var q = dailyQuests(save).quests, done = q.filter(function (g) { return g.done; }).length;
    var sum = totalStars(save) + " stars, " + save.beads + " beads, " + save.achievements.length + " of " + ACHIEVEMENTS.length + " achievements. Daily quests: " + done + " of 3 done" + (save.streak ? ", streak " + plural(save.streak, "day") : "") + ".";
    var fact = "Fact of the day: " + factOfDay();
    return { title: who ? "Native American Life: " + who : "Native American Life", music: "river", lines: [{ head: sum }, fact], back: null, buttons: [
      { label: "Games", go: ["games"], desc: "Twelve games with 200 levels each" }, { label: "Daily quests", go: ["quests"], desc: done + " of 3 done today" },
      { label: "Story library", go: ["stories"], desc: STORIES.length + " stories: history, myths, and other stories" }, { label: "Culture library", go: ["library"], desc: "Facts, nations, people and place names" },
      { label: "Tests", go: ["tests"], desc: "Ten tests with grades" }, { label: "Cooking lessons", go: ["cooking"], desc: RECIPES.length + " lessons, step by step" }, { label: "Music room", go: ["music"], desc: "Lessons, tunes, and a flute to play" },
      { label: "Achievements", go: ["achievements"] }, { label: "My progress", go: ["progress"] }, { label: "Sign in and save progress", act: "account" }, { label: "Settings", act: "settings" }, { label: "Help", go: ["help"] }, { label: who ? "Sign out" : "Sign in", act: "signin" }],
      say: (greet ? greet + " " : "") + sum + " " + fact + " Choose games, the story library, the culture library, tests, cooking or music." };
  },
  // ---- games
  games: function (save) {
    return { title: "Games", music: "river", back: ["home"], lines: ["Each game has 200 levels. Finish a level to open the next one."], say: "Games. Twelve games, with 200 levels each. Choose one.",
      buttons: GAMES.map(function (g) { return { label: g.name + ": level " + save.games[g.id].unlocked + " of " + LEVELS + ", " + plural(gameStars(save, g.id), "star"), desc: g.about, go: ["levels", g.id] }; }).concat([back(["home"])]) };
  },
  levels: function (save, gid) {
    var G = GAME[gid], g = save.games[gid], b = [{ label: "Play level " + g.unlocked, play: [gid, g.unlocked] }];
    for (var f = 1; f <= LEVELS; f += 10) {
      var stars = 0, done = 0; for (var L = f; L < f + 10; L++) if (g.stars[L] !== undefined) { stars += g.stars[L]; done++; }
      b.push({ label: "Levels " + f + " to " + (f + 9) + (f > g.unlocked ? ", locked" : ", " + done + " done, " + stars + " of 30 stars"), go: ["group", gid, f] });
    }
    return { title: G.name, music: G.music || "river", back: ["games"], lines: [G.about, { head: levelsDone(save, gid) + " of " + LEVELS + " levels done, " + plural(gameStars(save, gid), "star") + "." }], buttons: b.concat([back(["games"])]),
      say: G.name.replace("?", "") + ". " + G.about + " Next is level " + g.unlocked + ". Press Play, or choose a level." };
  },
  group: function (save, gid, first) {
    var g = save.games[gid], b = [];
    for (var L = first; L < first + 10; L++) {
      if (L > g.unlocked) b.push({ label: "Level " + L + ", locked", sound: "bump", say: "Level " + L + " is locked. Finish level " + g.unlocked + " first." });
      else b.push({ label: "Level " + L + ", " + (g.stars[L] !== undefined ? plural(g.stars[L], "star") : "ready to play"), play: [gid, L] });
    }
    return { title: GAME[gid].name + ": levels " + first + " to " + (first + 9), back: ["levels", gid], lines: [], buttons: b.concat([back(["levels", gid])]), say: "Levels " + first + " to " + (first + 9) + ". Choose a level." };
  },
  // The end of a round or a test. R is the finished round.
  result: function (save, R, saved) {
    var text = R.summary, test = R.game === "test", b = [];
    if (R.result.unlocked) text += " Level " + (R.level + 1) + " is open!";
    if (R.passed && R.level === LEVELS) text += " You finished level 200, the last level of " + GAME[R.game].name + "!";
    if (R.result.messages.length) text += " " + R.result.messages.join(" ");
    if (R.passed && !test && R.level < LEVELS) b.push({ label: "Next level: " + (R.level + 1), play: [R.game, R.level + 1] });
    b.push({ label: test ? "Take this test again" : R.passed ? "Play level " + R.level + " again" : "Try level " + R.level + " again", play: [R.game, R.level] });
    if (test && !R.passed) b.push({ label: "Read in the culture library", go: ["library"] });
    b.push(test ? { label: "All tests", go: ["tests"] } : { label: "Choose a level", go: ["levels", R.game] }, { label: "Home", go: ["home"] });
    return { title: test ? R.title + ": grade " + R.grade : R.passed ? "Level " + R.level + " complete!" : "Level " + R.level + ": try again", music: "celebrate", sound: R.result.newAchievements.length ? "trophy" : R.result.questsDone.length ? "gem" : null,
      back: test ? ["tests"] : ["levels", R.game], lines: [{ head: text }], buttons: b, say: text + (saved ? " Saved." : "") };
  },
  // ---- the story library
  // Lists of stories: storylist(kind, value), where kind is group, people, book, letter, favorites or read.
  stories: function (save) {
    var n = STORIES.length, last = STORY[save.lastStory], b = [];
    if (last && save.marks[last.id]) b.push({ label: "Keep reading: " + last.title, desc: "Page " + (save.marks[last.id] + 1) + " of " + last.pages.length, go: ["story", last.id, Math.min(save.marks[last.id], last.pages.length - 1)] });
    Object.keys(SHELVES).forEach(function (k) { b.push({ label: SHELVES[k].name, desc: SHELVES[k].about + " " + plural(onShelf(k).length, "story", "stories"), go: ["shelf", k] }); });
    b.push({ label: "My favorite stories", desc: plural(save.favorites.length, "story", "stories"), go: ["storylist", "favorites", ""] }, { label: "Surprise me with a story", go: ["storysurprise"] }, { label: "Stories by nation", go: ["storyindex", "people"] }, { label: "Stories by book and author", go: ["storyindex", "book"] }, { label: "Stories from A to Z", go: ["storyindex", "letter"] }, { label: "Stories I have read", desc: plural(save.storiesRead.length, "story", "stories"), go: ["storylist", "read", ""] });
    return { title: "Story library", music: "stars", back: ["home"], lines: [{ head: n + " stories on three shelves. You have read " + save.storiesRead.length + "." },
      "They come from seven books printed between 1900 and 1921. Six of the books have a Native author. The Cherokee stories were told by Cherokee storytellers to James Mooney, who wrote them down.",
      "The words are not changed, so you will meet old words, such as savage, squaw and half-breed, that hurt people and are not used today.", "Many families tell some of these stories only in winter. Listen as a guest."],
      buttons: b.concat([back(["home"])]), say: "Story library. " + n + " stories on three shelves: history, myths, and other stories. You have read " + save.storiesRead.length + ". These are old books, and their words are not changed. Some old words in them are hurtful, and are not used today." };
  },
  shelf: function (save, k) {
    var l = onShelf(k), groups = []; l.forEach(function (s) { if (groups.indexOf(s.group) < 0) groups.push(s.group); });
    return { title: SHELVES[k].name, back: ["stories"], lines: [SHELVES[k].about], say: SHELVES[k].name + ". " + SHELVES[k].about + " " + plural(l.length, "story", "stories") + ". Choose a group.",
      buttons: groups.map(function (g) { return { label: g, desc: plural(storiesIn(save, "group", g).length, "story", "stories"), go: ["storylist", "group", g] }; }).concat([back(["stories"])]) };
  },
  storyindex: function (save, kind) {
    var names = []; STORIES.forEach(function (s) { var v = kind === "letter" ? sortTitle(s)[0] : s[kind]; if (names.indexOf(v) < 0) names.push(v); }); if (kind !== "book") names.sort();
    var title = { people: "Stories by nation", book: "Stories by book and author", letter: "Stories from A to Z" }[kind];
    return { title: title, back: ["stories"], lines: [], say: title + ". Choose one.", buttons: names.map(function (v) {
      var l = storiesIn(save, kind, v); return { label: v, desc: (kind === "book" ? "By " + l[0].by + ", " + l[0].year + ". " : "") + plural(l.length, "story", "stories"), go: ["storylist", kind, v] };
    }).concat([back(["stories"])]) };
  },
  storylist: function (save, kind, value) {
    var l = storiesIn(save, kind, value), here = ["storylist", kind, value], up = kind === "group" ? ["shelf", l[0].shelf] : kind === "favorites" || kind === "read" ? ["stories"] : ["storyindex", kind];
    var title = kind === "favorites" ? "My favorite stories" : kind === "read" ? "Stories I have read" : kind === "letter" ? "Stories that start with " + value : value;
    var none = kind === "favorites" ? "No favorites yet. While you read a story, press Add to my favorites." : "You have not finished a story yet.";
    return { title: title, back: up, lines: l.length ? (kind === "book" ? ["By " + l[0].by + ", " + l[0].year + "."] : []) : [none], say: title + ". " + (l.length ? plural(l.length, "story", "stories") + ". Choose one." : none),
      buttons: l.map(function (s) {
        var m = Math.min(save.marks[s.id] || 0, s.pages.length - 1);
        return { label: s.title + (m ? ", on page " + (m + 1) : save.storiesRead.indexOf(s.id) >= 0 ? ", read" : ""), desc: (kind === "people" ? "" : s.people + ". ") + plural(s.pages.length, "page") + (s.older ? ". For older readers: it has fighting, death or sadness" : ""), go: ["story", s.id, m, here] };
      }).concat([back(up)]) };
  },
  storysurprise: function (save) {
    var l = STORIES.filter(function (s) { return save.storiesRead.indexOf(s.id) < 0 && !s.older; }); if (!l.length) l = STORIES;
    var s = pick(l, Math.random), text = "How about " + s.title + "? It is " + article(s.people) + " " + s.people + " story, from " + s.book + ". " + plural(s.pages.length, "page") + ".";
    return { title: "Surprise story", sound: "sparkle", back: ["stories"], lines: [{ head: text }], say: text, buttons: [{ label: "Read " + s.title, go: ["story", s.id, 0, ["stories"]] }, { label: "Choose another one", go: ["storysurprise"] }, back(["stories"])] };
  },
  story: function (save, id, n, from) {
    var s = STORY[id], last = n === s.pages.length - 1, b = [], where = "Page " + (n + 1) + " of " + s.pages.length, fav = save.favorites.indexOf(id) >= 0;
    from = from || ["storylist", "group", s.group]; save.lastStory = id;
    if (n > 0) save.marks[id] = n; else delete save.marks[id];
    b.push(last ? { label: "The end: finish the story", go: ["storyend", id, from] } : { label: "Next page", go: ["story", id, n + 1, from] });
    b.push({ label: "Read this page again", say: s.pages[n].join(" "), short: where });
    if (n > 0) b.push({ label: "Page before", go: ["story", id, n - 1, from] }, { label: "Start the story over", go: ["story", id, 0, from] });
    b.push({ label: fav ? "Take out of my favorites" : "Add to my favorites", go: ["storyfavorite", id, n, from] });
    return { title: s.title, music: null, sound: "page", back: from, reading: true, lines: [where + "."].concat(s.pages[n]), buttons: b.concat([back(from, "Back to the list")]), short: s.title + ". " + where + ".",
      say: (n === 0 ? s.title + ". From " + s.book + ", by " + s.by + ". " : "") + s.pages[n].join(" ") };
  },
  storyfavorite: function (save, id, n, from) {
    var i = save.favorites.indexOf(id), text = STORY[id].title + (i < 0 ? " is now in your favorites." : " is no longer in your favorites.");
    if (i < 0) save.favorites.push(id); else save.favorites.splice(i, 1);
    var p = PAGES.story(save, id, n, from); p.say = text; p.short = text; p.sound = "gem"; return p;
  },
  storyend: function (save, id, from) {
    var s = STORY[id], l = storiesIn(save, "group", s.group), nx = l[l.indexOf(s) + 1];
    if (save.storiesRead.indexOf(id) < 0) save.storiesRead.push(id); delete save.marks[id];
    var out = progress(save, { story: 1 }), text = "The end of " + s.title + ". You have read " + save.storiesRead.length + " of " + STORIES.length + " stories." + (out.messages.length ? " " + out.messages.join(" ") : "");
    from = from || ["storylist", "group", s.group];
    return { title: "The end", sound: out.newAchievements.length ? "trophy" : "sparkle", music: "stars", back: from, lines: [{ head: text }], say: text,
      buttons: (nx ? [{ label: "Next story: " + nx.title, go: ["story", nx.id, 0] }] : []).concat([{ label: "Back to the list", go: from }, { label: "Story library", go: ["stories"] }, { label: "Home", go: ["home"] }]) };
  },
  // ---- culture library
  library: function (save) {
    return { title: "Culture library", music: "mesa", back: ["home"], lines: [WELCOME + " Every fact here names the nation it comes from, when it belongs to one."], say: "Culture library. " + WELCOME + " Choose a topic.",
      buttons: [{ label: "Nations", desc: NATIONS.length + " nations, by homeland", go: ["regions"] }, { label: "People to know", desc: PEOPLE.length + " people", go: ["people"] }, { label: "Place names and their meanings", desc: PLACES.length + " names", go: ["placenames"] }]
        .concat(TOPICS.map(function (t) { return { label: t.name + (save.topicsRead.indexOf(t.id) >= 0 ? ", read" : ""), desc: t.facts.length + " facts", go: ["topic", t.id] }; })).concat([back(["home"])]) };
  },
  topic: function (save, id) {
    var i = TOPICS.map(function (t) { return t.id; }).indexOf(id), t = TOPICS[i], nx = TOPICS[(i + 1) % TOPICS.length];
    if (save.topicsRead.indexOf(id) < 0) save.topicsRead.push(id);
    var out = progress(save, { topic: 1 }), extra = out.messages.join(" ");
    return { title: t.name, sound: out.newAchievements.length ? "trophy" : null, back: ["library"], reading: true, lines: t.facts.concat(extra ? [{ head: extra }] : []), short: t.name + ". " + extra,
      buttons: [{ label: "Next topic: " + nx.name, go: ["topic", nx.id] }, { label: "Read it again", say: t.facts.join(" "), short: t.name }, back(["library"])], say: t.name + ". " + t.facts.join(" ") + " " + extra };
  },
  regions: function () {
    return { title: "Nations", back: ["library"], lines: ["Choose a part of the continent. These are homelands. Many nations were forced to move, and many live in more than one place today."], say: "Nations, by homeland. Choose a part of the continent.",
      buttons: Object.keys(REGIONS).map(function (r) { return { label: cap(REGIONS[r]), desc: plural(NATIONS.filter(function (n) { return n.region === r; }).length, "nation"), go: ["region", r] }; }).concat([back(["library"])]) };
  },
  region: function (save, r) {
    return { title: cap(REGIONS[r]), back: ["regions"], lines: [], say: cap(REGIONS[r]) + ". Choose a nation.", buttons: NATIONS.filter(function (n) { return n.region === r; }).map(function (n) { return { label: n.name, go: ["nation", n.id] }; }).concat([back(["regions"])]) };
  },
  nation: function (save, id) {
    var n = NATIONS.filter(function (x) { return x.id === id; })[0], ppl = PEOPLE.filter(function (p) { return shares(p.nation, n.name); });
    var lines = (n.meaning ? [n.meaning] : []).concat(["Homeland: " + n.home + ".", "Known for " + n.known + "."], ppl.map(function (p) { return p.name + " " + p.did + "."; }));
    return { title: n.name, back: ["region", n.region], reading: true, lines: lines, say: n.name + ". " + lines.join(" "), short: n.name, buttons: [{ label: "Hear it again", say: lines.join(" "), short: n.name }, back(["region", n.region])] };
  },
  people: function () {
    return { title: "People to know", back: ["library"], lines: [], say: "People to know. Choose a name.", buttons: PEOPLE.map(function (p) { return { label: p.name, desc: p.nation, say: p.name + ", " + p.nation + ". " + p.name + " " + p.did + "." }; }).concat([back(["library"])]) };
  },
  placenames: function () {
    var lines = PLACES.map(function (p) { return p.name + ": from " + p.from + ". Meaning: " + p.means + "."; });
    return { title: "Place names", back: ["library"], reading: true, lines: ["Old names are hard to translate, so some of these meanings are the usual guess."].concat(lines), short: "Place names", say: "Place names. " + lines.join(" "), buttons: [{ label: "Hear it again", say: lines.join(" "), short: "Place names" }, back(["library"])] };
  },
  // ---- tests
  tests: function (save) {
    return { title: "Tests", music: "mesa", back: ["home"], lines: ["Each test has 20 questions, and the final exam has 40. The questions change every time. You need 70 percent to pass.", { head: testsPassed(save) + " of " + TESTS.length + " tests passed." }], say: "Tests. Choose one. You have passed " + testsPassed(save) + " of " + TESTS.length + ".",
      buttons: TESTS.map(function (t) { var p = save.tests[t.id]; return { label: t.name + (p === undefined ? "" : ", best " + p + " percent" + (p >= 70 ? ", passed" : "")), desc: t.about, play: ["test", t.id] }; }).concat([back(["home"])]) };
  },
  // ---- cooking
  cooking: function (save) {
    return { title: "Cooking lessons", music: "harvest", back: ["home"], lines: ["Home kitchen versions of foods from many nations. Children should cook with a grown-up.", "You have finished " + save.cooked.length + " of " + RECIPES.length + " lessons."], say: "Cooking lessons. Choose a dish. Children should cook with a grown-up.",
      buttons: RECIPES.map(function (r) { return { label: r.name + ", " + r.level.toLowerCase() + (save.cooked.indexOf(r.id) >= 0 ? ", done" : ""), desc: r.from + ". " + r.time, go: ["recipe", r.id] }; }).concat([back(["home"])]) };
  },
  recipe: function (save, id) {
    var r = RECIPES.filter(function (x) { return x.id === id; })[0], head = "Food of the " + r.from + ". " + r.level + ". Takes " + r.time + ". Serves " + r.serves + ".";
    if (/^(many|the |Great)/.test(r.from)) head = head.replace("Food of the ", "From ");
    return { title: r.name, back: ["cooking"], reading: true, lines: [head, r.lesson, { head: "You need" }].concat(r.need, [{ head: "Safety" }, r.safe, { head: "Steps" }], r.steps.map(function (s, i) { return (i + 1) + ". " + s; })), short: r.name,
      say: r.name + ". " + head + " " + r.lesson + " Safety: " + r.safe + " Press Start cooking to go step by step.",
      buttons: [{ label: "Start cooking, step by step", go: ["cook", id, 0] }, { label: "Hear what you need", say: "You need: " + r.need.join(". ") + ".", short: "What you need" }, back(["cooking"])] };
  },
  cook: function (save, id, n) {
    var r = RECIPES.filter(function (x) { return x.id === id; })[0], total = r.steps.length;
    if (n === total) {
      if (save.cooked.indexOf(id) < 0) save.cooked.push(id);
      var out = progress(save, { cook: 1 }), t = "You made " + r.name + "! Check that the stove and oven are off. " + out.messages.join(" ");
      return { title: "Lesson complete", sound: "fanfare", music: "harvest", back: ["cooking"], lines: [{ head: t }], say: t, buttons: [{ label: "More cooking lessons", go: ["cooking"] }, { label: "Home", go: ["home"] }] };
    }
    var step = "Step " + (n + 1) + " of " + total + ". " + r.steps[n];
    return { title: r.name + ", step " + (n + 1), music: null, sound: "page", back: ["recipe", id], lines: [{ head: step }], say: (n === 0 ? "Safety first: " + r.safe + " " : "") + step,
      buttons: [{ label: n + 1 === total ? "Finished!" : "Next step", go: ["cook", id, n + 1] }, { label: "Say it again", say: step }, { label: "Hear what you need", say: "You need: " + r.need.join(". ") + ".", short: "What you need" }]
        .concat(n > 0 ? [{ label: "Step before", go: ["cook", id, n - 1] }] : [], [back(["recipe", id], "Back to the recipe")]) };
  },
  // ---- music
  music: function (save) {
    return { title: "Music room", music: null, back: ["home"], lines: ["Learn about drums, flutes and songs. The tunes here are new ones, made for this app. They are not traditional songs."], say: "Music room. Choose the lessons, the tunes, or play the flute.",
      buttons: [{ label: "Play the flute", go: ["flute"], desc: "Six notes, on the keys 1 to 6" }, { label: "Play the drums and rattles", go: ["drums"], desc: "Keys 1 to 5" }].concat(
        MUSIC_LESSONS.map(function (m, i) { return { label: "Lesson: " + m.name + (save.heard.indexOf(i) >= 0 ? ", heard" : ""), go: ["musiclesson", i] }; }),
        TUNES.map(function (t) { return { label: "Tune: " + t[1], desc: t[2], tune: t[0], say: "Playing " + t[1] + "." }; }), [{ label: "Stop the music", tune: null, say: "Music stopped." }, back(["home"])]) };
  },
  musiclesson: function (save, i) {
    var m = MUSIC_LESSONS[i], nx = (i + 1) % MUSIC_LESSONS.length;
    if (save.heard.indexOf(i) < 0) save.heard.push(i);
    var extra = progress(save, { music: 1 }).messages.join(" ");
    return { title: m.name, sound: m.sound, back: ["music"], reading: true, lines: [m.text].concat(extra ? [{ head: extra }] : []), say: m.text + " " + extra, short: m.name + ". " + extra,
      buttons: [{ label: "Hear the sound", sound: m.sound }, { label: "Next lesson: " + MUSIC_LESSONS[nx].name, go: ["musiclesson", nx] }, back(["music"])] };
  },
  flute: function () {
    return { title: "Play the flute", music: null, digits: true, back: ["music"], lines: ["Press the keys 1 to 6, or the buttons, from the lowest note to the highest. These notes always sound good together, so make up your own song. Leave quiet spaces, like breathing."], say: "Play the flute. Press the keys 1 to 6, low to high. Make up your own song.",
      buttons: [0, 1, 2, 3, 4, 5].map(function (n) { return { label: "Note " + (n + 1), sound: "flute" + n }; }).concat([back(["music"])]) };
  },
  drums: function () {
    return { title: "Drums and rattles", music: null, digits: true, back: ["music"], lines: ["Press the keys 1 to 5, or the buttons. Try a slow, even beat, like a heart."], say: "Drums and rattles. Press the keys 1 to 5. Try a slow, even beat.",
      buttons: [["Large drum", "drum0"], ["Frame drum", "drum1"], ["Water drum", "drum2"], ["Rattle", "rattle"], ["Jingles", "jingle"]].map(function (x) { return { label: x[0], sound: x[1] }; }).concat([back(["music"])]) };
  },
  // ---- quests, achievements, progress, help
  quests: function (save) {
    var d = dailyQuests(save), l = d.quests.map(questLine), tail = "You have " + save.beads + " beads. Streak: " + plural(save.streak, "day") + ". Best streak: " + plural(save.bestStreak, "day") + ".";
    var where = { story: ["stories"], topic: ["library"], cook: ["cooking"], music: ["music"], test: ["tests"] };
    return { title: "Daily quests", back: ["home"], lines: [{ head: "Three new quests every day. Each one gives 10 beads, and all three give 20 more." }].concat(l, [tail]), say: "Daily quests. " + l.join(" ") + " " + tail,
      buttons: d.quests.map(function (q, i) { return { label: "Go to quest " + (i + 1) + ": " + q.text, go: q.stat.indexOf("game_") === 0 ? ["levels", q.stat.slice(5)] : where[q.stat] || ["games"] }; }).concat([back(["home"])]) };
  },
  achievements: function (save) {
    var has = function (a) { return save.achievements.indexOf(a.id) >= 0; }, got = ACHIEVEMENTS.filter(has), not = ACHIEVEMENTS.filter(function (a) { return !has(a); });
    return { title: "Achievements", back: ["home"], lines: [{ head: got.length + " of " + ACHIEVEMENTS.length + " earned." }], say: "Achievements. You have " + got.length + " of " + ACHIEVEMENTS.length + ".",
      buttons: got.concat(not).map(function (a) { return { label: a.name + (has(a) ? ", earned" : ", not yet"), desc: a.about, say: a.name + ": " + a.about + (has(a) ? ". Earned!" : ".") }; }).concat([back(["home"])]) };
  },
  progress: function (save) {
    var l = [totalLevels(save) + " of " + LEVELS * GAMES.length + " levels finished, with " + totalStars(save) + " stars.", save.stats.questsDone + " daily quests done. Best streak: " + plural(save.bestStreak, "day") + ". " + save.beads + " beads.",
      save.storiesRead.length + " of " + STORIES.length + " stories read. " + save.topicsRead.length + " of " + TOPICS.length + " library topics read.", testsPassed(save) + " of " + TESTS.length + " tests passed. " + save.cooked.length + " of " + RECIPES.length + " cooking lessons and " + save.heard.length + " of " + MUSIC_LESSONS.length + " music lessons done."];
    GAMES.forEach(function (g) { l.push(g.name + ": " + levelsDone(save, g.id) + " levels done, " + gameStars(save, g.id) + " stars."); });
    return { title: "My progress", back: ["home"], reading: true, lines: l, say: l.join(" "), short: "My progress", buttons: [back(["home"])] };
  },
  help: function (save, signedOut) {
    var to = signedOut ? "signin" : null, b = to ? { label: "Back", act: "signin" } : back(["home"]);
    return { title: "Help", back: signedOut ? null : ["home"], backAct: to, reading: true, lines: HELP_TEXT, say: "Help. " + HELP_TEXT.join(" "), short: "Help", buttons: [b] };
  }
};
var HELP_TEXT = [
  "Native American Life, version " + VERSION + ". Learn about the many Native nations of North America, with games, stories, facts, tests, cooking and music.",
  "Moving around: Tab, Shift Tab and the arrow keys move between buttons. Enter or Space chooses. Escape goes back.",
  "In a game: the keys 1 to 9 choose an answer. R says it again. H gives a hint, in games that have one. In Spelling Trail, type the letters, use F5 to repeat and F6 for a hint.",
  "In Wild Rice Canoe and Lacrosse Shot, use the Left and Right arrows. In Snow Snake, press Space to throw. Headphones help you hear left and right.",
  "Everywhere: F1 is help, F2 turns the app's own voice on or off, F3 sound effects, F4 music. If you use a screen reader, you may like to turn the app's voice off with F2.",
  "Sign in and save: make a player with your name. A password is only needed if you want one. Your levels, stars, beads, quests, tests, stories and lessons save by themselves on this device. Guests can play, but nothing is saved.",
  "Daily quests: three new ones each day. Each gives 10 beads, and all three give 20 more.",
  "Story library: three shelves hold history and true lives, myths and legends, and animal tales and other stories. You can also look by nation, by book, or from A to Z. Add the ones you love to your favorites. The library keeps your page, so you can stop and keep reading later.",
  "The stories are by Zitkala-Sa, of the Yankton Dakota, Charles Eastman, of the Santee Dakota, partly with Elaine Goodale Eastman, and E. Pauline Johnson, a Mohawk author who wrote down what Chief Joe Capilano, of the Squamish, told her. The Cherokee stories were told by Swimmer, John Ax and other Cherokee storytellers to James Mooney. The books are in the public domain, and their words are not changed. The texts come from Project Gutenberg.",
  "About respect: this app was made to learn and to honor, and it was not made by a Native nation. Sacred songs and ceremonies are left out on purpose. The best teachers are Native people themselves: visit tribal museums, read Native authors, and listen to Native musicians. If a fact is wrong, please tell us, so we can fix it.",
  "The music and sounds are made by the app, and are not traditional songs of any nation.",
  "Copyright (C) 2026 Carol and Josh (jhdrummer3). Free software under the GNU Affero General Public License, version 3 or later."
];
