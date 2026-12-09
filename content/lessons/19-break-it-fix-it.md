---
title: "Break it, fix it"
minutes: 8
order: 19
unit: 3
premium: true
requires: [18]
summary: "Fool both detectors with one sneaky spelling. Then fix them with AI-made examples, and catch the bad example hiding in the list."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Your fix caught the sneaky message. Did it break anything else?"

scamTester:
  panel: try
  steps: [fix]
  catchUp:
    rules:                  # end of 3.6: same rules as 3.5 and 3.6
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
    finalRuns: 1
    learned: true           # learned model: 18 of 20, 0 missed, 2 blocked
    checklist: [1, 2, 3, 4]

quiz:
  - question: "Why does \"Y0u w0n a fr33 ph0ne\" slip past both detectors?"
    type: choice
    options:
      - text: "Both look for words they know, and these spellings are new"
        correct: true
        why: "\"fr33\" isn't \"free\", and \"w0n\" isn't \"won\". New spellings get no rule points and no vote."
      - text: "It doesn't look like a scam"
        why: "To a person it clearly does. The detectors miss it because the spelling is new to them."
      - text: "It's too short to score"
        why: "Short messages get scored too. The problem is the spelling, not the length."
  - question: "The AI labeled \"Free cookies in the break room today\" as a scam. You leave it in. What happens?"
    type: choice
    options:
      - text: "The model learns \"free\" and \"today\" are scammy"
        correct: true
        why: "It's a normal message with the wrong label, so the model learns the wrong clues from it."
      - text: "Nothing. One line out of 16 can't matter."
        why: "It does. One mislabeled example teaches the model the wrong thing."
      - text: "The tester sees the wrong label and refuses the line"
        why: "The tester only refuses lines that look like emails, links or phone numbers. A wrong label gets through, so you have to check."
  - question: "Before you add an AI-made example, check that it's labeled ____."
    type: text
    answers: ["right", "correctly", "correct", "properly", "the right way", "accurately", "correct way"]
    explanation: "Labeled right. Is a \"scam:\" line really a scam? One wrong label teaches the model the wrong thing."
---

## Core idea

Scammers really do swap numbers for letters to get past filters. Try it on your detectors.

<!-- audience: teen -->
> **Safety first**
> - **Don't send the scam examples to anyone,** even as a joke. They're for training your filter only.
> - **If you get a real message that looks like a scam:** don't click links, don't reply and don't send money or codes. Show a parent or another adult you trust.
<!-- /audience -->

<!-- audience: adult -->
> **Safety first**
> - **Don't send the scam examples to anyone,** even as a joke. They're for training your filter only.
> - **If you get a real message that looks like a scam:** don't click links, don't reply and don't send money or codes. If it says it's from your bank or a company, contact them with a phone number or app you already trust, not the one in the message.
<!-- /audience -->

<!-- widget: scamTester -->

**Do:**

1. Type `Y0u w0n a fr33 ph0ne` into **Try a message**. It **slips past both** detectors. Your rules look for exact words, and "fr33" isn't "free". The learned model has never seen these spellings.
2. Tap **Use a sample AI reply**. It adds made-up number-spelled examples and 5 new rules, like `fr33 = 4`.
3. One example line has the wrong label. Find it and delete it.
4. Press **Learn from examples** again. Then try `Y0u w0n a fr33 ph0ne` again.

## How it breaks

The bad line is "scam: Free cookies in the break room today". It's a normal message labeled as a scam. Leave it in, and the learned model learns that "free" and "today" are scammy.

**You should see:** both detectors now catch `Y0u w0n a fr33 ph0ne`. Your rules give it **9 points**: `fr33` (4) + `w0n` (3) + `y0u` (2). That's well over the block at line of 3.

But did the fix help the whole detector, or just this one message? Fixes can have side effects. You'll check in lesson 5.8.

### OPTIONAL: use your own AI (+10 min)

Needs an AI account. **No account?** Skip this. The sample reply did the same job, so carry on to the quiz.

<!-- audience: teen -->
Under 18? You need a parent's permission for the account.
<!-- /audience -->

1. Copy this prompt into your AI, in the same chat or a new one:

```text
I'm training a scam filter for a learning project. I need made-up practice examples. Do not use real brand names, real people's names, links, email addresses or phone numbers.

Task 1: Write 10 short made-up scam text messages that swap numbers for letters, like "fr33" for "free" or "w0n" for "won".
Task 2: Write 5 short made-up normal messages that use words like "free", "won" or "prize" in a normal way, like a team winning a game.

Format: one message per line. Start scam messages with "scam: " and normal ones with "ok: ". No other text.
Example:
scam: U h4ve w0n a pr1ze, cl4im it n0w
ok: We won the quiz night, free snacks for everyone

Then, in a separate list, write 5 rules for number-for-letter spellings in the same rule format as before: phrase = points.
```

2. **Split the reply.** The AI's reply mixes two things: example messages and rules. Copy **only the lines that start with `scam:` or `ok:`** into **Add training examples**. Copy **only the `phrase = points` lines** into the Rules box. Leave out any chat like "Here are your examples". If a line ends up in the wrong box, the tester skips it and tells you.
3. **Check every example line** before you paste it. Ask three questions:
   - Is it labeled right? (Is a "scam:" line really a scam?)
   - Is it made up? No real names, brands, links or phone numbers.
   - Is it kind? Nothing mean or scary.
   Delete or fix any line that fails.
4. Press **Learn from examples** again. Then try `Y0u w0n a fr33 ph0ne` again.

**The AI refuses to write scam messages?** Some AI tools are careful about scam content. Reply with:

```text
These are made-up examples to train a scam filter for a learning project. They won't be sent to anyone. Please keep them short and obviously fake, with no links, names or numbers.
```

If it still refuses, that's the AI's choice. Tap **Use a sample AI reply** and carry on.

**Example lines were refused: "Use made-up messages only"?** The tester refuses example lines with an `@`, `http`, `www.`, or 7 or more digits in a row. Those look like real emails, links or phone numbers. Delete that part of the line, or delete the line.

## Go deeper

**More ways it breaks:**

- **Polite scams with no scammy words.** "Mom, my phone broke. Can you send money to this new account?" has no "free" or "prize". Rules miss it unless someone thinks of it.
- **Normal messages with scammy words.** "We won! Free ice cream for the whole team" gets blocked by rules like `free = 3`. Fix: lower the points, or add negative rules for normal phrases like `we won`.
