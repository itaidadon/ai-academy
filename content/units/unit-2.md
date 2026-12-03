---
unit: 2
position: 2
slug: using-ai-tools
title: "Using AI tools"
lessons: [9, 12]
blurb: "Write clear prompts, see what's inside an AI assistant, read its scores, and learn the tools for building."
words:
  - term: "Prompt"
    meaning: "What you give the AI. Your prompt is all the AI gets."
  - term: "Token"
    meaning: "A small chunk of text. An AI reads text in tokens."
  - term: "Benchmark"
    meaning: "A fixed set of tasks with known answers, used to compare AI models."
  - term: "Leaderboard"
    meaning: "A ranked list of models by score."
  - term: "Repository"
    meaning: "Holds your code and every past version of it, like save points in a game."
recap:
  - question: "A model scores 100% on a test it saw during training. What does that tell you?"
    type: choice
    options:
      - { text: "Not much. It may have seen the answers.", correct: true, why: "If a model saw the test questions during training, its score means less." }
      - { text: "It's the best model for every job.", correct: false, why: "A benchmark only measures what's in it." }
  - question: "Where should an API key go?"
    type: choice
    options:
      - { text: "In the hosting service's secret settings.", correct: true, why: "Secrets never go in your code, in a repository or in a chat." }
      - { text: "In your code, so the app can find it.", correct: false, why: "Programs search public repositories for keys. A leaked key lets strangers use the service and can run up a bill." }
  - question: "An AI reads text in small chunks called ____."
    type: text
    answers: ["tokens", "token", "a token"]
    explanation: "Tokens are small chunks of text, often a word or part of a word."
---

## What you learned

- Your prompt is all the AI gets. A clear prompt has four parts: task, context, format, example.
- Benchmarks and leaderboards help, but ask: which test, who ran it, and does it match what I need?
- An online app needs a repository, hosting and a database. Secrets never go in your code or in a chat.

## What you built

{lessonsDone} of {lessonsTotal} lessons done.

Widgets you used: prompt face-off (2.1) · model sort (2.2) · you're the judge (2.3) · app-parts sort (2.4).

## What's next

Try this away from the screen: next time you see an ad that says "#1 on [some test]", ask three questions. Which test? Who ran it? Does it match what I need?
