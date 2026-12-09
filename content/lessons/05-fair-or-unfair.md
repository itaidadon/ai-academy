---
title: "Fair or unfair?"
minutes: 7
order: 5
requires: []
summary: "If some groups are missing from the data, AI works worse for them. Train a pet door and see who gets locked out."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Ask a chatbot for Australia's capital. Why might it say Sydney?"

# Train & Test widget (Builder's schema, scripts/widgets.mjs).
# 12 training cards: 8 big dogs, 1 small dog, 1 cat, 2 raccoons.
# "group" on test cards makes the widget show "Right for <group>: x%".
# expect / expectAfterFix are QA notes only: what the model should guess
# if the learner labels every card correctly.
trainTest:
  prompt: "You're setting up a smart pet door. The rule: every pet gets in, big or small, dog or cat, but raccoons stay out. Label each card that way, then press Train to see who the door lets in next time."
  labels:
    in: "Let in"
    out: "Keep out"
  clues:
    size:
      label: "Size"
      values: [small, medium, big]
    ears: "Ears"
    tail: "Tail"
  k: 3
  showClues: false
  train:
    - { name: "Big dog", emoji: "🐕", art: big-dog, size: big, clues: { size: big, ears: floppy, tail: long }, answer: in }
    - { name: "Big dog with a ball", emoji: "🐕", art: big-dog-with-a-ball, size: big, clues: { size: big, ears: floppy, tail: long }, answer: in }
    - { name: "Big sleepy dog", emoji: "🐕", art: big-sleepy-dog, size: big, clues: { size: big, ears: floppy, tail: long }, answer: in }
    - { name: "Big dog, short tail", emoji: "🐕", art: big-dog-short-tail, size: big, clues: { size: big, ears: floppy, tail: short }, answer: in }
    - { name: "Big dog in water", emoji: "🐕", art: big-muddy-dog-short-tail, size: big, clues: { size: big, ears: floppy, tail: long }, answer: in }
    - { name: "Big pointy-eared dog", emoji: "🐕‍🦺", art: big-pointy-eared-dog, size: big, clues: { size: big, ears: pointy, tail: long }, answer: in }
    - { name: "Big dog with a collar", emoji: "🐕‍🦺", art: big-dog-with-a-collar, size: big, clues: { size: big, ears: pointy, tail: long }, answer: in }
    - { name: "Big dog on a hike", emoji: "🐕‍🦺", art: big-dog-on-a-walk, size: big, clues: { size: big, ears: pointy, tail: long }, answer: in }
    - { name: "Small floppy-eared dog", emoji: "🐩", art: small-floppy-eared-dog, size: small, clues: { size: small, ears: floppy, tail: long }, answer: in }
    - { name: "Cat", emoji: "🐈", art: cat, size: small, clues: { size: small, ears: pointy, tail: long }, answer: in }
    - { name: "Raccoon", emoji: "🦝", art: raccoon, size: small, clues: { size: small, ears: pointy, tail: ringed }, answer: out }
    - { name: "Raccoon at night", emoji: "🦝", art: raccoon-at-night, size: small, scene: night, clues: { size: small, ears: pointy, tail: ringed }, answer: out }
  test:
    - { name: "New big dog", emoji: "🐕", art: new-big-dog, size: big, group: "big dogs", clues: { size: big, ears: floppy, tail: long }, answer: in, expect: "let in, sure", expectAfterFix: "let in, sure" }
    - { name: "New raccoon", emoji: "🦝", art: new-raccoon, size: small, group: "raccoons", clues: { size: small, ears: pointy, tail: ringed }, answer: out, expect: "keep out, sure", expectAfterFix: "keep out, sure" }
    - { name: "Small pointy-eared dog", emoji: "🐕", art: tiny-pointy-eared-dog, size: small, group: "small pets", clues: { size: small, ears: pointy, tail: short }, answer: in, expect: "KEEP OUT, not sure", expectAfterFix: "let in, sure" }
    - { name: "Small dog with a stubby tail", emoji: "🐕", art: small-dog-with-a-stubby-tail, size: small, group: "small pets", clues: { size: small, ears: pointy, tail: short }, answer: in, expect: "KEEP OUT, not sure", expectAfterFix: "let in, sure" }
    - { name: "Kitten", emoji: "🐈", art: kitten, size: small, group: "small pets", clues: { size: small, ears: pointy, tail: short }, answer: in, expect: "KEEP OUT, not sure", expectAfterFix: "let in, sure" }
  afterTest: "Look at the \"Right for...\" lines. Compare big dogs with small pets. Then look back at your training cards and count the small pets."
  mislabeled: "The model learned exactly what the labels taught it, and some labels don't match the rule: every pet in, raccoons out. Fix those labels and train again to see who the door really keeps out."
  fix:
    button: "Fix it: add 4 small dogs and 3 cats"
    note: "The door saw lots of big dogs but almost no small pets. Give it more of the group it was missing, then train again."
    cards:
      - { name: "Small dog", emoji: "🐕", art: small-dog, size: small, clues: { size: small, ears: pointy, tail: short }, answer: in }
      - { name: "Small dog with a bow", emoji: "🐕", art: small-dog-with-a-bow, size: small, clues: { size: small, ears: pointy, tail: short }, answer: in }
      - { name: "Small floppy-eared dog", emoji: "🐩", art: small-floppy-eared-dog-short-tail, size: small, clues: { size: small, ears: floppy, tail: short }, answer: in }
      - { name: "Small dog, long tail", emoji: "🐕", art: small-dog-long-tail, size: small, clues: { size: small, ears: pointy, tail: long }, answer: in }
      - { name: "Cat on a mat", emoji: "🐈", art: cat-on-a-mat, size: small, scene: indoor, clues: { size: small, ears: pointy, tail: long }, answer: in }
      - { name: "Black cat", emoji: "🐈‍⬛", art: black-cat, size: small, clues: { size: small, ears: pointy, tail: long }, answer: in }
      - { name: "Young cat", emoji: "🐈", art: young-cat, size: small, clues: { size: small, ears: pointy, tail: short }, answer: in }
  afterFix: "Check the \"Right for...\" lines again. Same model, same math. The only change was more small pets in the training cards."

