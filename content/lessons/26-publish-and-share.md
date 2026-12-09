---
title: "Publish and share"
minutes: 8
order: 26
unit: 4
premium: true
requires: [12, 25]
summary: "Put your poll online with GitHub Pages, share it with one trusted person, and know how to take it down."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "You've finished the course. Come back any time to try a lesson again."

tryIt:
  prompt: "Your poll is online. You send the link to one friend. Who can open it?"
  bins:
    can: "Can open it"
    cant: "Can't open it"
  items:
    - text: "The friend you sent it to"
      icon: friend-you-sent
      answer: can
      why: "That's who you meant it for."
    - text: "Anyone your friend forwards it to"
      icon: friend-forwards
      answer: can
      why: "Anyone with the link can open it. You can't control where it goes next."
    - text: "A stranger who sees the link posted in a big group chat"
      icon: stranger-sees-post
      answer: can
      why: "Having the link is all it takes. That's how links reach strangers."
    - text: "Your teacher, if a classmate shows them the link"
      icon: teacher-shown
      answer: can
      why: "Same rule: whoever has the link can open it."
    - text: "Someone who never gets the link"
      icon: never-gets-link
      answer: cant
      why: "They'd need the link first. But links travel, so share only with people you trust."

labSteps:
  needs: "Needs a GitHub account (13+), with a parent's permission if under 18."
  steps:
    - title: "Save and test first"
      text: "Save a working copy of your poll (lesson 6.2), and run your test list from lesson 6.4."
    - title: "Check it once more"
      text: "No comment box, no names, no secret keys (lesson 6.5)."
    - title: "Put your code on GitHub"
      text: "Copy your poll's code from Canvas. On github.com, make a new repository. Click **Add file**, then **Create new file**. In the **Name your file...** box, type `index.html`. Paste your code. Click **Commit changes...**, then follow the confirm step."
    - title: "Turn on Pages"
      text: "Click the **Settings** tab, then **Pages** in the left menu. Check that **Source** says **Deploy from a branch**. Under **Branch**, change **None** to your branch, usually called `main`. Click **Save**. Your web address should appear after a short wait."
    - title: "Test the live page"
      text: "Open the web address yourself. Run your test list again on the live page."
    - title: "Share with one trusted person"
      text: "Share the link with **one** trusted person. Ask them to try to break it."
    - title: "Know how to take it down"
      text: "One likely way is to set **Branch** back to **None** and click **Save**. There may also be a button to unpublish the site once it's live. Check GitHub's current help page to be sure."
  beforeYouStart:
    - "Anyone with the link can open it, and links get forwarded."
    - "Free Pages may need a public repository, so anyone could read your code."
    - "Your GitHub username may appear in the web address. Pick a username that isn't your real name."
    - "Old versions may stay in the repository's history. Never put names, keys or anything private in it."
    - "GitHub changes its screens often. If yours look different, check GitHub's current help page."

quiz:
  - question: "You shared your poll's link with one friend. Who can open it?"
    type: choice
    options:
      - text: "Anyone who gets the link, including people your friend sends it to"
        correct: true
        why: "A public link works for whoever has it. You can't control where it goes next."
      - text: "Only your friend"
        why: "Your friend can forward it. Anyone with the link can open it."
      - text: "Only people you add on GitHub"
        why: "A published page isn't a private list. Anyone with the link can open it."
  - question: "You take your poll down. Is everything gone?"
    type: choice
    options:
      - text: "Maybe not. Old versions may stay in the history."
        correct: true
        why: "A repository keeps every version (lesson 2.4). So never put anything private in it, even for a minute."
      - text: "Yes. Taking it down deletes every old version too."
        why: "Old versions may still be in the repository's history. Plan for that before you publish."
      - text: "No. The page itself stays online after a takedown."
        why: "The page itself can be taken down. It's the old versions in the history you can't count on removing."
  - question: "On GitHub, a saved version with a short note is called a ____."
    type: text
    answers: ["commit", "commits", "a commit", "git commit", "git commits"]
    explanation: "A commit: a save point with a short note saying what changed."
---

## Core idea

Your poll works on your device. Publishing puts it online with a web address. Before you do, know who can see it. Start with a sort.

<!-- widget: tryIt -->

**Why not just share from Canvas?** Canvas may offer a share link, but it may not run your poll or save votes for other people. So we publish with **GitHub Pages** instead. GitHub's terms say you must be 13 or older.

**How publishing works, step by step.** First, put your code on GitHub:

1. Copy your poll's code from Canvas.
2. On github.com, make a new repository.
3. On the repository's main page, click **Add file**, then **Create new file**.
4. In the **Name your file...** box, type `index.html`.
5. Paste your code into the big box below it.
6. Click **Commit changes...**. GitHub then asks you to confirm. Follow what it says.

A **commit** is a saved version with a short note: a save point (lesson 2.4).

Then turn on Pages:

1. Click the repository's **Settings** tab.
2. In the left menu, under **Code, planning, and automation**, click **Pages**.
3. Under **Build and deployment**, check that **Source** says **Deploy from a branch**.
4. Under **Branch**, change **None** to your branch, usually called `main`. Click **Save**.
5. Your poll's web address should appear on this page after a short wait.

GitHub changes its screens often. If yours look different, check GitHub's current help page.

## How it breaks

- **The link reaches strangers.** Anyone with the link can open it, and links get forwarded. Share it with one person you trust.
- **Old versions stay in the repository.** If you take the page down, old versions may still be in the repository's history. Never put names, keys or anything private in it, even for a minute.
- **Your code may be public too.** Free Pages may need a public repository, so anyone could read your code.
- **Your username may show.** Your GitHub username may appear in the web address. Pick a username that isn't your real name.

### OPTIONAL: publish it for real (+20 min)

**Needs a GitHub account (13+).** **No account?** Skip this. You've done the main exercise above, so carry on to the quiz.

<!-- audience: teen -->
Under 18? You need a parent's permission for the account.
<!-- /audience -->

1. Save a working copy of your poll (lesson 6.2), and run your test list from lesson 6.4.
2. Check it once more: no comment box, no names, no secret keys (lesson 6.5).
3. Follow the publishing steps above.
4. Open the web address yourself. Run your test list again on the live page.
5. Share the link with **one** trusted person. Ask them to try to break it.

**Taking it down:** one likely way is to set **Branch** back to **None** and click **Save**. There may also be a button to unpublish the site once it's live. Check GitHub's current help page to be sure. Remember that old versions may stay in the repository's history.

## Go deeper

- **Online isn't forever by default.** A poll for one evening doesn't need to stay up for months. Fewer live links means fewer places for a link to travel.
