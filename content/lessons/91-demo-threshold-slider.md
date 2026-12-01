---
# DEMO for QA: tests the Threshold Slider widget. Hidden from the home page (draft: true).
title: "Demo: Threshold Slider widget"
minutes: 7
order: 91
draft: true
summary: "Test page for the Threshold Slider widget (lessons 4 and 8)."

thresholdSlider:
  # Lesson 4 hook: the inbox.
  - prompt: "Drag the line. Messages that score at or above it get blocked."
    start: 50
    items:
      - { text: "You WON a free phone! Click now", score: 95, positive: true, emoji: "📱" }
      - { text: "Your account is locked. Send your password to unlock it.", score: 88, positive: true }
      - { text: "Pay a small fee to get your parcel: [link]", score: 62, positive: true }
      - { text: "Hi it's me, new number. Can you send me a gift card?", score: 41, positive: true }
      - { text: "Practice moved to 5pm", score: 8, positive: false }
      - { text: "Can you bring snacks Saturday?", score: 12, positive: false }
      - { text: "FREE pizza after the game tonight!", score: 71, positive: false }
      - { text: "We won the match! Prize giving at 6", score: 55, positive: false }
      - { text: "Your library book is due Friday", score: 22, positive: false }
      - { text: "Mum says dinner at 7", score: 5, positive: false }
      - { text: "Click the link for the class photos: [link]", score: 47, positive: false }
      - { text: "Game night at mine?", score: 10, positive: false }
      - { text: "Don't forget your PE kit", score: 6, positive: false }
      - { text: "Shop order shipped, arriving Tuesday", score: 33, positive: false }
      - { text: "Happy birthday!!", score: 14, positive: false }
      - { text: "Homework is page 42", score: 4, positive: false }
      - { text: "Bus is late, see you at 9", score: 9, positive: false }
      - { text: "Your code for sign-in is 4821", score: 38, positive: false }
      - { text: "Can I borrow your charger?", score: 7, positive: false }
      - { text: "Movie starts at 8, don't be late", score: 11, positive: false }

  # Lesson 4 how it breaks: the lazy filter.
  - place: breaks
    title: "The lazy filter"
    prompt: "This filter never blocks anything. Check its score, then check what it missed."
    banner: "{accuracy} accurate!"
    locked: true
    start: 101          # above every score, so it never blocks anything
    lockedNote: "This filter's line is stuck above 100, so it never blocks anything."
    items:
      - { text: "Normal message", score: 5, positive: false, count: 99 }
      - { text: "Send your bank password now", score: 60, positive: true }

  # Lesson 8 how it breaks: the night-light.
  - place: breaks
    view: timeline
    title: "The night-light"
    prompt: "The light turns on when the reading drops below your line. Find a line that gets every hour right."
    start: 30
    items:
      - { time: "12am", score: 5, positive: true }
      - { time: "2am", score: 6, positive: true }
      - { time: "3am", score: 72, positive: true, note: "Someone shines a flashlight at the sensor" }
      - { time: "4am", score: 6, positive: true }
      - { time: "6am", score: 22, positive: true }
      - { time: "8am", score: 55, positive: false }
      - { time: "10am", score: 75, positive: false }
      - { time: "12pm", score: 88, positive: false }
      - { time: "1pm", score: 18, positive: false, note: "A hand's shadow covers the sensor" }
      - { time: "2pm", score: 35, positive: false, note: "A big cloud passes" }
      - { time: "4pm", score: 70, positive: false }
      - { time: "6pm", score: 45, positive: false }
      - { time: "8pm", score: 20, positive: true }
      - { time: "10pm", score: 8, positive: true }
---

## Core idea

This is a test page for QA. It shows the Threshold Slider three ways: the inbox (lesson 4), the lazy filter (lesson 4) and the night-light timeline (lesson 8).

## How it breaks

The two widgets below are placed with `place: breaks`.
