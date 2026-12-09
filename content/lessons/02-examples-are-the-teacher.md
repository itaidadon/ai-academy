---
title: "Examples are the teacher"
minutes: 7
order: 2
requires: []
summary: "A model only knows what its examples showed it. Train one on fruit and watch what it misses."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Can a model get the right answer for a totally wrong reason?"

# Train & Test widget (Builder's schema, scripts/widgets.mjs).
# expect / expectAfterFix are QA notes only: what the model should guess.
trainTest:
  prompt: "You're the teacher. Label each fruit card, then press Train. The model will learn from your labels and guess 4 new cards."
  labels:
    apple: "Apple"
    banana: "Banana"
    orange: "Orange"
  clues:
    color:
      label: "Color"
      values: [red, orange, yellow, green]
    shape: "Shape"
  k: 1
  showClues: false
  train:
    - { name: "Red apple", emoji: "🍎", art: red-apple, clues: { color: red, shape: round }, answer: apple }
    - { name: "Apple with a leaf", emoji: "🍎", art: apple-with-a-leaf, clues: { color: red, shape: round }, answer: apple }
    - { name: "Small apple", emoji: "🍎", art: small-apple, size: small, clues: { color: red, shape: round }, answer: apple }
    - { name: "Big apple", emoji: "🍎", art: big-apple, size: big, clues: { color: red, shape: round }, answer: apple }
    - { name: "Banana", emoji: "🍌", art: banana, clues: { color: yellow, shape: long }, answer: banana }
    - { name: "Curved banana", emoji: "🍌", art: curved-banana, size: big, clues: { color: yellow, shape: long }, answer: banana }
    - { name: "Short banana", emoji: "🍌", art: short-banana, size: small, clues: { color: yellow, shape: long }, answer: banana }
    - { name: "Orange", emoji: "🍊", art: orange, clues: { color: orange, shape: round }, answer: orange }
    - { name: "Big orange", emoji: "🍊", art: big-orange, size: big, clues: { color: orange, shape: round }, answer: orange }
    - { name: "Small orange", emoji: "🍊", art: small-orange, size: small, clues: { color: orange, shape: round }, answer: orange }
  test:
    - { name: "New red apple", emoji: "🍎", art: new-red-apple, clues: { color: red, shape: round }, answer: apple, expect: "apple, sure", expectAfterFix: "apple, sure" }
    - { name: "New banana", emoji: "🍌", art: new-banana, clues: { color: yellow, shape: long }, answer: banana, expect: "banana, sure", expectAfterFix: "banana, sure" }
    - { name: "New orange", emoji: "🍊", art: new-orange, clues: { color: orange, shape: round }, answer: orange, expect: "orange, sure", expectAfterFix: "orange, sure" }
    - { name: "Green apple", emoji: "🍏", art: green-apple, clues: { color: green, shape: round }, answer: apple, expect: "orange, NOT sure", expectAfterFix: "apple, sure" }
  afterTest: "Look at the green apple. Did the model get it right? Is it even sure? Look back at your training cards. Can you see why?"
  mislabeled: "The model learned exactly what the labels taught it, and some fruit labels don't match their cards. Fix those labels and train again, then see what it does with the green apple."
  fix:
    button: "Fix it: add 2 green apples"
    note: "The model never saw a green apple. Add two to the training cards and train again."
    cards:
      - { name: "Green apple", emoji: "🍏", art: green-apple, clues: { color: green, shape: round }, answer: apple }
      - { name: "Big green apple", emoji: "🍏", art: big-green-apple, size: big, clues: { color: green, shape: round }, answer: apple }
  afterFix: "Check the green apple now. Same model, same math. The only change was better examples."

quiz:
  - question: "Why did the model get the green apple wrong?"
    type: choice
    options:
      - text: "It had never seen a green apple"
        correct: true
        why: "Every apple in training was red. The model had no example to match a green one against, so it picked the closest thing it knew."
      - text: "Green apples are too hard for any computer"
        why: "Add a couple of correctly labeled green apples and it gets them right. Nothing about green apples is too hard."
      - text: "The model was broken"
        why: "With the cards labeled correctly, it gets the red apple, banana and orange right, and green apples work once a couple are added. The model did its job. The examples were missing something."
  - question: "A model keeps mixing things up. What is usually the best fix?"
    type: choice
    options:
      - text: "Give it more varied examples"
        correct: true
        why: "A model can only learn what its examples show. Adding the missing kinds of examples gives it something to go on."
      - text: "Run it on a faster computer"
        why: "Speed changes how fast it guesses, not what it knows. A faster model would make the same mistake, just sooner."
      - text: "Tell it to try harder"
        why: "A model can't try harder. It does the same sums every time. Only new examples change what it has learned."
  - question: "The examples a model learns from are called its ____ data."
    type: text
    answers: ["training", "train", "training data", "train data", "training set", "train set", "training examples"]
    explanation: "Training data is the set of labeled examples a model learns from. If something is missing from it, the model has a blind spot."
---

## Core idea

**Training** means showing a model labeled examples. "This is an apple. This is a banana." The model stores a pattern built from those examples. Then it uses that pattern to guess new things it has never seen.

That's all it has. A model doesn't know what an apple *is*. It only knows what its examples looked like.

Think about a fruit bowl. Imagine you'd only ever seen red apples. Someone hands you a green one. Round, shiny, but... green? You might call it a pear, or an unripe something. You'd have nothing to go on. A model is in exactly that spot, all the time.

You see this every day:

- A music app learns your taste from the songs you play and skip. Never played any jazz? It has little to go on for jazz.
- When you set up face unlock, your phone scans your face from a few angles. It's a loose comparison, but the idea is similar: it can only match what it was shown.
- A photo app that sorts pictures of food has only learned the dishes in its examples. Show it something new, and it has to guess.

<!-- audience: adult -->
At work: a tool that reads invoices has only learned the layouts in its examples. When a new supplier sends a different layout, it has to guess, and may put the total in the wrong box.
<!-- /audience -->


## How it breaks

You just saw it. Your training cards had 4 apples, and **all of them were red**. So when a green apple showed up, the model compared it with everything it knew. It was round, like an apple or an orange, but its color matched nothing. The model picked the closest thing it had, and said it wasn't sure.

If you pressed **Fix it**, two green apples went into training. Nothing else changed. If your cards were labeled correctly, the model now gets the green apple right.

That's the lesson: **missing examples cause mistakes. Adding the right examples fixes them.** When a model gets something wrong, the first question to ask is: *did it ever see anything like this?*

## Go deeper

Where do labels come from? Very often, people add them by hand. Someone looks at a picture and tags it "apple". For big AI systems, that can mean millions of labels, often added by large teams of paid workers.

People make mistakes, so labels can be wrong too. A tired worker might tag a lemon as a lime. The model can't tell. It learns from the wrong label just as happily as from a right one. Good teams check a sample of the labels before training.
