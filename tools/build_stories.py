#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
# Makes www/stories.js from three public domain books by Native authors.
# The words of the stories are never changed; only line breaks are joined.
# Usage: python3 -I tools/build_stories.py FOLDER_WITH_BOOKS www/stories.js
# (the folder holds 338.txt, 28099.txt and 3478.txt from gutenberg.org)
import json, re, sys
src, out = sys.argv[1:3]
OLDER = {"THE LITTLE BOY MAN", "THE RETURN OF THE LITTLE BOY MAN", "THE FIRST BATTLE", "THE WAR-PARTY", "THE GHOST WIFE", "THE MAGIC ARROWS", "THE TREE-BOUND", "SHOOTING OF THE RED EAGLE", "THE WARLIKE SEVEN", "THE LOST SALMON-RUN", "THE BADGER AND THE BEAR", "IYA, THE CAMP-EATER", "THE LOST ISLAND"}
BOOKS = {
  "zit": ("338", "Zitkala-Sa", "Yankton Dakota", "Old Indian Legends", 1901),
  "east": ("28099", "Charles A. Eastman and Elaine Goodale Eastman", "Santee Dakota", "Wigwam Evenings", 1909),
  "john": ("3478", "E. Pauline Johnson, as told by Chief Joe Capilano", "Squamish, written down by a Mohawk author", "Legends of Vancouver", 1911)}
def title(t):
    small = {"and", "the", "of", "a", "in", "who", "his"}
    w = t.lower().split()
    r = " ".join(x if i and x in small else "-".join(p[:1].upper() + p[1:] for p in x.split("-")) for i, x in enumerate(w))
    return r.replace("Iktomi's", "Iktomi's")
def lines(n):
    t = open(f"{src}/{n}.txt", encoding="utf-8-sig").read().replace("\r", "")
    return t.split("*** START OF")[1].split("*** END OF")[0].split("\n")
def isHead(l): return "HANDLING THEM" not in l and bool(re.fullmatch(r"[A-Z][A-Z ,'’\-]{5,}\.?", l.strip())) and l.strip() == l.strip().upper()
def paras(ls):
    text = re.sub(r"\[Illustration.*?\]", "", "\n".join(ls), flags=re.S)
    ps = [re.sub(r"\s+", " ", p).strip() for p in re.split(r"\n\s*\n", text)]
    ps = [p.replace("_", "").replace("--", " - ") for p in ps if p and not re.fullmatch(r"[_\s]*Page \d+[_\s]*", p)]
    return [p for p in ps if re.search("[A-Za-z]", p) and "HANDLING THEM" not in p and not re.match(r"_?Page \d+", p)]
def pages(ps):
    res, cur, n = [], [], 0
    for p in ps:
        if cur and n + len(p) > 1500: res.append(cur); cur, n = [], 0
        cur.append(p); n += len(p)
    if cur:
        if res and n < 350: res[-1] += cur
        else: res.append(cur)
    return res
found = []
for key, (n, by, nation, book, year) in BOOKS.items():
    ls = lines(n); heads = [i for i, l in enumerate(ls) if isHead(l)]
    want = None
    if key == "john": want = {"THE TWO SISTERS", "THE LOST SALMON-RUN", "THE DEEP WATERS", "THE LOST ISLAND"}
    for k, i in enumerate(heads):
        h = ls[i].strip().rstrip(".")
        if want is not None and h not in want: continue
        j = heads[k + 1] if k + 1 < len(heads) else len(ls)
        if h == "THE TWO SISTERS": j = heads[k + 2]
        body = [l for l in ls[i + 1:j] if not (h == "THE TWO SISTERS" and l.strip() == "THE LIONS")]
        ps = paras(body)
        if sum(map(len, ps)) < 1500 or re.search(r"EVENING|PREFACE|CONTENTS|ILLUSTRATIONS|OLD INDIAN LEGENDS|WIGWAM", h): continue
        found.append(dict(id=re.sub(r"[^a-z]+", "-", (key + " " + h).lower()).strip("-"), title=title(h), by=by, nation=nation, book=book, year=year, older=h in OLDER, pages=pages(ps)))
js = "// SPDX-License-Identifier: CC0-1.0\n// Forty-five stories from three public domain books. Made by tools/build_stories.py; the words are the authors' own.\n\"use strict\";\nvar STORIES = " + json.dumps(found, ensure_ascii=False, indent=0) + ";\n"
open(out, "w", encoding="utf-8").write(js)
print(len(found), "stories", sum(len(s["pages"]) for s in found), "pages", len(js), "bytes")
for s in found: print(s["id"], "|", s["title"], "|", len(s["pages"]), "|", s["pages"][0][0][:50], "|", s["pages"][-1][-1][-60:])
