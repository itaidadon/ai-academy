---
title: "How chatbots write"
minutes: 6
order: 6
requires: []
summary: "A chatbot writes one likely word at a time. Play the guessing game, then catch it picking a likely word that's wrong."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Did Einstein win the World Cup? A chatbot might say yes, and sound sure."

# Next-Word Picker widget (Builder's schema, scripts/widgets.mjs).
# All numbers are stored here. There is no live AI.
# Block 1 = hook (guess rounds + build a sentence). Block 2 = How it breaks.
nextWord:
  - prompt: "Chatbots write one word at a time, always picking a likely next word. Your turn: guess the next word. Tap your pick, then see what the model would pick. (These numbers are stored in the lesson. No live AI here.)"
    rounds:
      - start: "Peanut butter and"
        options: { jelly: 70, jam: 20, bread: 5, honey: 5 }
      - start: "Once upon a"
        options: { time: 95, hill: 2, day: 2, dream: 1 }
        note: "This phrase starts so many stories that one word wins by a mile."
      - start: "My favorite season is"
        options: { summer: 40, "fall/autumn": 30, winter: 15, spring: 15 }
        note: "Lots of answers are fine here. The model still has to pick one."
      - start: "Please pass the"
        options: { salt: 50, ball: 20, remote: 20, test: 10 }
        note: "Each word fits a different scene: dinner, a game, the couch, school. The model just picks the most common one."
    chain:
      start: "The cat sat on the"
      steps:
        - { mat: 60, floor: 25, sofa: 15 }
        - { ".": 70, and: 20, while: 10 }
        - { The: 50, It: 35, Then: 15 }
        - { cat: 75, dog: 15, mat: 10 }
        - { was: 55, felt: 30, looked: 15 }
        - { very: 45, so: 35, quite: 20 }
        - { "sleepy.": 45, "happy.": 35, "comfy.": 20 }
      note: "One guess, then the next, then the next. That's how a whole answer gets written. (In this demo the stored guesses stay the same whatever you pick. A real model would change its next guess.)"

  - place: breaks
    title: "Likely is not the same as true"
    prompt: "Press Let the chatbot pick. With Creativity off, it picks Sydney. Then turn Creativity on, let it pick, and press Pick again a few times."
    creativity: true
    autoPick: true
    rounds:
      - start: "The capital of Australia is"
        options: { Sydney: 55, Canberra: 40, Melbourne: 5 }
        truth: "Canberra"
        note: "Sydney is one of Australia's biggest, best-known cities, so it shows up near \"Australia\" in a lot of text. But the capital is Canberra."

quiz:
  - question: "What does a chatbot do at each step as it writes?"
    type: choice
    options:
      - text: "Picks a likely next word, based on the words so far"
        correct: true
        why: "It scores which word (or piece of a word) is likely to come next, picks one, adds it, and repeats."
      - text: "Looks up the answer in a database of facts"
        why: "There's no fact list inside it. It learned patterns of how words go together, which is why it can sound right and still be wrong."
      - text: "Copies a whole web page it has saved"
        why: "It doesn't paste in stored pages. It builds each answer one small piece at a time, which is why the same question can get different wording."
  - question: "Why might a chatbot say the capital of Australia is Sydney?"
    type: choice
    options:
      - text: "\"Sydney\" shows up near \"Australia\" a lot in text, so it looks likely, even though it's wrong"
        correct: true
        why: "The model picks words that are likely to come next. Sydney is mentioned alongside Australia very often, so it can win, even though Canberra is the capital."
      - text: "Sydney used to be the capital"
        why: "Sydney was never Australia's capital. Parliament met in Melbourne until 1927, then moved to Canberra. The model's mistake comes from word patterns, not history."
      - text: "The model wants to trick you"
        why: "A model has no wants. It just picks a likely word. Here, the likely word and the true word are different."
  - question: "A chatbot writes by predicting the next ____."
    type: text
    answers: ["word", "words", "token", "tokens", "next word", "next token", "piece of text", "pieces of text", "word or token", "next words", "next tokens", "piece", "chunk of text", "chunks of text"]
    explanation: "It predicts the next word, or more exactly the next token (a word or a piece of a word), again and again until the answer is done."
---

## Core idea

You've used a tiny version of this already. When you type a text message, your phone's keyboard suggests the next word. Type "See you" and it offers "soon" or "tomorrow".

<!-- audience: adult -->
Email apps that suggest how to finish your sentence, or offer short replies like "Sounds good!", work in a similar way.
<!-- /audience -->


A chatbot does the same thing, much bigger. It has learned from a huge amount of text. For any start of a sentence, it scores which word is likely to come next. Then it:

1. picks a word,
2. adds it to the sentence,
3. scores the next word, and repeats.

Word by word, that becomes a whole answer. That's what you did in **Build a sentence**.

So a chatbot is a very good guesser of **likely text**. It is not a list of facts. Most of the time, the likely words are also true. But not always.

## How it breaks

Try the sentence below: "The capital of Australia is..." This time you don't guess. The chatbot picks.

Lots of text mentions Sydney and Australia together. It's one of the biggest, best-known cities. So "Sydney" can score as the most likely next word. Press **Let the chatbot pick**. With **Creativity off**, the model always takes the top word. It says Sydney. That's wrong. The capital is **Canberra**.

Now turn **Creativity on**. When it's on, the model sometimes picks a less likely word instead of the top one. Press **Pick again** a few times and watch the count of each word. Sometimes it's "Canberra". Sometimes it's "Melbourne". It's rolling weighted dice, not checking a fact.

The lesson: **"most likely to be written" is not the same as "true".** A chatbot can sound smooth and sure, and still be wrong.

## Go deeper

- **Tokens.** Chatbots don't really pick whole words. They pick **tokens**: small chunks of text, often a word or part of a word. One maker's help page says that in English, a token is about three-quarters of a word on average, so 100 tokens is about 75 words ([OpenAI help page](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them)).
- **Temperature.** The Creativity toggle copies a real setting, usually called **temperature**. Low temperature means the model almost always takes the top choice. Higher temperature lets it pick less likely ones more often. That can make writing more varied, but it can also add more mistakes.
- **Why so much text?** To guess well about almost any topic, a model has to see a huge amount of writing. Training on all of it takes lots of powerful computers running for a long time. Stanford's 2024 AI Index estimated that training OpenAI's GPT-4 cost about $78 million, and Google's Gemini about $191 million ([Stanford HAI](https://hai.stanford.edu/news/inside-new-ai-index-expensive-new-models-targeted-investments-and-more)).
- **Why Canberra?** When Australia became one country, neither Sydney nor Melbourne would accept the other as the capital. So a brand-new city was planned instead, at least 100 miles (about 160 km) from Sydney. It was named Canberra in 1913, and Parliament moved there from Melbourne in 1927 ([National Museum of Australia](https://www.nma.gov.au/defining-moments/resources/founding-of-canberra); [Parliamentary Education Office](https://peo.gov.au/understand-our-parliament/history-of-parliament/history-milestones/australian-parliament-history-timeline/events/provisional-parliament-house-opens/)).
