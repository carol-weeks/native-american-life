#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
# Puts the notes of seven old songs into www/sounds.js, between the SONGS marks.
# From "Indian Story and Song from North America" by Alice C. Fletcher (1900), public domain,
# whose notes Project Gutenberg offers as MusicXML (ebook 25140, music/musicNN.xml).
# Only the melody the people sang or played is kept. The piano chords were added by
# the book's arrangers, so they are left out. Songs of ceremony in that book are not used.
# Usage: python3 -I tools/build_songs.py FOLDER_WITH_XML www/sounds.js   (files m08.xml and so on)
import json, re, sys
import xml.etree.ElementTree as E
src, out = sys.argv[1:3]
SONGS = {"lovecall": "15", "trysting": "08", "dawn": "11", "oldman": "18", "teasing": "17", "pawnee": "20", "bonegame": "16"}
STEP = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def melody(path):
    notes, t, div, tempo, ties = [], 0.0, 1, 100.0, {}
    for m in E.parse(path).getroot().find("part").findall("measure"):
        end, cur, grace = t, t, None
        for e in m:
            for s in ([e] if e.tag == "sound" else e.iter("sound") if e.tag == "direction" else []):
                if s.get("tempo"): tempo = float(s.get("tempo"))
            if e.tag == "attributes" and e.findtext("divisions"): div = int(e.findtext("divisions"))
            sec = lambda n: int(n) / div * 60 / tempo
            if e.tag == "backup": cur -= sec(e.findtext("duration"))
            elif e.tag == "forward": cur += sec(e.findtext("duration"))
            elif e.tag == "note":
                p, v = e.find("pitch"), e.findtext("voice") or "1"
                midi = None if p is None else 12 * (int(p.findtext("octave")) + 1) + STEP[p.findtext("step")] + int(p.findtext("alter") or 0)
                if e.find("grace") is not None:
                    if v == "1": grace = midi
                    continue
                d = sec(e.findtext("duration")); chord = e.find("chord") is not None
                at = cur - d if chord else cur
                if v == "1" and midi is not None:
                    if chord and notes and abs(notes[-1][1] - at) < 1e-6: notes[-1][0] = max(notes[-1][0], midi)   # the top line is the tune
                    else: notes.append([midi, at, d, grace, any(x.get("type") == "stop" for x in e.findall("tie"))]); grace = None
                if not chord: cur += d
                end = max(end, cur)
        t = end
    res = []
    for n in notes:
        if n[4] and res and res[-1][0] == n[0] and abs(res[-1][1] + res[-1][2] - n[1]) < 1e-3: res[-1][2] += n[2]
        else: res.append(n[:4])
    return [[m, round(a, 3), round(d, 3)] + ([g] if g else []) for m, a, d, g in res]
data = {k: melody(f"{src}/m{n}.xml") for k, n in SONGS.items()}
s = open(out, encoding="utf-8").read()
new = "// SONGS begin (made by tools/build_songs.py)\nvar SONGS = " + json.dumps(data, separators=(",", ":")) + ";\n// SONGS end"
s, k = re.subn(r"// SONGS begin.*?// SONGS end", lambda m: new, s, flags=re.S)
assert k == 1
open(out, "w", encoding="utf-8").write(s)
for k, v in data.items(): print(k, len(v), "notes", round(v[-1][1] + v[-1][2], 1), "seconds", min(n[0] for n in v), "to", max(n[0] for n in v))
