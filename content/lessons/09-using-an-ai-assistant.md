---
title: "Using an AI assistant"
minutes: 8
order: 9
requires: [6]
summary: "Your prompt is all the AI gets. Learn the four parts of a clear prompt, see how the AI reads text as tokens, and set up an assistant safely."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Why might an AI assistant not know last weekend's news?"
# Heading for the "How it breaks" box, used instead of "How it breaks" (spoiler fix, Dec 15). Neutral icon and box.
breaksHeading: "Ask about Mercury"

# NOT YET BUILT: Next-Word Picker "Compare" mode. Data shape is documented in
# the Writer's report. Two modes are used here:
#   pick   = learner taps the prompt they think will work better, then both canned answers type out.
#   single = one prompt, a canned answer, a reveal, then a "Fix it" button with a better prompt and answer.
# The hook (place: try) should appear BEFORE the tryIt sort below.
nextWordCompare:
  - place: try
    mode: pick
    title: "Which prompt wins?"
    prompt: "Two people ask an AI assistant for help with the same essay. Tap the prompt you think will get the more useful answer. Then watch both answers."
    pairs:
      - a:
          label: "Prompt A"
          text: "I'm 15 and writing a 300-word essay on why bees matter. Give me 3 main points as a bullet list, one sentence each. Don't write the essay."
          answer: "- About three in four kinds of food crops depend on pollinators like bees, at least in part.\n- Pollinators help produce about a third of the world's crops, by amount.\n- Many pollinator species are declining, because of habitat loss, disease, parasites and pollution."
        b:
          label: "Prompt B"
          text: "Help me with my essay."
          answer: "Of course! I'd be happy to help with your essay. Essays can be about many topics, and there are lots of ways to approach them. Could you tell me what your essay is about? How long does it need to be? Is it for school? What kind of essay is it: persuasive, descriptive or something else? Once I know more, I can suggest a structure, help with an introduction, or give feedback on a draft."
        better: a
        reveal: "Prompt A gave the task (3 main points), the context (age 15, a 300-word essay on bees) and the format (a bullet list, one sentence each). Prompt B gave almost nothing, so the AI could only guess, and ask questions back."

  - place: breaks
    mode: single
    title: "Which Mercury?"
    prompt: "Tap the prompt to send it."
    note: "You meant the metal."
    text: "Tell me about Mercury."
    answer: "Mercury is the smallest planet in our solar system and the closest to the Sun. A year there lasts just 88 Earth days. Days can reach 430 °C (800 °F), and nights can drop to −180 °C (−290 °F)."
    reveal: "Your prompt didn't say which Mercury, so the AI picked the meaning that comes up most often in text: the planet."
    fix:
      button: "Fix it"
      text: "Tell me about mercury, the metal. Why was it used in old thermometers? 3 sentences."
      answer: "Mercury is a silvery metal that is liquid at room temperature. In a thin glass tube, it gave more precise readings over a wider range of temperatures than the alcohol used in early thermometers. But mercury is poisonous, so digital thermometers have replaced many mercury ones."

# Sort: 4 bins, 4 cards (one per bin), cut per the spec's timing note.
tryIt:
  prompt: "A clear prompt can have four parts: task, context, format and example. Sort these pieces from one prompt into those four."
  bins:
    task: "Task"
    context: "Context"
    format: "Format"
    example: "Example"
  items:
    - text: "Write 3 quiz questions"
      icon: prompt-task
      answer: task
      why: "This says what to do. That's the task."
    - text: "for a 14-year-old who just learned photosynthesis"
      icon: prompt-audience
      answer: context
      why: "This says who it's for and what they already know. That's context."
    - text: "as a numbered list, each under 15 words"
      icon: prompt-format
      answer: format
      why: "This says what the answer should look like. That's the format."
    - text: "Like this: 1. What gas do plants take in?"
      icon: prompt-example
      answer: example
      why: "This shows one sample, so the AI can copy the style. That's an example."

# Token view (existing nextWord "tokens" part). The split is bundled, not live.
# Example 1 is Prompt A from "Which prompt wins?" above. Both splits are hand-written to look like a
# typical tokenizer (not the output of a real one); "pieces" must join back to "text" exactly.
nextWord:
  place: try
  title: "How the AI reads your words"
  prompt: "An AI reads your prompt in small pieces called tokens: often a word, sometimes part of a word or a punctuation mark. Tap Show tokens to see Prompt A from \"Which prompt wins?\" split into tokens. Each AI tool splits a little differently."
  tokens:
    - text: "I'm 15 and writing a 300-word essay on why bees matter. Give me 3 main points as a bullet list, one sentence each. Don't write the essay."
      pieces: ["I'm", " ", "15", " and", " writing", " a", " ", "300", "-word", " essay", " on", " why", " bees", " matter", ".", " Give", " me", " ", "3", " main", " points", " as", " a", " bullet", " list", ",", " one", " sentence", " each", ".", " Don't", " write", " the", " essay", "."]
    - text: "Tengo 15 años y escribo un ensayo sobre las abejas."
      pieces: ["Tengo", " ", "15", " años", " y", " escrib", "o", " un", " ensayo", " sobre", " las", " ab", "ej", "as", "."]

