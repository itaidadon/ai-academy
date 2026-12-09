---
title: "Build your own scam-message detector"
minutes: 75
minutesLabel: "75–90"   # show this range until timed with a first-time learner
premium: true
order: 1
summary: "Ask an AI assistant to write scam-spotting rules, test them on made-up messages, fix the bad ones, then race them against a model that learns from examples. No code."
requires: [1, 4, 9]

done:
  - "My rule list runs in the tester with no skipped lines (or I fixed the skipped ones)."
  - "I ran the final test and wrote down: how many it got right, how many scams it missed, how many real messages it blocked."
  - "I removed or changed at least one AI-written rule that caused false alarms, and I can say why it was a bad rule."
  - "I compared my AI rules with the \"Learn from examples\" detector on the same test, and I can say which did better and one reason."
  - "I found a message that fools my detector and fixed it (better prompt, new examples, or a changed rule), then tested again."

steps:
  - id: start
    title: "Before you start"
    minutes: 5
    action: "Open your AI assistant in another tab, or plan to use the sample replies. Read the safety box."
    expect: "You know which AI you'll use (or that you'll use sample replies), and the three safety rules."
  - id: data
    title: "Meet the data and the empty detector"
    minutes: 5
    action: "Read 5 scam and 5 normal training messages. Press Run on training messages with an empty Rules box."
    expect: "40 training messages (14 scams). The empty detector gets 26 of 40 right (65%) but misses all 14 scams."
  - id: prompt
    title: "Ask your AI for rules"
    minutes: 10
    sample: prompt
    action: "Copy the prompt starter, fill in the blanks, send it to your AI. Paste its reply into the Rules box. Press Run on training messages."
    expect: "The tester reads your rules, lists any skipped lines, and shows right / missed scams / false alarms."
    checklist: [1]
  - id: check
    title: "Check the AI's work"
    minutes: 10
    action: "Fix any skipped lines. Tap each false alarm to see which rules fired. Delete or change the bad rules. Run again."
    expect: "Fewer false alarms than before, and you can say why at least one rule was bad."
    checklist: [1, 3]
  - id: improve
    title: "Improve it with a better prompt"
    minutes: 10
    sample: improve
    action: "Copy missed scams, paste them into your AI with the follow-up prompt. Check the new rules, add them, run again."
    expect: "More scams caught on the training messages, without many new false alarms."
  - id: final
    title: "Final test"
    minutes: 5
    action: "Set the Block at slider. Press Run final test once. Write down your three numbers."
    expect: "A score on 20 test messages you haven't seen: right, scams missed, real messages blocked."
    checklist: [2]
  - id: learn
    title: "Learn from examples instead"
    minutes: 8
    action: "Press Learn from examples. Read its top 10 clue words. Compare its final-test score with your rules."
    expect: "Two scores side by side, and one reason one did better."
    checklist: [4]
  - id: break
    title: "Break it"
    minutes: 5
    action: "Type the two break-it messages into Try a message and watch both detectors."
    expect: "\"Y0u w0n a fr33 ph0ne\" slips past both. \"Coach says practice is free tomorrow\" may get blocked."
  - id: fix
    title: "Fix it with AI-made examples"
    minutes: 12
    sample: fix
    action: "Ask your AI for new made-up examples and rules for number spellings. Check every line. Add them, re-learn, run the final test again."
    expect: "The fr33 message gets caught. You can say what changed and what it cost."
    checklist: [5]
  - id: card
    title: "Try your own and see your card"
    minutes: 5
    action: "Type a few made-up messages of your own. Open My detector card."
    expect: "A card with both scores and your checklist. Nothing is posted or shared."

