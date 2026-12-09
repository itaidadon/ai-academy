---
title: "Test like a stranger"
minutes: 8
order: 24
unit: 4
premium: true
requires: [4, 7, 23]
summary: "Test your poll the way a stranger would use it. Find the bugs, describe them clearly, and don't trust \"Fixed!\" until you've checked."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Can one person vote 50 times in your poll? Probably. What would stop them?"

breaksSort:
  title: "Which test finds a bug?"
  prompt: "This poll has 3 bugs: it accepts an empty answer, one button does nothing, and the total is wrong. Sort each test step: does it find a bug, or miss it?"
  bins:
    finds: "Finds a bug"
    misses: "Misses it"
  items:
    - text: "Press Vote without picking an answer"
      icon: vote-without-picking
      answer: finds
      why: "A stranger might do this. The poll accepts the empty answer, and that's a bug."
    - text: "Tap each button once. Check the total goes up by 1 each time."
      icon: tap-each-button
      answer: finds
      why: "This finds the button that does nothing, and a total that's wrong."
    - text: "Vote 3 times, count the votes yourself and compare with the total"
      icon: count-three-votes
      answer: finds
      why: "Your own count shows the total is wrong."
    - text: "Look at the page and check the colors look nice"
      icon: check-colors
      answer: misses
      why: "Looking isn't testing. All three bugs only show up when you use the poll."
    - text: "Ask ChatGPT: \"Does my poll work?\""
      icon: ask-ai-if-it-works
      answer: misses
      why: "It may say yes. Sounding sure isn't the same as being right (lesson 1.7)."
    - text: "Read the question to check the spelling"
      icon: check-spelling
      answer: misses
      why: "Good to do, but none of the 3 bugs are spelling mistakes."

labSteps:
  needs: "Needs a ChatGPT account, with a parent's permission if under 18."
  steps:
    - title: "Save a working copy"
      text: "Save a working copy of your poll first (lesson 6.2)."
    - title: "Write a 5-step test list"
      text: "Include one \"stranger\" step, like voting with no answer picked."
    - title: "Run every step"
      text: "Run every step. Write down what happened."
    - title: "Report each bug"
      text: "For each bug, send ChatGPT one bug report: **what you did, what you expected, what happened.**"
    - title: "Test again after \"Fixed!\""
      text: "When it says \"Fixed!\", run your whole test list again."
  beforeYouStart:
    - "By default, OpenAI may use your chats to train its models. You can turn this off in **Settings → Data Controls**, or use a Temporary Chat. A linked parent may also be able to turn it off."
    - "Never put your name, school or other personal details in the poll."

quiz:
  - question: "ChatGPT says \"Fixed!\" What should you do next?"
    type: choice
    options:
      - text: "Run your test list again"
        correct: true
        why: "\"Fixed!\" isn't proof. Only your test shows whether the bug is gone."
      - text: "Move on. It said it's fixed."
        why: "Sounding sure isn't the same as being right (lesson 1.7). Check it."
      - text: "Ask ChatGPT if it's really sure"
        why: "It may just say yes again. Your own test is the check that counts."
  - question: "Which bug report will help ChatGPT most?"
    type: choice
    options:
      - text: "\"I pressed Vote with no answer picked. I expected a warning. It counted an empty vote.\""
        correct: true
        why: "It says what you did, what you expected and what happened. The AI knows exactly what to fix."
      - text: "\"The vote button is broken. Please fix it.\""
        why: "Broken how? The AI has to guess, and it may change the wrong thing."
      - text: "\"Make the poll better.\""
        why: "That's a vague prompt (lesson 6.1). It doesn't say what's wrong."
  - question: "A mistake that makes an app work wrong is called a ____."
    type: text
    answers: ["bug", "bugs", "a bug", "glitch", "error", "glitches", "errors", "defect", "software bug"]
    explanation: "A bug. Testing like a stranger is how you find bugs before other people do."
---

## Core idea

You know how your poll is supposed to work, so you use it the "right" way. A stranger doesn't. They tap things in the wrong order, skip steps and leave answers empty. Test like them.

A **bug** is a mistake that makes an app work wrong. Imagine a poll with 3 planted bugs: it accepts an empty answer, one button does nothing, and the total is wrong. Which test steps would find them?

<!-- image: poll-three-bugs.png — a poll with 3 planted bugs: an empty vote counted, one button that does nothing, and a total that doesn't add up -->

<!-- widget: breaksSort -->

A good **test list** has about 5 steps. Each step says what to do and what should happen. For example: "Tap Pizza once. The Pizza total should go up by 1."

## How it breaks

- **An empty answer breaks the page.** You'd never vote without picking, so you never tried it. A stranger will.
- **"Fixed!" but it isn't.** ChatGPT may say it fixed a bug when it didn't. It sounds sure either way (lesson 1.7). The only proof is running your test again.

When you find a bug, describe it in three parts: **what you did, what you expected, what happened.**

### OPTIONAL: build it for real (+20 min)

**Needs a ChatGPT account.** **No account?** Skip this. You've done the main exercise above, so carry on to the quiz.

<!-- audience: teen -->
Under 18? You need a parent's permission for the account.
<!-- /audience -->

1. Save a working copy of your poll first (lesson 6.2).
2. Write a 5-step test list for your poll. Include one "stranger" step, like voting with no answer picked.
3. Run every step. Write down what happened.
4. For each bug, send ChatGPT one bug report: what you did, what you expected, what happened.
5. When it says "Fixed!", run your whole test list again.

## Go deeper

- Testers run the whole list again after every fix, not just the step that failed. A fix can break something else, like the side effect you saw in lesson 5.8.
