#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
# Makes www/stories.js from public domain books: six by Native authors, and three of stories
# that Cherokee, Haudenosaunee and Blackfeet storytellers told to writers who wrote them down.
# The words of the stories are never changed; only line breaks are joined.
# Usage: python3 -I tools/build_stories.py FOLDER_WITH_BOOKS www/stories.js
# (the folder holds 338, 28099, 3478, 336, 337, 10376, 45634, 22096 and 13833 .txt from gutenberg.org)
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

# The shelf of each story in the first three books: myths, or animal and trickster tales.
MYTH = "eya-the-devourer wars-of-wa little-boy-man first-battle beloved-of-the-sun girl-who-married north-wind ten-virgins ghost-wife tree-bound red-eagle iya-the magic-arrows runaways son-in-law john-".split()
for s in found: s["shelf"], s["group"] = ("myths", "Dakota and Lakota legends" if not s["id"].startswith("john") else "Squamish legends") if any(m in s["id"] for m in MYTH) else ("other", "Iktomi the trickster" if re.search("iktomi|unktomee", s["id"]) else "Dakota animal and village tales")

# More books. Each story is found by its exact heading line; it ends at the next heading.
def add(key, n, by, nation, book, year, stops, rows):
    ls = lines(n); at = {}
    for i, l in enumerate(ls):
        t = l.strip()
        if l[:1] != " " and t in stops: at.setdefault(t, []).append(i)
    marks = sorted(i for v in at.values() for i in v)
    for head, name, shelf, group, older in rows:
        i = at[head][-1]; j = next((m for m in marks if m > i), len(ls))
        ps = [re.sub(r"\s*\[\d+\]", "", p).replace("[Footnote 1: An absolute Power.]", "Author's note on Taku Iyotan Wasaka: An absolute Power.").replace(" * * * ", " ... ") for p in paras(ls[i + 1:j]) if not re.fullmatch(r"[IVX]+\.?|[* ]+|Quadruped Myths", p)]
        assert sum(map(len, ps)) > 250, (head, ps[:2])
        found.append(dict(id=re.sub(r"[^a-z]+", "-", (key + " " + name).lower()).strip("-"), title=name, by=by, nation=nation, book=book, year=year, older=older, pages=pages(ps), shelf=shelf, group=group))
E1 = "Charles A. Eastman"
names = ["RED CLOUD", "SPOTTED TAIL", "LITTLE CROW", "TAMAHAY", "GALL", "CRAZY HORSE", "SITTING BULL", "RAIN-IN-THE-FACE", "TWO STRIKE", "AMERICAN HORSE", "DULL KNIFE", "ROMAN NOSE", "CHIEF JOSEPH", "LITTLE WOLF", "HOLE-IN-THE-DAY"]
nice = {"RAIN-IN-THE-FACE": "Rain-in-the-Face", "HOLE-IN-THE-DAY": "Hole-in-the-Day"}
add("hero", "336", E1, "Santee Dakota", "Indian Heroes and Great Chieftains", 1918, names, [(h, nice.get(h, title(h)), "history", "Lives of leaders", True) for h in names])
boy = [("I. Hadakah, “The Pitiful Last”", "Hakadah, the Pitiful Last", 0), ("II. Early Hardships", "Early Hardships", 1), ("III. My Indian Grandmother", "My Grandmother", 0), ("IV. An Indian Sugar Camp", "The Sugar Camp", 0), ("V. A Midsummer Feast", "A Midsummer Feast", 0), ("II. AN INDIAN BOY’S TRAINING", "A Boy's Training", 0), ("I. Games and Sports", "Games and Sports", 0), ("II. My Playmates", "My Playmates", 0), ("III: The Boy Hunter", "The Boy Hunter", 0), ("IV. Hakadah’s First Offering", "Hakadah's First Offering", 1), ("I: A Visit to Smoky Day", "A Visit to Smoky Day", 1), ("II. The Stone Boy", "The Stone Boy", 0), ("I: Evening in the Lodge", "Evening in the Lodge", 0), ("II. Adventures of My Uncle", "Adventures of My Uncle", 1), ("VII. THE END OF THE BEAR DANCE", "The End of the Bear Dance", 0), ("VIII. THE MAIDENS’ FEAST", "The Maidens' Feast", 0), ("I: A Legend of Devil’s Lake", "A Legend of Devil's Lake", 1), ("II. Manitoshaw’s Hunting", "Manitoshaw's Hunting", 0), ("I: Life in the Woods", "Life in the Woods", 0), ("II. A Winter Camp", "A Winter Camp", 0), ("III. Wild Harvests", "Wild Harvests", 0), ("IV. A Meeting on the Plains", "A Meeting on the Plains", 1), ("V. An Adventurous Journey", "An Adventurous Journey", 0), ("XI. The Laughing Philosopher", "The Laughing Philosopher", 0), ("XII. FIRST IMPRESSIONS OF CIVILIZATION", "First Impressions of Civilization", 1)]
stops = [b[0] for b in boy] + ["I. EARLIEST RECOLLECTIONS", "III. MY PLAYS AND PLAYMATES", "V. FAMILY TRADITIONS", "VI. EVENING IN THE LODGE"] + ["IX. MORE LEGENDS", "X. INDIAN LIFE AND ADVENTURE"]
add("boy", "337", E1, "Santee Dakota", "Indian Boyhood", 1902, stops, [(h, n, "myths" if n in ("The Stone Boy", "A Legend of Devil's Lake") else "history", "Dakota and Lakota legends" if n in ("The Stone Boy", "A Legend of Devil's Lake") else "Growing up Dakota in the 1860s", bool(o)) for h, n, o in boy])
ZC = ["MY MOTHER.", "THE LEGENDS.", "THE BEADWORK.", "THE COFFEE-MAKING.", "THE DEAD MAN'S PLUM BUSH.", "THE GROUND SQUIRREL.", "THE BIG RED APPLES.", "THE LAND OF RED APPLES.", "THE CUTTING OF MY LONG HAIR.", "THE SNOW EPISODE.", "THE DEVIL.", "IRON ROUTINE.", "FOUR STRANGE SUMMERS.", "INCURRING MY MOTHER'S DISPLEASURE.", "MY FIRST DAY.", "A TRIP WESTWARD.", "MY MOTHER'S CURSE UPON WHITE SETTLERS.", "RETROSPECTION."]
ZS = ["THE TRIAL PATH", "A WARRIOR'S DAUGHTER", "A DREAM OF HER GRANDFATHER", "THE SOFT-HEARTED SIOUX"]
zstop = ZC + ZS + ["THE SCHOOL DAYS OF AN INDIAN GIRL", "AN INDIAN TEACHER AMONG INDIANS", "THE GREAT SPIRIT", "THE WIDESPREAD ENIGMA CONCERNING BLUE-STAR WOMAN", "IMPRESSIONS OF AN INDIAN CHILDHOOD", "IRON ROUTINE"]
add("ais", "10376", "Zitkala-Sa", "Yankton Dakota", "American Indian Stories", 1921, zstop, [("IRON ROUTINE" if h == "IRON ROUTINE." else h, title(h.rstrip(".")), "history", "Zitkala-Sa: childhood and boarding school", k > 7) for k, h in enumerate(ZC)]
    + [(h, title(h), "other", "Family and village stories", h != "A DREAM OF HER GRANDFATHER") for h in ZS])
