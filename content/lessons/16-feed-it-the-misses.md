---
title: "Feed it the misses"
minutes: 7
order: 16
unit: 3
premium: true
requires: [15]
summary: "Give the AI the scams it missed and ask for better rules. Then catch the bad rule it sneaks in."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Why should you run a final exam only once?"

scamTester:
  panel: rules
  steps: [improve]
  catchUp:
    rules:                  # end of 3.3: sample rules, chat lines deleted, free/win/won/prize lowered to 1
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
    blockAt: 3
    runTraining: true       # 36 of 40 right, 4 missed, 0 false alarms
    checklist: [1, 3]

quiz:
  - question: "The AI's new rules include you = 2. What's wrong with it?"
    type: choice
    options:
      - text: "\"You\" is in almost every message, normal or not"
        correct: true
        why: "Add it and \"Congrats on winning the art prize! So proud of you\" gets blocked."
      - text: "2 points is too low to matter"
        why: "2 points on top of other rules is enough to push normal messages over the block at line."
      - text: "Nothing. More rules always catch more scams."
        why: "More rules can also mean more false alarms. Check every rule before you use it."
  - question: "Your follow-up prompt said to avoid \"you\" on its own. The AI gave you = 2 anyway. What does that teach?"
    type: choice
    options:
      - text: "AI can skip your instructions"
        correct: true
        why: "A clear prompt helps, but it's no promise. You still test before you trust."
      - text: "The prompt didn't say it clearly enough"
        why: "The prompt said it clearly. The AI broke the rule anyway. That's why you check its work."
      - text: "The tester added that rule by itself"
        why: "The tester never writes rules. It only runs the ones you paste in."
  - question: "Before you add a new rule, ask: would this also fire on a ____ message?"
    type: text
    answers: ["normal", "real", "everyday", "ok", "normal text", "real text", "regular", "every day", "normal message", "real message", "everyday message", "safe", "harmless", "legit", "legitimate", "genuine", "non-scam"]
    explanation: "A normal message. A rule that also fires on everyday texts will cause false alarms."
---

## Core idea

Now give the AI the scams it missed, so it can learn from its mistakes.

<!-- widget: scamTester -->

**Do:**

1. Tap **Copy missed scams**. This copies the training scams your rules let through. They're all made up, so they're safe to paste.
2. Tap **Use a sample AI reply**. It has one bad line. Can you find it before you run it?
3. **Read every new rule before you use it.** Ask yourself: would this also fire on a normal message?
4. The new rules go at the **end** of your Rules box. Keep your old rules. Press **Run on training messages**.

**You should see:** more scams caught. If a new false alarm shows up, tap it and find the rule that caused it.

## How it breaks

The bad line is `you = 2`. Almost every message has "you" in it. Add it and "Congrats on winning the art prize! So proud of you" gets blocked. The AI broke the rule we gave it. Delete that line. Without it, you get **39 of 40 right, 1 missed, 0 false alarms**.

Want to go again? Repeat this step once more. Then move on. Rules that are perfect on the training messages may still fail on new ones.

### OPTIONAL: use your own AI (+8 min)

Needs an AI account. **No account?** Skip this. The sample reply did the same job, so carry on to the quiz.

<!-- audience: teen -->
Under 18? You need a parent's permission for the account.
<!-- /audience -->

1. Tap **Copy missed scams**.
2. Tap **Copy follow-up prompt**, paste it into the **same chat** as before, and replace `[paste the missed scams here]` with the missed scams.
3. Send it. **Read every new rule before you use it.**
4. Paste the new rules at the **end** of your Rules box. Keep your old rules. Press **Run on training messages**.

```text
Here are made-up scam messages from my training set that your rules missed:

[paste the missed scams here]

Task: Write 5 to 8 new rules that would catch these, without blocking normal everyday messages from friends, family or teams.
Avoid very common words like "you", "the", "free" or "win" on their own.
Format: the same as before. One rule per line, phrase = points, whole numbers from -5 to 5. No other text.
```

**My score went down after I added rules.** Tap the new false alarms or misses to see which rules fired. One broad rule can undo several good ones.

## Go deeper

- One broad rule can undo several good ones. That's why every new rule gets read before it's added.
