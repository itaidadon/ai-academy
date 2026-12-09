---
title: "Meet the data"
minutes: 6
order: 13
unit: 3
premium: true
requires: [1, 4]
summary: "Sort a few made-up messages, then run a scam detector with no rules. Its score looks fine. It isn't."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "An AI writes your scam rules. They look sensible. Do they work?"

tryIt:
  prompt: "Five made-up text messages. Sort each one: scam or normal?"
  bins:
    scam: "Scam"
    ok: "Normal"
  items:
    - text: "Congratulations! You won a $500 gift card. Click [link] to claim your prize now."
      icon: message-gift-prize
      answer: scam
      why: "A prize you never entered, a link and \"claim your prize now\". That's a fake prize."
    - text: "We won the game 3-1! Free pizza at my place after."
      icon: message-pizza-party
      answer: ok
      why: "Friends say \"won\" and \"free\" about everyday things, like pizza after a game."
    - text: "Hi, it's me. I lost my phone so this is my new number. Can you buy me a gift card and send the code?"
      icon: message-lost-phone
      answer: scam
      why: "Someone with a \"new number\" asks you to buy a gift card and send the code. That's a scam."
    - text: "Your sign-in code is 482913. Don't share it with anyone."
      icon: message-sign-in-code
      answer: ok
      why: "This one gives you a code and tells you not to share it. A scam asks you to send the code."
    - text: "Congrats on winning the art prize! So proud of you."
      icon: message-art-prize
      answer: ok
      why: "Winning a prize is normal news. Nothing here asks you to click, pay or send anything."

scamTester:
  panel: messages
  catchUp: {}        # start empty: no rules, nothing run yet

quiz:
  - question: "The empty detector gets 26 of 40 right. Why is that score misleading?"
    type: choice
    options:
      - text: "It blocks nothing, so it misses all 14 scams"
        correct: true
        why: "All 26 right answers are normal messages. The detector never does its one job: catching scams."
      - text: "26 of 40 is too low to pass"
        why: "The number isn't the problem. A higher number could hide the same problem if there were even fewer scams."
      - text: "It was run on the wrong messages"
        why: "It was run on the training messages, which is right for now. The problem is that it blocks nothing."
  - question: "Why do the 20 test messages stay hidden until the end?"
    type: choice
    options:
      - text: "So the final score shows how it handles new messages"
        correct: true
        why: "Like a real exam. A real filter gets new messages it's never seen, so that's the score that matters."
      - text: "Because they are real messages, so they're kept private"
        why: "All 60 messages are made up. They're hidden so they can work as a fair test."
      - text: "Because the tester can only show 40 messages"
        why: "The tester shows the test messages after the final test. Hiding them first keeps the test fair."
  - question: "The 40 messages you can see and test on as often as you like are the ____ messages."
    type: text
    answers: ["training", "train", "training set", "training data", "the training", "training messages", "train set", "training examples"]
    explanation: "The training messages. You build and check your detector on them. The test messages are saved for the end."
---

## Core idea

In this unit you'll build a scam detector without writing code. It has one job: block scams and let normal messages through. Start by sorting five messages yourself.

<!-- widget: tryIt -->

The tester has 60 made-up messages:

- **40 training messages** (14 scams, 26 normal). You can see these and test on them as often as you like.
- **20 test messages.** These stay hidden until the final test in lesson 5.5, like a real exam.

<!-- widget: scamTester -->

**Do:** Open the **Messages** tab in the tester. Read 5 scams and 5 normal messages. Then press **Run on training messages** with the Rules box empty.

The tester shows a scorecard with three numbers: how many it got **right**, how many **scams it missed**, and how many **false alarms** it made. A false alarm is a real message the detector blocked.

## How it breaks

**You should see:** **26 of 40 right (65%). Missed 14 scams. 0 false alarms.**

That's the "lazy filter" from lesson 1.4. With no rules, it blocks nothing. It gets 65% right only because most messages are normal. It misses every single scam.

So always read all three numbers, not just "right". In the next lesson, an AI writes rules for this detector.

## Go deeper

- **Labels aren't always easy.** Two people can read the same message and disagree about whether it's a scam. Every label in a training set is someone's judgment.
- All 60 messages in the tester are made up. Links always show as `[link]`, and there are no real phone numbers.
