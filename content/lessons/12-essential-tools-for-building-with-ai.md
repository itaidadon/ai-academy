---
title: "Essential tools for building with AI"
minutes: 7
order: 12
requires: []
summary: "An AI can write code, but an online app needs three more things: a repository, hosting and a database. Plus one rule about secrets."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "Be one tiny part of a neural network. It just adds up clues."

# Sort that opens the lesson: 3 bins.
tryIt:
  prompt: "An online app needs three helpers. The repository is where your code lives, the hosting puts your app on the web, and the database stores the app's information. Sort each job: is it done by the repository, the hosting or the database?"
  bins:
    repo: "Repository"
    hosting: "Hosting"
    database: "Database"
  items:
    - text: "Keep every version of your code"
      icon: version-history
      answer: repo
      why: "A repository saves each version of your code, like save points in a game."
    - text: "Go back to yesterday's version after a bad change"
      icon: go-back-version
      answer: repo
      why: "Because the repository kept every version, you can jump back to one that worked."
    - text: "Let a friend suggest a change to your code"
      icon: suggest-change
      answer: repo
      why: "Repositories let other people propose changes, which you can look at before accepting."
    - text: "Give your app a web address"
      icon: web-address
      answer: hosting
      why: "Hosting puts your app on the internet, at an address people can visit."
    - text: "Keep the site working when 100 people visit at once"
      icon: many-visitors
      answer: hosting
      why: "Hosting runs your app on computers built to handle lots of visitors."
    - text: "Remember each player's high score"
      icon: high-score
      answer: database
      why: "A database stores information so it's still there after the page closes."
    - text: "Store the list of people who signed up"
      icon: signup-list
      answer: database
      why: "Sign-ups need to be saved and looked up later. That's a database's job."
    - text: "Save messages people report as scams"
      icon: reported-messages
      answer: database
      why: "Each report has to be kept somewhere safe and searchable: a database."

# Second sort, in "How it breaks": it shows at the <!-- widget: breaksSort --> marker there, so the learner
# sorts the cards before reading which ones never go in a public repository (spoiler fix, Dec 15).
breaksSort:
  title: "What goes in a public repository?"
  prompt: "Your repository is public: anyone on the internet can read it. Sort each item."
  bins:
    ok: "OK in a public repository"
    never: "Never put it there"
  items:
    - text: "The app's code"
      icon: app-code
      answer: ok
      why: "Code without secrets in it is fine to share. Many people share their code on purpose."
    - text: "A README file explaining the app"
      icon: readme-file
      answer: ok
      why: "A README is meant to be read. It tells visitors what the app does and how to use it."
    - text: "A drawing you made for the app"
      icon: app-drawing
      answer: ok
      why: "Your own artwork is fine to share, as long as you're happy for others to see it."
    - text: "An API key (a key that lets a program use a paid service)"
      icon: api-key
      answer: never
      why: "Programs search public repositories for keys like this. A leaked key lets strangers use the service and can run up a bill on your account."
    - text: "Your password"
      icon: password-secret
      answer: never
      why: "Anyone who reads it could log in as you. Passwords never go in code, in a repository or in a chat."
    - text: "A list of your users' email addresses"
      icon: user-emails
      answer: never
      why: "That's other people's personal data. It belongs in a protected database, not somewhere anyone can read it."

quiz:
  - question: "Your AI assistant changed 5 files, and now your app is broken. What helps most?"
    type: choice
    options:
      - text: "The repository: go back to the last version that worked"
        correct: true
        why: "A repository keeps every version, so you can undo the bad change and get your working app back."
      - text: "The database"
        why: "A database stores your app's information, like scores or sign-ups. It doesn't keep old versions of your code."
      - text: "A faster host"
        why: "Faster hosting would just serve the broken app faster. The code itself needs to go back to a working version."
  - question: "Your app forgets everyone's high scores every time the page reloads. What is it missing?"
    type: choice
    options:
      - text: "A database"
        correct: true
        why: "Without a database, information disappears when the page closes or reloads. A database remembers it."
      - text: "A repository"
        why: "A repository keeps versions of your code, not your players' scores."
      - text: "A longer prompt"
        why: "The AI's prompt isn't the problem. The app has nowhere to save the scores."
  - question: "A project folder that keeps every version of your code is called a ____."
    type: text
    answers: ["repository", "repositories", "repo", "repos", "a repository", "a repo", "git repository", "github repository", "code repository", "git repo", "github repo", "code repo"]
    explanation: "A repository, or repo, holds your code and its full history, so you can go back to any earlier version."
---

## Core idea

An AI assistant can write code for you. But a working online app needs three more things.

