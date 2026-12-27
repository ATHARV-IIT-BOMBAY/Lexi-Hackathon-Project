# Patch notes

**21 to 27 December 2026**, for the families, teachers and therapists who use Lexi.

**In short:** Lexi used to tell children that a backwards b was perfect. Now it notices, shows how b goes, and lets them try again. Nearly everything else was rebuilt around that, for tablets.

**See it yourself:** [write one letter](https://lexi-handwriting.vercel.app/#old-and-new), and the Lexi of 12 October and today's Lexi both answer, side by side. The October answer comes from its own scoring code, unchanged.

![The same d written for b, in the old Lexi and the new one](docs/before-after.jpg)

## Fixed

- **A d is no longer praised as a b.** We wrote a d right over the b it asked for. The old Lexi gave it 96 out of 100 and 15 coins: "Perfect execution! Your b is flawless." Given the very same d, it now says "That looks like d. Watch how b goes", and the snail writes a b over it.
- **The same goes for every other mix-up.** We wrote every small letter, neatly, in place of every other one: 650 swaps, in each version's own style of letters. The old scoring gave coins for 122 of them. The new Lexi accepts none. (`node training/old-and-new.mjs` counts it again.)
- **Right letters are no longer turned down.** We gave the old scoring 1,040 real letters by 20 people. It paid coins for 31% of the right ones. The new letter checker accepted 94%, before it had seen those people's writing. (`node training/old-and-new.mjs people`)
- **You can get in.** The old login had no way to sign up. Only a demo and ten made-up users worked. Now you type a first name and start.
- **You stay in.** Reloading the page used to put you back at the start. Now your letters are kept, and a walk can be finished later the same day.
- **You can see the letter.** The toolbar used to cover the bottom of it on a tablet.
- **You can hit the buttons.** About three in four buttons on the old writing screen were smaller than a child's fingertip. Now none are, and they work even with a thumb resting on the glass.

## New for children

- **Today's walk.** Three letters on the first day, a few more later on, about five minutes. Lexi starts with something the child knows, then brings back what keeps going wrong.
- **Watch, trace, copy, remember.** Four steps for a new letter, fewer as it gets surer. After two misses, Lexi puts dots under the pen and you do it together.
- **A garden.** Write a letter from memory and something grows. Remember it on another day and it gets a flower, then a butterfly. Tap it to see your first one next to your latest one. Already know the alphabet? Show Lexi once, and everything you know grows that same minute.
- **Listen and write.** Hear a letter or a word, and write it with nothing to copy.
- **Letter hunt.** Find every b among the d, p and q.
- **Words, checked letter by letter.** Write "bog" for "dog" and Lexi says which letter to look at.
- **Draw, or leave a note.** Both go in the garden.

## New for grown-ups

- **What goes wrong, in plain words.** "b looks like d, 6 of the last 8 tries", beside the child's first and latest writing. Tap any writing to watch how it was made.
- **The alphabet from memory, then and now.** Do it again every few weeks and compare.
- **Paper.** One page about the child to take to school or a therapist, and a writing page with today's letters.
- **Letters like at school.** Pick the shape your school teaches for y, k, f, q, v, w, I, J, 1, 4, 7 and 9, and whether letters end with a flick. A little line up into the letter, as some schools teach, is fine too.
- **Settings that matter:** left hand, how careful Lexi is, the size of the lines, a plain background.
- **Several children on one tablet**, a whole class if need be. A button hands it to the next child, and you can keep a copy or move it to another tablet.
- **For more people.** Lexi is built to work with larger text, high contrast, screen readers and black-and-white printers. Whatever it says is also written down, unless that would give away the answer.
- **No internet needed** after the first visit.

## Changed

- **Made for tablets.** Finger or stylus, on its side or upright. A resting palm no longer writes. The tablet's own Back button goes back a page.
- **One small tip instead of a score.** And only one at a time.
- **A new look.** Tall letters reach the sky, small ones sit in the grass, and tails go underground, so the picture itself shows where a letter belongs.
- **A warm voice.** Everything Lexi says in English is recorded beforehand with a natural computer voice, so it sounds the same on every tablet and works without internet. Only what can't be recorded beforehand, such as a child's own name, your own spelling words and the words in other languages, uses the tablet's own voice. Nothing that is said is sent anywhere.

## Taken out, and why

- **Scores, coins, the shop and streaks.** They paid children for wrong letters, and a low number is a poor thing to show a child who already finds this hard.
- **"AI-powered", "13 clinical metrics" and the dyslexia font.** They weren't true. The score was a fixed formula behind a pause made to look like thinking, and the font could not be switched on.
- **Made-up progress.** The demo's charts were random numbers that always went up. The example child, Sam, is introduced as made up, and every page for grown-ups says so.
- **Logins and passwords.** Nothing leaves the tablet, so nobody needs one.

## Not finished

- **No child has tried it yet.** That is the next step, together with a teacher or a therapist. Until then, treat its tips as tips.
- **Nobody has tested whether it improves handwriting.** Lexi is practice, not teaching. A parent who is also a clinician asked us about that on Reddit. The page for grown-ups said "How Lexi teaches", so we changed it.
- **It will sometimes be wrong.** The letter checker learned from the writing of 60 people. We taught it with 40 of them and tested it on the other 20: it accepted 94% of their small letters and 0.4% of wrong ones. Nothing says they were children, so expect it to be less sure with yours. If it is too strict, choose Gentle under Settings.
- **Not tested on a real iPad.** We used Safari's engine on a Mac, and Chrome with touch and pen. Nor with a real screen reader.
- **Instructions are only in English.** The word lists come in five languages.
- **No joined writing.**
