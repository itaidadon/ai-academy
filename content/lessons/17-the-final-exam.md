---
title: "The final exam"
minutes: 6
order: 17
unit: 3
premium: true
requires: [16]
summary: "Test your rules once on 20 messages they've never seen. See why the score drops, and why you shouldn't keep re-running it."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Rules vs. a model that learns: same score, very different mistakes?"

scamTester:
  panel: rules
  checklist: [2]
  catchUp:
    rules:                  # end of 3.4: 3.3's rules plus the sample follow-up rules, without "you = 2"
      - "free = 1"
      - "win = 1"
      - "won = 1"
      - "prize = 1"
      - "claim = 4"
      - "click = 2"
      - "gift card = 4"
      - "password = 4"
      - "urgent = 3"
      - "act now = 4"
      - "verify = 3"
      - "delivery fee = 4"
      - "limited time = 3"
      - "congratulations = 3"
      - "bank details = 4"
      - "see you at practice = -3"
      - "kindly = 3"
      - "new number = 4"
      - "send the code = 4"
      - "sign-up fee = 4"
      - "from home = 3"
      - "offer ends = 3"
      - "card details = 4"
    blockAt: 3
    runTraining: true       # 39 of 40 right, 1 missed, 0 false alarms
    checklist: [1, 3]

quiz:
  - question: "Your rules get 39 of 40 on the training messages but 18 of 20 on the test. Why the drop?"
    type: choice
    options:
      - text: "The rules were made to fit the messages you saw"
        correct: true
        why: "You checked and fixed them on the training messages. The test messages are new to them."
      - text: "The tester scores the final test differently"
        why: "It scores both the same way: right, scams missed, real messages blocked."
      - text: "The rules got worse after the last run"
        why: "The rules didn't change. Only the messages did."
  - question: "On the test, you move Block at from 3 down to 2. Your rules catch no extra scams. What else changes?"
    type: choice
    options:
      - text: "More real messages get blocked"
        correct: true
        why: "A lower line blocks more messages. Here it adds 3 false alarms and catches no new scams. Lower isn't always better."
      - text: "Fewer real messages get blocked"
        why: "That's what a higher number does. A lower number blocks more, not less."
      - text: "Nothing, since the rules didn't change"
        why: "The rules give the same points, but the line they must reach moves. So different messages get blocked."
  - question: "Running the final test over and over, tweaking each time, is called tuning on the ____."
    type: text
    answers: ["test", "the test", "test set", "test messages", "test data", "testing set", "testing data", "testing", "final test", "final exam", "exam"]
    explanation: "Tuning on the test. Your score goes up but means less, because the test has turned into training."
---

## Core idea

Up to now you've tested on messages you could see. A real filter gets new messages it's never seen. The 20 hidden test messages play that role.

<!-- widget: scamTester -->

**Do:**

1. Set the **Block at** slider. A lower number blocks more messages. That can catch more scams, but it also blocks more real messages. A higher number blocks less. (Lesson 1.4's trade-off.) Not sure? Leave it at 3.
2. Press **Run final test**. Read the pop-up, then confirm.
3. Write down your three numbers: **right**, **scams missed**, **real messages blocked**. *(Checklist 2.)*

> "Use this when you're done improving, like a real exam. If you keep tweaking until the test score goes up, you're tuning on the test."

**You should see:** your score on 20 messages you've never seen, and a counter: **Final test runs: 1**.

## How it breaks

With the sample rules, you got **39 of 40** on the training messages. On the test they score **18 of 20**, miss 2 scams, and block 0 real messages. For comparison: the sample rules straight from lesson 5.2, with no fixes, score **14 of 20 (70%)**, miss 3 scams and block 3 real messages.

Did your score drop compared with training? That's common. Your rules were written to fit messages you could see.

Now watch the counter. If you run the final test over and over, tweaking each time, your score goes up but means less. The run counter shows this. A fair test uses messages you didn't tune on.

## Go deeper

- **Picking a setting is a choice, not a fact.** A lower Block at blocks more messages, a higher one blocks fewer. A younger sibling's phone and a business inbox might need different settings, because the cost of each mistake is different.