- **A repository** (or "repo") holds your code and every past version of it, like save points in a game. Make a bad change? Go back. Working with friends? They can suggest changes. GitHub is a widely used place to keep repositories. GitLab and Bitbucket are others.
- **Hosting** puts your app on the internet with a web address, and keeps it running when lots of people visit. Examples: Vercel (16+), Cloudflare (18+), Netlify.
- **A database** remembers things after you close the page: who signed up, high scores, saved messages. It's part of the app's "backend". Examples: Supabase (under 18: a parent owns the account), Google Firebase.

Think of a restaurant:

- The **recipe book**, with every edit noted, is the repository.
- The **building** with a street address is the hosting.
- The **pantry and the order book** are the database.

There's one more rule. **Secrets** never go in your code, in a repository or in a chat. Secrets are things like passwords and **API keys** (a key that lets a program use a paid service). In the restaurant, the safe's combination never gets written in the recipe book.

<!-- audience: teen -->
Think of three friends editing the same class project. Without a repository, someone always overwrites someone else's work.
<!-- /audience -->

<!-- audience: adult -->
At work: think of two people updating the same company website. Without a repository, one person's changes can wipe out the other's, and nobody can see who changed what. A repository keeps every version.
<!-- /audience -->

Many of these services have free tiers, but free tiers have limits and can change.

## How it breaks

Now sort what's safe to put in a public repository, one that anyone on the internet can read.

<!-- widget: breaksSort -->

Three cards never go there: the **API key**, **your password** and the **list of your users' email addresses**.

Your password would let anyone log in as you. The email list is other people's personal data. It belongs in a protected database.

The API key is the easiest one to leak by accident, because keys often get pasted straight into code. Public repositories can be searched by automated programs, and some of them look for keys. If yours is found, strangers can use the service as you, and the bill can land on your account.

Some services scan for leaked keys and warn you. You can't rely on that. And deleting a secret from your code later isn't enough: old versions in the repository can still show it. A leaked key has to be cancelled and replaced. A leaked password has to be changed.

The fix: keep keys in the hosting service's secret settings. Keep passwords out of your project. Keep users' data in a protected database. None of these go in your code or in a chat.

## Go deeper

### Try it yourself (optional)

The free lessons need no sign-ups. Later premium build lessons use a GitHub account (13+). We'll tell you when.

<!-- audience: teen -->
Under 18? You'll need a parent's permission for that account.
<!-- /audience -->

- **No account needed:** open a public repository in your browser, for example GitHub's own sample, [octocat/Hello-World](https://github.com/octocat/Hello-World). Look at its files. Then click the commit history to see its save points. Viewing public repositories needs no sign-up.
- **With a GitHub account** (13+, free): create your own repository with a README.
- **Hosting and databases** are ideas only in this lesson, with no hands-on. You can look around Cloudflare, Supabase and Firebase on their websites without signing up. Each service has its own age rules. Here are three:
  - Vercel says you must be at least 16 to use it.
  - Cloudflare says its services aren't meant for anyone under 18.
  - Supabase says its service isn't meant for anyone under 13. Its terms are written for business use.

  Each service also has its own free-tier limits. Check them before you sign up.

<!-- audience: teen -->
**Under 18?** For Cloudflare and Supabase, don't make your own account: just look around, or a parent can make one and own it. For GitHub, you can also just explore without signing up, as above.
<!-- /audience -->

### More to know

- **Git vs. GitHub.** Git is the tool that tracks versions of your code. GitHub is a website that hosts Git repositories online.
- **Frontend vs. backend.** The frontend is what you see and click in the browser. The backend is what runs on servers, like the database.
- **Licenses.** An open-source license is a short legal note in a repository that says what others may do with your code.
- **Leaked keys are common.** A 2019 study found secrets leaked in over 100,000 public GitHub repositories, with thousands of new ones every day ([paper](https://ndss-symposium.org/ndss-paper/how-bad-can-it-git-characterizing-secret-leakage-in-public-github-repositories)). GitHub says exposed secrets can be found by search engines and scanning services, and that a leaked secret stays in the repository's history even after you remove it from the latest version ([GitHub Docs](https://docs.github.com/en/code-security/concepts/secret-security/secret-leakage-risks)). GitHub can block some secrets before you upload them. This "push protection" is on by default when you push to a public repository ([GitHub Docs](https://docs.github.com/en/code-security/concepts/secret-security/push-protection)).
- **Age rules:** GitHub's terms say "You must be age 13 or older" ([GitHub](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service)). Vercel's terms say you must be "at least 16 years of age" ([Vercel](https://vercel.com/legal/terms)). Cloudflare's privacy policy says its services are "not intended for... individuals under the age of eighteen" ([Cloudflare](https://www.cloudflare.com/privacypolicy/)). Supabase's privacy policy says it is "not intended for children under the age of 13", and its terms are written for business use ([Supabase privacy](https://supabase.com/privacy), [Supabase terms](https://supabase.com/terms)).