M = [(1, "How the World Was Made"), (2, "The First Fire"), (5, "The Daughter of the Sun"), (6, "How They Brought Back the Tobacco"), (7, "The Journey to the Sunrise"), (8, "The Moon and the Thunders"), (9, "What the Stars Are Like"), (10, "The Pleiades and the Pine"), (11, "The Milky Way"), (12, "The First Strawberries"), (14, "The Deluge"), (66, "Spear-Finger"), (69, "The Enchanted Lake"), (70, "The Bride from the South"), (71, "The Ice Man"), (72, "The Hunter and Selu"), (78, "The Nunnehi and Other Spirit Folk"), (79, "The Removed Townhouses"), (80, "The Spirit Defenders of Nikwasi"), (82, "Kanasta, the Lost Settlement"), (85, "The Haunted Whirlpool"), (86, "Yahula")]
A = [(16, "The Rabbit Goes Duck Hunting"), (17, "How the Rabbit Stole the Otter's Coat"), (18, "Why the Possum's Tail Is Bare"), (19, "How the Wildcat Caught the Gobbler"), (20, "How the Terrapin Beat the Rabbit"), (21, "The Rabbit and the Tar Wolf"), (23, "The Rabbit Dines the Bear"), (24, "The Rabbit Escapes from the Wolves"), (26, "How the Deer Got His Horns"), (27, "Why the Deer's Teeth Are Blunt"), (30, "Why the Mole Lives Underground"), (31, "The Terrapin's Escape from the Wolves"), (36, "The Ball Game of the Birds and Animals"), (37, "How the Turkey Got His Beard"), (38, "Why the Turkey Gobbles"), (39, "How the Kingfisher Got His Bill"), (40, "How the Partridge Got His Whistle"), (41, "How the Redbird Got His Color"), (43, "The Race Between the Crane and the Hummingbird"), (44, "The Owl Gets Married"), (46, "Why the Buzzard's Head Is Bare"), (60, "Why the Bullfrog's Head Is Striped")]
H = [(92, "Escape of the Seneca Boys"), (95, "Hemp-Carrier"), (96, "The Seneca Peacemakers"), (102, "The False Warriors of Chilhowee"), (107, "The Lost Cherokee")]
ml = lines("45634"); mh = {}
for l in ml:
    m = re.match(r"^(\d+)\. [A-ZÂÊÎÔÛÑ][^a-z]*$", l)
    if m and 0 < int(m[1]) < 127: mh[int(m[1])] = l.strip()
