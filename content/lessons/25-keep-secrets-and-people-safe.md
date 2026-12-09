---
title: "Keep secrets and people safe"
minutes: 8
order: 25
unit: 4
premium: true
requires: [12, 24]
summary: "Tell a public key from a secret key, and keep personal data out of your poll. See why one person can still vote 50 times."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Put your poll online, and learn how to take it down again."

tryIt:
  prompt: "You're about to share your poll. Sort each thing: safe to have in the page, or never?"
  bins:
    safe: "Safe in the page"
    never: "Never"
  items:
    - text: "The question: pizza or tacos?"
      icon: question-pizza-tacos
      answer: safe
      why: "That's the whole point of the poll. Everyone is meant to see it."
    - text: "A free-text comment box"
      icon: comment-box
      answer: never
      why: "People will type anything, including names and other personal details. Leave it out."
    - text: "A box asking for your name"
      icon: name-box
      answer: never
      why: "The poll doesn't need names. Don't collect personal data you don't need."
    - text: "A secret key"
      icon: secret-key
      answer: never
      why: "Secret keys never go in code or in a chat (lesson 2.4). Anyone who reads the page could use it."
    - text: "A public key"
      icon: public-key
      answer: safe
      why: "A public key is meant to go in a web page. What it can do should depend on the rules you set, so check them."
    - text: "The vote totals"
      icon: vote-totals
      answer: safe
      why: "Totals show no one's name. Sharing them is the point of a poll."

labSteps:
  needs: "Needs a ChatGPT account, with a parent's permission if under 18."
  steps:
    - title: "Save a working copy"
      text: "Save a working copy of your poll first (lesson 6.2)."
    - title: "Remove any free-text box"
      text: "If your poll has any free-text box, ask ChatGPT to remove it. Test that voting still works."
    - title: "Check your keys (Supabase stretch only)"
      text: "Only if you did the Supabase stretch in lesson 6.3. Skipped it? Skip this too. Look through your code for keys. Only the public key should be there. If you find a secret key, remove it. Then the account owner cancels it and makes a new one in Supabase. Under 18, that's the parent who owns the account."
    - title: "Add an \"already voted\" check"
      text: "Ask ChatGPT to add an \"already voted on this browser\" check. Test it: vote, then try to vote again. It stops accidents, not cheaters."
  beforeYouStart:
    - "By default, OpenAI may use your chats to train its models. You can turn this off in **Settings → Data Controls**, or use a Temporary Chat. A linked parent may also be able to turn it off."
    - "Never put your name, school or other personal details in the poll."
    - "A **secret key** never goes in your code or in a chat."

quiz:
  - question: "Why remove the free-text comment box from your poll?"
    type: choice
    options:
      - text: "People may type their names into it"
        correct: true
        why: "A poll only needs votes. A text box invites personal data you don't need and shouldn't keep."
      - text: "Comment boxes make the page load slowly"
        why: "Speed isn't the problem. The risk is what people type into it."
      - text: "ChatGPT can't build comment boxes"
        why: "It can. You leave it out because of what people might type, not because it's hard."
  - question: "Your poll has an \"already voted on this browser\" check. What does it stop?"
    type: choice
    options:
      - text: "Accidents, not cheaters"
        correct: true
        why: "Someone who wants to vote 50 times can get around it. Real limits need logins, which we skip."
      - text: "Anyone from voting more than once"
        why: "It only remembers this browser. It can't stop someone who's trying to cheat."
      - text: "Nothing, so it isn't worth adding"
        why: "It does stop honest mistakes, like a double tap. It just can't stop cheaters."
  - question: "A key that must never go in your code or in a chat is a ____ key."
    type: text
    answers: ["secret", "a secret", "secret key", "private", "private key", "secrets"]
    explanation: "A secret key. A public key is made to sit in a page. A secret key never is."
---

## Core idea

Before anyone else sees your poll, check two things: what's hidden in the page, and what people can type into it. Start with a sort.

<!-- widget: tryIt -->

**Keys.** Lesson 2.4 said API keys never go in your code. So how can a page hold a key? Some services, like Supabase, give you two keys:

- The **public key** is made to sit in a web page. It should only be able to do what your database's rules allow. For a poll, that's just "add a vote" and "read totals". Setting those rules up can be tricky, so follow the service's current guide and test them.
- The **secret key** can do much more. It never goes in your code or in a chat. That's the key lesson 2.4 was about.

**People.** Your poll only needs votes. No names, no comments, no personal details.

## How it breaks

- **A comment box invites names.** Give people a text box and some will type their name, a friend's name, or worse. Now your poll holds personal data. Remove the box.
- **One person votes 50 times.** An "already voted on this browser" check stops accidents, like a double tap. It doesn't stop cheaters. Real limits need logins, which we skip. So treat your poll's totals as a bit of fun, not a real vote.

### OPTIONAL: build it for real (+15 min)

**Needs a ChatGPT account.** **No account?** Skip this. You've done the main exercise above, so carry on to the quiz.

<!-- audience: teen -->
Under 18? You need a parent's permission for the account.
<!-- /audience -->

1. Save a working copy of your poll first (lesson 6.2).
2. If your poll has any free-text box, ask ChatGPT to remove it. Test that voting still works.
3. Only if you did the Supabase stretch in lesson 6.3 (skipped it? skip this too): look through your code for keys. Only the public key should be there. If you find a secret key, remove it. Then the account owner cancels it and makes a new one in Supabase.
4. Ask ChatGPT to add an "already voted on this browser" check. Test it: vote, then try to vote again.

<!-- audience: teen -->
Under 18? The account owner is the parent who made the Supabase account.
<!-- /audience -->

## Go deeper

- A leaked secret key has to be cancelled and replaced. Deleting it from your code later isn't enough (lesson 2.4).
