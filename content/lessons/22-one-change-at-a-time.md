---
title: "One change at a time"
minutes: 8
order: 22
unit: 4
premium: true
requires: [21]
summary: "Grow your poll with small changes, check each one, and keep a working copy. See what one big prompt does."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "12 votes on your laptop, 0 on your phone. Where did they go?"

tryIt:
  prompt: "Your one-question poll works. Sort each request: one small change, or too much at once?"
  bins:
    small: "One small change"
    tooMuch: "Too much at once"
  items:
    - text: "Add a second question: beach or mountains?"
      icon: add-second-question
      answer: small
      why: "One change. If something breaks, you know what caused it."
    - text: "Add 3 questions, change the colors, add a results page and make it work on phones."
      icon: many-changes
      answer: tooMuch
      why: "Four changes at once. If something breaks, which one did it?"
    - text: "Make the buttons bigger."
      icon: bigger-buttons
      answer: small
      why: "One change, easy to check: are the buttons bigger, and do they still work?"
    - text: "Redo the whole thing but better."
      icon: redo-everything
      answer: tooMuch
      why: "That could change everything, including the parts that already worked."
    - text: "Change the thank-you message to \"Thanks! Vote again tomorrow.\""
      icon: thank-you-message
      answer: small
      why: "One clear change. You can check it in a few seconds."
    - text: "Add sound, a timer, dark mode and a leaderboard."
      icon: add-everything
      answer: tooMuch
      why: "Lots of new parts at once. Add them one at a time, and test each."

labSteps:
  needs: "Needs a ChatGPT account, with a parent's permission if under 18."
  steps:
    - title: "Save a working copy"
      text: "Open your poll from lesson 6.1. Copy its code into a notes file. Write \"v1: one question works\"."
    - title: "Add 3 more questions, one prompt each"
      text: "Ask for one question per prompt. After each one, tap every button."
      prompt: "Add a second question: beach or mountains?"
    - title: "Save each version that works"
      text: "Each time it still works, save a new copy: \"v2\", \"v3\", \"v4\"."
    - title: "If something breaks, go back"
      text: "Go back to the last working copy and try a smaller change. Ask ChatGPT to continue from that code."
  beforeYouStart:
    - "By default, OpenAI may use your chats to train its models. You can turn this off in **Settings → Data Controls**, or use a Temporary Chat. A linked parent may also be able to turn it off."
    - "Never put your name, school or other personal details in the poll."

quiz:
  - question: "You sent one big change prompt, and now the buttons don't work. What should you do first?"
    type: choice
    options:
      - text: "Go back to your saved copy"
        correct: true
        why: "The saved copy is your save point. Small steps show you which change breaks things."
      - text: "Send an even bigger prompt that fixes everything"
        why: "More changes at once makes it even harder to tell what went wrong."
      - text: "Start a brand-new app from scratch"
        why: "You'd lose what already worked. Go back to the last working copy instead."
  - question: "Why check the poll after every change?"
    type: choice
    options:
      - text: "So you know which change broke it"
        correct: true
        why: "If you check after each change, the problem is always the last one you made."
      - text: "Because ChatGPT forgets your app after each change"
        why: "That's not the reason. You check so you can catch problems while they're easy to find."
      - text: "To use up fewer messages"
        why: "Checking isn't about messages. It's about knowing what each change did."
  - question: "A saved working copy you can go back to is like a save ____ in a game."
    type: text
    answers: ["point", "points", "save point", "checkpoint", "checkpoints", "save points", "savepoint", "savepoints", "save-point", "check point", "check-point", "save state", "save file"]
    explanation: "A save point. Like the versions in a repository (lesson 2.4), it lets you undo a bad change."
---

## Core idea

Your poll works. Now make it bigger, without breaking it. Start by sorting some change requests.

<!-- widget: tryIt -->

Two habits keep your app working:

1. **One change per prompt.** Ask for one thing. Check it. Then ask for the next.
2. **Save a working copy.** When the poll works, copy all its code into a notes file with a short note, like "v1: one question works". It's a save point, like the versions in a repository from lesson 2.4.

Before: a one-question poll that works.

<!-- image: poll-before.png — a working poll with one question and two buttons -->

After one small prompt ("Add a second question: beach or mountains?"): two questions, both buttons still work.

<!-- image: poll-after.png — the same poll with a second question (beach or mountains?) added, all buttons working -->

## How it breaks

One big prompt changes many things at once. Something that worked stops working, and you can't tell which change did it.

<!-- image: poll-broken.png — the poll after one big change prompt: new colors and extra questions, but the buttons no longer work -->

The fix: go back to your saved working copy, start again from there, and ask for one change at a time.

### OPTIONAL: build it for real (+15 min)

**Needs a ChatGPT account.** **No account?** Skip this. You've done the main exercise above, so carry on to the quiz.

<!-- audience: teen -->
Under 18? You need a parent's permission for the account.
<!-- /audience -->

1. Open your poll from lesson 6.1. Copy its code into a notes file. Write "v1: one question works".
2. Add 3 more questions, **one prompt each**. After each one, tap every button.
3. Each time it still works, save a new copy: "v2", "v3", "v4".
4. If something breaks, go back to the last working copy and try a smaller change. Ask ChatGPT to continue from that code.

## Go deeper

- The notes file is a simple version of what a repository does for you. In lesson 6.6 you'll put your code in a real one on GitHub.
