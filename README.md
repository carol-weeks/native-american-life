# Native American Life

A talking, fully accessible app about the many Native nations of North America, for blind and sighted people of all ages.

- **12 games, 200 levels each** (2,400 levels): Matching Game, Culture Quiz, True or Not True, Who or What Am I?, Homelands, Spelling Trail, Harvest Counting, Wild Rice Canoe, Drum Echo, Moccasin Game, Snow Snake and Lacrosse Shot.
- **Story library**: 196 full stories on four shelves (children's stories, history and true lives, myths and legends, animal tales and other stories). Find them by nation, by book, or from A to Z, keep favorites, and keep reading where you stopped. By Zitkala-Sa (Yankton Dakota), Charles Eastman (Santee Dakota), partly with Elaine Goodale Eastman, and E. Pauline Johnson (Mohawk), as told by Chief Joe Capilano (Squamish), and by Cherokee storytellers such as Swimmer and John Ax, written down by James Mooney. The children's stories were told by Haudenosaunee storytellers to Mabel Powers and by Blackfeet elders to George Bird Grinnell. The old books are unchanged, so some words in them are hurtful today; the app says so.
- **Culture library**: 79 nations by homeland, 58 people to know, 29 place names, and 11 topics of facts. A new fact of the day on the home page.
- **Famous chiefs**: 18 pages about leaders, from Chief Joseph and Sitting Bull to Wilma Mankiller, many with a life story to read.
- **Animals and their meanings**: 25 animals. Each meaning names the nation it comes from, and most lead to a story.
- **10 tests** with grades, and new questions each time.
- **16 cooking lessons**, read one step at a time, with safety notes.
- **Instruments**: 18 to hear and learn about, from the powwow drum to the Apache fiddle, and a listening game where you name the instrument.
- **Herbs and remedies**: 11 herbal recipes, step by step, and 19 plant remedies: how people used the plant long ago, what doctors say today, and a safety note. History, not medical advice.
- **Music room**: 7 songs from long ago (Omaha, Pawnee and Vancouver Island love songs, a flute call and a game song, with their stories), 9 lessons, 8 new tunes, and a flute and drums to play.
- **Natural voices**: two Piper voices, Kristin and Joe, read everything on Linux, Windows and Android, without the internet. Choose one in Settings. The web page uses the voice of the device.
- **Daily quests**, three easy ones, streaks, beads and 78 achievements.
- **Sign in and save progress**, with several players and optional passwords. Everything stays on your own device.

## Respect

There is no single "Native American culture". Facts name the nation they belong to. Sacred songs and ceremonies are left out on purpose. The background music is new, made for this app. Songs from long ago are real tunes from a book of 1900; songs of ceremony in that book are not used. This app was not made or approved by a Native nation. If something is wrong, please open an issue so we can fix it.

## Install

Downloads are on the releases page.

- **Windows:** NativeAmericanLife-Setup.exe
- **Android:** NativeAmericanLife.apk
- **Linux and Sona:** download NativeAmericanLife-Linux-Installer.sh, then run `bash NativeAmericanLife-Linux-Installer.sh`
- **Any web browser, iPhone too:** https://sona-groop.github.io/native-american-life/

## Build it yourself

- **Linux and Sona:** `bash scripts/build-linux.sh`, or `nix-build`
- **Windows:** `nix-shell -p curl unzip zip nsis librsvg imagemagick python3 gnutar bzip2 --run windows/build.sh`
- **Android:** `cd mobile/android && nix-shell sdk.nix --run ./build.sh`

## Keys

Tab and arrows move, Enter chooses, Escape goes back. In games: 1 to 9 answer, R repeats, H gives a hint. F1 help, F2 the app's voice, F3 sounds, F4 music.

## Tests

`node tests/test_engine.js` plays every level and opens every page. `electron tests/web_smoke.js` checks the web app.

## Sources

Stories: *Myths of the Cherokee* (1900), *Old Indian Legends* (1901), *Indian Boyhood* (1902), *Wigwam Evenings* (1909), *Blackfeet Indian Stories* (1915), *Stories the Iroquois Tell Their Children* (1917), *Legends of Vancouver* (1911), *Indian Heroes and Great Chieftains* (1918) and *American Indian Stories* (1921), public domain, from Project Gutenberg. `tools/build_stories.py` makes `www/stories.js` from them without changing the words. Songs: *Indian Story and Song from North America* by Alice C. Fletcher (1900), public domain; `tools/build_songs.py` takes the melodies from Project Gutenberg's MusicXML files. Plant remedies: *Uses of Plants by the Indians of the Missouri River Region* by Melvin R. Gilmore (1919, Smithsonian), and health pages from the National Institutes of Health, MedlinePlus, Mount Sinai and state extension services. Famous chiefs: National Park Service, National Archives, HistoryLink, the National Women's History Museum and other history pages. Animal meanings: the Haudenosaunee Confederacy, the Oneida Nation, the Nottawaseppi Huron Band of the Potawatomi, Sealaska Heritage, the Natural History Museum of Utah, *Zuni Fetiches* by Frank Cushing (1883), and the stories in the app. Sounds are 24-bit, 48,000 Hz stereo, made by `www/sounds.js`.

The voices: Kristin (public domain) and Joe (CC0), from rhasspy/piper-voices. `VOICES.md` lists the other free parts.

## License

Copyright (C) 2026 Carol and Josh (jhdrummer3). GNU Affero General Public License, version 3 or later. See `LICENSE`.
