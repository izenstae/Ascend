/* ============================================================
   METHOD: the science the whole hub runs on
   One page that explains, with sources, why the schedule, the
   daily limit, the mixing and the homework rules are shaped the
   way they are. Every source here was looked up before it was
   cited (December 2026). Each rule carries a label:
     well   well supported: several studies or a meta-analysis
     prom   promising: some direct evidence, or a mixed picture
     judg   judgment call: a sensible number nobody has tested
   Shown under Library, and linked from where each rule bites.
   ============================================================ */
var METHOD_LABELS = { well: "Well supported", prom: "Promising", judg: "Judgment call" };
var METHOD = [
  { id: "spacing", title: "Spaced reviews", one: "Reviews on the due day, with gaps that grow: 1, 3, 7, 16, 35, 80, 180 days.",
    body: "Spreading study over time beats massing it. A review of 317 experiments found it for recall of words and facts, and found that the best gap grows with how long you want to remember. It holds in second languages (98 effects from 48 experiments, with longer gaps better on delayed tests) and, more weakly, in mathematics.",
    rules: [["well", "Space reviews of words and facts, with longer gaps for longer memory."], ["well", "Space mathematics too. The gain is smaller: about 0.24 to 0.28 of a standard deviation in courses and overall."], ["judg", "These exact gaps. Growing and equal gaps did equally well in the language studies."]],
    src: "Cepeda, Pashler, Vul, Wixted & Rohrer, Psychological Bulletin 2006; Cepeda, Vul, Rohrer, Wixted & Pashler, Psychological Science 2008; Kim & Webb, Language Learning 2022; Murray, Horner & Göbel, Educational Psychology Review 2025." },
  { id: "retrieval", title: "Answer from memory", one: "Answer before you see the answer.",
    body: "Students who took a memory test on a passage remembered more after two days and after a week than students who reread it, though rereading won after five minutes and felt more certain. Practice testing and spaced practice were the two methods rated most useful in a large review of study techniques. In mathematics the case is weaker: a 2025 meta-analysis found that the evidence for testing over restudying is not conclusive.",
    rules: [["well", "Recall words, facts and rules instead of rereading them."], ["prom", "The same for mathematics, where problems are the practice anyway."]],
    src: "Roediger & Karpicke, Psychological Science 2006; Dunlosky, Rawson, Marsh, Nathan & Willingham, Psychological Science in the Public Interest 2013; Murray, Horner & Göbel 2025." },
  { id: "relearn", title: "One good recall per review", one: "A due word or rule needs one right recall without help. A new one needs two, with others in between.",
    body: "Learners who recalled word pairs up to seven times in the first session had an early lead that disappeared once everyone relearned them to one right recall a week, over four or five sessions. The authors' advice: spend the time on more spaced sessions, not on more repeats in one. So a review ends at one right answer, and the time saved goes to other items.",
    rules: [["well", "One unaided recall finishes a review of a word or a fact."], ["judg", "Two recalls for a new item, and three different problems for a kind of problem."]],
    src: "Vaughn, Dunlosky & Rawson, Memory & Cognition 2016; Rawson & Dunlosky, Current Directions in Psychological Science 2022." },
  { id: "fluency", title: "Speed is its own score", one: "Slow and right is right. Speed is shown beside it, and holds back only Quant, chess and poker from box 5 up.",
    body: "With practice, working an answer out turns into remembering it, and answers get faster. That makes speed a sign of learning, but a slow right answer is still a right one, so it never sets a review back. Speed counts only where the clock is part of the skill, and only once the skill is solid.",
    rules: [["prom", "Practice moves answers from working out to remembering, and speed shows it."], ["judg", "Using speed as a gate only for those three, and only from box 5."]],
    src: "Logan, Psychological Review 1988." },
  { id: "interleave", title: "Mixing", one: "Kinds of problem and grammar forms are mixed once each is learned. Word lists are not mixed across languages.",
    body: "Mixing helps you see which method a problem needs. A meta-analysis found a gain for mathematics (0.34) and a loss for word lists (0.39 in favor of blocking). For grammar, alternating Spanish or French tenses improved verb conjugation in four experiments, and tenses did not have to look alike.",
    rules: [["well", "Mix similar kinds of math problem."], ["prom", "Mix verb forms and tenses once each has been introduced."], ["well", "Keep word lists apart. Only one language is active at a time."]],
    src: "Brunmair & Richter, Psychological Bulletin 2019; Rohrer & Taylor, Instructional Science 2007; Pan, Rodríguez Flores, Kaku & Lai, Learning and Instruction 2025." },
  { id: "examples", title: "Worked examples that fade", one: "First a full example, then one with the last steps left to you, then a full problem.",
    body: "Worked examples raise mathematics results by about half a standard deviation across 55 studies. Adding prompts to explain each step to yourself made them work less well, so the app does not ask for that. Help that suits a beginner can get in the way of someone who knows the material, so examples are folded away once you have them.",
    rules: [["well", "Start new math from worked examples."], ["well", "No forced self-explanation on every example."], ["prom", "Take support away as skill grows."], ["judg", "The accuracy levels at which it fades."]],
    src: "Barbieri, Miller-Cotto, Clerjuste & Chawla, Educational Psychology Review 2023; Kalyuga, Ayres, Chandler & Sweller, Educational Psychologist 2003." },
  { id: "difficulty", title: "Harder now, better later", one: "Practice that feels fluent is a poor guide to what you will remember.",
    body: "What you can do at the end of a session and what you have learned are different things, and conditions that slow you down today, such as spacing and mixing, often help later. That is why the app trusts the review weeks later, not the feeling during practice.",
    rules: [["well", "Judge learning by a later test."]],
    src: "Soderstrom & Bjork, Perspectives on Psychological Science 2015." },
  { id: "feedback", title: "Feedback after a miss", one: "A miss shows the working, comes back in the same session, and returns sooner.",
    body: "Feedback helps most when it shows how to close the gap, not only that there is one. Every drill shows the full working after a miss and asks the item again a little later.",
    rules: [["well", "Show how, not just right or wrong."], ["judg", "Asking again two questions later."]],
    src: "Hattie & Timperley, Review of Educational Research 2007." },
  { id: "homework", title: "Homework is practice", one: "An hour of homework replaces an hour of course practice.",
    body: "Homework is varied problems with a deadline, which is what the drills are for. So its minutes come out of the course's drills first, and only what you needed help with comes back, as a short retry from memory. Those retries follow the spacing evidence. The numbers around them are choices.",
    rules: [["prom", "Retry only what gave you trouble, spaced out."], ["judg", "No extra drills from 45 minutes of homework, 10 minutes at most for other reviews, and retries after about 2 days and a week."]],
    src: "Cepeda et al. 2006 for the spacing. The rest is a judgment call." },
  { id: "quant", title: "Mental math", one: "One short block: right first, then fast, mostly on what is weak.",
    body: "Practice makes you better at what you practise. How far it carries to other work depends on how alike the two are, so do not expect mental math to raise general intelligence or to improve unrelated skills by itself. That is why about once a week the block uses realistic numbers: growth, multiples, chances and expected value.",
    rules: [["prom", "Practise on numbers like the ones you will meet."], ["judg", "Blocks of 10 to 15 minutes, never right after math and never last at night, and 85% right before a timed game."]],
    src: "Barnett & Ceci, Psychological Bulletin 2002; Logan 1988." },
  { id: "apply", title: "Learn, drill, use", one: "Every skill has a place where the knowledge has to be used.",
    body: "Knowing a rule and using it somewhere new are different, and transfer depends on how the two situations differ. So poker has a graded table, chess an opponent, Swedish scripted conversations and dictation, and mathematics timed sets. Mistakes made there come back as practice.",
    rules: [["prom", "Practise close to the real conditions."]],
    src: "Barnett & Ceci, Psychological Bulletin 2002." },
  { id: "sleep", title: "Sleep first", one: "Study never takes time from sleep.",
    body: "Two meta-analyses of studies from 1970 to 2020 found that a night without sleep before learning hurts memory clearly (0.62) and a night without it after learning hurts it somewhat (0.28). The authors also warn of publication bias and small studies. These are whole nights lost, so the cost of one short hour is not known.",
    rules: [["well", "Protect the night before and after learning."], ["judg", "How long the wind-down and the buffer after training are. Reading at night fits your schedule; it is not proven better."]],
    src: "Newbury, Crowley, Rastle & Tamminen, Psychological Bulletin 2021; Rasch & Born, Physiological Reviews 2013." },
  { id: "day", title: "The shape of a day", one: "School first, then Swedish and Quant with a few protected minutes each, then one game, then reading.",
    body: "The order is your choice, not a finding. The app works out the best hours from your own accuracy by time of day once there are at least 300 answers to go by. Until then it uses the first good window after waking.",
    rules: [["judg", "The 3 hour limit, on normal days and in season, and the smaller limits on hockey and heavy days."], ["judg", "15 to 20 minutes for Swedish, 10 to 15 for Quant, and one of the two on a tight day."], ["judg", "Breaks of 10 and 15 minutes, and two new lessons a day at most, three when a course is behind its pace."], ["judg", "Lessons a week: three in Swedish and Quant, two in chess and poker. Piled-up reviews slow a course to one a week, and stop it only while one has waited a week."], ["judg", "How long a review may wait: after 3 days it goes ahead of anything optional, and after 7 it gets a few minutes on any day."], ["judg", "Meal times, minutes of travel, the fixed routine on class days, and nothing new the day before an exam and the day itself."], ["judg", "The tiredness question: from 4 up, a third less optional work the next day."]],
    src: "No study sets these numbers. Change them in Calendar, Settings." },
  { id: "personal", title: "Personal review timing", one: "Off by default. It sets each gap from your own record on that item.",
    body: "It follows the published FSRS formulas with their default settings: each item has a stability, which is the number of days until your chance of recalling it falls to 90%. Duolingo's researchers showed that a model fitted to review records can predict recall better than fixed boxes. Whether it does so for you is what the comparison in Settings is for.",
    rules: [["prom", "Timing reviews from the record of each item."], ["judg", "A target of 90%."]],
    src: "Settles & Meeder, ACL 2016; the open FSRS project's published algorithm (version 5)." },
  { id: "measure", title: "Measure the skill, not the hours", one: "Each level is worked out from what you can do, and it can go down.",
    body: "Poker's level is the quality of your last hundred decisions, chess's the engine's grade of your moves, and a language's is words known, grammar passed and applied scores. Streaks and XP reward showing up. The Progress page asks whether the plan works: what you still recall after 30 days or more, and what it cost.",
    rules: [["well", "Judge by a delayed test, not by the session."], ["judg", "How each level is weighted."]],
    src: "Soderstrom & Bjork 2015." }
];

if (typeof module !== "undefined") module.exports = { METHOD: METHOD, METHOD_LABELS: METHOD_LABELS };
