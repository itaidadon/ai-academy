---
title: "What's inside an AI assistant"
minutes: 7
order: 10
requires: [6]
summary: "AI assistants run on large language models. Find out how one is built, why it may not know last weekend's news, and what \"open-weight\" means."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "How can an AI ace a test and still not understand the topic?"
# Heading for the "How it breaks" box, used instead of "How it breaks" (spoiler fix, Dec 15). Neutral icon and box.
breaksHeading: "Last weekend's match"

# Sort that opens the lesson: 3 bins.
tryIt:
  prompt: "Here are 8 steps in the life of an AI assistant. Sort each one: is it part of building the model, turning it into an assistant, or using it?"
  bins:
    build: "Building the model"
    assistant: "Turning it into an assistant"
    use: "Using it"
  items:
    - text: "Read a huge amount of text from books and websites"
      icon: read-lots
      answer: build
      why: "This is the first, biggest step. The model learns patterns of language from enormous amounts of text."
    - text: "Practice predicting the next token billions of times"
      icon: next-token-practice
      answer: build
      why: "This is how the model learns. Each guess gets checked against the real next token, and its settings get nudged a tiny bit."
    - text: "People rate answers so it learns which are helpful"
      icon: people-rate
      answer: assistant
      why: "After the first training, people compare and rate its answers. The model is then tuned toward the kinds of answers people rated helpful."
    - text: "Teach it to refuse harmful requests"
      icon: refuse-harmful
      answer: assistant
      why: "Safety tuning happens after the first training. It's part of shaping a raw text predictor into an assistant."
    - text: "Add a chat window and a name"
      icon: chat-window
      answer: assistant
      why: "The chat window is the app around the model. It turns a text predictor into something you can talk to."
    - text: "You type a prompt"
      icon: type-prompt
      answer: use
      why: "Building is done. This is you using the finished assistant."
    - text: "A homework app sends your question to the model behind the scenes"
      icon: homework-app
      answer: use
      why: "Many apps use a model built by someone else. You might be using an AI model without seeing its name at all."
    - text: "It answers one token at a time"
      icon: token-by-token
      answer: use
      why: "Every time you use it, it predicts its answer token by token, just like in lesson 1.6."

# Next-Word Picker, chat mode (existing). Canned answers; the match and teams are made up.
# Spec asks for a banner "This model's training data stops at [month, year]".
# The chat "note" field carries it for now.
nextWord:
  place: breaks
  title: "Ask about last weekend"
  prompt: "Ask the first bot. Then ask a bot that can search the web. Compare the answers."
  chat:
    questions:
      - ask: "Who won last weekend's big match?"
        answer: "The Riverside Rockets won last weekend's big match, beating the Hilltop Hawks 3–1 in a thrilling game."
        note: "This model's training data stops more than a year ago. It can't know what happened after that, so it described an older match as if it were last weekend's."
        better: "I can't know about recent events. My training data stops more than a year ago. Check a live sports site for last weekend's result."
      - ask: "Same question, to a bot that can search the web: Who won last weekend's big match?"
        answer: "According to a sports news report posted yesterday, the Hilltop Hawks beat the Lakeview Otters 2–0 last weekend. [Source: link to the report]"
        note: "This bot searched first and showed where its answer came from. You can open the source and check it yourself."

quiz:
  - question: "What is a foundation model?"
    type: choice
    options:
      - text: "A big, general model that many apps and assistants are built on"
        correct: true
        why: "It's trained once on huge amounts of data. Then many different products are built on top of it, like breads from one master dough."
      - text: "A model that only does one job"
        why: "That's the opposite. A foundation model is general. It can be shaped into lots of different tools."
      - text: "The chat window you type into"
        why: "The chat window is just the app around the model. The foundation model is the trained model underneath."
  - question: "Why didn't the first bot know last weekend's result?"
    type: choice
    options:
      - text: "It was trained on text up to a certain date (its knowledge cutoff), and it didn't search for anything newer"
        correct: true
        why: "Training happens once, on text up to a certain date. Anything newer isn't in the model, unless the tool also searches the web."
      - text: "It didn't want to tell you"
        why: "A model has no wants. It simply had no information about recent events, so it guessed from older ones."
      - text: "The match was too small to matter"
        why: "Size had nothing to do with it. Even the biggest news is missing if it happened after the training data stops."
  - question: "A model whose weights anyone can download is called open-____."
    type: text
    answers: ["weight", "weights", "open-weight", "open weight", "open-weights", "open weights", "open-weight model", "open weight model", "open-weights model", "open weights model"]
    explanation: "Open-weight. Many people say \"open source\" too, and that counts here. Strictly, open source also shares the training code and information about the data; open-weight shares the trained model."
