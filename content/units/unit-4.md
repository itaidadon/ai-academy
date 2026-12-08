---
# Source: curriculum/chatgpt-track-outline.md §11. Lessons 21-26 (6.1-6.6).
unit: 4
position: 6
slug: build-with-chatgpt
title: "Build with ChatGPT"
lessons: [21, 26]
premium: true
suggestedFirst: [3]
blurb: "Build, test and publish one small \"Would you rather\" poll by prompting ChatGPT. No code."
words:
  - term: "Prompt"
    meaning: "What you give the AI. Small, clear prompts work best: one change at a time."
  - term: "Database"
    meaning: "Remembers things after you close the page, like votes."
  - term: "Public key"
    meaning: "A key that's fine to put in a web page."
  - term: "Secret key"
    meaning: "A key that never goes in your code or in a chat."
  - term: "Repository"
    meaning: "Holds your code and every past version of it, like save points in a game."
recap:
  - question: "Why is one big change prompt risky?"
    type: choice
    options:
      - { text: "It can break what already worked, and it's hard to tell which change did it.", correct: true, why: "One small change at a time, with a working copy saved, lets you go back." }
      - { text: "ChatGPT can't read long prompts.", correct: false, why: "The problem isn't length. It's changing many things at once." }
  - question: "Your votes are saved in this browser. You open the poll on another device. What happens?"
    type: choice
    options:
      - { text: "The votes are gone.", correct: true, why: "They live in the first browser only. Know where your data lives." }
      - { text: "The votes follow you.", correct: false, why: "Only a shared database keeps totals across devices. The optional Supabase stretch shows one." }
  - question: "Who can open a public link to your poll? Anyone with the ____."
    type: text
    answers: ["link", "the link", "url", "address", "web address"]
    explanation: "Anyone with the link. Share it only with people you trust."
---

## What you learned

- Small, clear prompts, one change at a time, with a working copy saved.
- Test like a stranger: "Fixed!" isn't proof.
- Know where data lives and who can see it. A public key is fine in a page. A secret key never is.

## What you built

{lessonsDone} of {lessonsTotal} lessons done. A "Would you rather" poll with your own questions, saved in this browser (or in Supabase, if you did the stretch), and published if you did lesson 6.6. (The app stores no poll or link. Only your lesson progress comes from this device.)

## What's next

Try this away from the screen: show your poll to one trusted person and ask them to break it.
