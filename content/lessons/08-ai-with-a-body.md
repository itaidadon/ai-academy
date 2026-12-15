---
title: "AI with a body: sense, decide, act"
minutes: 8
order: 8
requires: []
summary: "Physical AI senses the world, decides, then acts. Take apart a robot vacuum, then try to stop a night-light from being fooled."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Ask an AI about Mercury. Planet or metal? Your prompt decides."
# Heading for the "How it breaks" box, used instead of "How it breaks" (spoiler fix, Dec 14). Neutral icon and box.
breaksHeading: "Set the night-light"

# Sort that opens the lesson: 3 bins, as in the spec.
tryIt:
  prompt: "Every robot does three jobs: it senses the world, decides what to do, and acts. Here are parts of a robot vacuum. Which job does each one do: sense, decide or act?"
  bins:
    sense: "Sense"
    decide: "Decide"
    act: "Act"
  items:
    - text: "Bump sensor in the front edge"
      icon: bump-sensor
      answer: sense
      why: "It feels when the vacuum hits a wall or a chair leg."
    - text: "Cliff sensor underneath"
      icon: cliff-sensor
      answer: sense
      why: "It checks whether the floor suddenly drops away, like at the top of the stairs."
    - text: "Dirt sensor"
      icon: dirt-sensor
      answer: sense
      why: "It notices when a lot of dirt is being picked up in one spot."
    - text: "A map of the room it builds up"
      icon: room-map
      answer: decide
      why: "The map is how it keeps track of where it's been and where to go. It's made from what the sensors told it."
    - text: "Choosing the next spot to clean"
      icon: next-spot
      answer: decide
      why: "This is the thinking step: using the readings and the map to pick what to do."
    - text: "Wheels"
      icon: wheels
      answer: act
      why: "The wheels move the vacuum where the decide step told it to go."
    - text: "Spinning brushes"
      icon: spinning-brushes
      answer: act
      why: "The brushes do the actual cleaning."
    - text: "A beep when it gets stuck"
      icon: stuck-beep
      answer: act
      why: "Beeping is something it does, to tell you it needs help."

# Threshold Slider, timeline view (Builder's schema). The light turns on when
# the reading is BELOW the line. positive: true = it really is dark (light should be on).
# Designed so no single line gets every hour right: the 1pm shadow (12) is darker
# than real dusk at 8pm (18), and the 2am flashlight (70) is brighter than morning (50).
# The 2pm dog (22) is another wrong "dark": the room is bright, the sensor is blocked.
thresholdSlider:
  place: breaks
  view: timeline
  scene: room
  title: "The night-light"
  prompt: "This night-light has a light sensor. It turns on when the reading drops below your line. Drag the line. Can you find one that gets every hour right?"
  start: 50
  items:
    - { time: "12am", score: 4, positive: true }
    - { time: "2am", score: 70, positive: true, note: "Someone points a phone flashlight at the sensor" }
    - { time: "4am", score: 5, positive: true }
    - { time: "6am", score: 15, positive: true }
    - { time: "8am", score: 50, positive: false }
    - { time: "10am", score: 78, positive: false }
    - { time: "12pm", score: 90, positive: false }
    - { time: "1pm", score: 12, positive: false, note: "Someone leans over the sensor and their shadow covers it" }
    - { time: "2pm", score: 22, positive: false, note: "The dog naps right in front of the sensor" }
    - { time: "4pm", score: 70, positive: false }
    - { time: "6pm", score: 40, positive: false }
    - { time: "8pm", score: 18, positive: true }
    - { time: "10pm", score: 8, positive: true }

