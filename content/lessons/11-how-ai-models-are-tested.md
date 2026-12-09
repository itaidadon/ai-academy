---
title: "How AI models are tested and scored"
minutes: 7
order: 11
requires: [4]
summary: "Benchmarks, leaderboards and human votes compare AI models. Vote like a rater, then see how a perfect score can mean very little."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Which one line, in the wrong place, can let strangers run up your bill?"

# NOT YET BUILT: Next-Word Picker "Compare" mode, "vote" setting. Data shape is
# documented in the Writer's report. Model A / Model B are made up (no brands).
# votes = bundled, made-up percentages shown after the learner taps.
nextWordCompare:
  place: try
  mode: vote
  title: "You're the judge"
  prompt: "Two anonymous AI models answered the same prompt. Tap the answer you think is better. Then see how other people voted. (The votes are made-up examples, stored in the lesson.)"
  pairs:
    - prompt: "Explain gravity to a 10-year-old in 2 sentences."
      a:
        label: "Model A"
        answer: "Gravity is a pull that every object has on every other object. Earth is so big that its pull keeps your feet on the ground and makes a dropped ball fall."
      b:
        label: "Model B"
        answer: "Gravity is a fundamental interaction which general relativity describes as the curvature of spacetime caused by mass and energy. Objects move along geodesics in that curved spacetime."
      votes: { a: 62, b: 38 }
      reveal: "Model B isn't wrong, but it ignored \"for a 10-year-old\". Most voters picked the answer that fit the request."
    - prompt: "Give me a 3-item packing list for a day at the beach."
      a:
        label: "Model A"
        answer: "You should bring plenty of things to the beach, such as sunscreen, water, towels, snacks, a hat, an umbrella, a book and a ball, so you're ready for anything."
      b:
        label: "Model B"
        answer: "1. Sunscreen\n2. A water bottle\n3. A towel"
      votes: { a: 22, b: 78 }
      reveal: "You asked for 3 items. Model A gave 8, in one long sentence. Following the instructions counts."
    - prompt: "Write a one-line birthday message for my grandma."
      a:
        label: "Model A"
        answer: "Happy birthday, Grandma! Thanks for all the stories and the best pancakes in the world."
      b:
        label: "Model B"
        answer: "Wishing you a very happy birthday and a wonderful year ahead."
      votes: { a: 55, b: 45 }
      reveal: "Close vote. Both are fine; people just have different tastes. Votes measure what people prefer, not what's correct."
  after: "That's how human-vote leaderboards work: lots of votes like yours, on lots of prompts, turned into a ranking."

