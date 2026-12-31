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
  children: { name: "Children's stories", about: "Short stories, many of them funny, that Haudenosaunee and Blackfeet families told their children." },
  history: { name: "History and true lives", about: "True stories of leaders, childhood, school days and long ago, told by people who knew them." },
  myths: { name: "Myths and legends", about: "How the world came to be, spirits, monsters, stars and storms." },
  other: { name: "Animal tales and other stories", about: "Tricksters, talking animals, and stories of family and village life." }
};
// A few words before a group of stories.
var GROUP_NOTES = {
  "Why the animals are the way they are": "The Haudenosaunee chiefs wrote in the front of this book in 1917 that these stories are told to children to make them good and brave and kind and unselfish.",
  "Boys, girls and the Little People": "In Haudenosaunee stories, the Little People are tiny helpers with great powers. The chiefs wrote that these stories make children good and brave and kind and unselfish.",
  "Blackfeet stories": "Many of these are about Old Man, or Napi. He is wise and foolish at the same time, and his tricks go wrong. Blackfeet families tell them to laugh together."
};
// A page about one chief or one animal. It remembers that you read it, and links to a story when there is one.
function readingPage(save, list, all, id, l, page, next) {
  var i = all.map(function (x) { return x.id; }).indexOf(id), x = all[i], nx = all[(i + 1) % all.length], s = STORIES.filter(function (y) { return y.id === x.story; })[0];
  if (save[list].indexOf(id) < 0) save[list].push(id);
  var extra = progress(save, { topic: 1 }).messages.join(" ");
  return { title: x.name, sound: "page", back: [list], reading: true, lines: l.concat(extra ? [{ head: extra }] : []), short: x.name + ". " + extra, say: x.name + ". " + l.join(" ") + " " + extra,
    buttons: [{ label: next + nx.name, go: [page, nx.id] }].concat(s ? [{ label: "Read the story: " + s.title, desc: s.people + (s.older ? ". For older readers: it has fighting, death or sadness" : ""), go: ["story", s.id, 0, [page, id]] }] : []).concat([{ label: "Read it again", say: l.join(" "), short: x.name }, back([list])]) };
}
function onShelf(k) { return STORIES.filter(function (s) { return s.shelf === k; }); }
function sortTitle(s) { return s.title.replace(/^(The|An?) /, ""); }
function storiesIn(save, kind, v) {
  if (kind === "favorites" || kind === "read") return (kind === "read" ? save.storiesRead : save.favorites).map(function (id) { return STORY[id]; }).filter(Boolean);
  if (kind === "letter") return STORIES.filter(function (s) { return sortTitle(s)[0] === v; }).sort(function (a, b) { return sortTitle(a) < sortTitle(b) ? -1 : 1; });
  return STORIES.filter(function (s) { return s[kind] === v; });
}

function recipeButton(save, r) { return { label: r.name + ", " + r.level.toLowerCase() + (save.cooked.indexOf(r.id) >= 0 ? ", done" : ""), desc: cap(r.from) + ". " + r.time, go: ["recipe", r.id] }; }