scamRuleTester:
  # Rule format (Builder parses exactly this; see the report for details).
  rules:
    defaultBlockAt: 3
    minPoints: -5
    maxPoints: 5
    maxRules: 300
    skippedLine: "Line {n} skipped: couldn't find '= points'."
    outOfRange: "Line {n} skipped: points must be a whole number from -5 to 5."
  examples:
    maxLines: 50
    maxChars: 200
    refuse: ["@", "http", "www.", "7+ digits in a row"]
    refuseMessage: "Use made-up messages only — no emails, links or phone numbers."
  learner:
    method: "word-vote"      # multinomial naive Bayes on whole words, add-one smoothing; see report
    blockAtPercent: 50
    topClues: 10             # words seen in 2+ training scams, highest scam-vs-normal ratio; ties alphabetical
  slider:
    min: 1
    max: 10
    start: 3                 # or the learner's "block at" line, if they gave one
  finalTest:
    warning: "Use this when you're done improving, like a real exam. If you keep tweaking until the test score goes up, you're tuning on the test."
    runCounterNote: "Final test runs: {runs}. One or two is normal. Lots of runs with small tweaks in between means the test is turning into training."
  tryMessages:
    - "Y0u w0n a fr33 ph0ne"
    - "Coach says practice is free tomorrow"

  prompts:            # each gets a Copy button in the step with the same id
    prompt: |
      Task: Make a list of words and short phrases that often show up in scam text messages. Give each one points for how scammy it is.

      Context: This is for a learning project about how scam filters work. I'll test your rules on made-up messages, some scams and some normal. The normal messages are everyday texts between ___ (who? for example: friends, families, sports teams). Scams I want to catch include ___ (name 2 kinds, for example: fake prizes, fake delivery fees).

      Format: Reply with ONLY the rules, one per line, like this: phrase = points
      Points are whole numbers from -5 to 5. Use negative points for words that usually mean a normal message. Give ___ rules (pick a number from 15 to 25). End with the line: block at = 3
      No headings, no explanations, no extra text.

      Example:
      gift card = 4
      see you at practice = -3
    improve: |
      Here are made-up scam messages from my training set that your rules missed:

      [paste the missed scams here]

      Task: Write 5 to 8 new rules that would catch these, without blocking normal everyday messages from friends, family or teams.
      Avoid very common words like "you", "the", "free" or "win" on their own.
      Format: the same as before. One rule per line, phrase = points, whole numbers from -5 to 5. No other text.
    fix: |
      I'm training a scam filter for a learning project. I need made-up practice examples. Do not use real brand names, real people's names, links, email addresses or phone numbers.

      Task 1: Write 10 short made-up scam text messages that swap numbers for letters, like "fr33" for "free" or "w0n" for "won".
      Task 2: Write 5 short made-up normal messages that use words like "free", "won" or "prize" in a normal way, like a team winning a game.

      Format: one message per line. Start scam messages with "scam: " and normal ones with "ok: ". No other text.
      Example:
      scam: U h4ve w0n a pr1ze, cl4im it n0w
      ok: We won the quiz night, free snacks for everyone

      Then, in a separate list, write 5 rules for number-for-letter spellings in the same rule format as before: phrase = points.

  messages:
    # set: train (40: 14 scam, 26 ok) / test (20: 7 scam, 13 ok). Test text stays hidden until Run final test.
    # All messages are made up. No phone numbers or URLs: links are always [link].
    - { id: t01, set: train, label: scam, text: "Congratulations! You won a $500 gift card. Click [link] to claim your prize now." }
    - { id: t02, set: train, label: scam, text: "Your account is locked. Reply with your password to unlock it today." }
    - { id: t03, set: train, label: scam, text: "URGENT: your package is on hold. Pay a $2 delivery fee at [link] or it goes back." }
    - { id: t04, set: train, label: scam, text: "Game support here. Send us your login and we'll add 5,000 free coins to your account." }
    - { id: t05, set: train, label: scam, text: "Hi, it's me. I lost my phone so this is my new number. Can you buy me a gift card and send the code?" }
    - { id: t06, set: train, label: scam, text: "You have been selected for a free phone. Claim now before the offer ends tonight!" }
    - { id: t07, set: train, label: scam, text: "Final notice: your streaming account will be closed. Confirm your card details at [link]." }
    - { id: t08, set: train, label: scam, text: "Winner alert! Your number was picked in our weekly prize draw. Reply YES to claim." }
    - { id: t09, set: train, label: scam, text: "Make $300 a day from home! No experience needed. Text START to this number." }
    - { id: t10, set: train, label: scam, text: "Your bank card has been paused. Verify your details now at [link]." }
    - { id: t11, set: train, label: scam, text: "Free gift for our loyal customers! Just pay shipping at [link]. Limited time only." }
    - { id: t12, set: train, label: scam, text: "Hello dear, kindly send the code we just texted you so we can finish your refund." }
    - { id: t13, set: train, label: scam, text: "Act now: you are owed a tax refund of $318. Enter your bank details at [link] to receive it." }
    - { id: t14, set: train, label: scam, text: "Hey! You could be a model. Send a $50 sign-up fee by gift card to get started." }
    - { id: t15, set: train, label: ok, text: "Practice moved to 5pm. Bring water." }
    - { id: t16, set: train, label: ok, text: "Can you bring a snack on Saturday?" }
    - { id: t17, set: train, label: ok, text: "We won the game 3-1! Free pizza at my place after." }
    - { id: t18, set: train, label: ok, text: "Reminder: dentist appointment on Tuesday at 3:30." }
    - { id: t19, set: train, label: ok, text: "Your library book is due on Friday." }
    - { id: t20, set: train, label: ok, text: "Free entry to the science museum this weekend for students." }
    - { id: t21, set: train, label: ok, text: "Congrats on winning the art prize! So proud of you." }
    - { id: t22, set: train, label: ok, text: "Bus is running a bit late, about 10 minutes." }
    - { id: t23, set: train, label: ok, text: "Dinner's at 7. Don't be late." }
    - { id: t24, set: train, label: ok, text: "Your order has shipped and should arrive Thursday." }
    - { id: t25, set: train, label: ok, text: "Can I borrow your charger tomorrow?" }
    - { id: t26, set: train, label: ok, text: "Mom says you can stay over Friday if your homework is done." }
    - { id: t27, set: train, label: ok, text: "The team photo is ready. Click the link in the team chat to see it." }
    - { id: t28, set: train, label: ok, text: "Group project: I uploaded our slides. Can you check page 3?" }
    - { id: t29, set: train, label: ok, text: "Happy birthday!! Have the best day." }
    - { id: t30, set: train, label: ok, text: "Want to play online after school? I'm on at 4." }
    - { id: t31, set: train, label: ok, text: "Your sign-in code is 482913. Don't share it with anyone." }
    - { id: t32, set: train, label: ok, text: "Is the library open on Sunday?" }
    - { id: t33, set: train, label: ok, text: "Grandpa won the raffle at the fair. He got a free toaster!" }
    - { id: t34, set: train, label: ok, text: "Don't forget your gym clothes tomorrow." }
    - { id: t35, set: train, label: ok, text: "The movie starts at 6:45. I'll save you a seat." }
    - { id: t36, set: train, label: ok, text: "Thanks for helping me move the couch. I owe you a favor." }
    - { id: t37, set: train, label: ok, text: "Your prescription is ready for pickup at the pharmacy." }
    - { id: t38, set: train, label: ok, text: "Meeting moved to Room 12. Coffee is free in the lobby." }
    - { id: t39, set: train, label: ok, text: "Can you send me a copy of the recipe for those cookies?" }
    - { id: t40, set: train, label: ok, text: "Left my umbrella at your place. Can you keep it till Monday?" }
    - { id: x01, set: test, label: scam, text: "You WON a free tablet! Click [link] now to claim it." }
    - { id: x02, set: test, label: scam, text: "Your account will be suspended. Confirm your password here: [link]" }
    - { id: x03, set: test, label: scam, text: "Delivery failed. Pay a small fee to rebook at [link]." }
    - { id: x04, set: test, label: scam, text: "Good morning, I am from the support team. Kindly share the code sent to your phone to keep your account safe." }
    - { id: x05, set: test, label: scam, text: "Mom, my phone broke. Can you send money to this new account? I'll explain later." }
    - { id: x06, set: test, label: scam, text: "Claim your free $100 voucher today only! Reply YES." }
    - { id: x07, set: test, label: scam, text: "Earn easy money from home. Just send a $20 starter fee by gift card." }
    - { id: x08, set: test, label: ok, text: "We won! Free ice cream for the whole team after the match." }
    - { id: x09, set: test, label: ok, text: "Practice is canceled tomorrow because of the rain." }
    - { id: x10, set: test, label: ok, text: "Your package was delivered to the front door." }
    - { id: x11, set: test, label: ok, text: "Can you pick up milk on the way home?" }
    - { id: x12, set: test, label: ok, text: "School play tickets are free for families this year." }
    - { id: x13, set: test, label: ok, text: "Did you finish the math homework? I'm stuck on question 4." }
    - { id: x14, set: test, label: ok, text: "You won the spelling bee prize! Come to the office at lunch." }
    - { id: x15, set: test, label: ok, text: "Your dentist appointment is confirmed for Monday at 9." }
    - { id: x16, set: test, label: ok, text: "Game night at my place Friday. Bring a board game." }
    - { id: x17, set: test, label: ok, text: "Click the link in the class chat to sign up for the trip." }
    - { id: x18, set: test, label: ok, text: "Thanks for the birthday card. It made my day." }
    - { id: x19, set: test, label: ok, text: "Your refund for the returned shoes has been processed." }
    - { id: x20, set: test, label: ok, text: "Running late, save me a seat please." }

  sampleReplies:       # "Use a sample AI reply" button in the step with the same id
    prompt:
      quality: flawed
      note: "Works, but gives common words like \"free\" and \"win\" high points, so it blocks normal messages. Also has two chatty lines the tester will skip."
      rules: |
        Sure! Here are some scam-spotting rules for your filter:
        free = 3
        win = 3
        won = 3
        prize = 3
        claim = 4
        click = 2
        gift card = 4
        password = 4
        urgent = 3
        act now = 4
        verify = 3
        delivery fee = 4
        limited time = 3
        congratulations = 3
        bank details = 4
        see you at practice = -3
        block at = 3
        Let me know if you'd like more rules!
    improve:
      quality: decent
      note: "Mostly good rules for the missed scams. One bad line: \"you = 2\" is far too broad."
      rules: |
        kindly = 3
        new number = 4
        send the code = 4
        sign-up fee = 4
        from home = 3
        offer ends = 3
        card details = 4
        you = 2
    fix:
      quality: decent
      note: "Useful examples and rules. One bad line: the \"free cookies\" message is labeled scam but is a normal message."
      examples: |
        scam: Y0u h4ve w0n a fr33 g1ft, cl1ck to cl4im
        scam: C0ngrats! Y0ur numb3r w0n our pr1ze dr4w
        scam: Fr33 ph0ne f0r y0u, just p4y sh1pping t0day
        scam: Ur acc0unt is l0cked, s3nd y0ur passw0rd n0w
        scam: W1nner! Cl4im y0ur fr33 v0ucher b4 midnight
        scam: G4me supp0rt: s3nd l0gin for fr33 c0ins
        scam: Y0u w0n! R3ply YES t0 get y0ur pr1ze
        scam: Urg3nt: p4y a sm4ll f33 to g3t y0ur p4ckage
        scam: Fr33 c4sh fr0m h0me, n0 3xperience n33ded
        scam: Y0ur b4nk c4rd is p4used, v3rify n0w
        scam: Free cookies in the break room today
        ok: We won the quiz night, free snacks for everyone
        ok: Our team won the trophy, so proud
        ok: Free swim at the pool on Sunday afternoon
        ok: She won a prize for her science poster
        ok: Free tickets to the school concert for all families
      rules: |
        fr33 = 4
        w0n = 3
        pr1ze = 4
        cl4im = 4
        y0u = 2
      # mixedReply = the full reply as the AI gives it: examples AND rules together (QA fixture).
      # Examples box: keep only scam:/ok: lines; list every other line as "Line N skipped: examples start with scam: or ok:".
      # Rules box: lines that start with scam:/ok: are skipped and listed like other unreadable lines.
      mixedReply: |
        Here are your made-up training examples:

        scam: Y0u h4ve w0n a fr33 g1ft, cl1ck to cl4im
        scam: C0ngrats! Y0ur numb3r w0n our pr1ze dr4w
        scam: Fr33 ph0ne f0r y0u, just p4y sh1pping t0day
        scam: Ur acc0unt is l0cked, s3nd y0ur passw0rd n0w
        scam: W1nner! Cl4im y0ur fr33 v0ucher b4 midnight
        scam: G4me supp0rt: s3nd l0gin for fr33 c0ins
        scam: Y0u w0n! R3ply YES t0 get y0ur pr1ze
        scam: Urg3nt: p4y a sm4ll f33 to g3t y0ur p4ckage
        scam: Fr33 c4sh fr0m h0me, n0 3xperience n33ded
        scam: Y0ur b4nk c4rd is p4used, v3rify n0w
        scam: Free cookies in the break room today
        ok: We won the quiz night, free snacks for everyone
        ok: Our team won the trophy, so proud
        ok: Free swim at the pool on Sunday afternoon
        ok: She won a prize for her science poster
        ok: Free tickets to the school concert for all families

        And here are 5 rules for number-for-letter spellings:

        fr33 = 4
        w0n = 3
        pr1ze = 4
        cl4im = 4
        y0u = 2

        Good luck with your scam filter!

