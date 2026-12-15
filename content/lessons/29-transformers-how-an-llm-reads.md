---
title: "Transformers: how an LLM reads"
minutes: 7
order: 29
requires: [9, 10]
summary: "The \"T\" in ChatGPT stands for transformer. Its trick is attention: each word looks back at the words before it to work out what it all means."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "AI can fake a real person's voice. What habits help you not get fooled?"
# Heading for the "How it breaks" box, used instead of "How it breaks" (spoiler fix, Dec 15). Neutral icon and box.
breaksHeading: "A very long chat"

# Unit 3 "Inside modern AI" (free). Label 3.3. Builds on 3.1 (neurons) and 3.2 (all at once),
# but "requires" lists only units 1-2 (brief). Icon "bat" exists but shows one kind of bat,
# so no icons here (it would give the answer away on half the cards).
tryIt:
  prompt: "Same word, different meaning. Is each \"bat\" the animal or the sports kind? Look for the clue words."
  bins:
    animal: "Animal bat"
    sports: "Sports bat"
  items:
    - text: "The bat flew out of the cave at dusk."
      answer: animal
      why: "Clue words: \"flew\" and \"cave\"."
    - text: "A bat hung upside down from the barn roof."
      answer: animal
      why: "Clue words: \"hung upside down\"."
    - text: "The bat, tired after a long night of hunting insects, slept all day."
      answer: animal
      why: "Clue words: \"hunting insects\" and \"slept all day\". They're far from \"bat\", but they still decide what it means."
    - text: "At night, the bat used echoes to find moths."
      answer: animal
      why: "Clue words: \"echoes\" and \"moths\"."
    - text: "She swung the bat and hit the ball over the fence."
      answer: sports
      why: "Clue words: \"swung\" and \"hit the ball\"."
    - text: "Grab your bat, because the cricket match starts at noon."
      answer: sports
      why: "Clue words: \"cricket match\". They come after \"bat\", so the meaning only becomes clear later in the sentence."
    - text: "The bat cracked when he hit the fast pitch."
      answer: sports
      why: "Clue words: \"cracked\", \"hit\" and \"pitch\"."
    - text: "Before the game, the coach handed every player a bat and a helmet."
      answer: sports
      why: "Clue words: \"game\", \"coach\" and \"helmet\"."

# Next-Word Picker, chat mode (existing). Canned answers. The tiny window is made up for the demo.
nextWord:
  place: breaks
  title: "Pebble's party"
  prompt: "This made-up bot has a very small context window. Read message 1, then jump to message 40."
  chat:
    questions:
      - ask: "(Message 1) My cat is called Pebble. Can you help me plan a birthday party for her?"
        answer: "Of course! A party for Pebble could have a cardboard box fort, a new toy mouse and some cat treats."
      - ask: "(Message 40, much later) What's my cat's name again?"
        answer: "Your cat is called Whiskers!"
        note: "Message 1 has slid out of this bot's window. Attention can only look at what's still inside it, so the bot wrote a likely cat name instead."
        better: "I can't see that far back in our chat anymore. Can you tell me her name again?"

quiz:
  - question: "In \"The bat flew out of the cave\", what helps an AI know \"bat\" means the animal?"
    type: choice
    options:
      - text: "Attention links \"bat\" with \"flew\" and \"cave\""
        correct: true
        why: "Each word looks back at the words before it and mixes in their meaning. Once \"flew\" and \"cave\" arrive, they're linked with \"bat\", and they point to the animal."
      - text: "It always picks the animal"
        why: "Then it would get every sports bat wrong. The meaning comes from the words around it."
      - text: "It looks the word up in a dictionary"
        why: "A dictionary lists both meanings. It's the other words in the sentence that decide which one fits."
  - question: "Why might an assistant forget a detail from the start of a very long chat?"
    type: choice
    options:
      - text: "It fell outside the context window, so attention can't look at it"
        correct: true
        why: "Attention only works on what's inside the window. If something matters, repeat it, or start a new chat with a short summary."
      - text: "It got bored"
        why: "A model has no feelings. It simply can't see text that's outside its window."
      - text: "It deleted the chat"
        why: "You can still scroll back and see it. The model just can't look at it anymore."
  - question: "The transformer's trick of looking back at the other words to work out what they mean is called ____."
    type: text
    answers: ["attention", "self-attention", "self attention", "attention mechanism", "paying attention", "attending"]
    explanation: "Attention. For each token, the model works out which tokens before it matter most, and mixes in their information."
---

## Core idea

"I saw a bat in the cave." "I hit the ball with my bat." Same word, different meaning. You sorted them easily. How does an AI do it?

An LLM (lesson 2.2) is a huge neural network (lesson 3.1) trained to predict the next token. Most of today's LLMs use a design called a **transformer**.

Its key trick is **attention**. For each token, the model works out which other tokens matter most, then mixes in their information. Each token can only look back at the tokens before it, never ahead. So in "I saw a bat in the cave", it's "cave" that looks back and links to "bat", and the model leans toward the animal. With "hit the ball", it leans toward sports.

Think of a group chat. Someone writes "Yes, bring it!" To know what "it" is, you scroll up and find the message that matters. Attention does that for every token.

When it reads your prompt, it does this for every token at the same time, in many layers. So it can link words that are far apart, like "insects" many words after "bat". Doing everything at once is just what GPUs are good at (lesson 3.2). That's a big reason transformers took off.

Two limits:

- Attention can only look at what's inside the **context window** (lesson 2.1). Anything outside it, the model can't see.
- It's still a next-token predictor. Reading well doesn't mean its facts are right (lesson 1.7).

## How it breaks

Now try a long chat with a made-up bot. Start with message 1 below.

<!-- widget: nextWord -->

Pebble's name was in message 1. By message 40, it had slid out of this bot's window, so attention couldn't reach it.

Notice what the bot did next. It didn't say "I don't know". It wrote a likely cat name, sounding just as sure.

Real assistants have much bigger windows, but very long chats can still lose early details. If something matters, say it again, or start a new chat with a short summary.

## Go deeper

- **Where it started.** A 2017 paper by researchers at Google, called "Attention Is All You Need", introduced the transformer. ([paper](https://arxiv.org/abs/1706.03762))
- **GPT** stands for "generative pre-trained transformer". ([NIST](https://csrc.nist.gov/glossary/term/generative_pre_trained_transformer))
- **Not just text.** Versions of the transformer also work on pictures, sound and code. ([pictures](https://arxiv.org/abs/2010.11929); [speech](https://openai.com/index/whisper/))
- **Why long prompts take more work.** Every token looks back at every token before it. So twice as much text means about four times as much attention work. ([textbook](https://web.stanford.edu/~jurafsky/slp3/7.pdf))
- **Back to lesson 2.2.** That lesson showed what an LLM is. Now you know how it reads.
