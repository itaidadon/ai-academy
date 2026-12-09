---
title: "Check the AI's work"
minutes: 8
order: 15
unit: 3
premium: true
requires: [14]
summary: "Find the AI-written rules that block normal messages, and fix them. Then see what the fix costs."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Show the AI the scams it missed. What bad rule might it sneak in?"

scamTester:
  panel: rules
  checklist: [1, 3]
  catchUp:
    rules: [sample:prompt]   # end of 3.2: the sample reply, skipped lines not fixed yet
    blockAt: 3
    runTraining: true

quiz:
  - question: "Your rules block \"We won the game 3-1! Free pizza at my place after.\" Which rules are to blame?"
    type: choice
    options:
      - text: "free = 3 and won = 3"
        correct: true
        why: "Both words are in the message, so 3 + 3 = 6 points. Normal messages say \"free\" and \"won\" all the time."
      - text: "gift card = 4 and claim = 4"
        why: "Neither phrase is in that message, so those rules didn't fire. Tap a false alarm to see which rules did."
      - text: "see you at practice = -3 only"
        why: "That phrase isn't in the message. And negative points would make it look more normal, not less."
  - question: "You lower only free to 1. You still get 3 false alarms. Why?"
    type: choice
    options:
      - text: "Won and prize still fire on normal messages"
        correct: true
        why: "\"Congrats on winning the art prize!\" still gets 3 from prize. Lower free, win, won and prize, and false alarms drop to 0."
      - text: "The tester didn't save your change"
        why: "It did: two of the 5 false alarms are gone. The other 3 come from different rules."
      - text: "Lowering points never helps"
        why: "It helped here: 5 false alarms became 3. Lower the other broad rules too and you get 0."
  - question: "A rule that fires on lots of normal messages, like free = 3, is too ____."
    type: text
    answers: ["broad", "general", "wide", "vague", "common", "too broad", "too general", "too wide", "generic", "too generic"]
    explanation: "Too broad. It catches scams, but it also catches everyday messages that use the same word."
---

## Core idea

The AI's rules look sensible. Now test whether they *are*.

<!-- widget: scamTester -->

**Do:**

1. **Fix skipped lines.** Read each one. If it's chat like "Sure! Here are some rules", delete it. If it's a real rule in the wrong shape (like `free - 3` or `free (3 points)`), rewrite it as `free = 3`.
2. **Look at the false alarms.** These are normal messages your rules blocked. Tap one. The tester shows which rules fired and how many points each gave.
3. **Find the bad rules.** A bad rule is **too broad**: it fires on lots of normal messages. Common ones: `free`, `win`, `won`, `prize`. People say "we won the game" and "free pizza" all the time.
4. **Change or delete them.** You can:
   - delete the rule,
   - lower its points (for example `free = 1`), or
   - add a negative rule for a normal phrase (for example `we won = -3`).
5. Press **Run on training messages** again. Compare the numbers.

**You should see:** fewer false alarms. With the sample reply, if you lower `free`, `win`, `won` and `prize` to 1 point, you get **36 of 40 right, 4 scams missed, 0 false alarms**.

## How it breaks

Notice the trade-off from lesson 1.4. One scam ("...5,000 free coins...") was only caught because of `free = 3`. Now it slips through. Fixing false alarms can cost you a catch. That's normal.

Also notice: `win = 3` never fired at all. Whole-word matching means it doesn't match "winner" or "winning". The AI didn't know how our tester matches words.

**Checklist 3:** write one sentence about a rule you changed. For example: "`free = 3` was bad because normal messages say free all the time, like free pizza after the game."

### OPTIONAL: ask your AI to explain its rules (+5 min)

Needs an AI account. **No account?** Skip this and carry on to the quiz.

<!-- audience: teen -->
Under 18? You need a parent's permission for the account.
<!-- /audience -->

In the same chat as your rules, ask for one line per rule saying why it's scammy. Are the reasons good? Which reasons are wrong?

**Lots of lines were skipped?** The AI probably added explanations, headings or extra words. Reply with:

```text
Please rewrite your list in exactly this format and nothing else. One rule per line: phrase = points. Whole numbers from -5 to 5. No headings, no explanations, no bold text.
```

You can also fix lines by hand. `free (3 points)` becomes `free = 3`. The tester already ignores bullet marks, numbering, quote marks and blank lines, so you don't need to remove those.

**A skipped line says "points must be a whole number from -5 to 5"?** The AI used a number like 10 or 2.5. Change it to a whole number between -5 and 5.

## Go deeper

- The tester never guesses what a chatty line meant. It skips the line and lists it, so you can see exactly what it didn't read.
