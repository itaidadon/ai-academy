---
title: "Give it a memory"
minutes: 8
order: 23
unit: 4
premium: true
requires: [12, 22]
summary: "Make your poll remember votes. Then find out why they vanish on another device, and who can see them."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "ChatGPT says \"Fixed!\" How do you know it really is?"

tryIt:
  prompt: "Two ways to save votes: only in this browser, or in a database that everyone shares. Sort each sentence by the one it describes."
  bins:
    browser: "Saved in this browser"
    shared: "Shared by everyone"
  items:
    - text: "Your friend's phone sees your vote"
      icon: friend-sees-vote
      answer: shared
      why: "Only a shared database can show your vote on someone else's device."
    - text: "The votes vanish when you open the poll on your phone"
      icon: votes-vanish
      answer: browser
      why: "Votes saved in one browser stay on that device. Your phone has its own, empty copy."
    - text: "Your class sees one total for everyone"
      icon: class-total
      answer: shared
      why: "One total for everyone means every vote goes to the same place: a shared database."
    - text: "Works with no extra account"
      icon: no-extra-account
      answer: browser
      why: "Saving in the browser is free and needs no sign-up. A shared database needs an account."
    - text: "Only you see your votes"
      icon: only-you-see
      answer: browser
      why: "The votes never leave your device, so no one else sees them."
    - text: "Each vote has to travel to a database on the internet"
      icon: vote-to-database
      answer: shared
      why: "To be shared, a vote has to be stored somewhere everyone's device can reach."

labSteps:
  needs: "Needs a ChatGPT account, with a parent's permission if under 18. The optional stretch step also needs a Supabase account. Under 18? Don't make your own account: skip the stretch, or a parent creates and owns the account."
  steps:
    - title: "Save a working copy"
      text: "Save a working copy of your poll first (lesson 6.2)."
    - title: "Ask ChatGPT to save the votes"
      text: "Ask ChatGPT to save the votes in this browser."
      prompt: "Save the votes in this browser, so they're still there after I reload the page. Show the total for each answer."
    - title: "Reload and check"
      text: "Vote a few times. Reload the page. Are the votes still there?"
    - title: "Try another device"
      text: "If you can open the poll on another device, try it. What do you see?"
    - title: "Stretch: shared totals in Supabase (+25 min)"
      text: "Optional. Under 18? Don't make your own Supabase account: skip this step, or a parent creates and owns the account. Ask ChatGPT to save the votes in Supabase instead, so everyone sees one total. Supabase's steps and button names change, so follow its current guide and check each step. Free Supabase projects may pause after about a week with no use."
  beforeYouStart:
    - "By default, OpenAI may use your chats to train its models. You can turn this off in **Settings → Data Controls**, or use a Temporary Chat. A linked parent may also be able to turn it off."
    - "Never put your name, school or other personal details in the poll."
    - "Supabase says its service isn't meant for anyone under 13. Its terms are written for business use. So if you're under 18, don't make your own account: skip this step, or a parent creates and owns the account."
    - "Supabase will give you keys. Never paste a **secret key** into ChatGPT or into your code (lesson 2.4)."

quiz:
  - question: "Your poll saves votes in this browser. On your laptop it shows 12 votes. On your phone it shows 0. Why?"
    type: choice
    options:
      - text: "The votes are saved on the laptop only"
        correct: true
        why: "Each device has its own browser storage. The phone never got the laptop's votes."
      - text: "The phone deleted the votes"
        why: "Nothing was deleted. The votes were never on the phone."
      - text: "The poll doesn't work on phones, only laptops"
        why: "The poll works. It's just saving votes in a place only the laptop can see."
  - question: "You want the whole class to see one shared total. What does the poll need?"
    type: choice
    options:
      - text: "A database that every device can reach"
        correct: true
        why: "Shared totals mean every vote goes to one place. That's a database's job (lesson 2.4)."
      - text: "A bigger browser"
        why: "Any browser only saves for its own device. You need somewhere shared."
      - text: "A repository"
        why: "A repository keeps versions of your code, not your voters' answers."
  - question: "To show one vote total to everyone, on every device, the votes are kept on a server in a ____."
    type: text
    answers: ["database", "databases", "a database", "data base", "data bases", "db"]
    explanation: "A database. It remembers things after you close the page (lesson 2.4)."
---

## Core idea

Right now your poll forgets every vote when you reload the page. Let's give it a memory. But first: where is the memory, and who can see it?

**Predict:** you ask ChatGPT to save votes in this browser. You vote 12 times on your laptop. Then you open the same poll on your phone. What number will the phone show?

<!-- image: poll-laptop-12-votes.png — the poll on a laptop screen, showing 12 votes in total -->

<!-- image: poll-phone-0-votes.png — the same poll on a phone screen, showing 0 votes -->

The laptop shows 12 votes. The phone shows **0**. The votes were saved in the laptop's browser, and only there.

<!-- widget: tryIt -->

There are two ways to save votes:

- **In this browser.** Free and simple. Votes stay on one device. No class totals.
- **In a shared database**, like Supabase (lesson 2.4). Every device sends its vote to one place, so everyone sees one total. It needs an account.

## How it breaks

On another device, your votes are gone. That's not a bug in the poll. It's where the data lives.

So whenever you add a memory, ask two questions: **Where is this saved? Who can see it?**

### OPTIONAL: build it for real (+20 min)

**Needs a ChatGPT account.** **No account?** Skip this. You've done the main exercise above, so carry on to the quiz.

<!-- audience: teen -->
Under 18? You need a parent's permission for the account.
<!-- /audience -->

1. Save a working copy of your poll first (lesson 6.2).
2. Ask ChatGPT: "Save the votes in this browser, so they're still there after I reload the page. Show the total for each answer."
3. Vote a few times. Reload the page. Are the votes still there?
4. If you can open the poll on another device, try it. What do you see?

### OPTIONAL stretch: shared totals (+25 min)

**Needs a Supabase account.** Supabase says its service isn't meant for anyone under 13. Its terms are written for business use.

**No account?** Skip this. Everything in the quiz is covered above.

<!-- audience: teen -->
> **If you're under 18: don't make your own account. Pick one:**
> - **Skip this step.** If you built the poll above, it still works and saves votes in this browser. What you miss: one shared total across devices.
> - **Do it with a parent.** A parent or guardian creates the Supabase account with their own email and owns it. They keep the keys. You build the poll together.
<!-- /audience -->

- Ask ChatGPT to save the votes in Supabase instead, so everyone sees one total.
- Supabase will give you keys. Never paste a **secret key** into ChatGPT or into your code (lesson 2.4). Lesson 6.5 covers which key can go in a page.
- Supabase's steps and button names change, so follow its current guide and check each step.
- Free Supabase projects may pause after about a week with no use. Check Supabase's current free-plan page.

## Go deeper

- Saving in the browser is a good first step. You can test it with no extra account, and nobody else's data is involved.
