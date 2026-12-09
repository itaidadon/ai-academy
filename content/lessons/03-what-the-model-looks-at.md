---
title: "What the model looks at"
minutes: 7
order: 3
requires: [2]
summary: "A model picks its own clues, and sometimes it picks the wrong one. Train a wolf-or-dog sorter and catch it cheating."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "A spam filter that blocks nothing can score 99%. How?"

# Train & Test widget (Builder's schema). The background is a big, bright part
# of each picture, so it gets a higher weight: an easy clue for the model to grab.
# expect / expectAfterFix are QA notes only.
trainTest:
  prompt: "Label each card Wolf or Dog, then press Train. The model decides by itself which clues matter."
  labels: { wolf: "Wolf", dog: "Dog" }
  clues:
    animal: "The animal"
    background: { label: "The background", weight: 4 }
  k: 1
  showClues: true
  train:
    - { name: "Gray wolf", emoji: "🐺", art: gray-wolf, scene: snow, clues: { animal: wolf, background: snow }, answer: wolf }
    - { name: "Wolf looking up", emoji: "🐺", art: howling-wolf, scene: snow, size: big, clues: { animal: wolf, background: snow }, answer: wolf }
    - { name: "Wolf resting in snow", emoji: "🐺", art: young-wolf, scene: snow, size: small, clues: { animal: wolf, background: snow }, answer: wolf }
    - { name: "Wolf walking", emoji: "🐺", art: wolf-walking, scene: snow, clues: { animal: wolf, background: snow }, answer: wolf }
    - { name: "Dog", emoji: "🐕", art: dog, scene: grass, clues: { animal: dog, background: grass }, answer: dog }
    - { name: "Big dog", emoji: "🐕", art: big-dog, scene: grass, size: big, clues: { animal: dog, background: grass }, answer: dog }
    - { name: "Small dog", emoji: "🐕", art: small-dog, scene: grass, size: small, clues: { animal: dog, background: grass }, answer: dog }
    - { name: "Dog with a ball", emoji: "🐕", art: dog-with-a-ball, scene: grass, clues: { animal: dog, background: grass }, answer: dog }
  test:
    - { name: "Wolf in snow", emoji: "🐺", art: wolf-in-snow, scene: snow, clues: { animal: wolf, background: snow }, answer: wolf, expect: "wolf, sure", expectAfterFix: "wolf, sure" }
    - { name: "Dog on grass", emoji: "🐕", art: dog-on-grass, scene: grass, clues: { animal: dog, background: grass }, answer: dog, expect: "dog, sure", expectAfterFix: "dog, sure" }
    - { name: "Fluffy husky-style dog in snow", emoji: "🐕", art: fluffy-husky-style-dog-in-snow, scene: snow, clues: { animal: dog, background: snow }, answer: dog, expect: "WOLF, sure", expectAfterFix: "dog, sure" }
    - { name: "Wolf on summer grass", emoji: "🐺", art: wolf-on-summer-grass, scene: grass, clues: { animal: wolf, background: grass }, answer: wolf, expect: "DOG, sure", expectAfterFix: "wolf, sure" }
  afterTest: "Look at the dog in snow and the wolf on grass. What did the model call them, and how sure was it? Check the bar: what was it really looking at?"
  mislabeled: "The model learned exactly what the labels taught it, and some Wolf and Dog labels don't match their cards. Fix those labels and train again, then check what the model was really looking at."
  fix:
    button: "Fix it: add a dog in snow and a wolf on grass"
    note: "In training, snow always meant wolf. Break that pattern and train again."
    cards:
      - { name: "Dog in snow", emoji: "🐕", art: dog-in-snow, scene: snow, clues: { animal: dog, background: snow }, answer: dog }
      - { name: "Wolf on grass", emoji: "🐺", art: wolf-on-grass, scene: grass, clues: { animal: wolf, background: grass }, answer: wolf }
  afterFix: "Check the bar again: the animal counts for more now, but the background still gets most of the attention. Two cards only go so far. Real teams add many mixed examples."

