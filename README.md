# Many Nations With Sona

A talking, fully accessible app about the many Native nations of North America, for blind and sighted people of all ages.

- **12 games, 200 levels each** (2,400 levels): Matching Game, Culture Quiz, True or Not True, Who or What Am I?, Homelands, Spelling Trail, Harvest Counting, Wild Rice Canoe, Drum Echo, Moccasin Game, Snow Snake and Lacrosse Shot.
- **45 full stories** in the words of Native authors: Zitkala-Sa (Yankton Dakota), Charles Eastman (Santee Dakota) with Elaine Goodale Eastman, and E. Pauline Johnson (Mohawk), as told to her by Chief Joe Capilano (Squamish).
- **Culture library**: 79 nations by homeland, 58 people to know, 29 place names, and 11 topics of facts. A new fact of the day on the home page.
- **10 tests** with grades, and new questions each time.
- **16 cooking lessons**, read one step at a time, with safety notes.
- **Music room**: 9 lessons, 8 tunes, and a flute and drums to play.
- **Daily quests**, streaks, beads and 68 achievements.
- **Sign in and save progress**, with several players and optional passwords. Everything stays on your own device.

## Respect

There is no single "Native American culture". Facts name the nation they belong to. Sacred songs and ceremonies are left out on purpose. The music is new, made for this app, and is not a traditional song of any nation. This app was not made or approved by a Native nation. If something is wrong, please open an issue so we can fix it.

## Install

- **Linux and Sona:** `bash scripts/build-linux.sh`, or `nix-build`
- **Web:** open `www/index.html`
- **Windows:** `nix-shell -p curl unzip zip nsis librsvg imagemagick python3 --run windows/build.sh`
- **Android:** `cd mobile/android && nix-shell sdk.nix --run ./build.sh`

## Keys

Tab and arrows move, Enter chooses, Escape goes back. In games: 1 to 9 answer, R repeats, H gives a hint. F1 help, F2 the app's voice, F3 sounds, F4 music.

## Tests

`node tests/test_engine.js` plays every level and opens every page. `electron tests/web_smoke.js` checks the web app.

## Sources

Stories: *Old Indian Legends* (1901), *Wigwam Evenings* (1909) and *Legends of Vancouver* (1911), public domain, from Project Gutenberg. `tools/build_stories.py` makes `www/stories.js` from them without changing the words. Sounds are 24-bit, 48,000 Hz stereo, made by `www/sounds.js`.

## License

Copyright (C) 2026 Carol and Josh (jhdrummer3). GNU Affero General Public License, version 3 or later. See `LICENSE`.
