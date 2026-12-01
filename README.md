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
| `components/lesson/` | The interactive parts of a lesson: the "Try it" sorting game and the quiz. |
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
   - `tryIt` – the prompt, the two groups (`bins`) and the cards (`items`). Each card says which group is right (`answer`) and `why`.
   - `quiz` – three questions. A `choice` question lists options; mark the right one with `correct: true` and give every option a `why`. Write the `why` as the reason only (no "Correct" or "Not quite" at the start): the app adds those words itself. A `text` question lists every accepted answer under `answers` plus one `explanation`.
3. Below the second `---`, write the three text sections under these exact headings:
   `## Core idea`, `## How it breaks`, `## Go deeper`. Normal markdown works (**bold**, *italic*, lists, links).
4. Save. The lesson appears on the home page automatically.

If something is missing (for example a quiz option without a `why`), the build stops and
prints a plain message saying which file and what to fix.

---

## Running it on a computer (for the builder)

```bash
npm install        # once
npm run dev        # live preview at http://localhost:3000
npm run build      # check the site builds
npm run lint       # check code style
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
