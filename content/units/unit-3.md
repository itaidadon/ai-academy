---
unit: 3
position: 5
slug: scam
title: "Scam message detector"
lessons: [13, 20]
premium: true
blurb: "Ask an AI for scam-spotting rules, test them, fix them, then race them against a model that learns from examples. No code."
words:
  - term: "False alarm"
    meaning: "A real message the detector blocked."
  - term: "Training set"
    meaning: "The 40 messages you can see and test on as often as you like."
  - term: "Test set"
    meaning: "The 20 messages that stay hidden until the final test, like a real exam."
  - term: "Clue word"
    meaning: "A word the learned model counts, because it showed up more in scams or more in normal messages."
recap:
  - question: "A filter that blocks nothing gets 26 of 40 right. Is it useful?"
    type: choice
    options:
      - { text: "No. It misses every scam.", correct: true, why: "65% comes only from the normal messages. It never does its one job." }
      - { text: "Yes. 65% is more than half.", correct: false, why: "The score looks fine only because most messages are normal." }
  - question: "Why run the final test only once or twice?"
    type: choice
    options:
      - { text: "Tweaking until it scores high turns the test into training.", correct: true, why: "Then the score no longer shows how it does on new messages." }
      - { text: "The app limits final-test runs.", correct: false, why: "It doesn't. It only counts them." }
  - question: "The word for a normal message the detector blocked is a false ____."
    type: text
    answers: ["alarm", "alarms", "positive", "positives"]
    explanation: "A false alarm: the detector said scam, but it was a real message."

# Moved word for word from the P1 draft (projects/p1-scam-message-detector.md). Shared by lessons 13-19.
done:
  - "My rule list runs in the tester with no skipped lines (or I fixed the skipped ones)."
  - "I ran the final test and wrote down: how many it got right, how many scams it missed, how many real messages it blocked."
  - "I removed or changed at least one AI-written rule that caused false alarms, and I can say why it was a bad rule."
  - "I compared my AI rules with the \"Learn from examples\" detector on the same test, and I can say which did better and one reason."
  - "I found a message that fools my detector and fixed it (better prompt, new examples, or a changed rule), then tested again."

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

## What you learned

- Test AI output before you trust it. The AI's rules looked sensible and still blocked normal messages.
- Rules miss what nobody thought of.
- With few examples, a learned model also learns chance clues, like "been".

## What you built

AI rules: {rulesRight} of {rulesTotal} right, {rulesMissed} scams missed, {rulesBlocked} real messages blocked.

Learned model: {learnedRight} of {rulesTotal} right, {learnedMissed} scams missed, {learnedBlocked} real messages blocked.

Final test runs: {finalRuns}.

## What's next

If you get a real message that looks like a scam: don't click links, don't reply and don't send money or codes.

<!-- audience: teen -->
Show it to a parent or another adult you trust.
<!-- /audience -->

<!-- audience: adult -->
If it says it's from your bank or a company, contact them with a phone number or app you already trust, not the one in the message.
<!-- /audience -->