quiz:
  - question: "Before the fix, what clue was the model really using?"
    type: choice
    options:
      - text: "The background (snow or grass)"
        correct: true
        why: "Every wolf was on snow and every dog was on grass. The background was the easiest way to split them, so that's what it used."
      - text: "The shape of the animal"
        why: "If it used the animal, it would have got the dog in snow right. It called it a wolf because of the snow."
      - text: "Nothing. It was guessing at random"
        why: "It wasn't random. It was wrong in a very regular way: snow meant wolf, grass meant dog, every time."
  - question: "Which set of training cards would stop the snow shortcut?"
    type: choice
    options:
      - text: "Wolves and dogs both shown on snow and on grass"
        correct: true
        why: "When both animals appear on both backgrounds, the background stops giving the answer away. The only clue left that works is the animal."
      - text: "Twice as many wolves in snow and dogs on grass"
        why: "More of the same just teaches the shortcut harder. Snow would still mean wolf every time."
      - text: "Only wolves, all in snow"
        why: "With no dogs at all, the model can't learn the difference between the two animals."
  - question: "When a model learns an easy but wrong clue, it's called ____ learning."
    type: text
    answers: ["shortcut", "shortcut learning", "short cut", "short-cut", "short cut learning", "short-cut learning", "shortcuts", "short cuts"]
    explanation: "Shortcut learning is when a model finds an easy clue that happens to work on its training data, but isn't the thing we actually care about."
---

## Core idea

Nobody tells a model which clues to use. It works that out **by itself**. It picks whatever clue splits its examples most easily, even if that clue is silly.

People call these clues **features**. In a picture, a feature might be the shape of an ear, a color, or what's in the background.

Think of a student who notices that the answer on every quiz is always "C". They score 100%. They didn't learn the topic. They learned a **shortcut**. The first time the teacher mixes up the answers, they fail.

A model can do exactly the same thing.

<!-- audience: adult -->
At work: a model that ranks job applicants could learn an easy clue, like which schools past hires went to, instead of what made them good at the job. That's a shortcut too.
<!-- /audience -->


## How it breaks

You just caught one. In your training cards, **every wolf stood in snow** and **every dog stood on grass**. Look at the cards from the model's side: the background is big, bright and different every time. It is the easiest clue there is.

So the model learned "snow means wolf". It never really learned what a wolf looks like. When a model learns an easy but wrong clue like this, it's called **shortcut learning**. That's why it called the dog in snow a wolf, and was sure about it.

If you pressed **Fix it**, you added a dog in snow and a wolf on grass. Now snow doesn't always mean wolf, so the background stops being a perfect clue. The model gets the tricky cards right, and the bar moves toward the animal. But only a little. Two cards can't undo a pattern that 8 cards taught. To really fix a shortcut, you need lots of examples that break it.

The lesson: **a model can score well for the wrong reason.** The way to catch it is to test on cases that break the pattern, like a dog in snow.

## Go deeper

The wolf and snow example comes from a real study. In 2016, researchers built a husky-or-wolf model **on purpose** with this flaw. In all 20 of its training photos, the wolves had snow behind them and the huskies didn't. The model learned to say "wolf" whenever there was snow. The researchers then tested whether people could spot the problem. Once they were shown which parts of each photo the model used, 25 of 27 people named the snow as a clue ([paper](https://arxiv.org/abs/1602.04938)).

It happens by accident too. In 2018, a team studied AI models that looked for pneumonia (a lung infection) in chest X-rays from three hospital systems. The models could tell which hospital an X-ray came from, almost perfectly. One hospital had far more pneumonia cases than the others, so "which hospital" was a useful clue. The models even picked up small details like the metal markers technicians place on patients. They did worse on X-rays from hospitals they hadn't trained on in 3 out of 5 tests ([paper](https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1002683)).

The grown-up name for a clue that matches the answer by coincidence is a **spurious correlation**.
