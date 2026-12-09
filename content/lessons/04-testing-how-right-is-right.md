---
title: "Testing: how right is \"right\"?"
minutes: 7
order: 4
requires: []
summary: "A high score can hide a bad model. Tune a spam filter and see which mistakes it makes."
# The "Up next" line on this lesson's end sheet: about the NEXT lesson in course order (Brief #35).
upNext: "A smart pet door learned from lots of big dogs. Who gets locked out?"

# Threshold Slider widget (Builder's schema). A message is blocked when its
# score is at or above the line. The first block is the hook; the second is the
# "Lazy filter" shown under How it breaks.
thresholdSlider:
  - prompt: "This filter gives every message a spam score from 0 to 100. Drag the line to choose how sure it must be before it blocks a message. Can you get both counters, \"Real messages blocked\" and \"Scams that got through\", to zero?"
    start: 50
    items:
      - { text: "You WON a free phone! Click now to claim it.", score: 96, positive: true }
      - { text: "Your account is locked. Reply with your password to unlock it.", score: 89, positive: true }
      - { text: "Game support here. Send us your login and we'll add 5,000 free coins.", score: 74, positive: true }
      - { text: "Hi, it's me, I lost my phone so this is my new number. Can you buy me a gift card and send the code? I'll pay you back.", score: 41, positive: true }
      - { text: "FREE pizza after practice tonight! Click the link to say if you're coming.", score: 66, positive: false }
      - { text: "Your card was just used for $42.10 at a grocery store. Was this you? Reply YES or NO.", score: 58, positive: false }
      - { text: "Congrats! You won the class art prize. Pick it up from the office.", score: 52, positive: false }
      - { text: "The team photo is ready. Here's the link to see it.", score: 44, positive: false }
      - { text: "Thanks for your order! Your receipt is attached.", score: 36, positive: false }
      - { text: "Your package will arrive tomorrow between 9 and 12.", score: 34, positive: false }
      - { text: "Group project: I uploaded our slides. Can you check page 3?", score: 18, positive: false }
      - { text: "Your library book is due on Friday.", score: 15, positive: false }
      - { text: "Reminder: dentist appointment Tuesday at 3:30.", score: 12, positive: false }
      - { text: "Want to play after school? I'm online at 4.", score: 10, positive: false }
      - { text: "Bus is running 10 minutes late.", score: 9, positive: false }
      - { text: "Practice moved to 5pm.", score: 8, positive: false }
      - { text: "Can I borrow your charger tomorrow?", score: 7, positive: false }
      - { text: "Happy birthday!! Have the best day 🎉", score: 6, positive: false }
      - { text: "Can you bring snacks Saturday?", score: 5, positive: false }
      - { text: "Dinner's at 7. Don't be late.", score: 4, positive: false }
  - place: breaks
    title: "The lazy filter"
    prompt: "This filter never blocks anything, and its line is stuck. Read its score. Then find the one scam and see where it ended up."
    banner: "{accuracy} accurate!"
    start: 100
    locked: true   # needs the Builder's new option: the line cannot be moved
    items:
      - { text: "Everyday message (plans, homework, chat)", score: 3, positive: false, count: 99 }
      - { text: "Your account is locked. Reply with your password to unlock it.", score: 89, positive: true }

quiz:
  - question: "You slide the line lower, so the filter blocks more. What happens?"
    type: choice
    options:
      - text: "Fewer scams get through, but more real messages get blocked"
        correct: true
        why: "A lower line catches messages with lower scores. That includes more scams, but also real messages that just look a bit scammy."
      - text: "Fewer scams get through, and nothing else changes"
        why: "Real messages with medium scores get caught too. Catching more always costs something here."
      - text: "The filter gets better at everything"
        why: "Moving the line doesn't make the filter smarter. It only trades one kind of mistake for the other."
  - question: "Why is the '99% accurate' lazy filter useless?"
    type: choice
    options:
      - text: "It misses every scam. The score is high only because scams are rare."
        correct: true
        why: "With 1 scam in 100 messages, blocking nothing gets 99 right. The number looks great, but the filter never does its one job."
      - text: "99% isn't high enough. It needs 100%."
        why: "The size of the number isn't the problem. A filter that caught the scam and blocked 2 real messages would score lower but be far more useful."
      - text: "It blocks too many real messages"
        why: "It blocks nothing at all. Its problem is the opposite: it lets the scam straight through."
  - question: "Examples the model never saw during training, used to check how well it works, are called ____ data."
    type: text
    answers: ["test", "testing", "test data", "testing data", "unseen", "unseen data", "new", "new data", "held-out", "held out", "test set", "testing set", "test sets", "testing sets", "test examples", "held-out data", "held out data", "held-out set", "held out set", "holdout", "hold-out", "holdout data", "hold-out data", "holdout set", "unseen examples", "new examples"]
    explanation: "Test data is kept apart from training, so the model can't have memorized it. It shows how the model does on new cases, like the real world."
---

## Core idea

Before you trust a model, you test it. First, split your labeled examples into two piles:

- **Training data:** the examples the model learns from.
- **Test data:** examples you hold back. The model never sees them in training. Afterwards, you use them to check it, like a practice exam with questions you haven't seen.

Why bother? A model can score well on messages it has already seen, almost as if it memorized them, and still fail on new ones. A spam filter's real job is tomorrow's messages. So you test it on messages it never saw.

Then comes the tricky part: the score. "95% correct" sounds great, but it doesn't say **which** mistakes the model makes. Some mistakes are much worse than others.

A spam filter can be wrong in two ways:

- **False alarm:** it blocks a real message. You miss practice being moved.
- **Miss:** it lets a scam through. Someone might hand over their password.

Could you get **Real messages blocked** and **Scams that got through** both to zero? No. The gift-card scam has no scammy words, so it scores lower than four real messages. Any line that catches it also blocks real ones.

Think of a smoke alarm. Too sensitive, and it beeps at toast. Not sensitive enough, and it misses a real fire. The blocking line works the same way: move it, and you swap one mistake for the other.

Banks face the same trade-off. Too strict, and a fraud alert blocks your real card payment. Too relaxed, and a thief's payment goes through.

<!-- audience: adult -->
At work: a filter that blocks a client's real invoice email is a false alarm. One that lets through a fake "we've changed our bank details" email is a miss, and that one can cost real money.
<!-- /audience -->


## How it breaks

Below is the **Lazy filter**. Its line is stuck at the top, so it never blocks anything. Its inbox has 100 messages: 99 real, 1 scam. Check the banner, then find the scam.

Doing nothing gets 99 out of 100 right, so the banner says **99% accurate**. But the one message the filter exists to catch goes straight through. The score looks great only because scams are rare.

So never trust a single "% correct". Always ask: **which mistakes, and how bad are they?**

## Go deeper

The two mistakes have official names:

- **False positive:** the model says "yes, spam" when the answer is no. (A false alarm.)
- **False negative:** the model says "no, not spam" when the answer is yes. (A miss.)

Two scores look closer than accuracy:

- **Precision:** of the messages it blocked, how many really were scams?
- **Recall:** of all the scams, how many did it catch?

The Lazy filter's recall is 0%. That one number gives it away.
