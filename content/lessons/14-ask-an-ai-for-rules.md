---
title: "Ask an AI for rules"
minutes: 8
order: 14
unit: 3
premium: true
requires: [9, 13]
summary: "Get scam-spotting rules from an AI and run them. They look sensible. The scorecard says otherwise."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Some AI-written rules block normal messages. Can you find them?"

scamTester:
  panel: rules
  steps: [prompt]
  checklist: [1]
  catchUp:
    runTraining: true   # end of 3.1: empty Rules box, run once

quiz:
  - question: "The AI's reply starts with \"Sure! Here are some scam-spotting rules for your filter:\". What does the tester do with that line?"
    type: choice
    options:
      - text: "Skips it and lists it"
        correct: true
        why: "The tester only reads lines shaped like phrase = points. Chat lines get skipped and listed so you can see them."
      - text: "Reads it as a rule worth 0 points"
        why: "A line with no \"= points\" isn't a rule at all. The tester skips it and tells you."
      - text: "Stops reading the rest of the list"
        why: "It keeps going. Only that line is skipped, and the rest of the rules still run."
  - question: "Which of these is OK to paste into an AI in this unit?"
    type: choice
    options:
      - text: "The made-up messages from the tester"
        correct: true
        why: "They're made up, so they're safe to paste."
      - text: "A real scam text you got last week"
        why: "Never paste real messages you got from someone. Use our made-up messages only."
      - text: "Your phone number, so the AI can check it"
        why: "Never type your full name, address, school, phone number or passwords into the AI."
  - question: "The tester reads one rule per line, written as: phrase = ____."
    type: text
    answers: ["points", "point", "number", "a number", "whole number", "a whole number", "score", "point value", "points value", "pts", "numbers", "whole numbers"]
    explanation: "phrase = points, like gift card = 4. Points are whole numbers from -5 to 5."
---

## Core idea

Writing scam rules by hand is slow. So ask an AI assistant to write them. Then test them.

> **Safety box: read this once**
> - Only paste **our made-up messages** into the AI. Never paste real messages you got from someone, or anyone's personal details.
> - Never type your full name, address, school, phone number or passwords into the AI.
> - **AI rules can be wrong.** That's the point of this unit: you'll test them before you trust them.

<!-- widget: scamTester -->

**Do:**

1. Tap **Use a sample AI reply**. It's a real-looking reply to our prompt starter, which you'll see below. (You can try your own AI in the optional step further down.)
2. Press **Run on training messages**.

How did the tester read those rules? It uses one simple format: one rule per line, `phrase = points`.

- Points go from **-5 to 5**. Higher means "more scammy". **Negative** points mean "this looks normal".
- The tester adds up the points of every rule that matches a message. If the total reaches the **block at** number, the message is marked SCAM.
- Matching ignores capital letters and looks for whole words. So `win` matches "WIN!" but not "winner".

Here's the prompt starter the sample reply answered. It uses the four parts of a clear prompt from lesson 2.1: task, context, format, example. Notice the three blanks (`___`). You'll fill them in if you try the optional own-AI step below.

```text
Task: Make a list of words and short phrases that often show up in scam text messages. Give each one points for how scammy it is.

Context: This is for a learning project about how scam filters work. I'll test your rules on made-up messages, some scams and some normal. The normal messages are everyday texts between ___ (who? for example: friends, families, sports teams). Scams I want to catch include ___ (name 2 kinds, for example: fake prizes, fake delivery fees).

Format: Reply with ONLY the rules, one per line, like this: phrase = points
Points are whole numbers from -5 to 5. Use negative points for words that usually mean a normal message. Give ___ rules (pick a number from 15 to 25). End with the line: block at = 3
No headings, no explanations, no extra text.

Example:
gift card = 4
see you at practice = -3
```

## How it breaks

**You should see:** a results panel with three numbers: right, missed scams, false alarms. Above it, a list of any **skipped lines**. With the sample reply, you'll see **32 of 40 right, 3 scams missed, 5 false alarms**, and 2 skipped lines.

Look at the two skipped lines: "Sure! Here are some scam-spotting rules for your filter:" and "Let me know if you'd like more rules!" The prompt asked for no extra text. The AI added chat anyway.

And 5 normal messages got blocked. The rules look sensible. In lesson 5.3 you'll test whether they *are*.

### OPTIONAL: use your own AI (+10 min)

Needs an AI account. **No account?** Skip this. The sample reply did the same job, so carry on to the quiz.

<!-- audience: teen -->
**Under 18?** You need a parent's permission. Use ChatGPT or Gemini, or have a parent or guardian run the prompts with you.
<!-- /audience -->

<!-- audience: adult -->
Any assistant works, for example ChatGPT, Gemini, Microsoft Copilot, Claude or Grok.
<!-- /audience -->

Open your AI assistant in another browser tab.

- **No AI account?** No problem. Every step where you'd ask an AI has a **Use a sample AI reply** button. You can finish the whole unit, and every checklist item, with those.

**Do:**

1. Tap **Copy prompt starter** (the one you read above).
2. Paste it into your AI. Fill in the three blanks (`___`) first.
3. Send it. Copy the AI's whole reply.
4. Paste the reply into the **Rules** box. Press **Run on training messages**.

**Got two AI tools?** Send the same prompt starter to both. Whose rules score better on the training messages? Whose make fewer false alarms?

**The AI's answer is cut off or it went off topic?** Start a new chat and paste the prompt again. Long chats can lose track of early details (lesson 2.1).

## Go deeper

- Every AI reply is different, so your own AI's rules may not match the sample's. That's fine. What matters is testing them.