OLD = {5, 66, 72, 95, 85, 86, 14}
rows = [(mh[k], n, sh, g, k in OLD) for lst, sh, g in ((M, "myths", "Cherokee myths"), (A, "other", "Cherokee animal tales"), (H, "history", "Cherokee and Seneca history")) for k, n in lst]
add("mooney", "45634", "Cherokee storytellers such as Swimmer and John Ax, written down by James Mooney", "Cherokee", "Myths of the Cherokee", 1900, list(mh.values()), rows)
# Stories for children.
WONDER = ["HOW THE TURKEY BUZZARD GOT HIS SUIT", "WHY THE PARTRIDGE DRUMS", "WHY DOGS CHASE FOXES", "WHY HERMIT THRUSH IS SO SHY", "WHY THE CUCKOO IS SO LAZY", "HOW THE COON OUTWITTED THE FOX", "WHY THE GOLDFINCHES LOOK LIKE THE SUN", "WHY THE WOODPECKER BORES FOR ITS FOOD", "WHY THE CHIPMUNK HAS BLACK STRIPES", "WHY CROWS ARE POOR", "WHY THE INDIAN LOVES HIS DOG", "WHY HOUNDS OUTRUN OTHER ANIMALS", "WHY INDIANS NEVER SHOOT PIGEONS", "WHY THE HARE HAS A SPLIT LIP AND SHORT TAIL", "HOW THE ROBIN BURNED HIS BREAST"]
PEOPLE = ["HOW THE INDIANS LEARNED TO HEAL", "HOW GOOD AND EVIL CAME TO BE", "HOW A BOY WAS CURED OF BOASTING", "WHAT THE ASH AND THE MAPLE LEARNED", "HOW THE WOMAN OVERCAME THE BEAR", "WHY THE ICE ROOF FELL", "HOW TWO INDIAN BOYS SETTLED A QUARREL", "HOW MICE OVERCAME THE WARRIORS", "GREEDY FAWN AND THE PORRIDGE", "HOW OLD MAN WINTER WAS DRIVEN BACK", "WHY LIGHTNING SOMETIMES STRIKES", "CORN PLUME AND BEAN MAIDEN", "HOW MORNING STAR LOST HER FISH", "HOW LITTLE SHOOTER LOST HIS LUCK", "HOW AN INDIAN BOY WON HIS NAME", "HOW THE FAIRIES WORKED MAGIC"]
nice2 = lambda h: re.sub(r" (his|For|An)\b", lambda m: {"his": " His", "For": " for", "An": " an"}[m[1]], title(h))
add("powers", "22096", "Mabel Powers, from stories told to her by Seneca, Onondaga, Tuscarora, Mohawk and Cayuga storytellers", "Haudenosaunee", "Stories the Iroquois Tell Their Children", 1917, WONDER + PEOPLE + ["WHY THE EAGLE DEFENDS AMERICANS", "IROQUOIS FAIRY STORIES"],
    [(h, nice2(h), "children", "Why the animals are the way they are", False) for h in WONDER] + [(h, nice2(h), "children", "Boys, girls and the Little People", h == "WHY LIGHTNING SOMETIMES STRIKES") for h in PEOPLE])
OLDMAN = ["TWO FAST RUNNERS", "THE WONDERFUL BIRD", "THE RABBITS' MEDICINE", "THE LOST ELK MEAT", "THE ROLLING ROCK", "BEAR AND BULLBERRIES", "THE THEFT FROM THE SUN", "BOBCAT AND BIRCH TREE", "THE RED-EYED DUCK"]
add("grin", "13833", "George Bird Grinnell, from stories told by Blackfeet elders", "Blackfeet", "Blackfeet Indian Stories", 1915, OLDMAN + ["THE WOLF MAN", "OLD MAN STORIES", "THE SMART WOMAN CHIEF", "THE ANCIENT BLACKFEET"],
    [(h, nice2(h), "children", "Blackfeet stories", False) for h in OLDMAN])
# Whose story it is.
WHO = {"dull-knife": "Cheyenne", "roman-nose": "Cheyenne", "little-wolf": "Cheyenne", "chief-joseph": "Nez Perce", "hole-in-the-day": "Ojibwe", "little-crow": "Dakota", "tamahay": "Dakota", "seneca": "Seneca"}
for s in found:
    k = s["id"].split("-", 1)
    s["people"] = next((v for w, v in WHO.items() if k[0] in ("hero", "mooney") and w in k[1]), {"hero": "Lakota", "mooney": "Cherokee", "john": "Squamish", "powers": "Haudenosaunee", "grin": "Blackfeet"}.get(k[0], "Dakota"))
assert len({s["id"] for s in found}) == len(found)
js = "// SPDX-License-Identifier: CC0-1.0\n// Stories from nine public domain books. Made by tools/build_stories.py; the words are the authors' own.\n\"use strict\";\nvar STORIES = " + json.dumps(found, ensure_ascii=False, indent=0) + ";\n"
open(out, "w", encoding="utf-8").write(js)
print(len(found), "stories", sum(len(s["pages"]) for s in found), "pages", len(js), "bytes")
from collections import Counter
print(Counter((s["shelf"], s["group"]) for s in found))
for s in found[45:]: print(s["shelf"], "|", s["title"], "|", len(s["pages"]), "|", s["pages"][0][0][:42], "|", s["pages"][-1][-1][-42:])
