---
# DEMO for QA: tests the Next-Word Picker widget. Hidden from the home page (draft: true).
title: "Demo: Next-Word Picker widget"
minutes: 6
order: 92
draft: true
summary: "Test page for the Next-Word Picker widget (lessons 6, 7 and 9)."

nextWord:
  # Lesson 6 hook.
  - prompt: "Guess the next word. Then see what the model thought. (These numbers are stored in the lesson, not from a live AI.)"
    creativity: true
    rounds:
      - start: "Peanut butter and"
        options: { jelly: 70, jam: 20, bread: 5, honey: 5 }
      - start: "Once upon a"
        options: { time: 95, hill: 2, day: 2, dream: 1 }
      - start: "My favourite season is"
        options: { summer: 40, "autumn/fall": 30, winter: 15, spring: 15 }
        note: "Lots of answers are fine here. The model just picks one."
      - start: "Please pass the"
        options: { salt: 50, ball: 20, remote: 20, test: 10 }
    chain:
      start: "The cat sat on the"
      steps:
        - { mat: 60, floor: 25, sofa: 15 }
        - { ".": 70, and: 20, while: 10 }
        - { The: 50, It: 35, Then: 15 }
        - { cat: 75, dog: 15, mat: 10 }
        - { was: 55, felt: 30, looked: 15 }
        - { very: 45, so: 35, quite: 20 }
      note: "The stored guesses don't change if you pick a different word: this is a demo, not a live model."

  # Lesson 6 how it breaks + lesson 7 chat + lesson 9 tokens.
  - place: breaks
    title: "Likely is not the same as true"
    creativity: true
    rounds:
      - start: "The capital of Australia is"
        options: { Sydney: 55, Canberra: 40, Melbourne: 5 }
        truth: "Canberra"
    chat:
      questions:
        - ask: "When did Einstein win the World Cup?"
          answer: "Einstein won the World Cup in 1950, scoring the winning header in the final minutes."
          steps:
            - { said: "When did Einstein win the World Cup?", options: { Einstein: 60, He: 30, Sorry: 10 } }
            - { said: "Einstein won the World Cup in", options: { "1950": 45, "1954": 30, "1930": 25 } }
          better: "Einstein never played in a World Cup. He was a physicist. The question has a false idea built in."
        - ask: "What is 7 × 8?"
          answer: "7 × 8 = 56."
        - ask: "What time does the bus leave tonight?"
          answer: "The bus to the stadium leaves at 6:12 tonight."
          better: "I can't know live bus times. Check the bus company's app or timetable."
    tokens:
      - text: "Once upon a time"
        pieces: ["Once", " upon", " a", " time"]
      - text: "Unbelievable!"
        pieces: ["Un", "believ", "able", "!"]
      - text: "Chatbots predict tokens"
---

## Core idea

This is a test page for QA. It shows the Next-Word Picker: guessing rounds, build-a-sentence, the creativity toggle, chat mode and token view.

## How it breaks

The widget below is placed with `place: breaks`.
