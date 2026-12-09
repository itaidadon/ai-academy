---
# DEMO for QA: sorts with 3 and 4 groups, and a breaksSort. Hidden from the home page (draft: true).
title: "Demo: sorts with 3 or 4 groups"
minutes: 5
order: 93
draft: true
summary: "Test page for tryIt and breaksSort with more than 2 groups."

tryIt:
  title: "Sense, decide or act?"
  prompt: "Sort each robot vacuum part. <!-- audience: teen -->(Teen sample: think of the one in your kitchen.)<!-- /audience --><!-- audience: adult -->(Adult sample: think of the one in your office.)<!-- /audience -->"
  bins:
    sense: "Sense"
    decide: "Decide"
    act: "Act"
  items:
    - { text: "Bump sensor", answer: sense, why: "It feels when the vacuum hits something." }
    - { text: "Map of the room", answer: decide, why: "It uses the map to plan where to go." }
    - { text: "Wheels", answer: act, why: "Wheels move the vacuum." }
    - { text: "Beep when stuck", answer: act, why: "Beeping is something it does." }

breaksSort:
  place: breaks
  title: "Four groups"
  prompt: "A sort with 4 groups, to check the layout."
  bins:
    fine: "Probably fine"
    check: "Check first"
    trick: "Trick question"
    other: "Something else"
  items:
    - { text: "Water boils at 100 °C at sea level.", answer: fine, why: "A well-known fact." }
    - { text: "The bus leaves at 6:12 tonight.", answer: check, why: "It can't know live times." }
    - { text: "Einstein won the 1950 World Cup.", answer: trick, why: "The question has a false idea built in." }
---

## Core idea

Test page for sorts with more than two groups.

<!-- audience: teen -->
Teen sample block (Brief #34): shown to 13 to 17 and to anyone with no age set.
<!-- /audience -->

<!-- audience: adult -->
Adult sample block (Brief #34): shown to 18 to 24, 25 or older, and the old "18+".
<!-- /audience -->

## How it breaks

The four-group sort below is a `breaksSort`.

- Everyone sees this item.
- <!-- audience: teen -->Teen sample list item.<!-- /audience -->
- <!-- audience: adult -->Adult sample list item.<!-- /audience -->

## After the quiz

Try this next: open a public repository and look at its commit history.
