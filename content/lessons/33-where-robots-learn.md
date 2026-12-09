---
title: "Where robots learn: real roads and virtual worlds"
minutes: 8
order: 33
requires: [8, 27]
summary: "Self-driving cars and robots learn from real-world recordings and from practice in virtual worlds. Sort the data, then see where practice and reality don't match."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Next unit: a scam detector, no code. First, one with no rules at all."

# Unit 4 "AI in the world" (free). Label 4.4. Itai, Dec 3 ~1pm: write now, aim for the Dec 9 beta if QA passes by Dec 6.
# Facts: /home/claude/research/physical-ai-training.md. Only facts with 2 sources; "use with care" items only as attributed, dated claims; nothing from its items 9-10.
# Company claims are attributed. Icons: design/icons Batch 4 (Dec 3); the Builder copies the 8 SVGs into content/icons.
# RECHECK BEFORE LAUNCH (dated or fast-changing): Tesla "more than 10 billion miles" (as of May 2026);
# Tesla privacy notice (updated Feb 2026): opt-in for training clips, anonymity except crash clips; Waymo "271.3 million driverless miles" (through June 2026);
# Waymo privacy and police-footage statements (2025-2026);
# Waymo World Model (Feb 2026). Check every link still opens.
tryIt:
  prompt: "Each card is something used to train a self-driving car or a robot. Is it real-world data, synthetic data (made up, but realistic), or ground truth (the checked right answer)?"
  bins:
    real: "Real-world data"
    synthetic: "Synthetic data"
    truth: "Ground truth"
  items:
    - text: "A camera clip from someone's car on a rainy street"
      icon: rainy-street-clip
      answer: real
      why: "Recorded on a real road, with real rain and real people."
    - text: "A lidar scan recorded at a real crossroads"
      icon: lidar-crossroads
      answer: real
      why: "A real sensor reading (lidar, from lesson 1.8) at a real place."
    - text: "A robotaxi's recording of a tricky moment a rider reported"
      icon: robotaxi-tricky-moment
      answer: real
      why: "It really happened. Tricky real moments are some of the most useful data."
    - text: "A computer-made video of a child running after a ball into the road"
      icon: child-ball-video
      answer: synthetic
      why: "Too rare and too dangerous to film for real, so a computer makes it."
    - text: "One street crossing turned into 10,000 versions: night, snow, fog, different walkers"
      icon: street-many-versions
      answer: synthetic
      why: "One real scene, changed by a computer into many made-up but realistic ones."
    - text: "A robot arm practising in a virtual copy of its factory"
      icon: robot-arm-virtual-factory
      answer: synthetic
      why: "The practice happens in a virtual copy, so the practice examples are made by the computer, even though the copy is based on a real factory."
    - text: "A labeler draws a box around a bike and types \"cyclist\". A second labeler checks it."
      icon: labeler-box-bike
      answer: truth
      why: "A checked label is the right answer the model learns from, like your fruit labels in lesson 1.2."
    - text: "A reviewer confirms: \"That's a plastic bag, not a rock.\""
      icon: bag-not-rock
      answer: truth
      why: "A person checked the clip, so the model learns what's really there."

quiz:
  - question: "What is \"ground truth\"?"
    type: choice
    options:
      - text: "The checked, right answer a model learns from or is tested against"
        correct: true
        why: "Like your fruit labels in lesson 1.2, it's what \"right\" means for the model."
      - text: "Data recorded by sensors close to the ground"
        why: "It's not about where the sensor is. It's about whether the answer has been checked."
      - text: "Whatever the model guesses most often"
        why: "A model's guess can be wrong. Ground truth is what the guess is checked against."
  - question: "Why would a carmaker make computer-made videos of a child running into the road?"
    type: choice
    options:
      - text: "It's rare and dangerous to film for real, but the car must handle it"
        correct: true
        why: "Synthetic data fills gaps that real driving can't fill safely."
      - text: "Synthetic data is always better than real data"
        why: "Made-up scenes can miss the real world's mess. Companies use both."
      - text: "So the car never needs testing on real roads"
        why: "The sim-to-real gap means real-world testing still matters."
  - question: "A virtual copy of one real place or machine, kept up to date with real data, is called a digital ____."
    type: text
    answers: ["twin", "twins", "a twin", "digital twin", "digital twins", "a digital twin", "twin copy", "twinn", "twim"]
    explanation: "A digital twin. A simulation can be any made-up world; a twin copies one real place or machine."
---

## Core idea

In lesson 1.8, a robot sensed, decided and acted. But how does it learn to decide well? Like your fruit sorter in lesson 1.2: from lots of examples with the right answers. For cars and robots, those examples come from real roads and from virtual worlds.

**Real roads.** Cars with cameras and other sensors record what happens. Engineers pick out tricky moments, label them, train the model again, test it, and repeat. Think of it as a **data loop**.

