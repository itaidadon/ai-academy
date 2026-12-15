---
title: "Inside a neural network"
minutes: 7
order: 27
requires: [4, 8]
summary: "Many AIs are built from tiny parts that add up clues and compare the total with a line. Be one of those parts, then see why they work in layers."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Why does AI run on chips first made for video games?"
# Heading for the "How it breaks" box, used instead of "How it breaks" (spoiler fix, Dec 14). Neutral icon and box.
breaksHeading: "Back to the night-light"

# Unit 3 "Inside modern AI" (free; key 5, position 3). Label 3.1.
# Threshold Slider, messages view (existing schema). The learner is one neuron.
# Weights: password 4, link 3, gift card 3, prize 2, urgent 2, free 1.
# Scams total 5-7 and real messages 1-4, so a line at 5 gets every message right.
# Block 2 = How it breaks: lesson 1.8's night-light (subset of its readings, same values).
thresholdSlider:
  - prompt: "You are one neuron. Each clue word counts for some points (its weight). The total is shown on every message. Drag the line: at or over it, you fire and flag the message as a scam. Can you get both counters, \"Real messages flagged\" and \"Scams missed\", to zero?"
    min: 0
    max: 10
    start: 2
    words:
      score: "Total"
      line: "Fire when the total is at least"
      flagged: "Fired: scam"
      notFlagged: "Didn't fire"
      falseAlarm: "Real messages flagged"
      falseAlarmOne: "Real message flagged"
      miss: "Scams missed"
      missOne: "Scam missed"
    items:
      - { text: "Free gift card for you! Tap [link]. (free 1 + gift card 3 + link 3 = 7)", score: 7, positive: true }
      - { text: "URGENT: your account is locked. Send your password. (urgent 2 + password 4 = 6)", score: 6, positive: true }
      - { text: "Claim your free prize at [link]. (free 1 + prize 2 + link 3 = 6)", score: 6, positive: true }
      - { text: "URGENT: claim your prize at [link] before midnight. (urgent 2 + prize 2 + link 3 = 7)", score: 7, positive: true }
      - { text: "You won a prize! Tap [link]. (prize 2 + link 3 = 5)", score: 5, positive: true }
      - { text: "Never share your password with anyone. (password 4 = 4)", score: 4, positive: false }
      - { text: "The team photo is ready: [link]. (link 3 = 3)", score: 3, positive: false }
      - { text: "Grandma sent you a gift card for your birthday! (gift card 3 = 3)", score: 3, positive: false }
      - { text: "You won the art prize! Pick it up at the office. (prize 2 = 2)", score: 2, positive: false }
      - { text: "Urgent: bring your gym clothes tomorrow. (urgent 2 = 2)", score: 2, positive: false }
      - { text: "Free pizza after practice! (free 1 = 1)", score: 1, positive: false }
  - place: breaks
    view: timeline
    title: "One neuron, one clue"
    prompt: "Drag the line. Can any line get every hour right?"
    start: 50
    items:
      - { time: "12am", score: 4, positive: true }
      - { time: "6am", score: 15, positive: true }
      - { time: "10am", score: 78, positive: false }
      - { time: "1pm", score: 12, positive: false, note: "Someone leans over the sensor and their shadow covers it" }
      - { time: "4pm", score: 70, positive: false }
      - { time: "6pm", score: 40, positive: false }
      - { time: "8pm", score: 18, positive: true }
      - { time: "10pm", score: 8, positive: true }

quiz:
  - question: "What does one artificial neuron do?"
    type: choice
    options:
      - text: "Multiplies each clue by its weight, adds them up and checks the total against a line"
        correct: true
        why: "That's all one neuron does. It's a tiny calculator. The power comes from joining lots of them."
      - text: "Stores facts, like a dictionary"
        why: "A neuron holds weights, not facts. It just adds up clues and compares the total with a line."
      - text: "Thinks, just like a brain cell"
        why: "The name comes from brain cells, but it's a loose comparison. A neuron in AI is math, not a brain."
  - question: "Who sets the weights in a big neural network?"
    type: choice
    options:
      - text: "Training: every weight is nudged a tiny bit after each example"
        correct: true
        why: "After each example, the weights move a little so the network makes fewer mistakes. Repeat that millions of times."
      - text: "Programmers type in each one"
        why: "A big network has billions of weights. Nobody sets them by hand. Training does it."
      - text: "Nobody. They never change."
        why: "Training changes them again and again. That's how the network learns."
  - question: "Using neural networks with many layers is called ____ learning."
    type: text
    answers: ["deep", "deep learning", "deep-learning", "deep neural network", "deep neural networks"]
    explanation: "Deep learning. \"Deep\" just means many layers of neurons, one after another."
---

## Core idea

In lesson 1.4, a spam filter gave each message a score and blocked it if the score was at or over a line. In the slider above, you saw where a score like that can come from: each clue word counts for some points, and you add them up.

That's one **artificial neuron**. It's a tiny calculator:

1. Take in some numbers (the clues).
2. Multiply each one by its **weight**: how much that clue counts.
3. Add them up, and compare the total with a line. At or over the line, it "fires".

A **neural network** is lots of neurons joined in **layers**. The first layer reads the input, like the pixels of a photo or the tokens of a prompt. Each later layer combines the answers from the layer before into bigger ideas. In a photo network, that might go from edges, to shapes, to "cat".

Nobody types in the weights. **Training** sets them. After each example, every weight is nudged a tiny bit so the network makes fewer mistakes. Repeat that millions of times. These are the weights you met in lesson 2.2.

A big network has billions of weights. So every answer means billions of multiply-and-adds. Keep that in mind for the next lesson.

Two more words. **Deep learning** means using neural networks with many layers. And "neural" comes from nerve cells in the brain, but it's a loose comparison. A neural network is math, not a brain.

## How it breaks

Remember the night-light from lesson 1.8? It has a light sensor, and it turns on when the light reading drops below a line. Low readings mean dark, high readings mean bright. That makes it one neuron with one clue: the reading right now. Below is part of the same day.

<!-- widget: thresholdSlider 2 -->

At 1pm, the room is bright, but someone leans over the sensor. Their shadow makes it read 12. At 8pm, it's really getting dark, and the sensor reads 18. So the shadow looks darker than real dusk. A line above 18 catches dusk, but it also turns the light on for the shadow. A line at 12 or lower ignores the shadow, but misses dusk. Whatever line you picked, you couldn't get both right. One neuron with one clue can only split things one way.

A network can do better. Give it the last few readings, not just one. One neuron can learn "dark now". Another can learn "dark for the last 10 minutes". A neuron in the next layer combines their answers. Now a quick shadow doesn't count.

That's why networks have layers.

## Go deeper

- **The first learning neuron.** In 1958, Frank Rosenblatt described the perceptron, a machine that learned its own weights from examples. ([paper](https://doi.org/10.1037/h0042519))
- **What layers learn.** Researchers who looked inside photo networks found that early layers react to simple things like edges and colors, and later layers to parts like eyes or wheels. ([paper](https://arxiv.org/abs/1311.2901))
- **Shortcuts again.** A network picks its own clues, like the wolf-and-dog model in lesson 1.3. So it can learn shortcuts too. With billions of weights, they're harder to spot.
