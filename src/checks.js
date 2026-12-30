/* ============================================================
   SMALL QUESTIONS on what each poker lesson says, one idea each.
   They sit in the lesson as "Check yourself"; the drills carry the
   same ideas into reviews.
   # lesson id
   question :: right answer :: wrong :: wrong >> why
   test/sb_checks.test.js reads them all.
   ============================================================ */
var PK_CHECKS = (function(text){
  var out = {}, at = null;
  text.split("\n").forEach(function(l){
    l = l.trim(); if(!l) return;
    if(l.charAt(0) === "#"){ at = out[l.slice(1).trim()] = []; return; }
    var w = l.split(">>"), p = w[0].split("::").map(function(x){ return x.trim(); });
    at.push([p[0], p[1], p.slice(2), (w[1] || "").trim()]);
  });
  return out;
})(`
# ladder
Which beats a straight? :: A flush :: Three of a kind :: Two pair >> A flush is rarer.
Full house against flush. Who wins? :: The full house :: The flush >> Rarer wins.
What decides the order of the hands? :: How rare they are :: The size of the cards >> The rarer the hand, the higher it ranks.
# read
How many cards make your hand at the end? :: The best five of seven :: Your two and any three :: All seven >> You may use two, one or none of your own.
The board is A K Q J 10 of mixed suits, with no flush possible. Who wins? :: Everyone splits :: Whoever holds an ace :: Whoever has a pair >> The board is the best hand for everyone.
Must you use both of your own cards? :: No :: Yes >> The best five count, wherever they come from.
# shape
Who acts last on the flop, turn and river? :: The button :: The big blind :: The small blind >> That is what makes the button the best seat.
How many betting rounds are there? :: Four :: Three :: Five >> Preflop, flop, turn, river.
Where do you play more hands? :: In position :: Out of position >> Acting last, you see what the others do first.
# rules
The big blind is $2 and someone raises to $6. What is the smallest next raise? :: To $10 :: To $8 :: To $12 >> The last raise was $4, so add at least $4.
Nobody has bet this round. Which can you do? :: Check :: Call :: Raise >> There is nothing to call or raise yet.
Which round has no new card before it? :: Preflop :: Flop :: River >> It is played on your two cards alone.
# seats
Who acts first before the flop at a six-handed table? :: UTG :: The small blind :: The button >> The seat left of the big blind.
Who acts first after the flop, if still in? :: The small blind :: UTG :: The button >> The button goes last.
From which seat do you open the most hands? :: The button :: UTG :: HJ >> The later the seat, the more hands.
# prob
How many starting hands are there? :: 1,326 :: 169 :: 2,652 >> 52 × 51 / 2. The 169 are the types.
You hold a pair. How often does the flop bring a set or better? :: About 1 in 8.5 :: About 1 in 3 :: About 1 in 17 >> 1 in 17 is how often you are dealt a pair.
Hits are hard to count. What do you do? :: Count misses and subtract from 1 :: Guess :: Double the hits >> The misses are often one simple product.
# combos
How many combos of AA are there? :: 6 :: 4 :: 12 >> Four aces, taken two at a time.
How many combos of AK suited? :: 4 :: 12 :: 16 >> One for each suit.
How many combos of AK in all? :: 16 :: 12 :: 6 >> 4 suited and 12 offsuit.
# removal
You hold one ace. How many combos of AA are left for him? :: 3 :: 6 :: 1 >> Three aces left, taken two at a time.
There is a king on the board. How many combos of KK are left? :: 3 :: 6 :: 2 >> Three kings are left.
What do you do before you count his range? :: Remove every card you can see :: Add your own hand >> Cards you see cannot be in his hand.
# price
The pot is 100 and he bets 50. What equity do you need to call? :: 25% :: 33% :: 50% >> 50 / (100 + 50 + 50).
He bets the pot. What do you need? :: 33% :: 25% :: 50% >> 1 / 3: you pay one to win a final pot of three.
Which pot do you divide by? :: The pot after your call :: The pot before his bet >> Your call is part of what you win.
# outs
A flush draw on the flop. How many outs? :: 9 :: 8 :: 4 >> 13 of the suit, and you see 4 of them.
9 outs with one card to come. About how often do you hit? :: 19% :: 35% :: 9% >> 35% is with two cards to come.
An inside straight draw. How many outs? :: 4 :: 8 :: 9 >> One rank fills it.
# decide
What do you work out first when facing a bet? :: The price :: Your exact equity >> The price tells you how exact the equity has to be.
You need 25% and have 35%. What do you do? :: Call :: Fold >> More than the price asks for.
You need 33% and have 19%, with no more betting. What do you do? :: Fold :: Call >> The price is too high.
# ev
What is the EV of folding, counted from now? :: Zero :: What you have put in :: Minus the pot >> Chips already in the pot are not yours any more.
You call 50 to make a final pot of 200, with 30% equity. What is the EV? :: +10 :: +60 :: −10 >> 0.30 × 200 − 50.
A good call lost. How do you judge it? :: By its EV :: By the result >> One hand says almost nothing.
# fold
You bluff half the pot. How often must he fold? :: 33% :: 50% :: 25% >> 50 / (100 + 50), with no equity when called.
You bluff the pot. How often must he fold? :: 50% :: 33% :: 67% >> You risk one to win one.
You have some equity when called. What does that do to the folds you need? :: You need fewer :: You need more :: Nothing >> Sometimes you win anyway.
# implied
When do draws gain most from money still to come? :: Deep stacks and loose opponents :: Short stacks :: Careful opponents >> There must be money left, and someone willing to pay it.
He is all-in. How much can you win later? :: Nothing :: Another bet >> Only the raw price counts.
Implied odds let you call with what? :: Less equity than the price asks :: Only made hands >> Later bets make up the gap.
# shapes
A higher pair against a lower pair, all-in preflop. About how often does it win? :: 80% :: 55% :: 95% >> The lower one has two outs plus a little.
A pair against two higher cards. About how often does the pair win? :: 55% :: 70% :: 80% >> The coin flip.
AK against AQ. About how often does AK win? :: 74% :: 55% :: 90% >> Domination: the queen is the way out.
# rfi
Everyone folds to you and your hand is in the chart. What do you do? :: Raise :: Limp :: Wait >> Never open by just calling.
Roughly how much do you open from UTG? :: 17% :: 46% :: 5% >> 46% is the button.
Roughly how much do you open from the button? :: 46% :: 17% :: 90% >> The latest seat, the most hands.
# threebet
You 3-bet as a pure bluff. How often must he fold? :: Usually 60 to 70% :: Usually 30% :: Always >> You risk more than there is to win.
You opened to 2.5 and face a 3-bet to 8, blinds folded with 1.5 in. How much do you add to call? :: 5.5 :: 8 :: 10.5 >> 8 − 2.5: only the difference.
What price do you usually get against a 3-bet? :: 25 to 35% :: 10% :: 50% or more >> (3-bet − open) over the final pot.
# spr
What is SPR? :: Stack behind divided by the pot :: Pot divided by the bet :: Stack in big blinds >> Measured on the flop.
SPR is 2 and you have top pair. What does that suggest? :: You can go all-in :: You must fold :: Keep the pot tiny >> With little behind, one pair is enough.
SPR is 15. What do you want before all the money goes in? :: Two pair or better :: Any pair :: Any draw >> Big pots deep need big hands.
# blockers
What makes a good card for a bluff? :: It removes hands that would call :: It removes hands that would fold :: It is high >> Fewer calling hands, more folds.
You hold the ace of the flush suit and no flush. What does he not have? :: The nut flush :: Any flush :: A pair >> You hold the card it needs.
Your card blocks the hands he would fold. How is the bluff? :: Worse :: Better :: The same >> You took away folds.
# counting
He has 12 value combos and 6 bluffs. How often do you win with a bluff catcher? :: 33% :: 50% :: 25% >> 6 of 18.
A river call feels impossible. What do you do? :: Count his combos :: Trust the feeling >> There are only a few combos to count.
You win 33% and need 25%. What do you do? :: Call :: Fold >> More than the price.
# akq
In the AKQ game, what do you do with a king when it is on you to bet? :: Check :: Bet >> Better hands call and worse ones fold.
Which hand is the bluff? :: The queen :: The king :: The ace >> It can only win if he folds.
Facing a bet with a queen, what do you do? :: Fold :: Call >> It beats nothing he can have.
# indiff
What does an equilibrium strategy promise? :: You cannot be exploited :: You win the most possible >> It is a floor. More comes from leaving it against weak players.
At equilibrium, what is a bluff catcher's EV of calling, compared with folding? :: The same :: Higher :: Lower >> The bettor bluffs just enough to make it so.
A player bluffs too much. What should you do? :: Call more :: Fold more :: Nothing >> That is leaving the balance on purpose.
# alpha
You bet the pot on the river. What share of your bets should be bluffs? :: 1/3 :: 1/4 :: 1/2 >> 1 / (1 + 2): the price he gets.
You bet half the pot. What share should be bluffs? :: 1/4 :: 1/3 :: 1/2 >> 0.5 / (1 + 1).
You bet bigger. What happens to your share of bluffs? :: It goes up :: It goes down :: It stays >> He gets a worse price, so you can bluff more.
# mdf
He bets half the pot. How much of your range do you defend? :: 67% :: 50% :: 33% >> 1 / 1.5.
He bets the pot. How much do you defend? :: 50% :: 67% :: 33% >> 1 / 2.
Does raising count as defending? :: Yes :: No, only calling >> Anything but folding.
# sizing
What do you choose first? :: The size :: The range >> The size sets how many bluffs belong in it.
You bet the pot with 10 value combos. How many bluffs go with them? :: 5 :: 10 :: 3 >> Two value hands for each bluff.
Which size lets you bluff more often? :: The bigger one :: The smaller one >> Half pot 1/4, pot 1/3.
# eqr
Out of position, how much of your equity do you collect, as a rule? :: Less than all of it :: All of it :: More than all of it >> R is below 1.
You need 30% and your R is 0.75. How much raw equity do you need? :: 40% :: 30% :: 22.5% >> 30 / 0.75.
In position, how can you call? :: A little lighter :: A little tighter >> You collect more of your equity.
# cbet
You c-bet half pot as a pure bluff. How often must he fold? :: More than 33% :: More than 50% :: More than 25% >> 0.5 / 1.5.
The board favours your range. How do you bet? :: Small and often :: Rarely and big :: Never >> You have the edge almost everywhere.
The board favours the caller. What do you do more? :: Check :: Bet big >> He has more of the strong hands.
# geo
What does geometric sizing keep the same on each street? :: The share of the pot you bet :: The number of chips you bet :: His range >> So the last bet is exactly all-in.
SPR 4 with two streets left. What size gets it all in? :: The pot each time :: Half pot each time :: Twice the pot each time >> Pot 1, bet 1, pot 3, bet 3: that is 4.
SPR 13 over three streets? :: The pot each time :: Half pot each time >> 1 + 3 + 9 = 13.
# multi
Which street carries more bluffs? :: The turn :: The river >> Some of the turn's bluffs give up on the river.
Pot bets on turn and river. What share of the turn bets are bluffs? :: 56% :: 33% :: 25% >> 1/3 + 2/3 × 1/3.
And on the river, with a pot bet? :: 33% :: 56% :: 50% >> The ordinary quota for one street.
# jam
Which two things pay for an all-in? :: Folds, and equity when called :: Folds only :: Luck >> The folds make up for the times you are behind.
Your stack gets shorter. How do you shove? :: Wider :: Tighter >> You risk less to win the same blinds.
You shove and everyone folds. What do you win? :: The pot as it stood :: Your own stack :: Nothing >> That is the first part of the sum.
# icm
You double your chips in a tournament. What happens to their dollar value? :: It less than doubles :: It doubles :: It more than doubles >> Each extra chip is worth a little less.
You are near the money. How do you play a close gamble? :: Avoid it :: Take it >> Losing costs more than winning brings.
Per chip, whose stack is worth more dollars? :: The short one :: The big one >> Big stacks are worth less than their chips say.
# value
What makes a bet a value bet? :: More worse hands call than better ones :: You have a strong hand :: He may fold >> Strength is judged against the hands that call.
Only better hands would call. What do you do? :: Check :: Bet >> A bet can only lose more.
How do you pick the size? :: The one that earns the most in total :: The one that is called most >> Size times how often worse hands pay it.
# defend
You are in the big blind against a raise to 2.5, small blind folded. How much do you add? :: 1.5 :: 2.5 :: 1 >> You have 1 in already.
Which hand defends better, with the same raw equity? :: The suited, connected one :: The offsuit one >> It collects more of its equity.
Why cut your equity in the big blind? :: You play out of position :: The pot is small >> R is below 1.
# narrow
Where does his range start? :: Wide, then it shrinks with each action :: At one hand you guess >> Never put him on a single hand.
He calls the flop. What do you do with his range? :: Drop what would have folded or raised :: Leave it as it was :: Add more hands >> Keep the hands that would take that action.
May a hand you dropped on the flop come back on the river? :: No :: Yes >> Each street works on what was left.
# table
Which order do you work in? :: Price, equity, stacks, act :: Act, price, equity :: Stacks, equity, price >> The same every time.
Price and equity are within a point or two. What do you do? :: Pick one and move on :: Keep calculating >> Close decisions cost almost nothing either way.
What do the stacks add to the price? :: What can still be won or lost later :: Nothing >> That is implied odds.
# tstat
What makes a winrate more believable? :: More hands, or less swing :: A bigger last session >> t = winrate × √(n/100) / sd.
You play four times as many hands at the same winrate. What happens to t? :: It doubles :: It quadruples :: It stays >> It grows with the square root.
Your t is 0.8. What do you know? :: Not much yet :: You are a winner >> About 2 is the usual line.
# sample
Half the winrate. How many more hands to prove it? :: Four times :: Twice :: The same >> The square of the ratio.
What does it take to prove a good winrate? :: Hundreds of thousands of hands :: A thousand hands :: A good month >> The swings are far larger than the edge.
Your swings are twice as large. How many hands do you need? :: Four times as many :: Twice as many >> The square again.
# ror
You double the bankroll. What happens to the risk of ruin? :: It is squared, so it falls fast :: It halves :: It stays >> 10% becomes 1%.
You have no edge and play forever. How likely is ruin? :: Certain :: One half :: Unlikely >> Without an edge no bankroll is enough.
Which lowers the risk of ruin? :: A larger edge :: Larger swings :: Higher stakes >> Edge and bankroll work for you, variance against you.
# kelly
What does Kelly divide the edge by? :: The variance :: The bankroll :: The number of hands >> f* = edge / variance.
Why bet half or a quarter of Kelly? :: You do not know your edge exactly :: It grows faster >> Betting above the true Kelly is what hurts.
You have no edge. What does Kelly say? :: Bet nothing :: Bet small >> Zero over anything is zero.
# bayes
He can have 6 combos of AA and 6 of KK. You hold a king. What is more likely now? :: AA :: KK :: Both the same >> Only 3 combos of KK are left.
What is your own hand to you? :: Evidence about his :: No information about his >> The cards you hold are not in his hand.
3 combos of KK and 6 of AA. How likely is AA? :: 67% :: 50% :: 33% >> 6 of 9.
# update
You have seen a player fold twice in two hands. What do you do? :: Move your estimate a little :: Assume they always fold :: Ignore it >> Two hands weigh very little.
Where do you start against a stranger? :: At the baseline :: At the last player you met >> Then let the evidence move you.
What gives a read more weight? :: More hands seen :: How sure you feel >> The weight is the sample size.
# deviate
He folds far too much to river bets. What do you do? :: Bluff more :: Bluff less :: Call more >> The read is real, so use it.
He never bluffs. What do you do with your bluff catchers? :: Fold them :: Call with them >> There is nothing to catch.
The read turns out to be wrong. Where do you go? :: Back to the baseline :: Further the same way >> Equilibrium is the fallback.
`);

if(typeof module !== "undefined") module.exports = { PK_CHECKS:PK_CHECKS };