- **Tesla** has said (in talks from 2019 to 2022) that it trains its driving AI on camera clips from the cars people own, not only test cars. Tesla's privacy notice (updated Feb 2026) says owners must switch on data sharing before camera clips are sent for training. It says those clips stay anonymous, except clips from a crash. Tesla says drivers have used its Full Self-Driving (Supervised) software for more than 10 billion miles (as of May 2026). That's miles driven, not miles used for training ([IEEE Spectrum](https://spectrum.ieee.org/tesla-autopilot-data-deluge); [Tesla privacy notice](https://tesla.com/legal/privacy); [Electrek](https://electrek.co/2026/05/04/tesla-fsd-10-billion-miles-no-magical-milestone-autonomy/)).
- **Waymo** says it learns from its own robotaxis, which carry cameras, lidar and radar. It says they drove 271.3 million driverless miles through June 2026. Waymo says it flags tricky moments, labels them, retrains, and checks the new model in simulation before it goes on the road ([Waymo](https://waymo.com/blog/2026/08/10ailessons/); [Waymo safety data](https://waymo.com/safety/impact)).

**Ground truth** is the checked, right answer: "this box is a cyclist", "that's a bag, not a rock". The model learns from it and is tested against it. People draw these labels on camera images and lidar scans, and other people double-check them. There's so much data that computers now make many labels too, and people still check their work.

**Simulation** is practice in a virtual world, like a very detailed video game. A car or robot can practise millions of times and crash safely. In 2019, Waymo said its cars had driven over 10 billion miles in simulation and about 10 million on real roads. That's about 1,000 simulated miles for every real one ([TechCrunch](https://techcrunch.com/2019/07/10/waymo-has-now-driven-10-billion-autonomous-miles-in-simulation/); [Waymo](https://waymo.com/blog/2020/04/off-road-but-not-offline--simulation27/)). A **digital twin** is a virtual copy of one real place or machine, kept up to date with real data. In 2023, BMW said it was planning a new factory in Hungary (opening 2025) in a digital twin first, testing layouts and robots there ([BMW Group](https://newsroom.bmwgroup.com/global/bmw-group-at-nvidia-gtc-virtual-production-under-way-in-future-plant-debrecen)).

**Synthetic data** is made-up but realistic examples, made by a computer instead of recorded. It's especially useful for cases that are rare or dangerous to film. A computer can also turn one scene into thousands: night, snow, fog, different people. And in a simulator, the computer already knows where everything is, so the labels come free.

The mix: real data shows what the world is really like. Simulation and synthetic data fill the gaps. Ground truth tells the model when it's right.

## How it breaks

- **The sim-to-real gap.** A virtual world is never exactly like the real one. Friction, weight, light and sensor noise are all guesses. In 2019, OpenAI trained a robot hand only in simulation to turn a Rubik's Cube. The AI learned the hand movements; the solving steps came from a normal (non-AI) cube-solving program ([OpenAI](https://openai.com/index/solving-rubiks-cube)). It worked on the real hand, but it finished a full solve only about 20% of the time ([IEEE Spectrum](https://spectrum.ieee.org/openai-demonstrates-sim2real-by-with-onehanded-rubiks-cube-solving)). One fix: make the simulator messy on purpose, with thousands of random versions, so the real world looks like "just one more" ([Tobin et al.](https://arxiv.org/abs/1703.06907)).
- **Too clean.** Made-up scenes can miss real mess: odd clothes, a dirty camera, a half-hidden sign. A model can learn the simulator's look instead of the real thing, like the wolf model that learned "snow" in lesson 1.3.
- **Wrong ground truth.** If a labeler misses a person half-hidden behind a bus, the model learns that nobody was there. And a test checked against wrong labels gives the wrong score.
- **People on camera.** People filmed on the street usually haven't been asked. Tesla's owners choose whether to share clips, but the people walking past don't ([Tesla privacy notice](https://tesla.com/legal/privacy)). Waymo says its cameras aren't meant to identify people with face recognition. In 2025–2026, Waymo said it gives police footage only when there's legal authority, like a warrant, and may push back ([Waymo](https://waymo.com/blog/2026/08/waymo-privacy-approach/); [Gizmodo](https://gizmodo.com/waymo-says-youre-not-getting-its-footage-without-a-warrant-2000653627)).

So when you hear "trained on billions of miles", ask: real or simulated? Who checked the labels? And who was on camera?

## Go deeper

- **Why not just drive more?** A 2016 RAND study found self-driving cars might need hundreds of millions of test miles, sometimes hundreds of billions, to show they're safer than human drivers. That's one reason companies add simulation ([RAND](https://www.rand.org/pubs/research_reports/RR1478.html)).
- **One big network.** In January 2024, Tesla said its FSD v12 software was one large neural network (lesson 3.1) trained on millions of video clips ([Electrek](https://electrek.co/2024/01/22/tesla-releases-fsd-v12-last-hope-self-driving/)).
- **Rare scenes from generative AI.** In 2026, Waymo said it uses a "world model", a kind of generative AI (lesson 4.1), to make rare scenes, like a flooded street or an elephant on the road, as made-up camera and lidar data. Experts quoted by Axios warn that even the best simulators can't foresee every hazard, and that real-world testing still matters ([Waymo](https://waymo.com/blog/2026/02/the-waymo-world-model-a-new-frontier-for-autonomous-driving-simulation); [Axios](https://www.axios.com/2026/02/25/ai-waymo-robotaxis-av)).