quiz:
  - question: "Which prompt will probably get the most useful answer?"
    type: choice
    options:
      - text: "\"List 4 easy science fair ideas for a 13-year-old, using things from home. One line each.\""
        correct: true
        why: "It gives the task (4 ideas), the context (age 13, things from home) and the format (one line each). That narrows the AI's guess a lot."
      - text: "\"Explain\""
        why: "One word gives no task, no topic and no format. The AI can only guess what you mean."
      - text: "\"Please could you help me with science?\""
        why: "Being polite is fine, but it adds no information. \"Science\" is huge, so the AI still has to guess what you need."
  - question: "Why did the AI talk about the planet when you meant the metal?"
    type: choice
    options:
      - text: "The prompt didn't say which Mercury, so it picked the most common meaning"
        correct: true
        why: "The AI only knows what your prompt says. When a word has two meanings and nothing points to one, it goes with the one that's most common in text."
      - text: "The AI is broken"
        why: "It answered the question it was given, clearly and correctly. Once the prompt said \"the metal\", it got it right."
      - text: "It was searching the web and found the planet first"
        why: "This answer came from the patterns it learned in training, not a search. The cause was the missing detail in the prompt."
  - question: "An AI reads text in small chunks called ____."
    type: text
    answers: ["token", "tokens", "a token", "subwords", "subword tokens"]
    explanation: "Tokens are small chunks of text, often a word or part of a word. The AI reads your prompt, and writes its answer, one token at a time."
---

## Core idea

An AI assistant is the chatbot from lesson 1.6, with a chat window. Whatever you send it is called a **prompt**.

Here's the key thing. The AI can't see you, your screen or your homework sheet. Mostly, it works from three things: your prompt, the earlier messages in that chat, and what it learned in training. Some assistants can also search the web or read a file you add. But none of them can see what you meant and didn't say. And because it predicts likely text, a vague prompt gets a vague, generic guess.

Think of ordering at a sandwich counter. Say "a sandwich", and you get whatever's most common. Say "toasted turkey on whole wheat, no onions, cut in half", and you get what you wanted.

As you saw in the sort, a clear prompt can have up to four parts:

- **Task:** what you want done. *"Give me 3 main points."*
- **Context:** who you are and what's going on. *"I'm in 9th grade, writing an essay on bees."*
- **Format:** how the answer should look. *"As a bullet list."*
- **Example:** a sample of what good looks like. *"Like this: Bees help crops grow."*

You won't always need all four. But each one you add means less guessing for the AI.

Then **read the answer, check it, and ask a follow-up** if it's not right. AI can be wrong, so check anything that matters.

**Tokens.** Why does it help to know how the AI reads? Because it only gets the text you send, and it reads that text in small pieces. As you saw, those pieces are called **tokens**. A token is often a whole word. Sometimes it's part of a word, or a punctuation mark. Each part of a clear prompt gives the AI more useful tokens to go on. A vague prompt gives it very few, so it has to guess.

In English, a token is often about three-quarters of a word. Other languages, and emoji, can split differently. Every assistant can only hold a limited number of tokens at once. So in a very long chat, it can lose track of early details. Keep prompts to what's needed, and start a fresh chat for each new task.

<!-- audience: teen -->
Ideas to try: ask for study quiz questions, or a plan for a game night. Leave out personal details.
<!-- /audience -->

<!-- audience: adult -->
Ideas to try: a first draft of an email to a client, a short summary of your meeting notes, or a weekly meal plan. Leave out personal and confidential details.
<!-- /audience -->

## How it breaks

Here's one more prompt to try. Send it below and read the answer.

<!-- widget: nextWordCompare 2 -->

You asked "Tell me about Mercury", meaning the metal. You got the planet.

The AI did nothing wrong with the words it got. "Mercury" has more than one meaning. Your prompt didn't say which one, so the AI went with the meaning that comes up most often in text.

If you pressed **Fix it**, you saw a better prompt. It said which Mercury, asked one clear question, and set a length. The answer was short and on target.

The lesson: **if you know something the AI needs, put it in the prompt.** It can't read your mind.

## Go deeper

### Set up your own AI assistant (optional)

You don't need an account for any lesson. Every lesson works with the examples inside our app.

If you'd like to try a real assistant, here are some examples. Age rules come from each tool's own terms:

- ChatGPT: 13+, with a parent's permission if you're under 18.
- Gemini: 13+.
- Microsoft Copilot: Microsoft says you must be at least 13, or older in some countries. If you're under 18, a parent needs to agree to Microsoft's terms for you, and some features may be off.
- Claude: 18+.
- Grok: xAI lets people 13 and up use Grok, but 13- to 17-year-olds need a parent's permission. In this course, we only suggest Grok for learners 18 and over.

Most have a free version with limits. We don't recommend one over another. Each one needs an account.

<!-- audience: teen -->
**Under 18?** Ask a parent first. Use ChatGPT or Gemini with a parent's permission, or have a parent or guardian set it up and use it with you.
<!-- /audience -->

- **Age rules can change.** Check the tool's own sign-up page.
- **Training settings:** look in the tool's settings to see whether your chats are used to train its models. Choose what you're comfortable with.
- **Never paste** your full name, address, school, phone number, passwords, or other people's real messages or photos.

<!-- audience: teen -->
**School:** check your school's rules on using AI for homework. Use it to explain things, not to hand in its work as yours.
<!-- /audience -->

<!-- audience: adult -->
**Work:** check your employer's rules before you use an AI tool for work. Don't paste in client details, private company documents or anything covered by a confidentiality agreement.
<!-- /audience -->

### More about prompts

- **Context window:** the most text, counted in tokens, that the AI can hold at once. That includes your messages and its answers.
- **System prompt:** many tools add hidden instructions before your message, such as "be helpful and polite". You don't see them, but they shape the answers.
- **"Act as a..."** Asking the AI to "act as a coach" or "act as a tutor" gives it context about the style you want. It can help, but it isn't magic. The AI doesn't become a real coach.
- **Source for the token rule of thumb:** one AI maker's help page says that in English, 1 token is about three-quarters of a word, so 100 tokens is about 75 words ([OpenAI help page](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them)).