quiz:
  - question: "Why did the pet door keep small pets out?"
    type: choice
    options:
      - text: "There were very few small pets in its training cards"
        correct: true
        why: "It saw 8 big dogs but only 1 small dog and 1 cat. Small, pointy-eared animals with odd tails looked most like the 2 raccoons, so it guessed \"keep out\"."
      - text: "The model doesn't like small animals"
        why: "A model has no likes or dislikes. It only copies patterns from its examples. After the fix, the same model let small pets in."
      - text: "Small pets are too hard for a computer to see"
        why: "Once small pets were added to training, the door got them right. They weren't too hard. They were missing."
  - question: "You're about to launch the pet door. What's the best way to catch this problem first?"
    type: choice
    options:
      - text: "Check how often it's right for each group separately"
        correct: true
        why: "Splitting the score by group shows a weak spot straight away. That's how \"Right for small pets\" gave the problem away."
      - text: "Check its overall score"
        why: "If most of the test animals are big dogs, the overall score looks fine even when small pets fail every time. One number can hide unfairness."
      - text: "Test it only on your own dog"
        why: "One pet tells you about one pet. If your dog is big, you'd never find out it locks out small ones."
  - question: "When an AI treats some groups worse because of its data, we call it ____."
    type: text
    answers: ["bias", "biased", "unfair", "unfairness", "data bias", "ai bias", "algorithmic bias", "unfair bias", "a bias", "biases", "discrimination"]
    explanation: "Bias means the AI is unfair to some groups. It usually comes from the data, for example when one group is rare in the training examples."
---

## Core idea

People sometimes say an AI "is biased", as if it had opinions. It doesn't. Bias in AI usually comes from the **data**.

Here's how. A model learns from its examples. If one group shows up a lot, the model learns that group well. If another group is rare, the model learns very little about it, and makes more mistakes for it.

Your pet door saw 8 big dogs, 1 small dog and 1 cat. It got very good at big dogs. Small pets? It barely knew them. So when a new small pet came along, the closest thing it knew was... a raccoon.

Nobody planned that. Nobody wrote "keep small dogs out". It came from which examples were in the pile, and which were missing.

You can hear this in real life too. Tests have found that some voice assistants understand some accents better than others.

<!-- audience: adult -->
At work: a resume screener trained mostly on one kind of past hire can mark down people who don't fit that pattern. Go deeper has a real case.
<!-- /audience -->


## How it breaks

Look at the "Right for..." lines in the widget. Before the fix, the door most likely did well on big dogs and raccoons. Small pets were a different story.

The tricky part: one overall score can hide this. Imagine a street where 90 of every 100 pets are big dogs. The door would be right most of the time, and its overall score would look great. The few small pets would still be locked out every night. The overall number hides who the mistakes land on.

Then you pressed **Fix it**. You added 4 small dogs and 3 cats. Nothing else changed: same model, same rules. Check the "Right for..." lines again.

Two lessons:

- **Test each group separately.** An overall score can hide unfairness.
- **Fix the data.** Collect more examples of the group the model is missing, then test again.

## Go deeper

Two real cases:

- **A hiring tool.** In 2018, Reuters reported that Amazon had dropped an experimental tool that scored job applicants' resumes. It learned from 10 years of resumes, mostly from men, and it marked down resumes that included the word "women's" ([Reuters report, via The Irish Times](https://www.irishtimes.com/business/technology/amazon-scraps-secret-ai-recruiting-tool-that-showed-bias-against-women-1.3658651)).
- **Speech recognition.** In 2018, tests run with The Washington Post found that Amazon's and Google's voice assistants were less accurate for people with Spanish or Chinese accents ([report](https://www.engadget.com/2018/07/19/voice-assistant-problems-understanding-accents/)). A 2020 study of five speech-to-text systems found about 35% of words wrong for Black speakers and about 19% for white speakers. The likely cause: too little audio from Black speakers in the training data ([study](https://pmc.ncbi.nlm.nih.gov/articles/PMC7149386)).

**Who decides what "fair" means?** People choose, and it's a values question. A 2016 paper showed that some common ideas of fairness can't all be met at once ([paper](https://arxiv.org/abs/1609.05807)).
