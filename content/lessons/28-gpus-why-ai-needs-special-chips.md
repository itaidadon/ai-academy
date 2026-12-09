---
title: "GPUs: why AI needs special chips"
minutes: 7
order: 28
requires: [10]
summary: "A neural network is billions of tiny sums. A GPU does thousands of them at the same time. That's why AI runs on chips first made for video games."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "What does the \"T\" in ChatGPT stand for?"

# Unit 3 "Inside modern AI" (free). Label 3.2. Lesson 3.1 comes first in the unit, but
# "requires" lists only units 1-2 (brief). Icons: only shopping-bill exists; the rest
# are for the Designer's next batch (cards work without icons).
tryIt:
  prompt: "Which kind of kitchen is best for each job: a few expert chefs (a CPU), or thousands of line cooks (a GPU)?"
  bins:
    cpu: "A few expert chefs (CPU)"
    gpu: "Thousands of line cooks (GPU)"
  items:
    - text: "Color all 8 million pixels of a game frame"
      icon: game-frame-pixels
      answer: gpu
      why: "Every pixel needs the same kind of small sum, and none waits for another. Perfect for thousands of line cooks."
    - text: "Train a neural network"
      icon: train-network
      answer: gpu
      why: "Training is billions of multiply-and-adds. Lots of them can run at the same time."
    - text: "Brighten every pixel in a photo"
      icon: brighten-photo
      answer: gpu
      why: "The same small change, millions of times. Each pixel can be done at once."
    - text: "Run one neuron's sum for 10,000 messages"
      icon: neuron-many-messages
      answer: gpu
      why: "Same sum, different messages. They don't depend on each other, so they can all run together."
    - text: "Decide which app opens a file you double-clicked"
      icon: open-file-app
      answer: cpu
      why: "One small job with choices to make. A capable chef does this fast. Thousands of cooks wouldn't help."
    - text: "Add up one shopping bill"
      icon: shopping-bill
      answer: cpu
      why: "A short list of sums, one after another. A single chef finishes before the line cooks get organized."
    - text: "Follow a recipe where each step needs the last one"
      icon: recipe-steps
      answer: cpu
      why: "Each step waits for the one before. Only one cook can work at a time, so you want a fast, capable one."

breaksSort:
  place: breaks
  title: "When more cooks don't help"
  prompt: "Does adding more cooks make each job faster?"
  bins:
    faster: "More cooks make it faster"
    nohelp: "More cooks don't help"
  items:
    - text: "Make 1,000 burgers"
      icon: burgers-batch
      answer: faster
      why: "Each burger is its own job. 1,000 cooks can make them all at once."
    - text: "Brighten 1,000 photos"
      icon: brighten-many-photos
      answer: faster
      why: "Each photo is separate, so they can all be done at the same time."
    - text: "Bake one cake: mix, then bake, then ice"
      icon: bake-one-cake
      answer: nohelp
      why: "You can't ice a cake before it's baked. Each step waits for the last one."
    - text: "Write a chatbot's answer"
      icon: chatbot-answer
      answer: nohelp
      why: "Each token needs the tokens before it. The sums inside each step run in parallel, but the tokens still come one at a time."

quiz:
  - question: "Why are GPUs good for neural networks?"
    type: choice
    options:
      - text: "They do thousands of small sums at the same time"
        correct: true
        why: "A neural network's math is lots of multiply-and-adds that don't wait for each other. That's exactly what a GPU's many cores are built for."
      - text: "They're smarter than CPUs"
        why: "A GPU's cores are simpler than a CPU's. They win by working together, not by being clever."
      - text: "They store more facts"
        why: "A GPU is for doing sums fast, not for storing facts. And an AI model isn't a list of facts anyway."
  - question: "Even on GPUs, a chatbot shows its answer one token at a time. Why?"
    type: choice
    options:
      - text: "Each token depends on the ones before it"
        correct: true
        why: "Like baking a cake, each step waits for the last. More chips speed up the sums inside each step, not the order."
      - text: "GPUs are slow at text"
        why: "GPUs don't care whether the numbers stand for text or pixels. It's the one-after-another order that sets the pace."
      - text: "The app adds a delay to look human"
        why: "The answer really is being written token by token. Each one needs the ones before it."
  - question: "A chip with thousands of small cores, first made for game graphics, is a ____."
    type: text
    answers: ["GPU", "GPUs", "graphics processing unit", "graphics processing units", "graphics card", "graphics cards", "graphics chip", "graphics chips", "graphics processor", "video card"]
    explanation: "A GPU, or graphics processing unit. First made for games, now used to train and run AI."
---

## Core idea

Last lesson ended with a problem. A big model does billions of multiply-and-adds for every answer. What kind of computer can keep up? The answer might be inside your games console.

A computer's main chip is the **CPU** (central processing unit). It has a small number of very capable cores, usually from a few to a few dozen. Cores are the parts that do the work. Think of a few expert chefs. Each can cook anything, one step after another.

A **GPU** (graphics processing unit) has thousands of simpler cores. Think of thousands of line cooks, each flipping one burger, all at the same time.

GPUs were made for game graphics. A game frame has millions of pixels, and each one needs the same kind of small sum, fast. A neural network's math has the same shape: lots of sums that don't wait for each other. So the line cooks win.

**Quick sum.** You need 1,000 burgers. 4 expert chefs take 1 minute per burger. 1,000 line cooks take 3 minutes per burger. Who finishes first? The chefs need 250 minutes. The line cooks need 3.

Training a big model uses thousands of GPUs, sometimes far more, in **data centers** (buildings full of computers), often for weeks or months. Using a model runs on chips like these too, for every answer. That's where the cost and energy in lesson 2.2 come from: chips, buildings, electricity and cooling.

Why are chip makers in the news? Demand for AI chips is huge, only a few companies make the most advanced ones, and governments set rules about who can buy them.

## How it breaks

GPUs only help when a job splits into lots of pieces that don't wait for each other. A cake can't be iced before it's baked. And a chatbot can't write its next token before the last one is done. That's why, even on the fastest chips, answers appear one token at a time.

Speed isn't free, either. More chips cost more money and use more electricity.

## Go deeper

- **The gaming chips that started a boom.** In 2012, a neural network called AlexNet, trained on two gaming GPUs, won a big image-recognition contest by a wide margin. That helped start the deep-learning boom. ([paper](https://papers.nips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf))
- **Energy.** The International Energy Agency estimates that data centers used about 1.5% of the world's electricity in 2024. Their use grew about 17% in 2025, and the IEA expects it to roughly double by 2030, partly because of AI ([IEA](https://www.iea.org/reports/energy-and-ai/energy-demand-from-ai); [IEA](https://www.iea.org/news/data-centre-electricity-use-surged-in-2025-even-with-tightening-bottlenecks-driving-a-scramble-for-solutions)).
- **Not only GPUs.** Google designs its own AI chips, called TPUs. Many phones have a small AI chip, often called an NPU, for edge AI (lesson 1.8). ([Google Cloud](https://docs.cloud.google.com/tpu/docs/intro-to-tpu); [IBM](https://www.ibm.com/topics/neural-processing-unit))
- **Chip rules.** Since 2022, the US has limited sales of its most advanced AI chips to some countries. ([US Commerce Department](https://www.bis.gov/press-release/commerce-implements-new-export-controls-advanced-computing-semiconductor-manufacturing-items-peoples))
