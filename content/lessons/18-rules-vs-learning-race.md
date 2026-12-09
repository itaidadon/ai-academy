---
title: "Rules vs. learning"
minutes: 8
order: 18
unit: 3
premium: true
requires: [17]
summary: "Race your AI-written rules against a detector that learns from examples. Same score, very different mistakes."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Can one sneaky spelling fool both of your detectors?"

scamTester:
  panel: learn
  checklist: [4]
  catchUp:
    rules:                  # end of 3.5: same rules as 3.5's starting point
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
    runTraining: true
    finalRuns: 1            # 18 of 20, 2 missed, 0 blocked
    checklist: [1, 2, 3]

quiz:
  - question: "The learned model's top clue words include \"been\". Why?"
    type: choice
    options:
      - text: "It was in two scams and no normal messages"
        correct: true
        why: "It's an everyday word that matched by chance. With so few examples, that's enough to fool the model."
      - text: "Scammers use \"been\" on purpose"
        why: "It's an everyday word. The model picked it only because of which training messages happened to use it."
      - text: "Your rules gave \"been\" points, and the model copied them"
        why: "The learned model doesn't use your rules. It counts words in the labeled examples."
  - question: "Both detectors get 18 of 20. Your rules miss 2 scams. The learned model blocks 2 real messages. What's true?"
    type: choice
    options:
      - text: "Same score, but different mistakes"
        correct: true
        why: "That's a real choice filter makers face (lesson 1.4). The score alone doesn't show it."
      - text: "They're equally good, so it doesn't matter which you use"
        why: "The score is the same, but the mistakes aren't. A missed scam and a blocked real message hurt in different ways."
      - text: "The learned model is better: it caught every scam"
        why: "It also blocked 2 real messages. Whether that's better depends on which mistake you care about more."
  - question: "A word the learned model uses to decide, like \"gift\" or \"claim\", is called a ____ word."
    type: text
    answers: ["clue", "clues", "clue word", "a clue", "clue words", "key", "trigger"]
    explanation: "A clue word: a word that shows up more in scams, or more in normal messages, in the training examples."
---

## Core idea

Your AI wrote rules. Lesson 1.1 showed another way: let a model **learn** from labeled examples.

<!-- widget: scamTester -->

**Do:**

1. Press **Learn from examples**. The built-in detector reads the 40 training messages and their labels (scam or normal). It counts which words show up more in scams and which show up more in normal messages. No rules needed.
2. Look at its **top 10 clue words**. Do they make sense to you? Would you have picked them?
3. Look at the two scores side by side. Both were tested on the same 20 test messages.

**You should see:** something like this.

| | Right | Scams missed | Real messages blocked |
|---|---|---|---|
| AI rules (after your fixes) | about 18 of 20 | about 2 | about 0 |
| Learned model | 18 of 20 | 0 | 2 |

The learned model's top clue words are: *card, gift, now, account, claim, details, number, link, bank, been*. Most make sense. But "been"? It's an everyday word that happened to show up in two scams and no normal messages. With only 40 examples, that's enough to fool it.

## How it breaks

- **Which did better?** Here, both got 18 right. But they made **different mistakes**. Your rules let 2 scams through. The learned model caught every scam but blocked 2 real messages. Which mistake is worse? That's a real choice filter makers face (lesson 1.4).
- **Tap the learned model's false alarms.** It blocked "Your package was delivered to the front door." Why? In its training messages, words like "your" and "package" showed up mostly in scams. It learned a shortcut: a clue that matched by chance.
- **Why did it catch the "Mom, my phone broke" scam that your rules missed?** Nobody wrote a rule for it. The model had seen messages like "I lost my phone... new number" and learned from them.

**Checklist 4:** write one sentence. For example: "Same score, but the learned model caught every scam because it learned from examples nobody wrote a rule for. It blocked 2 real messages because it only had 40 examples."

## Go deeper

You built two detectors on the same messages and tested them on the same exam.

- **AI-written rules** are easy to read. You can see exactly why a message was blocked, and fix one rule at a time. But someone has to think of every pattern. Scams nobody wrote a rule for slip through, and broad rules block normal messages.
- **The learned model** found patterns by itself, including some you didn't think of. But it only knows what its examples showed it. With just 40 examples, it also learned silly clues, like "your" and "package".
