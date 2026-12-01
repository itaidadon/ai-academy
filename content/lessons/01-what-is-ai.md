---
# PLACEHOLDER lesson. Replace the text, keep the structure.
title: "What is AI, really?"
minutes: 6
order: 1
summary: "PLACEHOLDER — Learn the difference between following rules and learning from examples."

# (a) "Try it" — the hands-on sort that opens the lesson.
tryIt:
  prompt: "PLACEHOLDER — Tap each card to sort it. Could an AI learn this from examples, or does it just need a fixed rule?"
  bins:
    learn: "AI could learn this"
    rule: "Needs a rule"
  items:
    - text: "Spot a cat in a photo"
      answer: learn
      why: "There's no simple rule for 'cat'. Seeing thousands of examples works better."
    - text: "Add up a shopping bill"
      answer: rule
      why: "Adding numbers always works the same way. A plain rule is perfect."
    - text: "Guess which song you'll like next"
      answer: learn
      why: "Taste is fuzzy. Patterns in what people played before help a lot."
    - text: "Turn on lights at 7pm"
      answer: rule
      why: "A timer rule does this exactly. Learning would add nothing."
    - text: "Understand a messy handwritten note"
      answer: learn
      why: "Everyone writes differently, so examples beat rules."
    - text: "Check a password is 8+ characters"
      answer: rule
      why: "Counting characters is a clear rule with one right answer."

# (d) Quiz — 3 questions. Every answer shows a short explanation.
# type "choice": options list, mark the right one(s) with correct: true.
#   Write each "why" as the reason only. The app adds "Correct!" or "Not quite." itself.
# type "text": the learner types; "answers" lists every answer we accept
#               (capitals and extra spaces are ignored).
quiz:
  - question: "PLACEHOLDER — Which task is the best fit for AI that learns from examples?"
    type: choice
    options:
      - text: "Recognising faces in photos"
        correct: true
        why: "Faces vary too much for a simple rule, so examples help."
      - text: "Converting kilometres to miles"
        why: "That's one fixed formula, so a rule does it perfectly."
      - text: "Sorting names A to Z"
        why: "Alphabetical order is a clear rule."
  - question: "PLACEHOLDER — An AI learns patterns from lots of ____. (one word)"
    type: text
    answers: ["examples", "data", "example"]
    explanation: "AI systems learn from examples (also called data). More varied examples usually means better guesses."
  - question: "PLACEHOLDER — An AI trained only on daytime photos is shown a night photo. What's most likely?"
    type: choice
    options:
      - text: "It may get confused and guess wrong"
        correct: true
        why: "It never saw night photos, so it has no pattern for them."
      - text: "It works perfectly anyway"
        why: "AI only knows the patterns in what it saw."
      - text: "It refuses to answer"
        why: "Most AI will still guess. It just might be wrong."
---

## Core idea

**PLACEHOLDER.** A normal program follows rules a person wrote. AI is different: it **learns patterns from examples**. Show it thousands of cat photos and it starts to notice what "cat" looks like — without anyone writing a rule for whiskers.

## How it breaks

**PLACEHOLDER.** AI only knows what it has seen. Train it only on photos of orange cats and it may decide a black cat is "not a cat". Missing or one-sided examples lead to confident mistakes.

## Go deeper

**PLACEHOLDER.** People call this *machine learning*. The examples are the *training data*, and the patterns it learns are stored in a *model*. Next lesson: where training data comes from, and why it matters.
