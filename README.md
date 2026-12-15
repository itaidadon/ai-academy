# Glimzu

> **The name:** the product is called **Glimzu** (say "GLIM-zoo"; Itai, Dec 7). It replaced the
> working names "AI Academy" and the placeholder before it. The name shown to learners is set in ONE place,
> `lib/brand.ts` (`PRODUCT_NAME`); a rename is that one line.
> **Kept on purpose:** the storage keys (`ai-academy:...`), the GitHub repo name and the
> `ai-academy` Worker / workers.dev address. Renaming the keys would wipe every tester's progress.
> **The logo** (Itai's fox) lives in `public/brand/` (paths in `lib/brand.ts`): `logo-mark.svg` beside the
> name in the header, `favicon.svg` (the fox on his light tile) as the tab icon, and PNG icons for phones and
> the web manifest (`/manifest.webmanifest`). The PNGs are drawn from `favicon.svg` and `tools/brand/src-*.svg`.
> To swap any of them, replace the SVG (keep the name) and run `python3 tools/brand/render-icons.py`;
> a test fails if you forget.

A web app that teaches how AI works, for curious people aged 13 and up.
Lessons are short and start with something to *do*, not a wall of text.

This is the **version 1 foundation**: a home page that lists lessons and one
placeholder lesson. All lesson text marked **PLACEHOLDER** is meant to be replaced.

Built with Next.js, TypeScript, Tailwind CSS and shadcn/ui-style components.
It runs on **Cloudflare Workers (free plan)**.

---

## How it's organised

| Folder / file | What's in it |
| --- | --- |
| `content/lessons/` | **The lessons.** One markdown file per lesson. This is the folder you'll touch most. |
| `styles/brand-tokens.css` | **The look.** All colours, fonts, text sizes, spacing and corner rounding in one file. Change it here and the whole app follows. |
| `app/` | The pages: `page.tsx` is the home page, `lessons/[slug]/page.tsx` is the lesson page template. |
| `components/lesson/` | The interactive parts of a lesson: the "Try it" sorting game, the quiz, and the three widgets in `widgets/`. |
| `scripts/widgets.mjs` | Checks the widget settings in lesson files (see "Widgets" below). |
| `lib/train-test-model.ts` | The tiny nearest-neighbour model behind Train & Test. |
| `components/ui/` | Reusable building blocks (buttons, cards, badges, progress bar). |
| `lib/quiz.ts` | How typed quiz answers are checked. |
| `scripts/build-lessons.mjs` | Turns the lesson files into data the app can use. Runs automatically. |
| `wrangler.jsonc`, `open-next.config.ts` | Cloudflare settings. Free plan only. |

### Every lesson follows the same shape

1. **Try it** – a hands-on activity on the first screen (for example, sort six cards into two groups by tapping).
2. **The core idea** – one idea, explained simply.
3. **How it breaks** – a moment showing where AI goes wrong.
4. **Quick check** – a three-question quiz.
5. **Go deeper** – an optional box for people who want more.

### Quiz rules (approved by Itai)

- Every answer, right or wrong, shows a short explanation.
- Unlimited retries.
- No hearts, timers or waiting. A mistake never locks anyone out.
- Typed answers ignore capital letters, extra spaces and end punctuation. A lesson can list several answers that all count as right (for example "data" and "examples").

---

## How to add a lesson

Lessons are plain text files. You don't need to touch any code.

1. Copy `content/lessons/01-what-is-ai.md` and rename it, e.g. `02-where-data-comes-from.md`.
   The file name becomes the web address: `/lessons/02-where-data-comes-from`.
2. At the top, between the `---` lines, change:
   - `title` – the lesson name
   - `minutes` – roughly how long it takes
   - `order` – its place in the list (1, 2, 3…)
   - `summary` – one line for the home page
   - `breaksHeading` (optional) – a heading for the "How it breaks" box, used instead of "How it breaks". One line, 30 characters or fewer. Use it when the box holds an activity and "How it breaks" would give away what the learner should find out. The box then gets a neutral icon and colour instead of the warning ones. Leave it out to keep "How it breaks".
   - `tryIt` – an optional `title`, the prompt, the groups (`bins`, 2 to 4) and the cards (`items`). Each card says which group is right (`answer`) and `why`.
   - `quiz` – three questions. A `choice` question lists options; mark the right one with `correct: true` and give every option a `why`. Write the `why` as the reason only (no "Correct" or "Not quite" at the start): the app adds those words itself. A `text` question lists every accepted answer under `answers` plus one `explanation`.
3. Below the second `---`, write the three text sections under these exact headings:
   `## Core idea`, `## How it breaks`, `## Go deeper` (and optionally `## After the quiz`). Normal markdown works (**bold**, *italic*, lists, links).
4. Save. The lesson appears on the home page automatically.

Published lessons (not `draft: true`) must have **exactly 3 quiz questions**, at least **one typed
question with 2 or more accepted answers**, and a `why` on every option.

**Lesson locks — `requires: [lesson numbers]`** (lessons and projects). The lessons to finish
first, e.g. `requires: [2]` or `requires: [1, 4, 9]`; `[]` or leaving it out means none. Each number
must be an existing, published lesson, and for a lesson it must be earlier than the lesson itself.
A lesson counts as finished when all its quiz questions are right; that is saved on the device only
(`ai-academy:lessons-done:v1`). A locked page lists every missing lesson in order, including
indirect ones (project 1 needs 9, and 9 needs 6, so it asks for 6 too).

**Put a widget at an exact spot — a marker line.** By default a widget sits at its `place`
(`try` or `breaks`). To put it somewhere inside a section instead, add this line on its own in the
lesson body, where the widget should appear:

```
Try the night-light below.

<!-- widget: thresholdSlider -->

If you tried every line, ...
```

Use the widget's key: `trainTest`, `thresholdSlider`, `nextWord`, `nextWordCompare`, or the sorts
`tryIt` / `breaksSort`. If a lesson has two of the same kind, add the number: `<!-- widget: trainTest 2 -->`.
The widget then shows only at the marker. A marker that names a widget the lesson doesn't have,
or is used twice, stops the build with a message.

Unknown settings also stop the build (for example `lockd:` instead of `locked:`), at every level:
top of the file, widgets, cards, items and quiz. The only extra keys allowed are the Writer's
QA notes `expect` and `expectAfterFix` on Train & Test cards; the app ignores them.

If something is missing (for example a quiz option without a `why`), the build stops and
prints a plain message saying which file and what to fix.

---

## Hidden draft lessons

Add `draft: true` at the top of a lesson file to keep it **off the home page**. Its address still
works (for example `/lessons/90-demo-train-test`), it shows a "Draft" badge, and search engines are
asked not to list it. The three `9x-demo-*.md` files are drafts that show every widget feature for QA.

---

## A second sort after "How it breaks" — key `breaksSort:`

Same shape as `tryIt`, but it sits right after the "How it breaks" text, so the learner *does*
the breaking moment (lesson 1: sort winged things by whether they really fly).

```yaml
breaksSort:
  place: breaks          # optional; this is the only place it can go
  title: "Test the rule" # optional; default "Break it"
  prompt: "The rule says: if it has wings, it flies. Sort each one by what's really true."
  bins:                  # 2, 3 or 4 groups (tryIt also accepts 2–4 now)
    flies: "Flies"
    noFly: "Doesn't fly"
  items:
    - text: "🐧 Penguin"
      answer: noFly      # must be one of the bin keys
      why: "It has wings but can't fly."   # required: every card explains itself
```

---

## Widgets

Three interactive pieces a lesson can use. Each one lives in the lesson's frontmatter under its own
key. A key can hold **one** widget or a **list** of widgets (start each with `-`).

**Order:** in each place, sorts and widgets appear in the order their keys are written in the
lesson file. For example, lesson 9 lists `nextWordCompare:` before `tryIt:`, so its compare
widget shows before the sort.

Every widget accepts these common fields:

| Field | Meaning |
| --- | --- |
| `place` | `try` (default) = top of the lesson, after any sort. `breaks` = right after the "How it breaks" text. |
| `title` | Heading. Default "Try it" (place `try`) or "Break it" (place `breaks`). |
| `prompt` | One or two sentences telling the learner what to do. |

Every widget has a **Start over** button, works by tap and keyboard, and never locks anyone out.
If a field is wrong, `npm run build` stops and says which lesson and what to fix.

### 1. Train & Test — key `trainTest:` (lessons 2, 3, 5)

The learner labels training cards, presses **Train**, and a tiny model guesses new test cards.

```yaml
trainTest:
  prompt: "Label each fruit card, then press Train."
  labels:                 # the answers the learner can pick (key: shown text). Alias: bins
    apple: "Apple"
    banana: "Banana"
  clues:                  # what the model can "see" on each card. Alias: features
    shape: "Shape"        # short form: any words; same word = same, different = different
    colour:
      label: "Colour"
      values: [red, orange, yellow, green]   # optional ORDERED scale: neighbours count as "close"
      weight: 1           # optional: how loud this clue is (default 1). Background in lesson 3 = 4
    # a clue with `type: number` takes numbers instead of words
  train:                  # cards the learner labels. Alias: cards
    - name: "Red apple"   # caption (also read out by screen readers)
      emoji: "🍎"         # the picture
      scene: none         # optional background: none, snow, grass, sky, indoor, night, water, sand
      size: medium        # optional: small, medium, big
      clues: { colour: red, shape: round }   # one value for EVERY clue. Alias: features
      answer: apple       # the true label
  test:                   # new cards the model guesses. Same fields, plus optional:
    - { name: "Green apple", emoji: "🍏", clues: { colour: green, shape: round }, answer: apple,
        group: "green fruit",   # optional: shows "Right for green fruit: x%" (lesson 5)
        note: "" }              # optional: small text under the result
  fix:                    # optional "Fix it" button: adds these cards (already labelled) and retrains
    button: "Fix it: add 2 green apples"
    note: "Give the model the examples it was missing."
    cards: [ ...same card fields... ]
  newTest:                # optional second test of the SAME trained model (lesson 11)
    button: "Test on new cards"
    cards: [ ...same card fields... ]
    afterTest: "Shown under the new score. {correct}/{total}/{wrong} work here too."
  # If the `test` cards are copies of the `train` cards (same name and clues), the heading says
  # "guesses its training cards" instead of "new cards".
  afterTest: "Shown under the score before the fix."    # optional
  afterFix: "Shown under the score after the fix."      # optional
  # In afterTest/afterFix, {correct}, {total} and {wrong} are filled from the live score.
  onlyIfLabelsMatch: true # optional (default true): afterTest/afterFix only show when the learner
                          #   labelled EVERY training card as its `answer` and trained on them all.
                          #   Set false to always show them.
  showClues: true         # optional: "What the model looked at" bars (default true)
  k: 3                    # optional: how many nearest cards vote (default 3)
  unsureBelow: 0.75       # optional: below this share of the vote it says "not sure"
  farAway: 0.25           # optional: if the nearest card differs more than this (0–1), "not sure"
```

How the model works (so you can predict it): it compares a test card with every training card,
clue by clue (0 = same, 1 = different; on a `values` scale, neighbours are partly the same), weighted
by `weight`. The `k` closest cards vote; closer cards get a much bigger vote. It says **not sure** when
the vote is split, nothing is close, or a clue value never appeared in training (e.g. "green").
The model learns the **learner's** labels, so a wrong label really does teach it wrong.
"What the model looked at" = how well each clue alone sorts the training cards, times its weight.

### 2. Threshold Slider — key `thresholdSlider:` (lessons 4, 8)

The learner drags a line; live counters show correct, false alarms, misses and accuracy.

```yaml
thresholdSlider:
  view: messages          # messages (default) = two lists; timeline = a line chart over time
  start: 50               # where the line starts (also where Start over puts it)
  locked: false           # optional: true = the line is fixed; no slider or buttons (e.g. the
                          #   lazy filter). A locked start may sit outside min–max, e.g. 101 = never blocks
  lockedNote: ""          # optional: text under a locked line (a plain default is shown otherwise)
  min: 0                  # optional, default 0
  max: 100                # optional, default 100
  step: 1                 # optional
  flag: above             # above (default for messages): score >= line is flagged (blocked)
                          # below (default for timeline): score < line is flagged (light on)
  banner: "{accuracy} accurate!"   # optional big text; {accuracy} becomes the live %
  showAccuracy: true      # optional (default true)
  words:                  # optional: change any wording. Defaults for messages shown;
    score: "Spam score"   # timeline defaults talk about a light reading and the light
    line: "Block messages scoring at least"
    flagged: "Blocked"
    notFlagged: "Inbox"
    positive: "Scam"
    negative: "Real"
    falseAlarm: "Real messages blocked"
    falseAlarmOne: "Real message blocked"   # used when the count is exactly 1
    miss: "Scams that got through"
    missOne: "Scam that got through"         # used when the count is exactly 1
  items:
    - text: "You WON a free phone! Click now"
      score: 95
      positive: true      # true = really a scam / really dark. Aliases: spam, scam, dark
      emoji: "📱"         # optional
      count: 1            # optional: stands for this many identical items (e.g. 99 normal messages)
      time: "2pm"         # timeline only: label under the chart
      note: "A big cloud passes"   # timeline only: numbered event explained under the chart
```

### 3. Next-Word Picker — key `nextWord:` (lessons 6, 7, 9)

No live AI: every number comes from the lesson file. Use any mix of the four parts below.

```yaml
nextWord:
  creativity: true        # optional: shows the "Creativity" toggle (off = always the top word;
                          #   on = a weighted random pick that sometimes takes a less likely word)
  rounds:                 # guess the next word, then see the bars
    - start: "The capital of Australia is"
      options: { Sydney: 55, Canberra: 40, Melbourne: 5 }   # word: how likely (any numbers; shown as %)
      truth: "Canberra"   # optional: warns when the model's pick is not the true answer
      note: ""            # optional: shown after the reveal
  chain:                  # build a sentence one guess at a time
    start: "The cat sat on the"
    steps:                # one set of options per word added
      - { mat: 60, floor: 25, sofa: 15 }
      - { ".": 70, and: 20, while: 10 }
    note: ""              # optional
  chat:                   # scripted chatbot that "types" its answer word by word
    questions:
      - ask: "When did Einstein win the World Cup?"
        answer: "Einstein won the World Cup in 1950, scoring..."
        steps:            # optional: bars for how it chose its first words
          - { said: "Einstein won the World Cup in", options: { "1950": 45, "1954": 30 } }
        better: "Einstein never played in a World Cup. He was a physicist."   # optional
  tokens:                 # show text split into tokens
    - text: "Unbelievable!"
      pieces: ["Un", "believ", "able", "!"]   # optional; must spell the text exactly.
    - text: "Chatbots predict tokens"         # without pieces: a rough automatic split
  # Each example shows its token count ("11 tokens").
```

`options` can also be a list: `- { word: jelly, p: 70 }`. Chain steps are fixed: picking a different
word does not change the later options (it's a demo, not a live model).

### 4. Next-Word Compare — key `nextWordCompare:` (lessons 9, 11)

Canned prompts and answers from the lesson file. No live AI. Three modes:

```yaml
nextWordCompare:
  - mode: pick            # tap the prompt you think works better; both answers type out; then the reveal
    pairs:
      - prompt: ""        # optional line above the pair
        a: { label: "Prompt A", text: "I'm 15 and writing ...", answer: "- point one\n- point two" }
        b: { label: "Prompt B", text: "Help me with my essay.", answer: "Of course! ..." }
        better: a         # required in pick mode
        reveal: "Prompt A gave the task, the context and the format."
    after: ""             # optional: shown once every pair has been answered

  - mode: vote            # read two answers to one prompt, tap the better one, see votes
    pairs:
      - prompt: "Explain gravity to a 10-year-old in 2 sentences."
        a: { label: "Model A", answer: "..." }   # `text` not needed in vote mode
        b: { label: "Model B", answer: "..." }
        votes: { a: 62, b: 38 }                  # required in vote mode; shown as made-up example votes
        better: a                                # optional
        reveal: "..."
    after: "..."

  - mode: single          # send one prompt, see the answer and the reveal, then Fix it
    place: breaks
    note: "You meant the metal."    # optional line shown first
    text: "Tell me about Mercury."  # the prompt
    answer: "Mercury is the smallest planet ..."
    reveal: "Your prompt didn't say which Mercury ..."
    fix:                            # optional
      button: "Fix it"
      text: "Tell me about mercury, the metal ..."
      answer: "Mercury is a silvery metal ..."
      reveal: ""                    # optional, shown after the better answer
```

Answers keep line breaks (`\n`), so bullet lists show as lists. Typing can be skipped, and it is
instant for people who turn on "reduce motion" on their device.

---

## A "Next step" box after the quiz

For a hands-on step that should come after the quiz (not hidden in Go deeper), use either:

- a body section with the heading `## After the quiz` (placed anywhere in the body), or
- a frontmatter field `afterQuiz:` holding markdown text (use `|` for several lines).

It shows as a "Next step" box between the quiz and Go deeper. If both are used, both show.

---

## Weekly Project Lab steps — key `labSteps:` (unit 4 lessons, Brief #17)

The Lab view (`/lab/4`) shows each unit 4 lesson's "build it for real" part as numbered steps, with a
copy box for the prompt, an "Open ChatGPT in a new tab" button and a "Before you start" box. The text
comes from the lesson's own frontmatter, from its "OPTIONAL: build it for real" section. The lesson
page itself doesn't change. A lesson without `labSteps` shows in the Lab with a link to its lesson page.

```yaml
labSteps:
  needs: "Needs a ChatGPT account, with a parent's permission if under 18."   # optional, one line
  steps:                       # 1 to 8 steps, in order
    - title: "Open ChatGPT"    # short, up to 60 characters
      text: "Use the website or the desktop app. Canvas may not work in the mobile app."
    - title: "Send your clear prompt"
      text: "Send your clear prompt from the sort, or write your own. Ask ChatGPT to build it in Canvas."
      prompt: |                # optional: shown in a box with a Copy button (up to 1,000 characters)
        Make a one-page "Would you rather" poll for my friends. One question, two big buttons, and a thank-you message after a vote.
    - title: "Check the preview"
      text: "Does it do what your prompt said? Tap both buttons."
  beforeYouStart:              # optional, 1 to 6 short lines (the safety box)
    - "By default, OpenAI may use your chats to train its models. You can turn this off in **Settings → Data Controls**, or use a Temporary Chat."
    - "Never put your name, school or other personal details in the poll."
```

- `title`, `text` and `beforeYouStart` lines may use **bold** and `code`; nothing else (no links, no pictures).
- `prompt` is copied exactly as written, so write it the way the learner should send it.
- At most one step per lesson usually needs a `prompt`; any step may have one.
- The build stops with a clear message if a step has no `title` or `text`, there are more than 8 steps,
  or a field name is misspelled.
- The example above is the format only. The Writer fills the real steps for 4.1 to 4.6.

---

## Projects (premium)

Projects live in `content/projects/` (one markdown file each) and show at `/projects/<file-name>`
and in a "Projects" list on the home page. `premium: true` shows a "Premium · free during the beta"
badge. There are no payments yet (Stripe test mode comes later).

- Frontmatter: `title`, `minutes`, `minutesLabel`, `premium`, `order`, `summary`, `prerequisites`
  (lesson numbers), `done` (the checklist), `steps` (one per `## Step N` heading in the body:
  `id`, `title`, `minutes`, `action`, `expect`, optional `sample` and `checklist`), and the tool's
  settings (`scamRuleTester:` for project 1). Unknown settings stop the build.
- A step with `sample: <name>` gets **Copy prompt** (from `prompts.<name>`) and **Use a sample AI
  reply** (from `sampleReplies.<name>`). Step 5 also gets **Copy missed scams** (greyed out, with a hint, until the rules have been run once).
- A `## Test log` section is for the team and is never shown to learners.
- The learner's work is saved in their browser only (localStorage). Nothing is sent anywhere.

**Scam Rule Tester rules (project 1):** one rule per line, `phrase = points` (`phrase: points` and `→` also work; full-width characters count as normal ones).
Bullets, numbering, quote marks, `**bold**` and backticks are ignored; `+3`, `−3` and `–3` work.
`block at = N` (any capitals) sets the slider and is never a rule. Matching uses the same word
splitter as the learned model: lower case, letters and digits only, apostrophes removed, other
punctuation splits words, so `sign-up fee` matches "sign up fee". Example lines must start with
`scam:` or `ok:`. Lines (and typed messages) that look like contact details are refused: `@`, `[at]`, `http`, `hxxp`, `h t t p`, `www`, `w w w`, anything shaped like `name.com`, or 7+ digits once spaces, dots, dashes and brackets are removed. Learning and viewing the
learned model's score do not add to the final-test run counter.

`npm test` checks that the tester reproduces every number the project guide promises.

---

## Diagrams in a lesson — `content/diagrams/` (units 3–4)

Lesson diagrams are SVG files in `content/diagrams/`, placed by `content/diagrams/diagrams.json`
(lesson number, section, and the paragraph they go `after` or `before`, plus the caption), so lesson
files stay exactly as the Writer wrote them. The build inlines each SVG (so it follows the app's
Dark/Light switch), keeps its `role="img"`, `<title>` and `<desc>` as the alt text, and stops if a
paragraph isn't found or the SVG loads anything from outside. The 4.2 diagram's "Ask a human first"
gate uses the `dg-stop` / `dg-stop-soft` tokens: safety stops only (Itai, Dec 2).

## Pictures in a lesson — a picture line

Put the picture file in `public/lessons/images/` (PNG, lowercase name with dashes, 150 KB or under).
Save it at **2x**: a picture that should show 360 px wide is a 720 px file. It shows at half its
file width, or narrower on small screens. Keep text in it readable on a phone: at least 14 px when
the picture is shown about 295 px wide (its size inside a "How it breaks" box on a 375 px phone). Then add this line on its own in the lesson body, where the picture should go:

```
<!-- image: poll-before.png — a working poll with one question and two buttons -->
```

The words after the dash become the picture's **alt text**: what a screen reader says, and what
shows if the picture can't load. Describe what's in the picture. The build stops with a message if
the file is missing, too big, or the line isn't written right. Pictures are served as plain files,
so they don't count toward the Cloudflare Worker size limit.

**The unit 4 poll pictures** are made from a real page, not drawn by hand: `tools/poll-images/`
holds the plain poll page (`poll.html`, one state per picture, no outside services or brands) and
`make.py`, which saves all 8 pictures at 2x and stops if any is over 150 KB or has text smaller
than 14 px on a 375 px phone, even inside a "How it breaks" box. To remake them: `python3 tools/poll-images/make.py` (needs Python
Playwright, Pillow and Chrome; not part of the app's build).

## Units (Itai, Dec 1)

Lessons are grouped into **units**. Each lesson shows a **Unit.Lesson** label, like **3.2**.

**Lesson numbers inside the files don't change.** Every lesson keeps one running number as its
id: the file name and `order:` (1–12 today, unit 3 = 13–20, unit 4 = 21–26). `requires:`, saved
progress and web addresses all use that running number. The "3.2" label is worked out by the app
from the lesson's unit and its place in that unit. So:

- `requires:` takes **running numbers**: lesson 2.1 is `9`, lesson 3.1 is `13`.
  Don't write `requires: [2.1]`: YAML reads that as the decimal 2.1, and 2.10 would be the same.
- Text in a lesson ("like in lesson 3") is plain text. The app doesn't change it.

### In a lesson file

```yaml
unit: 3          # which unit (must have a unit file, below)
premium: true    # optional; a premium badge. Leave out to use the unit's setting
```

`unit:` can be left out if the unit file lists the lesson in `lessons:` (lessons 1–12 work like this
today, so their files don't need to change). If both are given, they must agree.

### Unit key, position and slug (the new units, Dec 2)

A unit has three numbers-or-names. Keep them apart:

- **`unit:`** is the fixed **key**. Lessons (`unit: 3`), saved progress, XP (`unit:3`) and badges
  (`unit-3`) use it, so it never changes. The scam unit is key 3, ChatGPT is key 4, the new free
  units are keys 5 and 6, and keys 7 and 8 are kept for the robot units.
- **`position:`** is the **unit number learners see** ("Unit 3", lesson labels like "3.2") and the
  **course order**. Everything that lists units sorts by it: the home page, Up next, the course map
  and unit bar, the Next buttons, the vault, My builds, badges and "Suggested first". Never sort by
  the key or the lesson number. Left out, it's the key.
- **`slug:`** is the address: `/units/<slug>` and `/lab/<slug>`. Old addresses by key
  (`/units/3`, `/lab/4`) redirect to the slug (next.config.ts). Left out, it's `unit-<key>`.
- **`badge:`** (optional) names the unit badge, like `"AI insider"`. Keys 1–4 keep their badge
  names in lib/rewards.ts.

`requires:` still lists running lesson numbers, but "earlier" means earlier in the **course**
(by position): lesson 27 (3.1) comes before lesson 13 (5.1).

### A unit file: `content/units/unit-3.md`

One file per unit. It sets the unit's title on the home page, and the **unit summary page** that
comes after the unit's last lesson (address `/units/<slug>`).

```markdown
---
unit: 3                    # fixed key (see above)
position: 5                # the number learners see, and the course order
slug: scam                 # address: /units/scam
badge: "Scam detector"     # optional: the unit badge's name
title: "Scam message detector"
lessons: [13, 20]          # optional: first and last running number in this unit
premium: true              # premium badge on the unit and its lessons (open to everyone in the beta)
draft: true                # optional: hide the whole unit (see below)
blurb: "One line under the unit title on the home page."
suggestedFirst: []         # e.g. unit 4 has [3]: shows "Suggested first: Unit 3". Nothing is locked by it.
words:                     # "Words you know": 3–5 terms
  - term: "False alarm"
    meaning: "A real message the detector blocked."
recap:                     # "Recap check": 3 questions, same format as a lesson quiz.
  - question: "..."        # They don't lock anything and don't count as finishing a lesson.
    type: choice
    options:
      - { text: "...", correct: true, why: "..." }
      - { text: "...", correct: false, why: "..." }
---

## What you learned

- Three bullets.

## What you built

AI rules: {rulesRight} of {rulesTotal} right, {rulesMissed} scams missed, {rulesBlocked} real messages blocked.

## What's next

Try this away from the screen: ...
```

Every section and field after `title` is optional: a unit with no summary text still gets a short
summary page ("You finished unit 1") and the Next button. The **Next** button always goes from a
unit's last lesson to its summary page, then to the next unit's first lesson. The app writes the
button, so "What's next" only needs the words.

**Hiding a unit until it's ready — `draft: true`.** Add `draft: true` to a unit file to keep the
unit and all its lessons off the home page, out of the Next buttons and without a summary page.
Their lesson addresses still work, with a "Draft" badge, so QA can test them. Lessons in a draft
unit may `require` each other; a published lesson can't require a draft one. Remove the line to
publish the unit. (Unit 4 is a draft until the Dec 5 checkpoint.) While a unit is hidden, the
previous unit's summary page ends with "All lessons" instead of a Next button.

**Releasing a unit on a date — `releaseOn: 2026-12-08`.** Until that date (Pacific time) the
unit is left out of the build completely: no home-page section, no lesson pages, no vault words, so
none of its text is in the public files. A scheduled GitHub Action
(`.github/workflows/daily-release.yml`) asks Cloudflare to rebuild `main` twice a day, so the unit
appears on its date without anyone clicking. For 7 days from that date the home page shows a
"New this week" banner and a "New" tag on the unit (worked out in the browser from the date). If a
unit has both `draft: true` and `releaseOn`, it stays hidden until `draft` is removed.

The daily rebuild needs one secret that Itai adds himself (never share it in chat): a Cloudflare
**Deploy Hook** URL for `main` (Cloudflare dashboard → the Worker → Settings → Builds → Deploy
Hooks), saved in GitHub as the Actions secret `CF_DEPLOY_HOOK_URL`. Until it exists, the Action skips
with a note. Tests fake the date with `AI_ACADEMY_TODAY=YYYY-MM-DD`.

**Numbers in "What you built"** come from the learner's own device. They are filled in where you
write these words in curly brackets:

| Word | Shows |
|---|---|
| `{lessonsDone}` / `{lessonsTotal}` | lessons finished in this unit / lessons in this unit |
| `{rulesRight}` / `{rulesTotal}` | the AI rules on the final test: right / out of (the test messages) |
| `{rulesMissed}` / `{rulesBlocked}` | the AI rules on the final test: scams missed / real messages blocked |
| `{learnedRight}` / `{learnedMissed}` / `{learnedBlocked}` | the learned model, same test |
| `{finalRuns}` | how many times the final test was run |

If the learner hasn't done that part yet, the number shows as "not yet".

## The Scam Rule Tester inside a lesson — key `scamTester:` (unit 3)

The tester from project 1 can sit inside any lesson. Every lesson shares **the same saved work**
(the same save key as project 1), so work carries over from lesson to lesson.

The tester's settings, the 60 messages, prompts and sample replies stay in one place: the
`scamRuleTester:` block (and the `done:` checklist) in the unit file. While the project 1 file is
still in `content/projects/`, they are read from there.

```yaml
scamTester:
  panel: rules             # the tab this lesson opens on and highlights:
                           #   messages | rules | learn | try | card
  steps: [prompt]          # optional: show "Copy prompt" and "Use a sample AI reply" for these
                           #   prompts (keys from scamRuleTester: prompts)
  checklist: [1]           # optional: the Done checklist items this lesson is about (numbers)
  catchUp:                 # the starting point "Catch me up" loads for this lesson
    rules: [sample:prompt]       # a list: sample:<key> = that sample AI reply's rules,
                                 #   or plain lines like "gift card = 4"
    examples: [sample:fix]       # same, for the "Add training examples" box
    blockAt: 3                   # the slider
    runTraining: true            # as if "Run on training messages" was pressed
    finalRuns: 1                 # final-test runs done (1 or more = final test run on these rules)
    learned: true                # as if "Learn from examples" was pressed
    checklist: [1, 3]            # Done checklist boxes ticked
```

Put it in the lesson with a marker line, where it should appear:

```
<!-- widget: scamTester -->
```

**Catch me up** is for someone who skipped ahead or lost their work. If there is already saved work,
it **asks first** ("Replace your work with the starting point for lesson 3.4?") and changes nothing
unless they say yes. Everything in `catchUp:` is optional: leave it all out for "start empty".

## Word vault — `content/glossary.md` (Brief #11)

Every AI word from the lessons, at `/vault`. One file, frontmatter only:

```yaml
---
terms:
  - term: "Model"
    lesson: 1          # running id of the lesson that teaches it (1 = lesson 1.1, 9 = 2.1)
    short: "The pattern a computer ends up with after learning from examples."
    example: "..."     # optional
---
```

A word unlocks when its lesson is finished on this device. Locked words show their name and
"Unlocks in 2.3"; their meaning stays hidden. Words from a hidden (`draft: true`) unit are left
out. Unknown fields, a missing `short`, a word listed twice, or a lesson that doesn't exist (or is
a draft) stop the build. The home page has a **Continue** button: the first lesson, in course
order, that isn't done and isn't locked ("Start: 1.1 …" on a new device).

**Hooks for points and badges (not built yet).** Each time a lesson is newly finished, the app
fires `ai-academy:lesson-done` on `window` with `{ lesson, done }` (lib/progress-client.ts). Points
or badges can listen to that later, once the Architect's plan is approved.

## XP, badges and day streak (Briefs #13 and #16, spec: curriculum/points-badges.md)

Learners see **XP** (Itai, Dec 1); some code names still say "points".

This browser only: no accounts, no leaderboard. Saved under `ai-academy:rewards:v1`
(`{ earned: { id: date }, streak: { count, best, lastDay, lastAt, freezes, freezeWeek } }`), which "Clear my progress" and the under-13 answer wipe.

- **Points:** finish a lesson 10, finish a unit (all its lessons) 25, first training run / final
  test / Learn from examples 5 each (once), open Go deeper 2 (once per lesson). Points only go up.
- **Badges:** 14 today: 4 general (First step, Curious, Deep diver, Steady week), 1 per unit on the
  site (6) and 4 for the scam tester. Unearned ones show gray on `/badges` with how to earn them.
  The home page shows one line: "120 XP · 4 badges".
- **Only the learner's own actions count:** finishing a quiz (the `ai-academy:lesson-done` hook),
  pressing a tester button, opening Go deeper. **Redo earns 0.** Catch me up, visiting `/units/N`,
  and tester work from before launch earn nothing.
- **First load:** lessons and units finished before rewards launched get full credit once
  (points and badges), per Itai. One switch, `BACKFILL_POINTS` in lib/rewards.ts.
- **Toast:** "Lesson done · +10 XP" or "Badge: Sharp filter", 4 seconds, no sound, doesn't take focus;
  several merge into one line. No daily streak toast.
- **Day streak** (lib/streak.ts, saved inside the same rewards key): a day counts for a first-time lesson
  finish, a full quiz redo (still 0 XP), or the learner's own tester run after changing the rules.
  Days are the learner's local dates. 1 automatic **skip** per Monday-Sunday week (at most 1 held); a
  skipped day counts toward 7. A miss with no skip starts again gently ("New streak, day 1. Your best:
  6 days."); XP, badges and the best are never taken away. **Steady week** badge at 7 days, kept for good.
  Clock or time-zone changes never reset or double-count: the same or an earlier date changes nothing,
  and a day only counts as missed if real time has passed too (`lastAt`, an addition to the spec's
  storage), so flying east across a date doesn't break a streak. Home: "120 XP · 4 badges · 3-day streak".

### XP milestones: avatar extras and titles (Brief #28, design approved by Itai Dec 7)

Rules and words: `lib/milestones.ts` (tested by `npm test`). Drawings: `components/me/avatar-extras.tsx`.

| XP | Extra (XP only) | Title | The title also needs |
| --- | --- | --- | --- |
| 50 | Sky ring | Data sorter | nothing |
| 150 | Dot grid | Model tester | lesson 1.4 (running id 4) |
| 200 | Check pin | Prompt writer | lesson 2.1 (9) |
| 300 | Spark | App planner | lesson 2.4 (12) |
| 500 | Gold ring | Bug fixer | nothing |

- **Kept for good.** A milestone is a 0-XP id in `earned` (`milestone:sky`, `milestone:dots`, `milestone:pin`,
  `milestone:spark`, `milestone:gold`). A title is one too (`title:data-sorter` … `title:bug-fixer`), stored
  the first time its milestone is stored **and** its lesson is done. "Lesson done" is read from the
  lessons-done list (and the `lesson:N` id), so it works even with `BACKFILL_POINTS` off.
- **On every load and after every award** the engine stores any milestone at or below the learner's XP,
  and any title that is due, that isn't stored yet. So changing a number later never takes anything away;
  a lowered number is given on the next load.
- The pickers, the `/badges` rows, the lesson-end sheet and the toast read the stored ids. Only the
  "Next at …" line and the path bar on `/badges` use XP. The header XP chip stays plain "86 XP".
- **What the learner wears** (one ring at a time, Dot grid / Check pin / Spark on or off, one title or
  none) is saved under `ai-academy:wear:v1`, this device only. "Clear my progress" and the under-13 answer
  remove it with everything else.
- The Me page header shows the teal "Orbit" frame when no ring is worn, or exactly the ring that is.
  The header Me button never shows Orbit. No countdowns, no "N to go", no premium hints.

## Search engines and AI tools (Brief #15, Itai: public pages only)

- **`/about`** (from `content/about.md`, frontmatter `title` + `summary`) and **`/privacy`** are public:
  no age question, indexable. They're listed in `OPEN_PATHS` (lib/age-gate.ts). Every other page
  keeps the age question.
- **`/robots.txt`** is served by the app (rules in `lib/robots.ts`):
  - everyone (`User-agent: *`): only `/` (exactly), `/about`, `/privacy` and their styles/scripts;
    course content (`/lessons/`, `/units/`, `/projects/`, `/vault`, `/badges`) and anything else is disallowed,
    because lesson text is in the page HTML even behind the age question;
  - `Google-Extended` (Gemini): the same public pages only;
  - AI-training crawlers (GPTBot, CCBot, ClaudeBot, anthropic-ai, PerplexityBot, Bytespider,
    Applebot-Extended, meta-externalagent and a few more): nothing;
  - `Content-Signal: search=yes, ai-input=yes, ai-train=no`;
  - `Sitemap:` with the public pages only (`/sitemap.xml`).
- Course pages also say `noindex` (a second layer).
- Cloudflare must not add its own rules on top: Itai turns off **Bot Preference Sync** (Security →
  Settings → Bot traffic). Cloudflare otherwise prepends rules that block Google-Extended.

Sources for the syntax: Google's robots.txt rules (groups, Allow/Disallow, longest match wins, `$` = end
of the address): https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt ·
Google-Extended is a robots.txt token for Gemini training and grounding:
https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers and
https://developers.google.com/search/docs/fundamentals/gen-ai-controls · `Content-Signal`:
https://contentsignals.org and https://blog.cloudflare.com/content-signals-policy/ · Cloudflare's
managed robots.txt prepends to ours:
https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/

## Age check and privacy (beta: no accounts)

- **First visit (Brief #27, v2):** a fresh device gets an 8-screen intro instead of the old landing page: Welcome,
  age (Under 13 / 13 to 17 / 18 to 24 / 25 or older), nickname, avatar, how it works, XP/streaks/badges,
  what's free, find your way around. Screens 5, 6 and 8 are swipe cards with real screenshots
  (`public/intro/`, `components/onboarding/swipe-cards.tsx`); screens 5 to 8 fit one screen with no scrolling
  (pictures hide when the intro area is 530 px tall or less). It ends on "Start lesson 1.1" or "Go to Home".
  Nothing is saved until the last screen; then the age range (and the nickname and avatar, if picked) is
  saved in this browser only. So a saved age answer means "intro done": reloading goes to the page, never
  the intro. "Replay intro" on Me runs it again. Privacy opened from the age screen shows "Back to the
  intro" (kept in memory only: never after a reload, the footer link or a direct visit).
  Rules and card copy: `lib/onboarding.ts`; screens: `components/onboarding/onboarding.tsx`.
- **Existing learners** (an age answer saved before) never see the intro. Old brackets: `13-15` and `16-17`
  become `13-17` (rewritten before paint); `18+` is kept and shows "Not set" on Me and in the footer, where
  "Change" lets the learner pick 18 to 24 or 25 or older. A device with saved progress but no age answer
  (or after "Change") gets just the age question, as before.
- **Under 13** gets a kind "not yet" screen: everything the app saved on the device is deleted
  first (also after "Change" or during a replay), and nothing is saved, so a reload asks again.
  13 and older: the age range is saved in this browser only (`ai-academy:age-range:v1`) and isn't asked again.
- **Footer:** "Privacy" link, and "Age: … · Change" (forgets the answer and asks again).
- **`/privacy`:** plain-words privacy page with a **Clear my progress on this device** button
  (removes every `ai-academy:` item from this browser). Contact address: `itaidadon@gmail.com` (set in `app/privacy/page.tsx`).
- Code: `lib/age-gate.ts` (rules, tested by `npm test`), `lib/age-client.ts`, `components/age/`.
- Nothing is sent anywhere: there are no accounts, no names and no emails in the app.

---

## Running it on a computer (for the builder)

```bash
npm install        # once
npm run dev        # live preview at http://localhost:3000
npm run build      # check the site builds
npm run lint       # check code style
npm test           # check project 1 numbers and the age check
npm run preview    # build for Cloudflare and run it locally, like the real thing
                   # (use this rather than plain `wrangler dev`: it loads the prebuilt pages first)
npm run deploy     # publish to Cloudflare — needs a Cloudflare login; only with Itai's OK
```

---

## What Itai needs to do next

1. **Create a free Cloudflare account** at cloudflare.com (choose the Free plan. If it ever asks for a payment card, stop and check with the team first).
   Keep the password to yourself — never paste it or any key into a chat.
2. **Look at the app** – the builder can share screenshots, or anyone with Node installed can run `npm run dev`.
3. **When you're ready for automatic preview links**, connect this GitHub repo to Cloudflare (about 5 minutes, all clicks):
   - In the Cloudflare dashboard, go to **Workers & Pages → Create → Import a repository**.
   - Connect your GitHub account and pick **itaidadon/ai-academy**. GitHub will ask you to approve Cloudflare's access to that repo.
   - Leave the project name as **ai-academy** (it must match the `name` in `wrangler.jsonc`).
   - Build command: `npx opennextjs-cloudflare build` · Deploy command: `npx opennextjs-cloudflare deploy`.
   - Turn on **builds for non-production branches** so every change gets its own preview link.
   - Save. Cloudflare builds the site and gives you a `*.workers.dev` address.
   This step makes the site reachable on the internet, so it's your call when to do it.
4. **Replace the placeholder lesson** with the real Lesson 1 text (or send it to the team to drop in).