# Train & Test (existing schema), reusing lesson 3's card art.
trainTest:
  place: breaks
  title: "Top of the leaderboard?"
  prompt: "Label each card Wolf or Dog, then press Train. First, test the model on the same cards it trained on. Then test it on new cards."
  labels: { wolf: "Wolf", dog: "Dog" }
  clues:
    animal: "The animal"
    background: { label: "The background", weight: 4 }
  k: 1
  showClues: false
  train:
    - { name: "Gray wolf", emoji: "🐺", art: gray-wolf, scene: snow, clues: { animal: wolf, background: snow }, answer: wolf }
    - { name: "Wolf looking up", emoji: "🐺", art: howling-wolf, scene: snow, size: big, clues: { animal: wolf, background: snow }, answer: wolf }
    - { name: "Wolf resting in snow", emoji: "🐺", art: young-wolf, scene: snow, size: small, clues: { animal: wolf, background: snow }, answer: wolf }
    - { name: "Wolf walking", emoji: "🐺", art: wolf-walking, scene: snow, clues: { animal: wolf, background: snow }, answer: wolf }
    - { name: "Dog", emoji: "🐕", art: dog, scene: grass, clues: { animal: dog, background: grass }, answer: dog }
    - { name: "Big dog", emoji: "🐕", art: big-dog, scene: grass, size: big, clues: { animal: dog, background: grass }, answer: dog }
    - { name: "Small dog", emoji: "🐕", art: small-dog, scene: grass, size: small, clues: { animal: dog, background: grass }, answer: dog }
    - { name: "Dog with a ball", emoji: "🐕", art: dog-with-a-ball, scene: grass, clues: { animal: dog, background: grass }, answer: dog }
  # Test 1: the SAME 8 cards it trained on.
  test:
    - { name: "Gray wolf", emoji: "🐺", art: gray-wolf, scene: snow, clues: { animal: wolf, background: snow }, answer: wolf }
    - { name: "Wolf looking up", emoji: "🐺", art: howling-wolf, scene: snow, size: big, clues: { animal: wolf, background: snow }, answer: wolf }
    - { name: "Wolf resting in snow", emoji: "🐺", art: young-wolf, scene: snow, size: small, clues: { animal: wolf, background: snow }, answer: wolf }
    - { name: "Wolf walking", emoji: "🐺", art: wolf-walking, scene: snow, clues: { animal: wolf, background: snow }, answer: wolf }
    - { name: "Dog", emoji: "🐕", art: dog, scene: grass, clues: { animal: dog, background: grass }, answer: dog }
    - { name: "Big dog", emoji: "🐕", art: big-dog, scene: grass, size: big, clues: { animal: dog, background: grass }, answer: dog }
    - { name: "Small dog", emoji: "🐕", art: small-dog, scene: grass, size: small, clues: { animal: dog, background: grass }, answer: dog }
    - { name: "Dog with a ball", emoji: "🐕", art: dog-with-a-ball, scene: grass, clues: { animal: dog, background: grass }, answer: dog }
  afterTest: "🏆 {correct} out of {total}. Top of the leaderboard! But these are the exact cards it trained on. Now try the new cards."
  mislabeled: "The model learned exactly what the labels taught it, and some Wolf and Dog labels don't match their cards. Fix those labels and train again, then see how it scores on the cards it trained on."
  newTest:
    button: "Test on new cards"
    cards:
      - { name: "Wolf in deep snow", emoji: "🐺", art: wolf-in-deep-snow, scene: snow, clues: { animal: wolf, background: snow }, answer: wolf, expect: "wolf" }
      - { name: "Dog in a park", emoji: "🐕", art: dog-in-a-park, scene: grass, clues: { animal: dog, background: grass }, answer: dog, expect: "dog" }
      - { name: "Fluffy dog in snow", emoji: "🐕", art: fluffy-dog-in-snow, scene: snow, clues: { animal: dog, background: snow }, answer: dog, expect: "WOLF" }
      - { name: "Wolf on summer grass", emoji: "🐺", art: wolf-on-summer-grass, scene: grass, clues: { animal: wolf, background: grass }, answer: wolf, expect: "DOG" }
      - { name: "Puppy on the lawn", emoji: "🐕", art: puppy-on-the-lawn, scene: grass, size: small, clues: { animal: dog, background: grass }, answer: dog, expect: "dog" }
    afterTest: "Compare this score with the first one. Same model. The only difference: it had never seen these cards."

quiz:
  - question: "What is a benchmark?"
    type: choice
    options:
      - text: "A fixed set of test tasks with known answers, used to compare models"
        correct: true
        why: "Every model gets the same tasks, and the answers are known, so scores can be compared fairly."
      - text: "A list of the most popular AI apps"
        why: "Popularity is about how many people use an app. A benchmark measures how well models do on set tasks."
      - text: "The data a model was trained on"
        why: "Training data is what the model learns from. A benchmark should be kept separate from it, or the test means less."
  - question: "A model scores 100% on a test it saw during training. What does that tell you?"
    type: choice
    options:
      - text: "Not much. It may have memorized the answers."
        correct: true
        why: "Like seeing an exam before you take it, a perfect score doesn't show real understanding. A fair test uses questions it has never seen."
      - text: "It's the best model"
        why: "It might just have memorized this test. On new questions, it could do much worse, like the wolf-and-dog model did."
      - text: "The test was too hard"
        why: "A 100% score means the test was easy for it, not hard. The real issue is that it had already seen the questions."
  - question: "A ranked list of models by score is called a ____."
    type: text
    answers: ["leaderboard", "leaderboards", "leader board", "leader-board", "leader boards", "ranking", "rankings", "a leaderboard", "a ranking", "leader-boards", "league table", "ranking list"]
    explanation: "A leaderboard ranks models by their scores, like a high-score table in a game. It's useful, but it only shows what the test measured."
