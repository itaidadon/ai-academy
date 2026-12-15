---
title: "AGI: the big question"
minutes: 7
order: 32
requires: [11]
summary: "AGI means an AI that could do most thinking jobs about as well as people. Experts disagree on what exactly that means, whether it will happen, and when."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "How can a self-driving car practise a million times and crash safely?"
# Heading for the "How it breaks" box, used instead of "How it breaks" (spoiler fix, Dec 15). Neutral icon and box.
breaksHeading: "What counts as general?"

# Unit 4 "AI in the world" (free). Label 4.3. Neutral by design: no predictions of our own,
# no named companies or people in the body. Every "why" stays neutral.
tryIt:
  prompt: "You'll see lots of claims about AI. Sort each one: is it a fact you can check, a prediction, or an opinion?"
  bins:
    fact: "Fact you can check"
    prediction: "Prediction"
    opinion: "Opinion"
  items:
    - text: "\"A model scored 90% on a math benchmark.\""
      icon: benchmark-score
      answer: fact
      why: "You can check it. Then ask lesson 2.3's questions: which test, who ran it, and could the model have seen it in training?"
    - text: "\"Surveys show AI researchers disagree about when AGI could arrive.\""
      icon: researcher-survey
      answer: fact
      why: "You can check it by reading the surveys."
    - text: "\"AGI will arrive in 2030.\""
      icon: agi-arrives-date
      answer: prediction
      why: "It's about the future, so nobody can check it yet. Ask what they mean by AGI, and what their evidence is."
    - text: "\"AI will never be creative.\""
      icon: never-creative
      answer: prediction
      why: "\"Never\" is a claim about the future. It also depends on what you count as creative."
    - text: "\"This chatbot is basically a person.\""
      icon: chatbot-person
      answer: opinion
      why: "It's a view, not something you can measure. Lesson 1.7 showed how a chatbot can sound sure and still be guessing."
    - text: "\"AGI would be the best thing ever to happen to people.\""
      icon: best-thing-ever
      answer: opinion
      why: "Some people believe this. Others disagree. It's a view about something that doesn't exist yet."
    - text: "\"AGI would be a disaster.\""
      icon: agi-disaster
      answer: opinion
      why: "Some people believe this. Others disagree. It's a view about something that doesn't exist yet."

breaksSort:
  place: breaks
  title: "Great at one thing, or general?"
  prompt: "Which of these would show general intelligence, as most definitions use the word?"
  bins:
    general: "Shows general intelligence"
    notalone: "Doesn't show it on its own"
  items:
    - text: "Beat the world chess champion"
      icon: chess-champion
      answer: notalone
      why: "Amazing at chess, but that's one job. It can't do your homework or tie a shoe."
    - text: "Scored top marks on an exam it may have seen in training"
      icon: exam-top-marks
      answer: notalone
      why: "Remember lesson 2.3: if it saw the questions, the score means less."
    - text: "Wrote a convincing essay"
      icon: convincing-essay
      answer: notalone
      why: "Fluent writing is likely words, not proof of understanding (lesson 1.6)."
    - text: "Imagine: it learns a brand-new job with no special training, and does it as well as a person"
      icon: learn-new-job
      answer: general
      why: "This is close to what most definitions mean by general. It's an imagined example. Whether and when it could happen is exactly what experts disagree on."

quiz:
  - question: "What does AGI usually mean?"
    type: choice
    options:
      - text: "An AI that could do most thinking tasks people can do, about as well as people"
        correct: true
        why: "That's the usual idea. But there's no single agreed definition, so always ask what someone means by it."
      - text: "Any AI that can talk"
        why: "Chatbots can talk, but they're still narrow. They make things up and fail in odd ways."
      - text: "An AI that is alive"
        why: "AGI is about what an AI can do, not about being alive."
  - question: "A headline says \"AGI is here!\" What's the best first question?"
    type: choice
    options:
      - text: "What do they mean by AGI, and what's the evidence?"
        correct: true
        why: "People use the word in different ways. Find out which one, then look at the evidence, and at who's saying it."
      - text: "Which app is it?"
        why: "That's a fine second question. First, find out what they mean by AGI."
      - text: "Is it free?"
        why: "Price doesn't tell you whether the claim is true."
  - question: "An AI built or trained for one kind of job is called ____ AI."
    type: text
    answers: ["narrow", "narrow ai", "specialized", "specialised", "specialized ai", "specialised ai", "weak", "weak ai", "single-task", "single task"]
    explanation: "Narrow AI. Every AI in this course so far is narrow, even chatbots that do many things."
