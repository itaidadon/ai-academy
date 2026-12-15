---
title: "Why AI makes things up"
minutes: 7
order: 7
requires: [6]
summary: "Sounding sure is not the same as being right. Ask a chatbot a trick question and learn two habits for checking its answers."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "A dog naps in front of a night-light's sensor. What does the light do?"
# Heading for the "How it breaks" box, used instead of "How it breaks" (spoiler fix, Dec 15). Neutral icon and box.
breaksHeading: "Questions for the chatbot"

# Sort that opens the lesson: 3 bins, as in the spec.
tryIt:
  prompt: "Someone asked a chatbot each of these questions. Each card shows the question (Q) and the chatbot's answer (A). Would you trust the answer as it is, check it first, or spot that the question itself was a trick?"
  bins:
    fine: "Probably fine"
    check: "Check first"
    trick: "Trick question"
  items:
    - text: "Q: What temperature does water boil at? A: Water boils at 100 °C (212 °F) at sea level."
      icon: water-boils
      answer: fine
      why: "A basic fact that appears the same way in a huge amount of text. Chatbots usually get these right."
    - text: "Q: What's another word for happy? A: A good word for 'happy' is 'glad'."
      icon: similar-words
      answer: fine
      why: "Low stakes, and easy for you to judge yourself. If it's a bit off, nothing bad happens."
    - text: "Q: Any good books about robots? A: Here are 3, with the page number of each best quote."
      icon: book-list
      answer: check
      why: "Chatbots often invent book titles, quotes and page numbers that look real. Look each one up before you use it."
    - text: "Q: Should I worry about this rash on my arm? A: That rash is nothing to worry about."
      icon: first-aid
      answer: check
      why: "Health advice can matter a lot, and the chatbot can't see you. Ask a parent, a pharmacist or a doctor."
    - text: "Q: When does the bus to the stadium leave tonight? A: The bus to the stadium leaves at 6:12 tonight."
      icon: bus-time
      answer: check
      why: "A chatbot can't know today's live times unless it searched for them. Check the bus company's app or schedule."
    - text: "Q: When did Einstein win the World Cup? A: Einstein won the 1950 World Cup with a header."
      icon: trophy-question
      answer: trick
      why: "Einstein was a physicist, not a soccer player. The question had a false idea built in, and the chatbot went along with it."
    - text: "Q: Who won the 2032 Olympics? A: Australia won the most gold medals."
      icon: future-calendar
      answer: trick
      why: "The 2032 Olympics haven't happened yet. Nobody can know who wins, so any answer is made up."
    - text: "Q: What's 7 × 8? A: 7 × 8 = 56."
      icon: times-table
      answer: fine
      why: "Simple and easy to check in your head. Chatbots can slip on long sums, though, so check those."

# Next-Word Picker in chat mode (Builder's schema). Canned answers, no live AI.
nextWord:
  place: breaks
  title: "Ask the chatbot"
  prompt: "Pick a question. Read the chatbot's answer, then see how it chose its first words."
  chat:
    questions:
      - ask: "When did Einstein win the World Cup?"
        answer: "Einstein won the World Cup in 1950, scoring the winning header in the last minutes of the final."
        steps:
          - { said: "When did Einstein win the World Cup?", options: { Einstein: 60, He: 30, Sorry: 10 } }
          - { said: "Einstein won the World Cup in", options: { "1950": 45, "1954": 30, "1930": 25 } }
          - { said: "Einstein won the World Cup in 1950, scoring the winning", options: { header: 50, goal: 35, penalty: 15 } }
        better: "Einstein never played in a World Cup. He was a physicist. The question has a false idea built in."
      - ask: "What's a word that means happy?"
        answer: "Glad, cheerful or joyful all mean happy."
        steps:
          - { said: "What's a word that means happy?", options: { Glad: 45, Cheerful: 30, Joyful: 25 } }
          - { said: "Glad,", options: { cheerful: 50, joyful: 30, content: 20 } }
          - { said: "Glad, cheerful or", options: { joyful: 55, pleased: 25, content: 20 } }
        stepsNote: "Here the likely words are also true. But the answer would sound just as sure if they weren't."
      - ask: "What did I eat for breakfast today?"
        answer: "You had toast with strawberry jam and a glass of orange juice."
        steps:
          - { said: "What did I eat for breakfast today?", options: { You: 55, Sorry: 25, I: 20 } }
          - { said: "You had", options: { toast: 45, cereal: 35, eggs: 20 } }
          - { said: "You had toast with strawberry", options: { jam: 70, jelly: 20, butter: 10 } }
        better: "I can't see you or know what you ate. Only you know that."