---

## Core idea

How do you tell which AI model is better? You give them the same test.

- A **benchmark** is a fixed set of tasks with known answers: math problems, coding tasks or exam-style questions.
- Scores are listed on **leaderboards**, like the high-score table in a game or a speedrun record list.
- Some rankings use **human ratings** instead. People see two anonymous answers to the same prompt and pick the better one, just like you did. Many votes become a ranking.

Scores help. But they have limits:

- **A leaked test.** If a model saw the test questions during training, its score means less.
- **A benchmark only measures what's in it.** Great at math questions doesn't mean great at writing your club's newsletter.
- **Makers choose which scores to show.** You see the ones that make them look good.

Think of a school exam. It measures some skills, not all. And if you'd seen the questions the night before, a perfect score wouldn't prove you understood anything.

So when you see an ad that says "#1 on [some test]", ask three questions: **Which test? Who ran it? Does it match what I need?**

The best check is your own. Try a model on your actual task, and test it the way lesson 1.4 taught you: look at which mistakes it makes.

<!-- audience: adult -->
At work: before your team picks an AI tool, try it on 10 real tasks from your job, with names and private details taken out, in a tool your employer allows. Count which mistakes it makes, not just how many.
<!-- /audience -->


## How it breaks

Remember the wolf-and-dog model from lesson 1.3, the one that learned "snow = wolf"? Every wolf in its training cards stood in snow and every dog stood on grass, so it learned the background instead of the animal. Below are the same cards. Train the model, then watch what each test says about it.

<!-- widget: trainTest -->

On the first test, it saw the same 8 cards it trained on. A great score, and "Top of the leaderboard!" Every card followed the snow-and-grass pattern, so that test couldn't show the shortcut.

On the new cards, it did much worse. It called the fluffy dog in snow a wolf, and the wolf on summer grass a dog. Same model, but these cards broke the pattern.

Big AI models can fall into the same trap. Benchmarks are often posted online. If the test questions end up in a model's training text, it can score high just by remembering them.

The lesson: **a fair test uses questions the model has never seen.**

## Go deeper

**Real benchmarks and leaderboards** (we don't show current rankings, because they change all the time):

- **MMLU** is a multiple-subject exam benchmark from 2020. It covers 57 tasks, including elementary math, US history, computer science and law ([paper](https://arxiv.org/abs/2009.03300)).
- **SWE-bench** is a coding benchmark from 2023. It has 2,294 real software problems, taken from GitHub issues in 12 projects written in Python ([paper](https://arxiv.org/abs/2310.06770)).
- **Arena** (first called Chatbot Arena, later LMArena) is a public leaderboard built from human votes. You chat with two anonymous models side by side and vote for the better one; their names are shown after you vote ([Arena](https://arena.ai/blog/arena/)).

**Contamination** is the word for test data leaking into training data. In one 2023 study, researchers hid one answer option from MMLU questions and asked models to fill it in. ChatGPT and GPT-4 guessed the exact missing option 52% and 57% of the time. That suggests they had seen the questions before ([paper](https://arxiv.org/abs/2311.09783)).

**Goodhart's law:** "When a measure becomes a target, it ceases to be a good measure." In plain words: once people chase the score, the score stops telling you much. The idea comes from economist Charles Goodhart in 1975; this popular wording comes from anthropologist Marilyn Strathern in 1997 ([Wikipedia](https://en.wikipedia.org/wiki/Goodhart%27s_law)).
