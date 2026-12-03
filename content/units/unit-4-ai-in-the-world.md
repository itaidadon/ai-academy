---
# Source: curriculum/new-free-lessons-proposal.md §3; Itai's decision Dec 2, 1:27pm.
# Free unit. Lessons 30-32 (4.1-4.3). Ships in the Dec 9 beta, so no releaseOn.
# Builder's schema (Dec 2): "unit" is the fixed internal key; "position" is the number learners see.
unit: 6
position: 4
slug: ai-in-the-world
badge: "Big picture"   # confirmed by Itai, Dec 2 1:39pm
title: "AI in the world"
lessons: [30, 32]
blurb: "AI that makes things, AI that takes actions, and the big question of AGI. Learn to ask: what do they mean, and what's the evidence?"
words:
  - term: "Generative AI"
    meaning: "AI that makes new text, pictures, sound, video or code."
  - term: "Deepfake"
    meaning: "A fake image, voice or video of a real person, made with AI."
  - term: "AI agent"
    meaning: "An AI that works toward a goal in steps, using tools."
  - term: "Human in the loop"
    meaning: "A person who approves an AI's big actions before they happen."
  - term: "AGI"
    meaning: "An AI that could do most thinking tasks people can do. Experts disagree on what exactly it means, and on whether and when."
recap:
  - question: "Your agent wants to send an email to your whole class. What should happen?"
    type: choice
    options:
      - { text: "It stops and asks you first.", correct: true, why: "Sending can't be undone. Keep a human in the loop for anything that spends, sends or deletes." }
      - { text: "It sends it, since you set the goal.", correct: false, why: "A goal isn't a yes to every step. Big actions need your OK." }
  - question: "A headline says \"AGI is here!\" What's the best first question?"
    type: choice
    options:
      - { text: "What do they mean by AGI, and what's the evidence?", correct: true, why: "People use the word in different ways. Find out which, then check the evidence and who's saying it." }
      - { text: "Which app is it?", correct: false, why: "Fine for later. First, find out what they mean." }
  - question: "Hidden instructions in a web page that try to make an agent do something you didn't ask are called prompt ____."
    type: text
    answers: ["injection", "injections", "prompt injection", "prompt injections", "injection attack"]
    explanation: "Prompt injection. A good agent treats what it reads as information, not orders."
---

## What you learned

- Generative AI makes new things. It has the same weak spots as other AI, and it can be used to fool people. Check before you believe or share.
- An agent plans, uses tools, checks and repeats. Give it the smallest access, keep secrets out of chats, and keep a human in the loop.
- There's no single definition of AGI, and experts disagree on whether and when. Ask what they mean, what the evidence is, and who's saying it.

## What you built

{lessonsDone} of {lessonsTotal} lessons done.

Widgets you used: sort or make? (4.1) · plan, tool, check or ask? (4.2) · fact, prediction or opinion? (4.3).

## What's next

Try this away from the screen: next time you see a big claim about AI, sort it. Is it a fact you can check, a prediction, or an opinion?
