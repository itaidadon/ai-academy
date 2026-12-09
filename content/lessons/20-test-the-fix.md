---
title: "Test the fix"
minutes: 7
order: 20
unit: 3
premium: true
requires: [19]
summary: "Your fix caught the sneaky message. Now test the whole detector, and find the side effect the fix caused."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Next unit: build a small poll app by prompting ChatGPT. No code."

tryIt:
  prompt: "You've built two detectors. Sort each sentence: is it about your AI rules, or the learned model?"
  bins:
    rules: "AI rules"
    learned: "Learned model"
  items:
    - text: "You can see exactly why it blocked a message"
      icon: see-why
      answer: rules
      why: "Each rule shows its points, so you can see which ones fired."
    - text: "Someone has to think of every pattern"
      icon: think-every-pattern
      answer: rules
      why: "Scams nobody wrote a rule for slip through."
    - text: "It found patterns nobody wrote a rule for"
      icon: found-patterns
      answer: learned
      why: "It caught the \"Mom, my phone broke\" scam because it had seen messages like it."
    - text: "It learned silly clues, like \"your\" and \"package\""
      icon: silly-clue
      answer: learned
      why: "With just 40 examples, some words matched scams by chance."
    - text: "You can fix it one rule at a time"
      icon: fix-one-rule
      answer: rules
      why: "Change or delete one rule, then run again."
    - text: "It only knows what its examples showed it"
      icon: learned-from-examples
      answer: learned
      why: "It has no rules. Everything it knows comes from the labeled examples."

scamTester:
  panel: rules
  checklist: [5]
  catchUp:
    rules:                  # end of 3.7: 3.5's rules plus the sample fix rules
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
      - "fr33 = 4"
      - "w0n = 3"
      - "pr1ze = 4"
      - "cl4im = 4"
      - "y0u = 2"
    examples:               # the sample fix examples, without the mislabeled cookies line
      - "scam: Y0u h4ve w0n a fr33 g1ft, cl1ck to cl4im"
      - "scam: C0ngrats! Y0ur numb3r w0n our pr1ze dr4w"
      - "scam: Fr33 ph0ne f0r y0u, just p4y sh1pping t0day"
      - "scam: Ur acc0unt is l0cked, s3nd y0ur passw0rd n0w"
      - "scam: W1nner! Cl4im y0ur fr33 v0ucher b4 midnight"
      - "scam: G4me supp0rt: s3nd l0gin for fr33 c0ins"
      - "scam: Y0u w0n! R3ply YES t0 get y0ur pr1ze"
      - "scam: Urg3nt: p4y a sm4ll f33 to g3t y0ur p4ckage"
      - "scam: Fr33 c4sh fr0m h0me, n0 3xperience n33ded"
      - "scam: Y0ur b4nk c4rd is p4used, v3rify n0w"
      - "ok: We won the quiz night, free snacks for everyone"
      - "ok: Our team won the trophy, so proud"
      - "ok: Free swim at the pool on Sunday afternoon"
      - "ok: She won a prize for her science poster"
      - "ok: Free tickets to the school concert for all families"
    blockAt: 3
    runTraining: true
    finalRuns: 1
    learned: true           # re-learned with the examples above
    checklist: [1, 2, 3, 4]

quiz:
  - question: "After the fix, the learned model misses the polite \"support team\" scam it used to catch. Why?"
    type: choice
    options:
      - text: "The new examples changed which words it trusts"
        correct: true
        why: "Lots of new number-spelled scams shifted its clues. The polite scam no longer looks scammy enough."
      - text: "You deleted the wrong example line"
        why: "Deleting the cookies line was right. The side effect comes from the new scams you added."
      - text: "The test messages changed after the first run, so it's a different exam"
        why: "The 20 test messages never change. The model did."
  - question: "Your detector now catches \"Y0u w0n a fr33 ph0ne\". Why run the whole final test again?"
    type: choice
    options:
      - text: "A fix can break other things"
        correct: true
        why: "The fix caught one message but cost a different catch. Only the whole test shows that."
      - text: "To push the test score higher"
        why: "That's tuning on the test. You run it to check a real change, not to chase a score."
      - text: "Because the app makes you run it after every change"
        why: "It doesn't. It only counts runs. You choose to check because fixes can have side effects."
  - question: "When a fix breaks something else, that's called a side ____."
    type: text
    answers: ["effect", "effects", "side effect", "side effects"]
    explanation: "A side effect. That's why you test again after every change."
---

## Core idea

In lesson 5.7 you fixed one sneaky message. But did the fix help the whole detector? Start by sorting what you know about your two detectors.

<!-- widget: tryIt -->

<!-- widget: scamTester -->

**Do:**

1. Press **Run final test**. Read the pop-up, then confirm.
2. Tap the **Learn from examples** tab. Compare the learned model with lesson 5.6. Before the fix it scored **18 of 20, 0 scams missed, 2 real messages blocked**.
3. Tap the scam it now misses.

**You should see:** the learned model scores **18 of 20, 1 scam missed, 1 false alarm**. Your rules stay at **18 of 20**. The final test counter says **2**. That's fine: you made a real change and tested once.

## How it breaks

Same score, but a different mistake. The learned model now misses the polite "support team" scam it used to catch. Lots of new number-spelled scams changed which words it trusts.

Fixes can have side effects. That's why you test again after every change, and look at the whole score, not just the one message.

The cookies line mattered too. Leave it in, and the learned model scores 17 of 20, 1 missed, 2 false alarms.

**Checklist 5:** you found a message that fooled your detector, fixed it, and tested again. Done.

## After the quiz

**Capstone: fool my detector (about 5 minutes).**

1. Type `Coach says practice is free tomorrow` into **Try a message**. It's a normal message. If you still have `free` on 3 points, your rules **block it**. The learned model lets it through, because "practice" and "tomorrow" showed up in normal messages.
2. Type a few made-up messages of your own. Try to fool your detectors. Ideas: a very polite scam, a scam with no scammy words, a normal message full of "FREE!!!".
3. Each detector shows SCAM or OK, and how sure it is: a points score for your rules, a percent for the learned model.
4. Open **My detector card**.

**You should see:** a card with both final-test scores and your checklist. You can take a screenshot to keep it. The app doesn't post or share anything.

## Go deeper

- **Better examples helped both.** The missed scams improved your prompt in lesson 5.4. The new examples improved the learned model in lesson 5.7. A bad example (the mislabeled cookies) made it worse.

That's why real spam filters moved from hand-written rules to learning from millions of examples. More and better examples often beat cleverer rules.
