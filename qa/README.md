# Browser QA suites

Playwright checks for the app, one file per brief or feature. Each one prints `PASS`/`FAIL` lines and
ends with `N/M passed`. They test a built app running locally; they never touch the live site.

## Setup (once)

```bash
pip install playwright          # Python 3.11+
# Chrome: the suites use /usr/bin/google-chrome. Set CHROME=/path/to/chrome to use another one.
```

## Run

```bash
npm run build:worker                                   # builds lessons + the Cloudflare worker
node node_modules/.bin/wrangler dev --port 8788        # serve it (leave running)
qa/run_all.sh                                          # every suite, one line each
qa/run_all.sh dnd me                                   # just some
BASE=http://localhost:8790 python3 qa/dnd.py           # one suite, another port
```

- **BASE**: where the app runs. Default `http://localhost:8788`. If other people run suites against
  the same server at the same time, start your own on another port (for example 8790) and set BASE;
  shared servers cause timeouts.
- **REPO**: the repo root. Default: the folder above `qa/`. Suites read the built data from
  `lib/*.generated.json` (lessons, units, glossary), so build before you run them.
- **QA_SHOTS**: where screenshots go. Default `/tmp/qa-shots`.

## Seed state

Each suite starts every browser context fresh and sets what it needs in `localStorage` itself:
the age answer (`ai-academy:age-range:v1`), lessons done (`ai-academy:lessons-done:v1`) and, where
needed, rewards or tester work. Nothing needs to be set by hand, and nothing is shared between suites.

## Special runs

- **14 units** (the unit bar and sidebar with many units): `python3 qa/fixtures12.py`, then
  `AI_ACADEMY_FIXTURES=1 npm run build:worker`, run `qa/coursenav.py`, then
  `python3 qa/fixtures12.py clean` and build normally again. The test units use keys 9–16 (shown as
  units 7–14); keys 7–8 stay free for the robot units.
- Themes and sizes: most suites run dark and light at 375 and 1280 px by themselves.

## What's here

| Suite | Checks |
|---|---|
| newunits | units ordered by position, slugs and old-address redirects, badges, diagrams follow the theme |
| units, locks, course, coursenav | unit order and labels, lesson locks and Next, course map, unit bar and sidebar |
| home, vault, builds, rewards, streak, sheet, sheet2 | home page, Word vault, My builds, XP and badges, day streak, lesson-end sheet |
| dnd, trainfix, slider14, photos | Try it drag and drop, Train & Test, the 1.4 slider, card photos and credits |
| done, nextword | a finished lesson reopens done (banner, answers shown, retake); next-word chains, 1.6 autoPick, chat answers |
| room | lesson 1.8 night-light room: layers by time, lamp follows the line, event holds and cards, reduced motion |
| milestones | Brief #28 XP milestones: extras and titles, stored for good, Next line, toast and sheet, Me pickers, Clear and under-13 wipes |
| me, theme, brand, open, polish, l12, l11_intro, lab, extras, qafix, fidelity, sweep | Me page, theme, branding, public pages, polish and QA fixes, Project Lab, every lesson's end sheet |
| prebeta | Brief #33 (audit Dec 8): unit summary wording at 0 / some / all done, a new lesson opens at its top after "Next", header links on one line from 640 to 1280 px, intro screens have a main landmark and pass axe |
| adult | Brief #34: audience text per age group (13-17, 18-24, 25+, old 18+, no age), first paint before app code, "Change" on Me, units 3-4 open for adults with "Suggested first", teens keep locks |
| day2 | Brief #35: "Up next" on the lesson-end sheet (both themes), the home-screen tip on iPhone and Android emulation (once, after 1.1's sheet, never on desktop or in an installed app, reduced motion), the calendar .ics download (no request, one event tomorrow, no repeat) |
| spoiler | Spoiler fix (Dec 14): 1.1, 1.8 and 3.1 show their own "How it breaks" heading with a neutral icon and box (h2, axe, contrast, both themes, 390 and 1280); every other lesson keeps "How it breaks" with the warning icon and box; the 1.8 opening line and the 3 changed card lines, by sorting the card. Dec 15 (Brief #40): 1.7, 2.1, 2.2, 3.3, 4.1, 4.2 and 4.3 get their own heading too; in those 7 boxes and 2.4 the activity shows once, inside the box, after the lead-in and before the explanation (4 views); each activity is done in the box; the lesson still finishes with its XP |
| onboarding | first-visit intro (8 steps), swipe cards, Privacy "Back to the intro", Replay intro, age brackets, no-scroll / no-overlap check of screens 5-8 at 6 sizes |

`homeline.py` is a helper the rewards and streak suites import.