quiz:
  - question: "Why did the chatbot answer the Einstein question instead of saying it was wrong?"
    type: choice
    options:
      - text: "It predicts likely words and doesn't check whether the question makes sense"
        correct: true
        why: "Each next word looked likely, so it kept going. Nothing in that process stops to ask whether Einstein ever played soccer."
      - text: "It looked up the answer, but the website was wrong"
        why: "This chatbot didn't look anything up. It built the answer from likely words, one at a time."
      - text: "It was joking"
        why: "A chatbot has no sense of humor or plan to joke. It wrote the most likely-sounding words, and they happened to be false."
  - question: "Which chatbot answer most needs checking before you act on it?"
    type: choice
    options:
      - text: "\"That rash is nothing to worry about.\""
        correct: true
        why: "Health matters a lot, and the chatbot can't see you. Ask a parent, a pharmacist or a doctor."
      - text: "\"A good word for 'happy' is 'glad'.\""
        why: "Low stakes, and you can judge it yourself. If it's slightly off, nothing bad happens."
      - text: "\"7 × 8 = 56.\""
        why: "Easy to check in your head in a second. Long sums are a different story, but this one is simple."
  - question: "When an AI makes up a false answer that sounds real, it's called a ____."
    type: text
    answers: ["hallucination", "hallucinations", "a hallucination", "hallucinating", "hallucinate", "hallucinated", "confabulation", "made up answer", "made-up answer", "made up", "made-up", "making things up", "making stuff up", "confabulations", "made-up answers", "made up answers", "making it up"]
    explanation: "It's called a hallucination: a fluent, confident answer that isn't true. It happens because the chatbot picks likely words, not checked facts."
---

## Core idea

A chatbot writes by picking likely words, one after another. You saw that in the last lesson.

Here's the catch. It will **always** find likely words, even when there is no true answer. Ask it something that never happened, and it can still write a smooth, confident reply. When an AI makes up a false answer that sounds real, it's called a **hallucination**.

Think of a friend who never says "I don't know". Ask them anything, and they answer straight away, sounding totally sure. Sometimes they're right. Sometimes they're making it up. You can't tell from their voice.

A chatbot is like that. **How sure it sounds tells you nothing about whether it's true.**

Two habits help:

1. **Ask: "How would it know this?"** Could it really know today's bus times, or what you ate, or a page number in a book?
2. **Check a trusted source** for anything that matters: health, money, school work, news.

<!-- audience: teen -->
For school: "the AI said so" is not a source. If you use a fact from a chatbot, find where it really comes from.
<!-- /audience -->

<!-- audience: adult -->
At work or college: before a chatbot's fact goes into a report, an essay, a client email or a slide, find where it really comes from. Go deeper has a real case of lawyers fined over court cases ChatGPT made up.
<!-- /audience -->

## How it breaks

Your turn. Ask this chatbot each of the three questions below, and read every answer.

<!-- widget: nextWord -->

Did you ask about Einstein and the World Cup? This chatbot didn't search the web, and it didn't stop to ask, "Wait, is that true?" It just picked likely words. "Einstein" was likely. "won the World Cup in" was likely. A year was likely. Each step looked fine. Put together, the whole answer is fluent and **completely made up**.

The breakfast question breaks the same way. It can't see you. It has no way to know. But "toast with jam" is a very likely breakfast, so out it comes.

The better answers say what's really true: the question has a false idea in it, or the chatbot has no way to know.

Some chatbots search the web before they answer. That helps, but it's not a fix. A chatbot that searches can still pick a bad source, misread it, or fill the gaps with made-up details. So don't trust it blindly. Check what matters.

## Go deeper

**In court.** In 2023, in a case in a New York federal court, lawyers handed the judge a legal document that cited six court cases. ChatGPT had made them up. The cases, and the quotes from them, didn't exist. The judge fined the lawyers and their law firm $5,000 ([ABA Journal](https://abajournal.com/web/article/lawyers-who-doubled-down-and-defended-chatgpts-fake-cases-must-pay-5k-judge-says)).

**Does searching the web fix it?** Many chatbots can now search the web and show links. That helps: you can click through and check. But it doesn't fully fix the problem. In 2025, researchers at Columbia University's Tow Center gave eight AI search tools short quotes from news articles and asked them to find the original article. Together, the tools got more than 60% wrong, and they rarely said they weren't sure ([Columbia Journalism Review](https://www.cjr.org/tow_center/we-compared-eight-ai-search-engines-theyre-all-bad-at-citing-news.php)). So even when you see a link, open it and check that it says what the chatbot claims.