quiz:
  - question: "A robot vacuum rolls straight off the top step of the stairs. Which part most likely failed?"
    type: choice
    options:
      - text: "The cliff sensor (a sense part)"
        correct: true
        why: "The cliff sensor's job is to notice the floor dropping away. If it misread the edge, for example because it was covered in dust, the vacuum never knew there was a drop."
      - text: "The wheels (an act part)"
        why: "The wheels did what they were told: keep going. The problem started earlier, when nothing warned the vacuum about the edge."
      - text: "The beep (an act part)"
        why: "The beep only tells you it's stuck. It has nothing to do with spotting stairs."
  - question: "The night-light flicks on in the daytime whenever someone walks past and blocks the sensor. What's the best fix?"
    type: choice
    options:
      - text: "Only switch on after several dark readings in a row"
        correct: true
        why: "Someone walking past blocks the sensor for a moment. Real night lasts for hours. Waiting for a few readings in a row ignores quick blips."
      - text: "Use a brighter bulb"
        why: "The bulb is the act part. The mistake happens in the sense and decide steps, so a brighter bulb would just flicker more brightly."
      - text: "Move the line down to 0"
        why: "A reading can't go below 0, so with the line at 0 the light would never turn on, even at midnight. That swaps one mistake for a worse one."
  - question: "Physical AI follows three steps: sense, decide, ____."
    type: text
    answers: ["act", "action", "actions", "acts", "acting", "move", "do", "do something", "take action", "taking action", "react", "respond"]
    explanation: "Sense, decide, act. It reads the world with sensors, decides what's going on, then does something: moves, beeps or lights up."
---

## Core idea

Most AI you've met so far lives on a screen. **Physical AI** lives inside a machine that's out in the real world. A robot vacuum, a self-driving car, a smart night-light.

Every one of them runs the same loop, over and over:

1. **Sense.** Read the world with sensors: light, touch, distance, a camera.
2. **Decide.** Work out what's going on and what to do.
3. **Act.** Do something: move, beep, light up.

Take the robot vacuum. Its bump sensor feels a chair leg (sense). It picks a new direction (decide). Its wheels turn (act). Then it senses again.

Gamers know this loop too. A motion-sensing game controller senses how you tilt it. The game decides what that means. Your character moves.

<!-- audience: adult -->
At work: a warehouse robot that slows down or stops when its sensor detects a person in its path runs the same loop.
<!-- /audience -->


Here's the weak spot. The decide step only knows what the sensors tell it. And **real sensors are messy.** A speck of dust, a shadow or a flash of light can give a wrong reading. A good decision made from a bad reading is still a bad decision.

## How it breaks

Time to test the night-light.

The chart shows one day and night. The solid line is the room's light level, as measured by the night-light's light sensor: low means dark, high means bright. The dashed line is your setting. When the reading drops below it, the light turns on. The strip under the chart shows what the light did, and wrong hours are outlined in red.

<!-- widget: thresholdSlider -->

If you tried every line, you saw that none gets every hour right.

- Set the line high enough to catch the real dusk at 8pm, and the 1pm shadow turns the light on in the middle of the day.
- Set it low enough to ignore the shadow, and the light stays off at 6am and 8pm when it's dark.
- Then there's 2am. The flashlight makes the sensor read "bright" in the middle of the night, so the light switches off. To keep it on, the line would have to sit above 70, and then the light stays on for most of the day.
- And 2pm? The dog naps right in front of the sensor. The room is bright, but the sensor reads 22, darker than 6pm. So any line above 22 turns the light on in the middle of the afternoon. Waiting for a few dark readings won't help here: a nap lasts a while.

One sensor plus one line can't tell a shadow from nightfall. Good physical AI uses more than that. It might wait for several readings in a row, use more than one sensor, or learn from lots of examples of what "really dark" looks like.

**Same idea as the spam filter.** In lesson 1.4, one number (a spam score) met one line, and a rule decided. The night-light works the same way, and so will the "block at" number in the Scam message detector unit. What's different: the number comes from a sensor reading the real world, the light acts right away, and no person checks each decision. So when it's wrong, you see it and feel it: a light on at lunchtime, or a dark room at night.

## Go deeper

**Sensor fusion** means combining several sensors so one can cover for another's mistakes. Self-driving cars do this. Waymo, for example, says its cars use three kinds of sensors ([Waymo](https://support.google.com/waymo/answer/9190838?hl=en)):

- **Lidar** bounces laser light off things to build a 3D picture of what's around the car, and how far away it is.
- **Cameras** see details like people and road signs.
- **Radar** measures how fast things are moving, and keeps working in rain, fog and snow.

**Edge AI** means running a model right on the device, on a small chip, instead of sending data off to a big computer somewhere else. That makes it fast, and it keeps working without the internet. A smart night-light or a robot vacuum is a good place for it.
