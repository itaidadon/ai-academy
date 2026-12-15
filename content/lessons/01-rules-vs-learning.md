---
title: "Rules vs. learning"
minutes: 7
order: 1
requires: []
summary: "Some jobs need a fixed rule. Others are easier to learn from examples. Find out which is which."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "A model trained only on red apples meets a green one. What will it guess?"
# Heading for the "How it breaks" box, used instead of "How it breaks" (spoiler fix, Dec 14). Neutral icon and box.
breaksHeading: "A rule for flying"

# Hands-on sort that opens the lesson (existing "tryIt" widget).
tryIt:
  prompt: "Tap each card to sort it. Does this job need a fixed rule, or could an AI learn it from examples?"
  bins:
    learn: "AI could learn this"
    rule: "Needs a rule"
  items:
    - text: "Spot a cat in a photo"
      icon: cat-photo
      answer: learn
      why: "There's no simple rule for 'cat'. Cats come in every color, size and pose. Seeing thousands of examples works better."
    - text: "Add up a shopping bill"
      icon: shopping-bill
      answer: rule
      why: "Adding numbers always works the same way. A plain rule gets it right every time."
    - text: "Guess which song you'll like next"
      icon: song-pick
      answer: learn
      why: "Taste is fuzzy. Patterns in what you and others played before help a lot."
    - text: "Turn on the lights at 7pm"
      icon: lights-timer
      answer: rule
      why: "A timer does this exactly. Learning would add nothing."
    - text: "Read a messy handwritten note"
      icon: handwritten-note
      answer: learn
      why: "Everyone writes differently. Examples of many hands beat any rule you could write."
    - text: "Check a password has 8 or more characters"
      icon: password-length
      answer: rule
      why: "Counting characters is a clear rule with one right answer."
    - text: "Tell if a banana is ripe from a picture"
      icon: ripe-banana
      answer: learn
      why: "Ripeness is a fuzzy mix of color and spots. It's easier to learn from many bananas than to write it down."
    - text: "Convert 10 km into miles"
      icon: km-to-miles
      answer: rule
      why: "One formula, always the same answer."


# Second sort, in "How it breaks": it shows at the <!-- widget: breaksSort --> marker there, so the learner
# sorts the cards before reading why the rule fails (Brief #33). Same shape as tryIt. Every card has wings;
# the rule says they all fly.
breaksSort:
  place: breaks
  title: "Test the rule"
  prompt: "The rule says: if it has wings, it flies. All of these have wings. Sort each one by what's really true."
  bins:
    flies: "Flies"
    noFly: "Doesn't fly"
  items:
    - text: "Sparrow"
      icon: bird-sparrow
      answer: flies
      why: "Wings, and it flies. The rule works here."
    - text: "Eagle"
      icon: bird-eagle
      answer: flies
      why: "Wings, and it flies. The rule works for this one."
    - text: "Penguin"
      icon: bird-penguin
      answer: noFly
      why: "It has wings but can't fly. It uses them to swim. The rule fails."
    - text: "Ostrich"
      icon: bird-ostrich
      answer: noFly
      why: "It has wings but is far too heavy to fly. It runs instead. The rule fails."
    - text: "Bat"
      icon: bat
      answer: flies
      why: "No feathers, but it has wings and it flies. The rule works, but only by luck."
    - text: "Plane"
      icon: plane
      answer: flies
      why: "The rule says yes, but only thanks to the engines. A plane parked at the gate has wings too, and it isn't flying anywhere."
    - text: "Chicken"
      icon: chicken
      answer: flies
      why: "It can flap up for a short hop, so a little. It can't fly far. People argue about this one, and that's the point: rules struggle with fuzzy cases."
    - text: "Butterfly"
      icon: butterfly
      answer: flies
      why: "Wings, and it flies. The rule works."

quiz:
  - question: "Which job is the best fit for an AI that learns from examples?"
    type: choice
    options:
      - text: "Spot which emails are junk"
        correct: true
        why: "Junk mail changes all the time and has no single tell-tale sign. Learning from lots of examples of junk and normal mail works well."
      - text: "Turn 25 °C into °F"
        why: "That's one fixed formula. A rule does it perfectly, every time."
      - text: "Sort a list of names from A to Z"
        why: "Alphabetical order is a clear rule. There is nothing fuzzy to learn."
  - question: "AI learns patterns from lots of ____. (one or two words)"
    type: text
    answers: ["examples", "example", "data", "training data", "training examples", "training example", "labeled examples", "labelled examples", "labeled data", "labelled data", "training set", "dataset", "data set", "datasets"]
    explanation: "AI learns from examples, also called data or training data. You show it many cases, and it finds the pattern itself."
  - question: "Why did the rule 'If it has wings, it flies' go wrong?"
    type: choice
    options:
      - text: "The real world has too many exceptions for one simple rule"
        correct: true
        why: "Penguins and ostriches have wings but can't fly. Real categories are full of cases like that, so a short rule keeps breaking."
      - text: "The rule was too long"
        why: "The rule was only six words. The problem is that it misses exceptions, not its length."
      - text: "Birds are random, so nothing can predict them"
        why: "Birds aren't random. Penguins never fly. The rule was simply too simple for the real world."
---

## Core idea

A computer can do a job in two ways. It can follow rules a person wrote, like "if an email says 'win a prize', mark it spam." Or it can learn its own rules from examples, like being shown 1,000 emails already labeled spam or not spam. Which way fits each job below?

<!-- widget: tryIt -->

A normal computer program follows **rules a person wrote down**, like a recipe. Step 1, step 2, step 3. Same input, same answer, every time.

AI that **learns** works differently. Nobody writes the rules. You show it lots of **examples**, and it finds the pattern itself.

Think about bananas. Try writing a rule for "ripe": *yellow, but not too yellow, some brown spots, but not too many...* It gets messy fast. Yet after seeing a few hundred bananas, you just *know*. A computer can learn the same way.

So which one should you use?

- **Exact jobs** (adding a bill, converting km to miles): use a rule. It's simpler and always right.
- **Fuzzy jobs** (spotting a cat, reading handwriting, guessing a song you'll like): learning from examples works much better.

<!-- audience: adult -->
At work: adding up an invoice or converting currency is an exact job, so a rule fits. Sorting support emails by topic, or flagging an odd expense claim, is fuzzy, so learning from examples usually works better.
<!-- /audience -->


## How it breaks

Let's try writing a rule for a fuzzy job. Here's the rule:

> **If it has wings, it flies.**

Every card below has wings, so the rule says they all fly. Sort each one by what's really true. Watch for the cards where the rule goes wrong.

<!-- widget: breaksSort -->

Found the cards that broke it? You could patch the rule: *"...unless it's a penguin, or an ostrich, or an emu..."* But the list never ends. **The real world has too many exceptions for simple rules.** That's why learning from examples exists.

## Go deeper

Three words this course will use a lot:

- **Machine learning:** a computer learning a pattern from examples instead of following written rules.
- **Training data:** the examples it learns from.
- **Model:** the pattern it ends up with, which it uses to make guesses about new things.

A real case: junk-email filters. Early filters used hand-written rules, such as "block emails that contain the word *click*". Spammers just changed their words. In 1998, a team at Microsoft Research showed a filter could instead learn which words show up in junk mail from examples ([paper](https://www.microsoft.com/en-us/research/publication/a-bayesian-approach-to-filtering-junk-e-mail/)). In 2002, programmer Paul Graham wrote that his own hand-written rules had stopped improving, and a filter that learned from his email did much better ([essay](https://www.paulgraham.com/spam.html)). Most junk filters today learn from examples.
