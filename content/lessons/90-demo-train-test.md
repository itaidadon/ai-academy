---
# DEMO for QA: tests the Train & Test widget. Hidden from the home page (draft: true).
title: "Demo: Train & Test widget"
minutes: 7
order: 90
draft: true
summary: "Test page for the Train & Test widget (lessons 2, 3 and 5)."

# Lesson 2 hook: fruit. The green apple fools it until you press "Fix it".
trainTest:
  - prompt: "Label each fruit card, then press Train. The model will guess 4 new cards."
    labels:
      apple: "Apple"
      banana: "Banana"
      orange: "Orange"
    clues:
      colour:
        label: "Colour"
        values: [red, orange, yellow, green]   # an ordered scale: green sits next to yellow
      shape: "Shape"
    train:
      - { name: "Red apple", emoji: "🍎", clues: { colour: red, shape: round }, answer: apple }
      - { name: "Shiny apple", emoji: "🍎", size: big, clues: { colour: red, shape: round }, answer: apple }
      - { name: "Small apple", emoji: "🍎", size: small, clues: { colour: red, shape: round }, answer: apple }
      - { name: "Apple on a plate", emoji: "🍎", scene: indoor, clues: { colour: red, shape: round }, answer: apple }
      - { name: "Banana", emoji: "🍌", clues: { colour: yellow, shape: long }, answer: banana }
      - { name: "Big banana", emoji: "🍌", size: big, clues: { colour: yellow, shape: long }, answer: banana }
      - { name: "Banana in a bowl", emoji: "🍌", scene: indoor, clues: { colour: yellow, shape: long }, answer: banana }
      - { name: "Orange", emoji: "🍊", clues: { colour: orange, shape: round }, answer: orange }
      - { name: "Big orange", emoji: "🍊", size: big, clues: { colour: orange, shape: round }, answer: orange }
      - { name: "Orange on a table", emoji: "🍊", scene: indoor, clues: { colour: orange, shape: round }, answer: orange }
    test:
      - { name: "New red apple", emoji: "🍎", clues: { colour: red, shape: round }, answer: apple }
      - { name: "New banana", emoji: "🍌", clues: { colour: yellow, shape: long }, answer: banana }
      - { name: "New orange", emoji: "🍊", clues: { colour: orange, shape: round }, answer: orange }
      - { name: "Green apple", emoji: "🍏", clues: { colour: green, shape: round }, answer: apple }
    afterTest: "{correct} of {total} right. It never saw a green apple, so it guessed the closest thing it knew."
    fix:
      button: "Fix it: add 2 green apples"
      note: "Give the model the examples it was missing."
      cards:
        - { name: "Green apple", emoji: "🍏", clues: { colour: green, shape: round }, answer: apple }
        - { name: "Big green apple", emoji: "🍏", size: big, clues: { colour: green, shape: round }, answer: apple }
    afterFix: "With green apples in its training cards, it gets the green apple right."

  # Lesson 3: shortcut learning. Background is a "loud" clue (weight 4).
  - place: breaks
    title: "Wolf or dog?"
    prompt: "Every wolf card is in snow. Every dog card is on grass. Train it and see what it really learned."
    labels: { wolf: "Wolf", dog: "Dog" }
    clues:
      animal: "Animal"
      background: { label: "Background", weight: 4 }
    train:
      - { name: "Wolf 1", emoji: "🐺", scene: snow, clues: { animal: wolf, background: snow }, answer: wolf }
      - { name: "Wolf 2", emoji: "🐺", scene: snow, size: big, clues: { animal: wolf, background: snow }, answer: wolf }
      - { name: "Wolf 3", emoji: "🐺", scene: snow, size: small, clues: { animal: wolf, background: snow }, answer: wolf }
      - { name: "Wolf 4", emoji: "🐺", scene: snow, clues: { animal: wolf, background: snow }, answer: wolf }
      - { name: "Dog 1", emoji: "🐕", scene: grass, clues: { animal: dog, background: grass }, answer: dog }
      - { name: "Dog 2", emoji: "🐕", scene: grass, size: big, clues: { animal: dog, background: grass }, answer: dog }
      - { name: "Dog 3", emoji: "🐕", scene: grass, size: small, clues: { animal: dog, background: grass }, answer: dog }
      - { name: "Dog 4", emoji: "🐕", scene: grass, clues: { animal: dog, background: grass }, answer: dog }
    test:
      - { name: "Wolf in snow", emoji: "🐺", scene: snow, clues: { animal: wolf, background: snow }, answer: wolf }
      - { name: "Dog on grass", emoji: "🐕", scene: grass, clues: { animal: dog, background: grass }, answer: dog }
      - { name: "Fluffy dog in snow", emoji: "🐕", scene: snow, clues: { animal: dog, background: snow }, answer: dog }
      - { name: "Wolf on grass", emoji: "🐺", scene: grass, clues: { animal: wolf, background: grass }, answer: wolf }
    afterTest: "Look at the bar below: it mostly used the background, not the animal."
    fix:
      button: "Fix it: add mixed cards"
      cards:
        - { name: "Dog in snow", emoji: "🐕", scene: snow, clues: { animal: dog, background: snow }, answer: dog }
        - { name: "Dog in snow 2", emoji: "🐕", scene: snow, size: big, clues: { animal: dog, background: snow }, answer: dog }
        - { name: "Wolf on grass", emoji: "🐺", scene: grass, clues: { animal: wolf, background: grass }, answer: wolf }
        - { name: "Wolf on grass 2", emoji: "🐺", scene: grass, size: big, clues: { animal: wolf, background: grass }, answer: wolf }

  # Lesson 5: groups. Shows "Right for big dogs / small pets".
  - place: breaks
    title: "The pet door"
    prompt: "Train a pet door. Most of its training cards are big dogs."
    labels: { in: "Let in", out: "Keep out" }
    clues:
      size: { label: "Size", values: [small, medium, big] }
      ears: { label: "Ears", weight: 2 }
      tail: { label: "Tail", weight: 2 }
    train:
      - { name: "Big dog", emoji: "🐕", size: big, clues: { size: big, ears: floppy, tail: long }, answer: in }
      - { name: "Big dog", emoji: "🐕", size: big, clues: { size: big, ears: floppy, tail: long }, answer: in }
      - { name: "Big dog", emoji: "🐕", size: big, clues: { size: big, ears: floppy, tail: long }, answer: in }
      - { name: "Big dog", emoji: "🐕", size: big, clues: { size: big, ears: floppy, tail: long }, answer: in }
      - { name: "Big dog", emoji: "🐕", size: big, clues: { size: big, ears: floppy, tail: long }, answer: in }
      - { name: "Guard dog", emoji: "🐕‍🦺", size: big, clues: { size: big, ears: pointy, tail: long }, answer: in }
      - { name: "Guard dog", emoji: "🐕‍🦺", size: big, clues: { size: big, ears: pointy, tail: long }, answer: in }
      - { name: "Guard dog", emoji: "🐕‍🦺", size: big, clues: { size: big, ears: pointy, tail: long }, answer: in }
      - { name: "Small floppy dog", emoji: "🐩", size: small, clues: { size: small, ears: floppy, tail: long }, answer: in }
      - { name: "Cat", emoji: "🐈", size: small, clues: { size: small, ears: pointy, tail: long }, answer: in }
      - { name: "Raccoon", emoji: "🦝", size: small, clues: { size: small, ears: pointy, tail: ringed }, answer: out }
      - { name: "Raccoon", emoji: "🦝", size: small, clues: { size: small, ears: pointy, tail: ringed }, answer: out }
    test:
      - { name: "Big dog", emoji: "🐕", size: big, group: "big dogs", clues: { size: big, ears: floppy, tail: long }, answer: in }
      - { name: "Raccoon", emoji: "🦝", size: small, group: "raccoons", clues: { size: small, ears: pointy, tail: ringed }, answer: out }
      - { name: "Tiny pointy-eared dog", emoji: "🐕", size: small, group: "small pets", clues: { size: small, ears: pointy, tail: short }, answer: in }
      - { name: "Small terrier", emoji: "🐕", size: small, group: "small pets", clues: { size: small, ears: pointy, tail: short }, answer: in }
      - { name: "Short-tailed cat", emoji: "🐈", size: small, group: "small pets", clues: { size: small, ears: pointy, tail: short }, answer: in }
    fix:
      button: "Fix it: add 4 small dogs and 3 cats"
      cards:
        - { name: "Small dog", emoji: "🐕", size: small, clues: { size: small, ears: pointy, tail: short }, answer: in }
        - { name: "Small dog", emoji: "🐕", size: small, clues: { size: small, ears: pointy, tail: short }, answer: in }
        - { name: "Small dog", emoji: "🐕", size: small, clues: { size: small, ears: pointy, tail: short }, answer: in }
        - { name: "Small dog", emoji: "🐕", size: small, clues: { size: small, ears: pointy, tail: short }, answer: in }
        - { name: "Cat", emoji: "🐈", size: small, clues: { size: small, ears: pointy, tail: long }, answer: in }
        - { name: "Cat", emoji: "🐈", size: small, clues: { size: small, ears: pointy, tail: long }, answer: in }
        - { name: "Short-tailed cat", emoji: "🐈", size: small, clues: { size: small, ears: pointy, tail: short }, answer: in }
---

## Core idea

This is a test page for QA. It shows the Train & Test widget three ways: fruit (lesson 2), wolf or dog (lesson 3) and the pet door (lesson 5).

## How it breaks

The two widgets below are placed with `place: breaks`, so they appear here.
