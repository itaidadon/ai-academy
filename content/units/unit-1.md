---
unit: 1
position: 1
slug: how-ai-learns
title: "How AI learns"
lessons: [1, 8]
blurb: "How AI learns from examples, how to test it, and the ways it goes wrong."
words:
  - term: "Training data"
    meaning: "The examples a model learns from."
  - term: "Test data"
    meaning: "Examples the model never saw during training, used to check how well it works."
  - term: "Shortcut learning"
    meaning: "When a model learns an easy but wrong clue."
  - term: "Bias"
    meaning: "When an AI treats some groups worse because of its data."
  - term: "Hallucination"
    meaning: "When an AI makes up a false answer that sounds real."
recap:
  - question: "A filter blocks nothing and scores 99% because scams are rare. Is it a good filter?"
    type: choice
    options:
      - { text: "No. It misses every scam.", correct: true, why: "The high score comes only from normal messages. It never does its one job." }
      - { text: "Yes. 99% is almost perfect.", correct: false, why: "A high score can hide a bad model. Look at which mistakes it makes." }
  - question: "A night-light flicks on whenever a shadow passes over it. What's the best fix?"
    type: choice
    options:
      - { text: "Only switch on after several dark readings in a row.", correct: true, why: "One shadow is one dark reading. Real nightfall stays dark." }
      - { text: "Move the line until it gets every hour right.", correct: false, why: "There isn't one. One sensor plus one line can't tell a shadow from nightfall." }
  - question: "The examples a model learns from are called its ____ data."
    type: text
    answers: ["training", "train", "training data", "train data"]
    explanation: "Training data. A model only knows what its examples showed it."
---

## What you learned

- Some jobs need a fixed rule. Others are easier to learn from examples, and a model only knows what its examples showed it.
- A high score can hide a bad model. Test on new examples, and look at which mistakes it makes.
- AI can go wrong in many ways: wrong clues, missing groups, made-up answers, and messy sensors.

## What you built

{lessonsDone} of {lessonsTotal} lessons done.

Widgets you used: fruit sorter (1.2) · wolf-or-dog (1.3) · spam dial (1.4) · pet door (1.5) · next word (1.6) · night-light (1.8).

## What's next

Try this away from the screen: next time an app suggests something to you, ask what examples it might have learned from, and who might be missing.
