---
# Source: curriculum/new-free-lessons-proposal.md §3; Itai's decision Dec 2, 1:27pm.
# Free unit. Lessons 27-29 (3.1-3.3). Ships in the Dec 9 beta, so no releaseOn.
# Builder's schema (Dec 2): "unit" is the fixed internal key; "position" is the number learners see.
unit: 5
position: 3
slug: inside-modern-ai
badge: "AI insider"   # confirmed by Itai, Dec 2 1:39pm
title: "Inside modern AI"
# Brief #34 (Itai, Dec 8 4:33pm): adults can open these lessons early; they see "Suggested first" instead of a lock.
openForAdults: true
lessons: [27, 29]
blurb: "What's inside today's AI: neural networks, the chips they run on, and the transformer that lets an LLM read."
words:
  - term: "Neural network"
    meaning: "Many tiny calculators (neurons) joined in layers. Training nudges their weights."
  - term: "Deep learning"
    meaning: "Using neural networks with many layers."
  - term: "GPU"
    meaning: "A chip with thousands of small cores that do sums at the same time. First made for games."
  - term: "Transformer"
    meaning: "The neural network design most LLMs use."
  - term: "Attention"
    meaning: "A transformer's trick: each token looks at the tokens before it to work out what matters."
recap:
  - question: "Why does AI run on chips first made for video games?"
    type: choice
    options:
      - { text: "A neural network is billions of small sums, and a GPU does thousands at once.", correct: true, why: "Game pixels and neural networks need the same kind of math: lots of sums that don't wait for each other." }
      - { text: "Game chips are smarter than other chips.", correct: false, why: "A GPU's cores are simpler than a CPU's. They win by working together." }
  - question: "An assistant forgets your cat's name from the start of a very long chat. Why?"
    type: choice
    options:
      - { text: "It fell outside the context window, so attention can't look at it.", correct: true, why: "Attention only works on what's inside the window. Say it again, or start a new chat with a short summary." }
      - { text: "The assistant deleted it on purpose.", correct: false, why: "The chat is still there. The model just can't look that far back." }
  - question: "In a neural network, how much each clue counts is set by its ____."
    type: text
    answers: ["weight", "weights", "its weight", "parameter", "parameters"]
    explanation: "Its weight. Training nudges every weight a tiny bit after each example."
---

## What you learned

- A neuron adds up clues, each times its weight, and checks the total against a line. A neural network joins lots of them in layers, and training sets the weights.
- GPUs do thousands of small sums at once. That's why AI runs on them, and why it takes so much money and electricity.
- Most LLMs are transformers. Attention lets each token look back at the others, but only inside the context window.

## What you built

{lessonsDone} of {lessonsTotal} lessons done.

Widgets you used: be a neuron (3.1) · chefs or line cooks (3.2) · which bat? (3.3).

## What's next

Try this away from the screen: next time a game or an app feels slow, ask yourself whether the job splits into lots of small pieces, or has to go one step at a time.
