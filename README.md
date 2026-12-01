# AI Academy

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
   - `tryIt` – an optional `title`, the prompt, the groups (`bins`, 2 to 4) and the cards (`items`). Each card says which group is right (`answer`) and `why`.
   - `quiz` – three questions. A `choice` question lists options; mark the right one with `correct: true` and give every option a `why`. Write the `why` as the reason only (no "Correct" or "Not quite" at the start): the app adds those words itself. A `text` question lists every accepted answer under `answers` plus one `explanation`.
3. Below the second `---`, write the three text sections under these exact headings:
   `## Core idea`, `## How it breaks`, `## Go deeper` (and optionally `## After the quiz`). Normal markdown works (**bold**, *italic*, lists, links).
4. Save. The lesson appears on the home page automatically.

Published lessons (not `draft: true`) must have **exactly 3 quiz questions**, at least **one typed
question with 2 or more accepted answers**, and a `why` on every option.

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
        a: { label: "Prompt A", text: "Help me with my essay.", answer: "Of course! ..." }
        b: { label: "Prompt B", text: "I'm 15 and writing ...", answer: "- point one\n- point two" }
        better: b         # required in pick mode
        reveal: "Prompt B gave the task, the context and the format."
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

## Running it on a computer (for the builder)

```bash
npm install        # once
npm run dev        # live preview at http://localhost:3000
npm run build      # check the site builds
npm run lint       # check code style
npm test           # check the project 1 tester reproduces the guide's numbers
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

---

## Sign-in setup (NOT ACTIVE YET)

> **Not active yet.** Itai decided on Nov 30: no logins for the beta (revisit after Dec 16).
> This branch (`login`) keeps the work for later. Without the two settings below the app shows
> "Sign-in isn't available yet" and works exactly as before.

What's here: Google sign-in through Supabase (browser only), an age question before sign-in
(under 13 gets a kind "no" and nothing is saved), progress copied between browser and account
(newest copy wins), a "Delete my account" button, and `/privacy`.
Database: `supabase/migrations/`. Delete function: `supabase/functions/delete-account/`.

**Secrets go only into Supabase and Google. Never paste them into a chat or this repo.**

### A. Google Cloud (about 10 minutes)
1. Go to console.cloud.google.com → project menu at the top → **New project** → name it "AI Academy" → **Create**.
2. Menu → **Google Auth Platform** → **Get started**.
3. **Branding**: app name "AI Academy", your support email → **Save**.
4. **Audience**: choose **External** → **Save**. Then press **Publish app** (so anyone, not only test users, can sign in).
5. **Clients** → **Create client** → type **Web application** → name "AI Academy web".
6. Under **Authorized redirect URIs** → **Add URI** → `https://<project-ref>.supabase.co/auth/v1/callback`
   (`<project-ref>` is in your Supabase project's address). → **Create**.
7. Copy the **Client ID** and **Client secret**. Keep the window open for step B2.

### B. Supabase
1. Create the project (free plan). The builder then applies the migration and deploys `delete-account`.
2. **Authentication → Sign In / Providers → Google** → turn on → paste the Client ID and Client secret → **Save**.
3. **Authentication → URL Configuration**:
   - **Site URL**: `https://ai-academy.itaidadon.workers.dev`
   - **Redirect URLs** → add `https://ai-academy.itaidadon.workers.dev/**` and `https://*-ai-academy.itaidadon.workers.dev/**` (preview links).
4. **Project Settings → API Keys**: copy the project URL and the **publishable** key (never the secret key).
   Put them in Cloudflare (Workers & Pages → ai-academy → Settings → Build → Variables) as
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, then rebuild.
