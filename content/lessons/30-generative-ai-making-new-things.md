---
title: "Generative AI: making new things"
minutes: 7
order: 30
requires: [6, 7]
summary: "Some AI sorts things. Generative AI makes new text, pictures, sound and video. It's useful, and it can be used to fool people."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "A web page gives an AI agent an order. Should it obey?"
# Heading for the "How it breaks" box, used instead of "How it breaks" (spoiler fix, Dec 15). Neutral icon and box.
breaksHeading: "What would you do?"

# Unit 4 "AI in the world" (free). Label 4.1. Points back to 3.3 ("the G in GPT"),
# but "requires" lists only units 1-2 (brief). Every example is harmless: no real people.
# Icons: song-pick exists; the rest are for the Designer's next batch.
tryIt:
  prompt: "The spam filter in unit 1 sorted messages. A chatbot writes them. Does each AI sort or label things, or make something new?"
  bins:
    sort: "Sorts or labels"
    make: "Makes something new"
  items:
    - text: "A spam filter"
      icon: spam-filter
      answer: sort
      why: "It puts each message in one of two piles: spam or not."
    - text: "Face unlock on a phone"
      icon: face-unlock
      answer: sort
      why: "It decides one thing: is this the owner's face, yes or no?"
    - text: "A music app picks your next song"
      icon: song-pick
      answer: sort
      why: "It picks from songs that already exist. It doesn't make a new one."
    - text: "A photo app groups pictures by who's in them"
      icon: photo-groups
      answer: sort
      why: "It labels photos that already exist. Nothing new is made."
    - text: "\"Write a birthday poem for my friend\""
      icon: birthday-poem
      answer: make
      why: "The poem didn't exist before. The AI wrote it, token by token."
    - text: "\"Make a picture of a cat astronaut\""
      icon: cat-astronaut
      answer: make
      why: "A brand-new image that looks like the kinds of pictures it learned from."
    - text: "A cloned voice reads a story aloud"
      icon: cloned-voice-story
      answer: make
      why: "The AI makes new sound that copies how a voice sounds."
    - text: "\"Turn my notes into a quiz\""
      icon: notes-to-quiz
      answer: make
      why: "The questions are new text, built from your notes."

breaksSort:
  place: breaks
  title: "Fine, check first, or don't?"
  prompt: "Generative AI can make fun things and fake things. What would you do with each one?"
  bins:
    fine: "Probably fine"
    check: "Check first"
    dont: "Don't do it"
  items:
    - text: "Make a funny AI picture of your own dog in a superhero cape"
      icon: dog-superhero-cape
      answer: fine
      why: "It's your dog, nobody is fooled, and nobody gets hurt. Saying it's AI-made is still a good habit."
    - text: "A photo of a huge storm is going viral. Share it?"
      icon: storm-photo-viral
      answer: check
      why: "It could be real news or a fake. Look for a trusted news source before you share."
    - text: "A friend sends a clip of a famous singer saying something shocking"
      icon: singer-clip
      answer: check
      why: "Voices and videos can be faked. Ask who made it, and look for a trusted source."
    - text: "Post a song in a famous singer's cloned voice, as if it were really them"
      icon: cloned-singer-song
      answer: dont
      why: "It uses a real person's voice without their OK, and it's made to fool people."
    - text: "Make a fake picture of a classmate as a joke"
      icon: classmate-fake-picture
      answer: dont
      why: "Fakes of real people, made without their OK, can hurt them, even as a joke."

quiz:
  - question: "Which of these is generative AI?"
    type: choice
    options:
      - text: "An app that writes a poem from your prompt"
        correct: true
        why: "It makes something new: a poem that didn't exist before."
      - text: "A filter that blocks spam"
        why: "A spam filter sorts messages into piles. It doesn't make anything new."
      - text: "A pet door that lets only your cat in"
        why: "It decides yes or no about each animal. That's sorting, not making."
  - question: "A shocking video of a celebrity goes viral. What's the best first step?"
    type: choice
    options:
      - text: "Check a trusted source before you believe or share it"
        correct: true
        why: "It could be a deepfake. Ask who made it and how they'd know, then look for a trusted source."
      - text: "Share it fast, before it gets deleted"
        why: "If it's fake, you'd be helping it fool more people. Check first."
      - text: "Trust it, because it looks real"
        why: "Generative AI can make fakes that look and sound real. Looking real isn't proof."
  - question: "A fake image, voice or video of a real person, made with AI, is called a ____."
    type: text
    answers: ["deepfake", "deepfakes", "deep fake", "deep fakes", "deep-fake", "deep-fakes", "ai fake"]
    explanation: "A deepfake. Ask who made it and how they'd know, and look for a trusted source."
---

## Core idea

Most of unit 1 was AI that **sorts or labels**: spam or not, wolf or dog. A chatbot does a different job. It **makes** something new.

**Generative AI** creates new text, pictures, music, voices, video or code that looks like its training examples.

How can it make something new? A model that has seen millions of cat pictures has learned what cats tend to look like. Generating means making something that fits those patterns. Usually that's not a copy of one picture, but sometimes it comes out too close to one.

You've met one kind already. A chatbot writes by picking likely next tokens (lesson 1.6). Many image generators work differently. They start from random noise, like TV static, and remove it step by step until a picture that fits the prompt appears.

Generative AI has the same weak spots as other AI:

- It makes things up (lesson 1.7).
- It copies the patterns, and the gaps, in its data (lesson 1.5).
- It sounds or looks sure, even when it's wrong.

It can also be used to fool people. A **deepfake** is a fake image, voice or video of a real person, made with AI. Three habits help:

1. Ask: "Who made this, and how would they know?"
2. Look for a trusted source before you believe it or share it.
3. Never make fakes of real people without their OK.

There's a big debate too. Is it fair to train AI on people's work without asking them? Who owns what generative AI makes? Courts are still working through both. As of December 2026:

- **Training.** In the US, The New York Times is suing OpenAI and Microsoft. The paper says training chatbots on its articles without permission broke copyright law. The companies say it's "fair use", a part of US law that allows some uses without permission. A judge hasn't decided yet ([Axios](https://axios.com/2026/09/08/nyt-openai-microsoft-copyright-lawsuit)).
- **Ownership.** A US court ruled that a picture made by an AI on its own, with no human author, can't be copyrighted. The Supreme Court declined to hear the case, so that ruling stands. How much human input is enough is still an open question ([Mayer Brown](https://www.mayerbrown.com/en/insights/publications/2026/03/supreme-court-denies-review-in-ai-authorship-case)).

## How it breaks

Here are five things you might make, see or get sent. Decide what you'd do with each one.

<!-- widget: breaksSort -->

The tool wasn't the problem in any of these. What mattered was what people did with it.

Two questions sort most cases. Is a real person in it? And could someone believe it's real? If the answer to both is yes, check first, or don't make it at all. And when you share something you made with AI, say so.

## Go deeper

- **Labels.** Some tools add "content credentials" to a file, using an open standard called C2PA. They can show that a picture was made or edited with AI. Labels can be removed, so they help, but a missing label proves nothing. ([C2PA](https://c2pa.org/faq/); [NIST](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.100-4.pdf))
- **Spotting fakes by eye is getting harder.** Odd hands or messy text used to give AI pictures away. Newer tools make fewer of those mistakes. Checking the source works better than staring at the pixels. ([study](https://arxiv.org/abs/2502.11989))
- **The "G" in GPT.** It stands for "generative" (lesson 3.3).
