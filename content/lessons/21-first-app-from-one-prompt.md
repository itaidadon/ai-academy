---
title: "First app from one prompt"
minutes: 8
order: 21
unit: 4
premium: true
requires: [9, 12]
summary: "Turn an app idea into a clear prompt. See why \"Make a fun app\" gets you something you didn't want."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "What happens if you ask for four changes in one prompt?"

tryIt:
  prompt: "You want ChatGPT to build a one-question \"Would you rather\" poll. Sort each prompt: clear enough to build, or too vague?"
  bins:
    clear: "Clear enough"
    vague: "Too vague"
  items:
    - text: "Make a fun app"
      icon: fun-app
      answer: vague
      why: "What kind of app? For who? What should it do? The AI has to guess all of it."
    - text: "Make a web page with one \"Would you rather\" question: pizza or tacos? Two buttons. Show which one I picked."
      icon: page-one-question
      answer: clear
      why: "It says what to build, what's on the page and what happens when you tap."
    - text: "Make a poll"
      icon: make-a-poll
      answer: vague
      why: "A poll about what? How many questions? What happens after a vote? The AI will fill the gaps its own way."
    - text: "Make a one-page \"Would you rather\" poll for my friends. One question, two big buttons, and a thank-you message after a vote."
      icon: poll-for-friends
      answer: clear
      why: "Task, who it's for and what the page should look like. Nothing big is left to guess."
    - text: "Make it cool"
      icon: make-it-cool
      answer: vague
      why: "\"Cool\" means something different to everyone. Say what you actually want to see."
    - text: "Make a page with one question and two answer buttons. Use big text so it's easy to tap on a phone."
      icon: big-buttons-phone
      answer: clear
      why: "It names the parts of the page and gives a reason for the big text."

labSteps:
  needs: "Needs a ChatGPT account, with a parent's permission if under 18."
  steps:
    - title: "Open ChatGPT"
      text: "Use the website or the desktop app. Canvas may not work in the mobile app."
    - title: "Send your clear prompt"
      text: "Send your clear prompt from the sort, or write your own. Ask ChatGPT to build it in Canvas."
      prompt: "Make a one-page \"Would you rather\" poll for my friends. One question, two big buttons, and a thank-you message after a vote."
    - title: "Check the preview"
      text: "Does it do what your prompt said? Tap both buttons."
  beforeYouStart:
    - "By default, OpenAI may use your chats to train its models. You can turn this off in **Settings → Data Controls**, or use a Temporary Chat. A linked parent may also be able to turn it off."
    - "If a parent has set quiet hours, ChatGPT may stop working partway through. Save what you have."
    - "Never put your name, school or other personal details in the poll."

quiz:
  - question: "Which prompt will probably get you the poll you want?"
    type: choice
    options:
      - text: "Make a one-question poll: cats or dogs? Two buttons."
        correct: true
        why: "It says what to build and what's on the page. Little is left to guess."
      - text: "Make a fun app for my friends"
        why: "\"Fun app\" could be anything. The AI has to guess, and it may guess wrong."
      - text: "Make the best poll ever, with lots of cool stuff in it"
        why: "\"Best\" doesn't tell the AI what to build. Describe the page instead."
  - question: "You type \"Make a fun app\" and get a mood color picker you didn't want. Why?"
    type: choice
    options:
      - text: "The prompt left everything to guess, so the AI guessed"
        correct: true
        why: "Your prompt is all the AI gets (lesson 2.1). If you don't say what you want, it picks something."
      - text: "ChatGPT can't build polls"
        why: "It can. It just didn't know you wanted one."
      - text: "The app needs a longer name"
        why: "The name isn't the problem. The AI needed to know what the app should do."
  - question: "A clear prompt has four parts: task, context, format and ____."
    type: text
    answers: ["example", "examples", "an example", "sample", "samples"]
    explanation: "An example. Task, context, format and example are the four parts of a clear prompt from lesson 2.1."
---

## Core idea

In this unit you'll build one small web app, a "Would you rather" poll, by prompting ChatGPT. No code. First, practice the most important skill: a clear prompt.

<!-- widget: tryIt -->

ChatGPT has a tool called **Canvas**. It can write the code for a small web page and show you a preview.

A clear app prompt uses the four parts from lesson 2.1:

- **Task:** what to build. "Make a one-page 'Would you rather' poll."
- **Context:** who it's for. "For my friends."
- **Format:** what's on the page. "One question, two big buttons, a thank-you message after a vote."
- **Example:** "Question: pizza or tacos?"

**Predict:** look at your best prompt from the sort. What will the page look like?

<!-- image: poll-one-question.png — what your poll might look like: one "Would you rather" question (pizza or tacos?) with two big buttons -->

A clear prompt like that should get you a page with one question, two buttons and a thank-you message. Here's what your poll might look like. Did you predict that?

## How it breaks

"Make a fun app" gets you something you didn't want. Your prompt is all the AI gets. If it doesn't say what to build, the AI has to guess, and its guess may not match the idea in your head.

<!-- image: poll-fun-app-guess.png — a mood color picker app, not a poll at all, showing what a vague "Make a fun app" prompt can get you -->

The fix isn't a longer prompt. It's a clearer one: what to build, for who, and what's on the page.

### OPTIONAL: build it for real (+15 min)

**Needs a ChatGPT account.** **No account?** Skip this. You've done the main exercise above, so carry on to the quiz.

<!-- audience: teen -->
Under 18? You need a parent's permission for the account.
<!-- /audience -->

1. Open ChatGPT on the website or the desktop app. Canvas may not work in the mobile app.
2. Send your clear prompt from the sort, or write your own. Ask ChatGPT to build it in Canvas.
3. Look at the preview. Does it do what your prompt said? Tap both buttons.

Before you start:

- By default, OpenAI may use your chats to train its models. You can turn this off in **Settings → Data Controls**, or use a Temporary Chat.
- Never put your name, school or other personal details in the poll.

<!-- audience: teen -->
If a parent has linked their account to yours, they may also be able to turn off training. And if they've set quiet hours, ChatGPT may stop working partway through. Save what you have.
<!-- /audience -->

## Go deeper

- **Adults:** OpenAI also has **Codex**. The free plan includes it. It runs on a computer (Mac, Windows or Linux): as a desktop app, in a code editor, or in the terminal. You don't need it for this unit.
- Canvas edits one code file at a time. That's fine for a one-page poll.
