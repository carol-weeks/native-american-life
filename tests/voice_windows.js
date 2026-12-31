// SPDX-License-Identifier: AGPL-3.0-or-later
// Tests the real Windows program and its voice engine, on Linux, on a hidden display, with no sound:
//   mkdir T; cp -r windows/app/. T; cp -r www T/www; tools/get_voices.sh linux T
//   electron tests/voice_windows.js T      (WAVS=folder keeps what was said)
const { app } = require("electron"), fs = require("fs"), os = require("os"), path = require("path");
const dir = path.resolve(process.argv[process.argv.length - 1]), wavs = process.env.WAVS;
app.commandLine.appendSwitch("mute-audio");
app.setPath("userData", fs.mkdtempSync(path.join(os.tmpdir(), "nal-")));
const end = m => { console.log(m); app.exit(/^VOICE OK/.test(m) ? 0 : 1); };
setTimeout(() => end("VOICE FAIL too slow"), 50000);
app.on("browser-window-created", (_e, win) => {
  const send = win.webContents.send.bind(win.webContents); let count = 0;
  win.webContents.send = (name, id, wav, ms) => { if (name === "voice" && wav) { count++; if (wavs) fs.writeFileSync(path.join(wavs, "win" + String(id).padStart(3, "0") + ".wav"), Buffer.from(wav)); } send(name, id, wav, ms); };
  win.webContents.on("did-finish-load", async () => {
    try {
      const out = await win.webContents.executeJavaScript(`(async () => {
        const tick = ms => new Promise(r => setTimeout(r, ms)), until = async (f, m) => { for (let i = 0; i < 400; i++) { if (f()) return; await tick(50); } throw new Error(m + " " + JSON.stringify([NALVoice.said, NALVoice.state()])); };
        if (!PIPER) throw new Error("no Piper"); useProfile(null); await until(() => NALVoice.said.length > 1, "the home page speaks");
        S.rate = 1.6; open("chief", "joseph"); if (NALVoice.said.length > 5) throw new Error("old words go on");
        NALVoice.said.length = 0; await until(() => NALVoice.said.some(t => t.includes("what is now Oregon")), "a chief");
        settingsPage(); const v = document.getElementById("s_voice"); if (!v || v.options.length !== 2) throw new Error("no voice choice"); v.selectedIndex = 1; v.dispatchEvent(new Event("change")); if (S.voice !== "joe") throw new Error("joe not chosen");
        await until(() => NALVoice.said.some(t => t.includes("my name is Joe")), "Joe speaks");
        NALVoice.said.length = 0; let t = performance.now(); say("Middle.", true); await until(() => NALVoice.said.includes("Middle!"), "a new word"); say("Middle.", true); t = performance.now(); await until(() => NALVoice.said.filter(x => x === "Middle!").length > 1, "a known word"); const again = performance.now() - t;
        key = new KeyboardEvent("keydown", { key: "F2", bubbles: true }); say("This is a long sentence that is stopped by the key F2.", true); document.dispatchEvent(key); await tick(700); const s = NALVoice.state(); if (s.playing || s.waiting) throw new Error("F2 does not stop the voice"); if (s.failed) throw new Error(s.failed + " pieces failed");
        return "a known word was heard in full after " + Math.round(again) + " ms, " + s.kept + " short lines kept"; })()`);
      end("VOICE OK " + count + " pieces made. " + out);
    } catch (e) { end("VOICE FAIL " + e.message); }
  });
});
require(path.join(dir, "main.js"));