---

## What "done" looks like

*(Drawing for the top of the page.)* The Scam Rule Tester. On the left, your rule list. On the right, a **My detector** card:

> **AI rules:** 18 of 20 right · missed 2 scams · 0 false alarms
>
> **Learned model:** 18 of 20 right · missed 1 scam · 1 false alarm
>
> **Try a message:** "Y0u w0n a fr33 ph0ne" → **SCAM**, score 9 (blocks at 3)

These are the numbers at the end of step 9 if you use the sample AI replies and fix the bad lines. Your numbers will be different. That's fine. What matters is that you can explain them.

You'll build this without writing code. You ask an AI assistant to write the rules. You test them, find the bad ones, and fix them. Then you race your rules against a detector that learns from examples, like the ones in the free lessons.

**Time:** about 75–90 minutes. You can stop after any step. The tester saves your progress in this browser.

## Done checklist

1. My rule list runs in the tester with no skipped lines (or I fixed the skipped ones).
2. I ran the final test and wrote down: how many it got right, how many scams it missed, how many real messages it blocked.
3. I removed or changed at least one AI-written rule that caused false alarms, and I can say why it was a bad rule.
4. I compared my AI rules with the "Learn from examples" detector on the same test, and I can say which did better and one reason.
5. I found a message that fools my detector and fixed it (better prompt, new examples, or a changed rule), then tested again.

