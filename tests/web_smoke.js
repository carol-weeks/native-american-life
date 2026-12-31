// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests the phone, Windows and web app on a hidden display: electron tests/web_smoke.js
// Speech is a list; sound is muted. SHOTS=folder saves pictures of a few pages.
const { app, BrowserWindow } = require("electron");
const fs = require("fs"), os = require("os"), path = require("path");
app.commandLine.appendSwitch("mute-audio");
app.setPath("userData", fs.mkdtempSync(path.join(os.tmpdir(), "mn-")));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 460, height: 860, show: false }), errors = []; let out;
  win.webContents.on("console-message", (e, level, message) => { const m = e.message || message, l = e.level !== undefined ? e.level : level; if (l === "error" || l === 3 || l === "warning" || l === 2) errors.push(m); });
  const js = code => win.webContents.executeJavaScript("(async () => {" + code + "})()");
  const shot = async name => { if (process.env.SHOTS) { await new Promise(r => setTimeout(r, 250)); fs.writeFileSync(path.join(process.env.SHOTS, name + ".png"), (await win.webContents.capturePage()).toPNG()); } };
  try {
    await win.loadFile(path.join(__dirname, "..", "www", "index.html"));
    await js(`window.tick = ms => new Promise(r => setTimeout(r, ms));
      window.said = []; speechSynthesis.speak = u => said.push(u.text); speechSynthesis.cancel = () => {};
      window.ok = (c, m) => { if (!c) throw new Error(m + " (on " + document.title + ")"); };
      window.go = t => { const l = [...document.querySelectorAll("#main button")], b = l.find(b => b.textContent === t) || l.find(b => b.textContent.startsWith(t)); ok(b, "no button " + t); b.click(); };
      window.key = k => document.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
      window.inp = () => [...document.querySelectorAll("#main input")];
      window.saved = () => JSON.parse(localStorage.getItem("nativeamericanlife")).users;`);
    out = await js(`
      go("New player"); go("Make my player"); ok(said.at(-1).includes("type a name"), "empty name refused");
      inp()[0].value = " Rose  Lee "; inp()[1].value = inp()[2].value = "pw1"; go("Make my player"); await tick(250); ok(saved()["Rose Lee"], "player saved"); ok(document.title.startsWith("Native American Life: Rose Lee"), "home");
      go("Sign out"); go("Play as Rose Lee"); inp()[0].value = "no"; go("Sign in"); await tick(150); ok(document.title.startsWith("Password"), "wrong password refused"); inp()[0].value = "pw1"; go("Sign in"); await tick(150); ok(document.title.startsWith("Native American Life: Rose"), "signed in");
      go("Games"); go("Culture Quiz"); go("Play level 1"); while (R && !R.over) { const q = R.qs[R.qi]; key(String(q.choices.indexOf(q.a) + 1)); }
      await tick(1800); ok(document.title.startsWith("Level 1 complete"), "result"); ok(saved()["Rose Lee"].save.games.trivia.stars[1] === 3, "stars saved");
      go("Next level"); ok(R.level === 2, "next level"); key("Escape"); ok(document.title.startsWith("Culture Quiz"), "escape");
      go("Levels 1 to 10"); go("Level 9"); ok(said.at(-1).includes("locked"), "locked level"); key("Escape"); key("Escape"); key("Escape");
      go("Story library"); go("Animal tales"); go("Iktomi the trickster"); go("Iktomi and the Ducks"); go("Next page"); go("Add to my favorites"); ok(saved()["Rose Lee"].save.favorites.length === 1, "favorite saved"); key("Escape"); ok([...document.querySelectorAll("button")].some(b => b.textContent.includes("on page 2")), "bookmark");
      ok(saved()["Rose Lee"].save.marks["zit-iktomi-and-the-ducks"] === 1, "bookmark saved"); key("Escape"); key("Escape"); go("Keep reading"); ok(document.body.textContent.includes("Page 2 of"), "keeps reading"); key("Escape"); go("Iktomi and the Fawn"); key("Escape"); key("Escape"); key("Escape"); go("My favorite stories"); go("Iktomi and the Ducks"); key("Escape"); ok(document.title.startsWith("My favorite"), "back to favorites"); key("Escape"); key("Escape");
      go("Cooking"); go("Three Sisters Stew"); go("Start cooking"); for (let i = 0; i < 6; i++) go("Next step"); go("Finished"); ok(saved()["Rose Lee"].save.cooked[0] === "stew", "cooking saved"); go("Home");
      go("Music room"); go("Play the flute"); key("3"); key("Escape"); go("Tune: Rain on Cedar"); for (let i = 0; i < 60 && !musicSrc; i++) await tick(100); ok(musicSrc, "tune plays"); go("Stop the music"); ok(!musicSrc, "tune stops"); go("Songs from long ago"); go("Love Call"); go("Play the song"); ok(song === "lovecall" && songLoud, "song plays"); for (let i = 0; i < 60 && !musicSrc; i++) await tick(100); ok(musicSrc && musicGain.gain.value >= 0.79, "song is loud enough"); go("Stop the song"); ok(!musicSrc, "song stops"); key("Escape"); key("Escape"); key("Escape");
      go("Story library"); go("Children's stories"); go("Boys, girls"); go("How Morning Star"); ok(said.at(-1).includes("Little People"), "children's story"); key("Escape"); key("Escape"); key("Escape"); key("Escape");
      go("Instruments"); go("Rattles"); go("Deer hoof"); ok(document.title.startsWith("Deer hoof"), "instrument"); { const n = said.length; await tick(500); ok(said.length === n, "words wait for the sound"); await tick(1700); ok(said.length > n && said.at(-1).includes("dewclaws"), "words after the sound"); } key("Escape"); key("Escape");
      go("Listening game"); const right = here && PAGES && digitButtons.findIndex(b => b._spec.go && b._spec.go[1] === b._spec.go[2]); key(String(right + 1)); ok(document.title.startsWith("Right") && saved()["Rose Lee"].save.earRight === 1, "listening game"); go("Next sound"); key("Escape"); key("Escape");
      go("Herbs and remedies"); go("Plant remedies"); go("Willow"); ok(said.at(-1).includes("Reye"), "remedy safety"); key("Escape"); key("Escape"); go("Herbal recipes"); go("Wild Mint Tea"); go("Start cooking"); ok(said.at(-1).includes("Safety first"), "herb safety"); key("Escape"); key("Escape"); ok(document.title.startsWith("Herbal recipes"), "back to herbs"); key("Escape"); key("Escape");
      go("Famous chiefs"); go("Chief Joseph"); ok(said.at(-1).includes("Wallowa"), "chief"); go("Read the story"); key("Escape"); ok(document.title.startsWith("Chief Joseph"), "back to the chief"); key("Escape"); go("Sitting Bull"); key("Escape"); ok(saved()["Rose Lee"].save.chiefs.length === 2, "chiefs saved"); key("Escape"); key("Escape");
      go("Animals and their meanings"); go("Owl"); ok(said.at(-1).includes("Navajo: The owl"), "animal"); key("Escape"); key("Escape"); key("Escape"); ok(document.title.startsWith("Native American Life"), "home from animals");
      go("Tests"); go("Nations Test"); ok(R.qs.length === 20, "test"); key("Escape"); ok(document.title.startsWith("Tests"), "back to tests"); key("Escape");
      go("Settings"); document.getElementById("s_contrast").click(); ok(document.body.classList.contains("contrast"), "contrast"); document.getElementById("s_contrast").click(); key("Escape");
      for (const g of GAMES) for (const L of [1, 200]) { startGame(g.id, L); await tick(60); for (const k of ["r", "h", "1", "ArrowLeft", " "]) key(k); ok(document.querySelectorAll(".acts button").length, "buttons " + g.id); leaveRound(); }
      homePage(); ok(said.every(t => !/undefined|NaN/.test(t)), "spoken words"); return said.length + " things spoken";`);
    await shot("home"); await js("open('stories')"); await shot("stories"); await js("open('remedy', 'willow')"); await shot("remedy"); await js("open('animal', 'eagle')"); await shot("animal"); await js("open('chiefs')"); await shot("chiefs"); await js("open('earquiz')"); await shot("earquiz");
    for (const [n, code] of [["match", "startGame('match',60);press('1');press('2')"], ["rice", "startGame('rice',90);R.wait=0.1;await tick(1500)"], ["snake", "startGame('snake',1);key(' ');await tick(1700)"], ["lacrosse", "startGame('lacrosse',90);press('0');await tick(900)"], ["moccasin", "startGame('moccasin',150)"], ["drum", "startGame('drum',1)"], ["quiz", "startGame('trivia',50)"]]) { await js(code); await shot(n); }
  } catch (e) { errors.push(String(e && e.message || e)); }
  console.log(errors.length ? "WEB FAIL " + errors.join("\n") : "WEB OK " + out); app.exit(errors.length ? 1 : 0);
});