---

## Core idea

You've seen AIs that sort messages, write text and take steps. Each one is good at some jobs and bad at others. Could one AI ever be good at almost everything?

Every AI in this course is **narrow**: built or trained for one kind of job. Even a chatbot that does many things still makes things up, can't be trusted to check its own facts, and fails in odd ways.

**AGI** (artificial general intelligence) usually means an AI that could learn and do most thinking tasks people can do, about as well as people. That includes new tasks it wasn't trained for.

There's **no single agreed definition**. Some people mean an AI that matches a well-educated adult at all kinds of thinking. Others mean one that does most paid work better than people. Others say AGI comes in levels, not a yes-or-no line.

Experts also disagree on **whether and when**. Some say within a few years. Some say decades. Some doubt it will happen with today's methods.

People disagree about what it would mean, too. Some expect big benefits, like faster progress in science and medicine. Some worry about big risks, like lost jobs, misuse or losing control. Some expect both. Governments and companies are debating rules.

Here's your habit. Treat AGI claims like the benchmark ads in lesson 2.3. Ask:

1. What do they mean by AGI?
2. What's the evidence?
3. Who's saying it, and what do they gain?

<!-- audience: adult -->
At work, you'll meet AGI claims in sales pitches and in news about jobs. The same three questions apply. The third one matters most when someone is selling you a product.
<!-- /audience -->


## How it breaks

Time to test the word "general". Sort the four examples below.

<!-- widget: breaksSort -->

Being great at one thing isn't the same as being general. Chess, an exam and an essay each show one skill. Only the imagined example, learning a brand-new job with no special training, fits what most definitions mean. And it's imagined: whether and when an AI could do that is what experts disagree on.

So when you hear "AGI is here" or "AGI is impossible", go back to your three questions.

## Go deeper

- **Where the word comes from.** The term was used in the late 1990s and became popular in the 2000s, to set the goal apart from the narrow AI of the time. ([paper](https://arxiv.org/abs/2311.02462))
- **Where the definitions come from.** "Matches a well-educated adult" is from a 2025 research paper ([paper](https://arxiv.org/abs/2510.18212)). "Outperform humans at most economically valuable work" is from one AI company's charter ([OpenAI Charter](https://openai.com/charter/)). The levels idea is from a 2023 research paper ([paper](https://arxiv.org/abs/2311.02462)).
- **What researchers say.** In a 2023 survey of about 2,800 AI researchers, published in 2024, answers about when AI could do every task better than people were spread very widely, and some said never. The wording mattered a lot: asked about AI doing every *job* instead of every *task*, the typical answer came out about 70 years later ([paper](https://arxiv.org/abs/2401.02843)).
- **Three views.** Experts who've thought hard about AGI still disagree:
  - **"It could be close."** Demis Hassabis leads Google DeepMind and won a Nobel Prize. He has said AGI could arrive within a few years. He also says key pieces are still missing, like AI that keeps learning from new experience ([Tom's Guide](https://www.tomsguide.com/ai/googles-ai-chief-says-human-level-ai-could-arrive-by-2028-and-were-not-ready); [Axios](https://axios.com/2026/05/26/deepmind-ceo-demis-hassabis)).
  - **"Not with today's methods."** Yann LeCun won a Turing Award and now runs his own AI lab. He argues that making today's chatbots bigger won't reach human-level intelligence. He thinks it needs new ideas, like "world models" that learn how the physical world works ([MIT Technology Review](https://www.technologyreview.com/2026/01/22/1131661/yann-lecuns-new-venture-ami-labs/); [Brown University](https://www.brown.edu/news/2026-04-01/yann-lecun-artificial-intelligence-pioneer)).
  - **"First, decide how to measure it."** François Chollet created the ARC puzzle tests. He says intelligence is how well you handle new things, not how many skills you've learned. His puzzles are easy for most people but still hard for AI ([paper](https://arxiv.org/abs/1911.01547); [Fast Company](https://www.fastcompany.com/91515360/arc-prize)).

  Use your third question: what might each of them gain from their view?