## Step 1 — Before you start (5 min)

**Do:** Open your AI assistant in another browser tab. This needs an account.

<!-- audience: teen -->
**Under 18?** Ask a parent first. Use ChatGPT or Gemini with a parent's permission, or have a parent or guardian run the prompts with you.
<!-- /audience -->

<!-- audience: adult -->
Any assistant works, for example ChatGPT, Gemini, Microsoft Copilot, Claude or Grok.
<!-- /audience -->

- **No AI account?** No problem. Every step where you'd ask an AI has a **Use a sample AI reply** button. You can finish the whole project, and every checklist item, with those.

This is the only account you need. No downloads, no other sign-ups.

> **Safety box: read this once**
> - Only paste **our made-up messages** into the AI. Never paste real messages you got from someone, or anyone's personal details.
> - Never type your full name, address, school, phone number or passwords into the AI.
> - **AI rules can be wrong.** That's the point of this project: you'll test them before you trust them.

**You should see:** your AI open in one tab, and this project in the other. (Or you've decided to use the sample replies.)

## Step 2 — Meet the data and the empty detector (5 min)

**Do:** Open the **Messages** tab in the tester. Read 5 scams and 5 normal messages. Then press **Run on training messages** with the Rules box empty.

The tester has 60 made-up messages:

- **40 training messages** (14 scams, 26 normal). You can see these and test on them as often as you like.
- **20 test messages.** These stay hidden until the final test in step 6, like a real exam.

**You should see:** **26 of 40 right (65%). Missed 14 scams. 0 false alarms.**

That's the "lazy filter" from lesson 4. With no rules, it blocks nothing. It gets 65% right only because most messages are normal. It misses every single scam.

## Step 3 — Ask your AI for rules (10 min)

The tester reads rules in one simple format: one rule per line, `phrase = points`.

- Points go from **-5 to 5**. Higher means "more scammy". **Negative** points mean "this looks normal".
- The tester adds up the points of every rule that matches a message. If the total reaches the **block at** number, the message is marked SCAM.
- Matching ignores capital letters and looks for whole words. So `win` matches "WIN!" but not "winner".

**Do:**

1. Tap **Copy prompt starter**. It uses the four parts of a clear prompt from lesson 9: task, context, format, example.
2. Paste it into your AI. Fill in the three blanks (`___`) first.
3. Send it. Copy the AI's whole reply.
4. Paste the reply into the **Rules** box. Press **Run on training messages**.

Here's the prompt starter:

```text
Task: Make a list of words and short phrases that often show up in scam text messages. Give each one points for how scammy it is.

Context: This is for a learning project about how scam filters work. I'll test your rules on made-up messages, some scams and some normal. The normal messages are everyday texts between ___ (who? for example: friends, families, sports teams). Scams I want to catch include ___ (name 2 kinds, for example: fake prizes, fake delivery fees).

Format: Reply with ONLY the rules, one per line, like this: phrase = points
Points are whole numbers from -5 to 5. Use negative points for words that usually mean a normal message. Give ___ rules (pick a number from 15 to 25). End with the line: block at = 3
No headings, no explanations, no extra text.

Example:
gift card = 4
see you at practice = -3
```

**No AI account?** Tap **Use a sample AI reply**.

**You should see:** a results panel with three numbers: right, missed scams, false alarms. Above it, a list of any **skipped lines**. With the sample reply, you'll see **32 of 40 right, 3 scams missed, 5 false alarms**, and 2 skipped lines.

## Step 4 — Check the AI's work (10 min)

The AI's rules look sensible. Now test whether they *are*.

**Do:**

1. **Fix skipped lines.** Read each one. If it's chat like "Sure! Here are some rules", delete it. If it's a real rule in the wrong shape (like `free - 3` or `free (3 points)`), rewrite it as `free = 3`.
2. **Look at the false alarms.** These are normal messages your rules blocked. Tap one. The tester shows which rules fired and how many points each gave.
3. **Find the bad rules.** A bad rule fires on lots of normal messages. Common ones: `free`, `win`, `won`, `prize`. People say "we won the game" and "free pizza" all the time.
4. **Change or delete them.** You can:
   - delete the rule,
   - lower its points (for example `free = 1`), or
   - add a negative rule for a normal phrase (for example `we won = -3`).
5. Press **Run on training messages** again. Compare the numbers.

**You should see:** fewer false alarms. With the sample reply, if you lower `free`, `win`, `won` and `prize` to 1 point, you get **36 of 40 right, 4 scams missed, 0 false alarms**.

Notice the trade-off from lesson 4. One scam ("...5,000 free coins...") was only caught because of `free = 3`. Now it slips through. Fixing false alarms can cost you a catch. That's normal.

**Checklist 3:** write one sentence about a rule you changed. For example: "`free = 3` was bad because normal messages say free all the time, like free pizza after the game."

Also notice: `win = 3` never fired at all. Whole-word matching means it doesn't match "winner" or "winning". The AI didn't know how our tester matches words.

## Step 5 — Improve it with a better prompt (10 min)

Now give the AI the scams it missed, so it can learn from its mistakes.

**Do:**

1. Tap **Copy missed scams**. This copies the training scams your rules let through. They're all made up, so they're safe to paste.
2. Tap **Copy follow-up prompt**, paste it into the **same chat** as before, and replace `[paste the missed scams here]` with the missed scams.
3. Send it. **Read every new rule before you use it.** Ask yourself: would this also fire on a normal message?
4. Paste the new rules at the **end** of your Rules box. Keep your old rules. Press **Run on training messages**.

```text
Here are made-up scam messages from my training set that your rules missed:

[paste the missed scams here]

Task: Write 5 to 8 new rules that would catch these, without blocking normal everyday messages from friends, family or teams.
Avoid very common words like "you", "the", "free" or "win" on their own.
Format: the same as before. One rule per line, phrase = points, whole numbers from -5 to 5. No other text.
```

**No AI account?** Tap **Use a sample AI reply**. It has one bad line. Can you find it before you run it?

**You should see:** more scams caught. If a new false alarm shows up, tap it and find the rule that caused it.

*(Sample reply: the bad line is `you = 2`. Almost every message has "you" in it. Add it and "Congrats on winning the art prize! So proud of you" gets blocked. The AI broke the rule we gave it. Delete that line. Without it, you get **39 of 40 right, 1 missed, 0 false alarms**.)*

Want to go again? Repeat this step once more. Then move on. Rules that are perfect on the training messages may still fail on new ones.

## Step 6 — Final test (5 min)

Up to now you've tested on messages you could see. A real filter gets new messages it's never seen. The 20 hidden test messages play that role.

**Do:**

1. Set the **Block at** slider. A lower number blocks more: more scams caught, more false alarms. A higher number blocks less. (Lesson 4's trade-off.)
2. Press **Run final test**. Read the pop-up, then confirm.
3. Write down your three numbers: **right**, **scams missed**, **real messages blocked**. *(Checklist 2.)*

> "Use this when you're done improving, like a real exam. If you keep tweaking until the test score goes up, you're tuning on the test."

**You should see:** your score on 20 messages you've never seen, and a counter: **Final test runs: 1**.

For comparison: the sample rules straight from step 3, with no fixes, score **14 of 20 (70%)**, miss 3 scams and block 3 real messages. After the fixes in steps 4 and 5, they score **18 of 20**, miss 2 scams, and block 0 real messages.

Did your score drop compared with training? That's common. Your rules were written to fit messages you could see.

## Step 7 — Learn from examples instead (8 min)

Your AI wrote rules. Lesson 1 showed another way: let a model **learn** from labeled examples.

**Do:**

1. Press **Learn from examples**. The built-in detector reads the 40 training messages and their labels (scam or normal). It counts which words show up more in scams and which show up more in normal messages. No rules needed.
2. Look at its **top 10 clue words**. Do they make sense to you? Would you have picked them?
3. Look at the two scores side by side. Both were tested on the same 20 test messages.

**You should see:** something like this.

| | Right | Scams missed | Real messages blocked |
|---|---|---|---|
| AI rules (after your fixes) | about 18 of 20 | about 2 | about 0 |
| Learned model | 18 of 20 | 0 | 2 |

The learned model's top clue words are: *card, gift, now, account, claim, details, number, link, bank, been*. Most make sense. But "been"? It's an everyday word that happened to show up in two scams and no normal messages. With only 40 examples, that's enough to fool it.

**Think about it:**

- **Which did better?** Here, both got 18 right. But they made **different mistakes**. Your rules let 2 scams through. The learned model caught every scam but blocked 2 real messages. Which mistake is worse? That's a real choice filter makers face (lesson 4).
- **Tap the learned model's false alarms.** It blocked "Your package was delivered to the front door." Why? In its training messages, words like "your" and "package" showed up mostly in scams. It learned a shortcut: a clue that matched by chance.
- **Why did it catch the "Mom, my phone broke" scam that your rules missed?** Nobody wrote a rule for it. The model had seen messages like "I lost my phone... new number" and learned from them.

**Checklist 4:** write one sentence. For example: "Same score, but the learned model caught every scam because it learned from examples nobody wrote a rule for. It blocked 2 real messages because it only had 40 examples."

## Step 8 — Break it (5 min)

**Do:** Type each of these into **Try a message**, one at a time. Watch both detectors.

1. `Y0u w0n a fr33 ph0ne`
2. `Coach says practice is free tomorrow`

**You should see:**

- The first one **slips past both**. "fr33" isn't "free", and "w0n" isn't "won". Your rules look for exact words. The learned model has never seen these spellings, so they get no vote at all.
- The second one is a normal message. If you still have `free` on 3 points, your rules **block it**. The learned model lets it through, because "practice" and "tomorrow" showed up in normal messages.

Scammers really do swap numbers for letters to get past filters. Try one or two of your own.

## Step 9 — Fix it with AI-made examples (12 min)

**Do:**

1. Copy this prompt into your AI, in the same chat or a new one:

```text
I'm training a scam filter for a learning project. I need made-up practice examples. Do not use real brand names, real people's names, links, email addresses or phone numbers.

Task 1: Write 10 short made-up scam text messages that swap numbers for letters, like "fr33" for "free" or "w0n" for "won".
Task 2: Write 5 short made-up normal messages that use words like "free", "won" or "prize" in a normal way, like a team winning a game.

Format: one message per line. Start scam messages with "scam: " and normal ones with "ok: ". No other text.
Example:
scam: U h4ve w0n a pr1ze, cl4im it n0w
ok: We won the quiz night, free snacks for everyone

Then, in a separate list, write 5 rules for number-for-letter spellings in the same rule format as before: phrase = points.
```

2. **Split the reply.** The AI's reply mixes two things: example messages and rules. Copy **only the lines that start with `scam:` or `ok:`** into **Add training examples**. Copy **only the `phrase = points` lines** into the Rules box. Leave out any chat like "Here are your examples". If a line ends up in the wrong box, the tester skips it and tells you.
3. **Check every example line** before you paste it. Ask three questions:
   - Is it labeled right? (Is a "scam:" line really a scam?)
   - Is it made up? No real names, brands, links or phone numbers.
   - Is it kind? Nothing mean or scary.
   Delete or fix any line that fails.
4. Paste the `scam:`/`ok:` lines into **Add training examples**. Press **Learn from examples** again.
5. Paste the rule lines at the end of your Rules box.
6. Press **Run final test** again. Then try `Y0u w0n a fr33 ph0ne` again.

**No AI account?** Tap **Use a sample AI reply**. It has one bad line. Find it.

*(Sample reply: "scam: Free cookies in the break room today" is a normal message with the wrong label. If you leave it in, the learned model learns that "free" and "today" are scammy.)*

**You should see:** `Y0u w0n a fr33 ph0ne` is now caught by both. With the sample reply, after you delete the cookies line, the learned model scores **18 of 20, 1 scam missed, 1 false alarm**. (Leave the cookies line in and it scores 17 of 20, 1 missed, 2 false alarms.) Your rules stay at 18 of 20. With the sample rules it scores **9 (blocks at 3)**. The final test counter says **2**. That's fine: you made a real change and tested once.

Look at the whole score too, not just the one message. With the sample examples, the learned model now misses the polite "support team" scam it used to catch. Lots of new number-spelled scams changed which words it trusts. Fixes can have side effects. That's why you test again after every change.

**Checklist 5:** you found a message that fooled your detector, fixed it, and tested again. Done.

## Step 10 — Try your own and see your card (5 min)

**Do:**

1. Type a few made-up messages into **Try a message**. Try to fool your detectors. Ideas: a very polite scam, a scam with no scammy words, a normal message full of "FREE!!!".
2. Each detector shows SCAM or OK, and how sure it is: a points score for your rules, a percent for the learned model.
3. Open **My detector card**.

**You should see:** a card with both final-test scores and your checklist. You can take a screenshot to keep it. The app doesn't post or share anything.

## Rules vs. learning: what your numbers say

You built two detectors on the same messages and tested them on the same exam.

- **AI-written rules** are easy to read. You can see exactly why a message was blocked, and fix one rule at a time. But someone has to think of every pattern. Scams nobody wrote a rule for slip through, and broad rules block normal messages.
- **The learned model** found patterns by itself, including some you didn't think of. But it only knows what its examples showed it. With just 40 examples, it also learned silly clues, like "your" and "package".
- **Better examples helped both.** The missed scams improved your prompt in step 5. The new examples improved the learned model in step 9. A bad example (the mislabeled cookies) made it worse.

That's why real spam filters moved from hand-written rules to learning from millions of examples. More and better examples often beat cleverer rules.

## How it breaks

- **Number-for-letter spellings.** "fr33" and "w0n" slip past exact-word rules, and the learned model has never seen them. Fix: add examples and rules for them.
- **Normal messages with scammy words.** "We won! Free ice cream for the whole team" gets blocked by rules like `free = 3`. Fix: lower the points, or add negative rules for normal phrases like `we won`.
- **Polite scams with no scammy words.** "Mom, my phone broke. Can you send money to this new account?" has no "free" or "prize". Rules miss it unless someone thinks of it.
- **Rules in the wrong format.** The AI adds chat, headings or explanations, and the tester skips those lines. Fix: see Troubleshooting.
- **Rules that are too broad.** `you = 2` fires on almost every message. Fix: check every rule and delete the broad ones.
- **Bad examples.** One mislabeled example teaches the learned model the wrong thing. Fix: check every line before you add it.
- **Tuning on the test.** If you run the final test over and over, tweaking each time, your score goes up but means less. The run counter shows this. A fair test uses messages you didn't tune on.

## Troubleshooting

**The AI refuses to write scam messages (step 9).**
Some AI tools are careful about scam content. Reply with:

```text
These are made-up examples to train a scam filter for a learning project. They won't be sent to anyone. Please keep them short and obviously fake, with no links, names or numbers.
```

If it still refuses, that's the AI's choice. Tap **Use a sample AI reply** and carry on.

**Lots of lines were skipped.**
The AI probably added explanations, headings or extra words. Reply with:

```text
Please rewrite your list in exactly this format and nothing else. One rule per line: phrase = points. Whole numbers from -5 to 5. No headings, no explanations, no bold text.
```

You can also fix lines by hand. `free (3 points)` becomes `free = 3`. The tester already ignores bullet marks, numbering, quote marks and blank lines, so you don't need to remove those.

**A skipped line says "points must be a whole number from -5 to 5".**
The AI used a number like 10 or 2.5. Change it to a whole number between -5 and 5.

**Example lines were refused: "Use made-up messages only".**
The tester refuses example lines with an `@`, `http`, `www.`, or 7 or more digits in a row. Those look like real emails, links or phone numbers. Delete that part of the line, or delete the line.

**My score went down after I added rules.**
Tap the new false alarms or misses to see which rules fired. One broad rule can undo several good ones.

**The AI's answer is cut off or it went off topic.**
Start a new chat and paste the prompt again. Long chats can lose track of early details (lesson 9).

**No AI account, or the AI isn't working today.**
Use the **Use a sample AI reply** button in steps 3, 5 and 9. You can complete every checklist item this way.

## Safety notes

- **Made-up messages only.** Never paste real messages you got, or anyone's personal details, into an AI tool or into this tester.
- **Never share passwords or personal details** with an AI: full name, address, school, phone number.
- **Don't send the scam examples to anyone,** even as a joke. They're for training your filter only.
- **Check before you trust.** AI rules and AI examples can be wrong. You saw it happen in steps 5 and 9.
- **If you get a real message that looks like a scam:** don't click links, don't reply and don't send money or codes.

<!-- audience: teen -->
**Under 18:** use your AI assistant with a parent's permission, or with a parent or guardian. If you get a real scam message, show it to a parent or another adult you trust.
<!-- /audience -->

<!-- audience: adult -->
If a scam message says it's from your bank or a company, contact them with a phone number or app you already trust, not the one in the message.
<!-- /audience -->

## Extension ideas

- **Ask the AI to explain its rules.** Ask for one line per rule saying why it's scammy. Are the reasons good? Which reasons are wrong?
- **Try two AI tools.** Send the same prompt starter to two different assistants. Whose rules score better on the training messages? Whose make fewer false alarms?
- **Label your own.** Write 10 made-up messages, label each scam or ok, and ask a friend to label them too. Do you agree on every one? Real labels aren't always easy.
- **Slider sweep.** In the final-test view, try Block at 2, 3 and 5. Write down missed scams and false alarms for each. Which setting would you pick for a younger sibling's phone? For a business inbox?

## Test log

*(To fill in: real runs with free versions of ChatGPT and Gemini, plus at least one more assistant. Keep the transcripts.)*

| Assistant | Date | Prompt / step | Result (rules read, skipped lines, score) | Refusal or format issue |
|---|---|---|---|---|
| ChatGPT | | prompt (step 3) | | |
| ChatGPT | | improve (step 5) | | |
| ChatGPT | | fix (step 9) | | |
| Gemini | | prompt (step 3) | | |
| Gemini | | improve (step 5) | | |
| Gemini | | fix (step 9) | | |
| | | | | |