---

## Core idea

Remember the next-word predictor from lesson 1.6? Make it enormous, and you get a **large language model**, or **LLM**.

"Large" means two things. It learned from a huge amount of text. And it has billions of internal settings, called **weights** (or parameters). Training nudges those weights, again and again, until the model gets good at predicting text.

Training one of the biggest models takes so much time, computing power and money that only a few organizations build them. These big, general models are called **foundation models**, because many products are built on top of them.

Think of a bakery's master dough recipe. It takes years to perfect (that's training). Lots of different breads are made from it (that's the foundation). It's like a game engine that many different games are built on.

After the first training, people tune the model into an **assistant**. They teach it to follow instructions, answer politely and refuse harmful requests. One way to do this: people rate the model's answers, and it's tuned toward the ones rated helpful.

Two more ideas:

- **Knowledge cutoff.** Training happens once, on text up to a certain date. The model doesn't know about anything newer, unless the tool also searches the web.
- **Open-weight vs. proprietary.** Some makers publish the weights, so anyone can download and run the model. That's **open-weight**. Others keep the weights private, and you can only use the model through their app or paid access. That's **proprietary** (or closed). Back to the bakery: some publish their recipe, others keep it secret and only sell the bread.

Why would a company pick one or the other? An open-weight model can run on the company's own computers, so its data stays in-house. A proprietary model means no hardware to set up or look after.

<!-- audience: adult -->
At work, the cutoff matters too. Ask a chatbot about this year's tax rules or a competitor's current prices, and it may give an older answer with full confidence.
<!-- /audience -->


## How it breaks

Who won last weekend's big match? Ask two bots below and compare what they say.

<!-- widget: nextWord -->

The first bot answered with total confidence. But its training data stops more than a year ago. It had no way to know last weekend's result, so it described an older match as if it were new.

The second bot searched the web first and pointed to a source. That's better. Still, open the source and check it, since sources can be wrong too.

The lesson: **know that every model has a cutoff.** For anything recent, like news, scores, prices or opening times, check a live source.

## Go deeper

**Real examples** (these change often, so check the latest before relying on them):

- **Open-weight:** In August 2025, OpenAI released two open-weight models, gpt-oss-120b and gpt-oss-20b. Their weights can be downloaded for free ([OpenAI](https://openai.com/index/introducing-gpt-oss/)). Google DeepMind's Gemma models are also open, built from the same technology as its Gemini models ([Google DeepMind](https://deepmind.google/models/gemma/)).
- **Proprietary:** OpenAI called gpt-oss its first open-weight language models since GPT-2 in 2019 ([The Register](https://www.theregister.com/2025/08/05/openai_open_gpt/)). Its other models, including the ones behind ChatGPT, are used only through its own apps and paid access.

**The debate about open weights.** Anyone can change an open-weight model, and that includes removing its safety tuning. In a 2023 study, researchers spent less than $200 and used a single graphics chip to largely undo the safety training of several open-weight models ([paper](https://arxiv.org/abs/2310.20624)). Others argue that open weights let more people study, check and improve models.

**Open source vs. open-weight.** By the Open Source Initiative's definition, open source AI shares the training code and information about the training data, not just the weights ([OSI](https://opensource.org/ai/faq)).

**Inside an LLM.** Most LLMs are built on a design called a transformer, a kind of neural network. Its key trick, attention, lets each token look back at the tokens before it to work out what matters. Lesson 3.3 shows how it works. ([textbook](https://web.stanford.edu/~jurafsky/slp3/7.pdf))

**Cost and energy.** Stanford's 2024 AI Index estimated that training GPT-4 cost about $78 million ([Stanford HAI](https://hai.stanford.edu/news/inside-new-ai-index-expensive-new-models-targeted-investments-and-more)). A 2021 study estimated that training GPT-3 used about 1,287 megawatt-hours of electricity ([paper](https://arxiv.org/abs/2104.10350)).
