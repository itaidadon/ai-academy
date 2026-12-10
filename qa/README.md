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

## iPhone app build (Brief #36)

`qa/native.py` is separate: it checks the **app** build, not the website, and is not in `run_all.sh`.

```bash
npm run build:app          # writes out/ (the web build is not touched)
python3 qa/native.py       # serves out/ itself like Capacitor's iPhone file server, on NATIVE_PORT (default 8796)
```

It fakes the phone under `@capacitor/core` (Preferences, LocalNotifications, App, Browser) and checks: cold loads of deep
addresses, the "Want a nudge?" card and permission lines, reminder times and IDs, "Remind me tomorrow", the Me switch,
taps, storage sync (write-through, background copy, restore after iOS wipes storage), Safari links, and that the same
build in a normal browser still behaves like the website. Fix round (QA #36): the Writer's app words show only inside
the app (website words hidden there, and the other way round in a normal browser), the nudge card fits a 390 px phone,
and changing the age answer cancels reminders.

The website build must not change because of the app: it never loads app-only code or `@capacitor/*`. To prove it,
build `main` and this branch for the web (`npm run build`) and compare `.next/static` and the pre-built pages in
`.next/server/app`; apart from the build ID they are byte-for-byte the same. Real-phone checks are listed in `claude/build/36-ios-app-build.md`.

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
| onboarding | first-visit intro (8 steps), swipe cards, Privacy "Back to the intro", Replay intro, age brackets, no-scroll / no-overlap check of screens 5-8 at 6 sizes |

`homeline.py` is a helper the rewards and streak suites import.