var PAGES = {
  home: function (save, who, greet) {
    var q = dailyQuests(save).quests, done = q.filter(function (g) { return g.done; }).length;
    var sum = totalStars(save) + " stars, " + save.beads + " beads, " + save.achievements.length + " of " + ACHIEVEMENTS.length + " achievements. Daily quests: " + done + " of 3 done" + (save.streak ? ", streak " + plural(save.streak, "day") : "") + ".";
    var fact = "Fact of the day: " + factOfDay();
    return { title: who ? "Native American Life: " + who : "Native American Life", music: "river", lines: [{ head: sum }, fact], back: null, buttons: [
      { label: "Games", go: ["games"], desc: "Twelve games with 200 levels each" }, { label: "Daily quests", go: ["quests"], desc: done + " of 3 done today" },
      { label: "Story library", go: ["stories"], desc: STORIES.length + " stories for children and adults" }, { label: "Culture library", go: ["library"], desc: "Facts, nations, people and place names" }, { label: "Famous chiefs", go: ["chiefs"], desc: CHIEFS.length + " to read about, such as Chief Joseph and Sitting Bull" }, { label: "Animals and their meanings", go: ["animals"], desc: ANIMALS.length + " animals, and what they mean to different nations" },
      { label: "Tests", go: ["tests"], desc: "Ten tests with grades" }, { label: "Cooking lessons", go: ["cooking"], desc: RECIPES.filter(function (r) { return !r.herb; }).length + " lessons, step by step" }, { label: "Herbs and remedies", go: ["herbs"], desc: "Herbal recipes, and the history of healing plants" }, { label: "Instruments", go: ["instruments"], desc: INSTRUMENTS.length + " to hear, and a listening game" }, { label: "Music room", go: ["music"], desc: "Lessons, tunes, and a flute to play" },
      { label: "Achievements", go: ["achievements"] }, { label: "My progress", go: ["progress"] }, { label: "Sign in and save progress", act: "account" }, { label: "Settings", act: "settings" }, { label: "Help", go: ["help"] }, { label: who ? "Sign out" : "Sign in", act: "signin" }],
      say: (greet ? greet + " " : "") + sum + " " + fact + " Choose games, the story library, the culture library, tests, cooking, herbs, instruments or music." };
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
    return { title: "Story library", music: "stars", back: ["home"], lines: [{ head: n + " stories on four shelves. You have read " + save.storiesRead.length + "." },
      "They come from nine books printed between 1900 and 1921. Six of the books have a Native author. In the other three, Cherokee, Haudenosaunee and Blackfeet storytellers told their stories to a writer, who wrote them down.",
      "The words are not changed, so you will meet old words, such as savage, squaw, half-breed and Red Children, that hurt people and are not used today.", "Many families tell some of these stories only in winter. Listen as a guest."],
      buttons: b.concat([back(["home"])]), say: "Story library. " + n + " stories on four shelves: children's stories, history, myths, and other stories. You have read " + save.storiesRead.length + ". These are old books, and their words are not changed. Some old words in them are hurtful, and are not used today." };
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
    var note = kind === "group" && GROUP_NOTES[value] || "", none = kind === "favorites" ? "No favorites yet. While you read a story, press Add to my favorites." : "You have not finished a story yet.";
    return { title: title, back: up, lines: l.length ? (kind === "book" ? ["By " + l[0].by + ", " + l[0].year + "."] : note ? [note] : []) : [none], say: title + ". " + (note ? note + " " : "") + (l.length ? plural(l.length, "story", "stories") + ". Choose one." : none),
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
      buttons: [{ label: "Nations", desc: NATIONS.length + " nations, by homeland", go: ["regions"] }, { label: "Famous chiefs", desc: CHIEFS.length + " to read about", go: ["chiefs"] }, { label: "Animals and their meanings", desc: ANIMALS.length + " animals", go: ["animals"] }, { label: "People to know", desc: PEOPLE.length + " people", go: ["people"] }, { label: "Place names and their meanings", desc: PLACES.length + " names", go: ["placenames"] }]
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
  chiefs: function (save) {
    return { title: "Famous chiefs", music: "mesa", back: ["library"], lines: [CHIEF_NOTE, "You have read " + save.chiefs.length + " of " + CHIEFS.length + "."], say: "Famous chiefs. " + (save.chiefs.length ? "" : CHIEF_NOTE + " ") + "You have read " + save.chiefs.length + " of " + CHIEFS.length + ". Choose a name.",
      buttons: CHIEFS.map(function (c) { return { label: c.name + (save.chiefs.indexOf(c.id) >= 0 ? ", read" : ""), desc: c.nation + ", " + c.years, go: ["chief", c.id] }; }).concat([{ label: "More life stories of leaders", desc: "By Charles Eastman, in the story library", go: ["storylist", "group", "Lives of leaders"] }, back(["library"])]) };
  },
  chief: function (save, id) {
    var c = CHIEFS.filter(function (x) { return x.id === id; })[0];
    return readingPage(save, "chiefs", CHIEFS, id, [c.nation + ", " + c.years + "."].concat(c.facts), "chief", "Next: ");
  },
  animals: function (save) {
    return { title: "Animals and their meanings", music: "cedar", back: ["library"], lines: [ANIMAL_NOTE, "You have read " + save.animals.length + " of " + ANIMALS.length + "."], say: "Animals and their meanings. " + (save.animals.length ? "" : ANIMAL_NOTE + " ") + "You have read " + save.animals.length + " of " + ANIMALS.length + ". Choose an animal.",
      buttons: ANIMALS.map(function (a) { return { label: a.name + (save.animals.indexOf(a.id) >= 0 ? ", read" : ""), desc: listWords(a.means.filter(function (m) { return m[0] !== "A kind habit"; }).map(function (m) { return m[0]; })), go: ["animal", a.id] }; }).concat([back(["library"])]) };
  },
  animal: function (save, id) {
    var a = ANIMALS.filter(function (x) { return x.id === id; })[0];
    return readingPage(save, "animals", ANIMALS, id, a.means.map(function (m) { return m[0] + ": " + m[1]; }), "animal", "Next animal: ");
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
    var foods = RECIPES.filter(function (r) { return !r.herb; });
    return { title: "Cooking lessons", music: "harvest", back: ["home"], lines: ["Home kitchen versions of foods from many nations. Children should cook with a grown-up.", "You have finished " + foods.filter(function (r) { return save.cooked.indexOf(r.id) >= 0; }).length + " of " + foods.length + " lessons."], say: "Cooking lessons. Choose a dish. Children should cook with a grown-up.",
      buttons: foods.map(function (r) { return recipeButton(save, r); }).concat([{ label: "Herbal recipes", desc: "Teas, drinks and foods with herbs", go: ["herbrecipes"] }, back(["home"])]) };
  },
  recipe: function (save, id) {
    var r = RECIPES.filter(function (x) { return x.id === id; })[0], head = "Food of the " + r.from + ". " + r.level + ". Takes " + r.time + ". Serves " + r.serves + ".";
    if (/^(many|the |Great)/.test(r.from)) head = head.replace("Food of the ", "From ");
    if (r.herb) head = "From " + r.from + ". " + r.level + ". Takes " + r.time + ". Serves " + r.serves + ".";
    var up = [r.herb ? "herbrecipes" : "cooking"];
    return { title: r.name, back: up, reading: true, lines: [head, r.lesson, { head: "You need" }].concat(r.need, [{ head: "Safety" }, r.safe, { head: "Steps" }], r.steps.map(function (s, i) { return (i + 1) + ". " + s; })), short: r.name,
      say: r.name + ". " + head + " " + r.lesson + " Safety: " + r.safe + " Press Start cooking to go step by step.",
      buttons: [{ label: "Start cooking, step by step", go: ["cook", id, 0] }, { label: "Hear what you need", say: "You need: " + r.need.join(". ") + ".", short: "What you need" }, back(up)] };
  },
  cook: function (save, id, n) {
    var r = RECIPES.filter(function (x) { return x.id === id; })[0], total = r.steps.length;
    if (n === total) {
      if (save.cooked.indexOf(id) < 0) save.cooked.push(id);
      var out = progress(save, { cook: 1 }), t = "You made " + r.name + "! Check that the stove and oven are off. " + out.messages.join(" ");
      return { title: "Lesson complete", sound: "fanfare", music: "harvest", back: [r.herb ? "herbrecipes" : "cooking"], lines: [{ head: t }], say: t, buttons: [{ label: r.herb ? "More herbal recipes" : "More cooking lessons", go: [r.herb ? "herbrecipes" : "cooking"] }, { label: "Home", go: ["home"] }] };
    }
    var step = "Step " + (n + 1) + " of " + total + ". " + r.steps[n];
    return { title: r.name + ", step " + (n + 1), music: null, sound: "page", back: ["recipe", id], lines: [{ head: step }], say: (n === 0 ? "Safety first: " + r.safe + " " : "") + step,
      buttons: [{ label: n + 1 === total ? "Finished!" : "Next step", go: ["cook", id, n + 1] }, { label: "Say it again", say: step }, { label: "Hear what you need", say: "You need: " + r.need.join(". ") + ".", short: "What you need" }]
        .concat(n > 0 ? [{ label: "Step before", go: ["cook", id, n - 1] }] : [], [back(["recipe", id], "Back to the recipe")]) };
  },
  // ---- music
  music: function (save) {
    return { title: "Music room", music: null, back: ["home"], lines: ["Learn about drums, flutes and songs. Songs From Long Ago are real tunes from Omaha, Pawnee and Vancouver Island singers. The other tunes are new ones, made for this app."], say: "Music room. Choose songs from long ago, the lessons, the tunes, or play the flute.",
      buttons: [{ label: "Songs from long ago", go: ["songs"], desc: OLD_SONGS.length + " real songs, with their stories" }, { label: "Play the flute", go: ["flute"], desc: "Six notes, on the keys 1 to 6" }, { label: "Play the drums and rattles", go: ["drums"], desc: "Keys 1 to 5" }].concat(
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
  songs: function (save) {
    return { title: "Songs from long ago", music: null, back: ["music"], lines: ["These are real tunes. Native people sang or played them for Alice Fletcher, or for the musicians who worked with her, and they were written down before 1900. Here the app plays the tune on its flute.", "Songs that belong to ceremonies are left out. To hear Omaha people themselves, ask for Omaha Indian Music at the Library of Congress website."],
      say: "Songs from long ago. These are real tunes that Native people sang or played, written down before 1900. Choose a song.",
      buttons: OLD_SONGS.map(function (x) { return { label: x.name + (save.songs.indexOf(x.id) >= 0 ? ", opened" : ""), desc: cap(x.from), go: ["song", x.id] }; }).concat([back(["music"])]) };
  },
  song: function (save, id) {
    var i = OLD_SONGS.map(function (x) { return x.id; }).indexOf(id), x = OLD_SONGS[i], nx = OLD_SONGS[(i + 1) % OLD_SONGS.length], from = "A song of " + (/^a /.test(x.from) ? x.from : "the " + x.from) + ".";
    if (save.songs.indexOf(id) < 0) save.songs.push(id);
    var extra = progress(save, { music: 1 }).messages.join(" ");
    return { title: x.name, music: null, back: ["songs"], reading: true, lines: [from, x.text, SONG_SOURCE].concat(extra ? [{ head: extra }] : []), short: x.name + ". " + extra, say: x.name + ". " + from + " " + x.text + " " + (extra ? extra + " " : "") + "Press Play the song to hear it.",
      buttons: [{ label: "Play the song", tune: x.id, loud: true }, { label: "Stop the song", tune: null }, { label: "Read it again", say: from + " " + x.text, short: x.name }, { label: "Next song: " + nx.name, go: ["song", nx.id] }, back(["songs"])] };
  },
  flute: function () {
    return { title: "Play the flute", music: null, digits: true, back: ["music"], lines: ["Press the keys 1 to 6, or the buttons, from the lowest note to the highest. These notes always sound good together, so make up your own song. Leave quiet spaces, like breathing."], say: "Play the flute. Press the keys 1 to 6, low to high. Make up your own song.",
      buttons: [0, 1, 2, 3, 4, 5].map(function (n) { return { label: "Note " + (n + 1), sound: "flute" + n }; }).concat([back(["music"])]) };
  },
  drums: function () {
    return { title: "Drums and rattles", music: null, digits: true, back: ["music"], lines: ["Press the keys 1 to 5, or the buttons. Try a slow, even beat, like a heart."], say: "Drums and rattles. Press the keys 1 to 5. Try a slow, even beat.",
      buttons: [["Large drum", "drum0"], ["Frame drum", "drum1"], ["Water drum", "drum2"], ["Rattle", "rattle"], ["Jingles", "jingle"]].map(function (x) { return { label: x[0], sound: x[1] }; }).concat([back(["music"])]) };
  },
  // ---- instruments
  instruments: function (save) {
    return { title: "Instruments", music: null, back: ["home"], lines: [INSTRUMENTS.length + " instruments of the Native nations. You have heard " + save.instruments.length + ".", "The sounds are made by the app, to give you an idea. A real instrument, played by a Native musician, is far better.", "Some instruments, such as eagle bone whistles, are sacred. They are left out on purpose."],
      say: "Instruments. " + INSTRUMENTS.length + " instruments, and you have heard " + save.instruments.length + ". Choose a family, or play the listening game.",
      buttons: [{ label: "Listening game: name the instrument", go: ["earquiz"], desc: "You have named " + save.earRight }].concat(Object.keys(FAMILIES).map(function (f) { return { label: FAMILIES[f].name, desc: FAMILIES[f].about, go: ["family", f] }; }),
        [{ label: "Play the flute", go: ["flute"] }, { label: "Play the drums and rattles", go: ["drums"] }, { label: "Music room", go: ["music"] }, back(["home"])]) };
  },
  family: function (save, f) {
    return { title: FAMILIES[f].name, music: null, back: ["instruments"], lines: [FAMILIES[f].about], say: FAMILIES[f].name + ". " + FAMILIES[f].about + " Choose one.",
      buttons: INSTRUMENTS.filter(function (x) { return x.family === f; }).map(function (x) { return { label: x.name + (save.instruments.indexOf(x.id) >= 0 ? ", heard" : ""), go: ["instrument", x.id] }; }).concat([back(["instruments"])]) };
  },
  instrument: function (save, id) {
    var i = INSTRUMENTS.map(function (x) { return x.id; }).indexOf(id), x = INSTRUMENTS[i], nx = INSTRUMENTS[(i + 1) % INSTRUMENTS.length];
    if (save.instruments.indexOf(id) < 0) save.instruments.push(id);
    var extra = progress(save, { music: 1 }).messages.join(" "), l = ["Played by " + x.from + ".", "How it is made: " + x.made, "How it is played: " + x.play];
    return { title: x.name, music: null, sound: x.sound, sayWait: Math.round(SK.SOUND_LEN[x.sound] * 1000), back: ["family", x.family], reading: true, lines: l.concat(extra ? [{ head: extra }] : []), short: x.name + ". " + extra, say: x.name + ". " + l.join(" ") + " " + extra,
      buttons: [{ label: "Hear the " + x.name.toLowerCase(), sound: x.sound }, { label: "Read it again", say: l.join(" "), short: x.name }, { label: "Next instrument: " + nx.name, go: ["instrument", nx.id] }, back(["family", x.family])] };
  },
  earquiz: function () {
    var x = pick(INSTRUMENTS, Math.random), c = [x], y;
    while (c.length < 4) { y = pick(INSTRUMENTS, Math.random); if (c.indexOf(y) < 0) c.push(y); }
    c.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
    return { title: "Name the instrument", music: null, sound: x.sound, soundWait: 1700, digits: true, back: ["instruments"], lines: [{ head: "Listen. Which instrument is it?" }], say: "Which instrument is it?",
      buttons: c.map(function (o) { return { label: o.name, go: ["earanswer", x.id, o.id], digit: true }; }).concat([{ label: "Hear it again", sound: x.sound }, back(["instruments"])]) };
  },
  earanswer: function (save, id, chosen) {
    var by = function (k) { return INSTRUMENTS.filter(function (x) { return x.id === k; })[0]; }, x = by(id), o = by(chosen), good = x === o;
    if (good) save.earRight++;
    var extra = progress(save, { music: good ? 1 : 0 }).messages.join(" "), t = (good ? "Yes! It is the " + x.name.toLowerCase() + ". You have named " + save.earRight + "." : "No, that was the " + x.name.toLowerCase() + ", not the " + o.name.toLowerCase() + ".") + (extra ? " " + extra : "");
    return { title: good ? "Right" : "Not this time", music: null, sound: good ? "right" : "wrong", back: ["instruments"], lines: [{ head: t }], say: t,
      buttons: [{ label: "Next sound", go: ["earquiz"] }, { label: "Hear the " + x.name.toLowerCase(), sound: x.sound }].concat(good ? [] : [{ label: "Hear the " + o.name.toLowerCase(), sound: o.sound }], [{ label: "Learn about the " + x.name.toLowerCase(), go: ["instrument", x.id] }, back(["instruments"])]) };
  },
  // ---- herbs
  herbs: function (save) {
    var h = RECIPES.filter(function (r) { return r.herb; });
    return { title: "Herbs and remedies", music: "cedar", back: ["home"], lines: ["Herbal recipes are teas, drinks and foods you can make. Plant remedies tell how people used plants for healing, and what doctors say today.", REMEDY_NOTE], say: "Herbs and remedies. Choose herbal recipes, or plant remedies. " + REMEDY_NOTE,
      buttons: [{ label: "Herbal recipes", desc: h.length + " teas, drinks and foods, step by step", go: ["herbrecipes"] }, { label: "Plant remedies", desc: REMEDIES.length + " plants and their history", go: ["remedies"] }, { label: "Safety first", go: ["herbsafety"] }, back(["home"])] };
  },
  herbrecipes: function (save) {
    var h = RECIPES.filter(function (r) { return r.herb; }), d = h.filter(function (r) { return save.cooked.indexOf(r.id) >= 0; }).length;
    return { title: "Herbal recipes", music: "cedar", back: ["herbs"], lines: ["Drink these because they taste good, not as medicine. Children should cook with a grown-up.", "You have finished " + d + " of " + h.length + "."], say: "Herbal recipes. You have finished " + d + " of " + h.length + ". Children should cook with a grown-up. Choose one.",
      buttons: h.map(function (r) { return recipeButton(save, r); }).concat([back(["herbs"])]) };
  },
  remedies: function (save) {
    return { title: "Plant remedies", music: "cedar", back: ["herbs"], lines: [REMEDY_NOTE, "You have read " + save.remedies.length + " of " + REMEDIES.length + "."], say: "Plant remedies. This is history, not medical advice. You have read " + save.remedies.length + " of " + REMEDIES.length + ". Choose a plant.",
      buttons: REMEDIES.map(function (r) { return { label: r.name + (save.remedies.indexOf(r.id) >= 0 ? ", read" : ""), go: ["remedy", r.id] }; }).concat([{ label: "Safety first", go: ["herbsafety"] }, back(["herbs"])]) };
  },
  remedy: function (save, id) {
    var i = REMEDIES.map(function (x) { return x.id; }).indexOf(id), r = REMEDIES[i], nx = REMEDIES[(i + 1) % REMEDIES.length];
    if (save.remedies.indexOf(id) < 0) save.remedies.push(id);
    var extra = progress(save, { topic: 1 }).messages.join(" "), l = ["Safety: " + r.safe, "Long ago: " + r.then, "Today: " + r.now, "This is history, not medical advice."];
    return { title: r.name, sound: "page", back: ["remedies"], reading: true, lines: l.concat(extra ? [{ head: extra }] : []), short: r.name + ". Safety: " + r.safe + " " + extra, say: r.name + ". " + l.join(" ") + " " + extra,
      buttons: [{ label: "Next plant: " + nx.name, go: ["remedy", nx.id] }, { label: "Read it again", say: l.join(" "), short: r.name }, back(["remedies"])] };
  },
  herbsafety: function () {
    var l = [REMEDY_NOTE].concat(REMEDY_LINES);
    return { title: "Safety first", back: ["herbs"], reading: true, lines: l, say: "Safety first. " + l.join(" "), short: "Safety first", buttons: [{ label: "Read it again", say: l.join(" "), short: "Safety first" }, back(["herbs"])] };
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
      save.storiesRead.length + " of " + STORIES.length + " stories read. " + save.topicsRead.length + " of " + TOPICS.length + " library topics read.", testsPassed(save) + " of " + TESTS.length + " tests passed. " + save.cooked.length + " of " + RECIPES.length + " cooking lessons and herbal recipes, and " + save.heard.length + " of " + MUSIC_LESSONS.length + " music lessons done.", save.instruments.length + " of " + INSTRUMENTS.length + " instruments heard, " + save.earRight + " named in the listening game. " + save.songs.length + " of " + OLD_SONGS.length + " songs from long ago opened. " + save.remedies.length + " of " + REMEDIES.length + " plant remedies read. " + save.chiefs.length + " of " + CHIEFS.length + " famous chiefs and " + save.animals.length + " of " + ANIMALS.length + " animals read."];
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
  "The voices: Kristin and Joe are natural Piper voices, made on your own device without the internet. Choose who talks, and how fast, in Settings. On the web page, the voice of your device talks instead.",
  "Sign in and save: make a player with your name. A password is only needed if you want one. Your levels, stars, beads, quests, tests, stories and lessons save by themselves on this device. Guests can play, but nothing is saved.",
  "Daily quests: three new ones each day. Each gives 10 beads, and all three give 20 more.",
  "Story library: four shelves hold children's stories, history and true lives, myths and legends, and animal tales and other stories. You can also look by nation, by book, or from A to Z. Add the ones you love to your favorites. The library keeps your page, so you can stop and keep reading later.",
  "Famous chiefs and animals: read the lives of " + CHIEFS.length + " leaders, and learn what " + ANIMALS.length + " animals mean. Each meaning names the nation it comes from. Many pages lead to a story in the library.",
  "Instruments: hear " + INSTRUMENTS.length + " instruments and learn who plays them. In the listening game, a sound plays and you name it with the keys 1 to 4.",
  "Herbs and remedies: herbal recipes are for good taste. Plant remedies are history, not medical advice. Sources: Uses of Plants by the Indians of the Missouri River Region, by Melvin Gilmore, 1919, and health pages from the National Institutes of Health, MedlinePlus, Mount Sinai and state extension services.",
  "The stories are by Zitkala-Sa, of the Yankton Dakota, Charles Eastman, of the Santee Dakota, partly with Elaine Goodale Eastman, and E. Pauline Johnson, a Mohawk author who wrote down what Chief Joe Capilano, of the Squamish, told her. The Cherokee stories were told by Swimmer, John Ax and other Cherokee storytellers to James Mooney. The children's stories were told by 23 Haudenosaunee storytellers, such as Edward Cornplanter and Mary Printup, to Mabel Powers, and by Blackfeet elders to George Bird Grinnell. The books are in the public domain, and their words are not changed. The texts come from Project Gutenberg.",
  "About respect: this app was made to learn and to honor, and it was not made by a Native nation. Sacred songs and ceremonies are left out on purpose. The best teachers are Native people themselves: visit tribal museums, read Native authors, and listen to Native musicians. If a fact is wrong, please tell us, so we can fix it.",
  "The sounds are made by the app. Its background music is new, and is not a traditional song of any nation. Songs From Long Ago, in the Music room, are real tunes. " + SONG_SOURCE,
  "Copyright (C) 2026 Carol and Josh (jhdrummer3). Free software under the GNU Affero General Public License, version 3 or later."
];
