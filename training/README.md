# How the letter checker was made

`src/recogniser.js` answers one question for every letter, number and shape: could this ink fairly be one? It runs on the tablet in under a millisecond and sends nothing anywhere.

**What it learned from**

- 7,440 letters and numbers written with a pen by 60 people: UJI Pen Characters (Version 2) by Prat, Castro, Llorens, Marzal and Vilar, 2008, [CC BY 4.0](https://doi.org/10.24432/C5FG8S). The scripts read it from the UCI repository. It is not copied here.
- The shapes Lexi teaches, and other shapes schools teach (`forms.mjs`).
- Both of those rewritten with a shaky, leaning, squeezed or hurried hand, so it learns that these are still right.
- Things that are not right: letters facing the other way, letters with a part missing, half letters, two letters run together, scribbles.

**How good it is**

Taught by 40 of the people and tested on the 20 it had never seen, on 2,480 letters and numbers:

| | right ones accepted | wrong ones accepted |
| --- | --- | --- |
| small letters | 94.2% | 0.40% |
| capitals | 91.6% | 0.22% |
| numbers | 96.3% | 0.19% |

Most of the right ones it refused are joined-writing shapes, which Lexi doesn't teach. The version in the app then learned from all 60.

**What this doesn't show.** These writers were not described as children. Children's writing will be different, so the numbers will be too. That test still has to be done, with children and a teacher or therapist.

**Do it again** (needs Python with numpy and torch, about five minutes)

```bash
for s in 1 2 3 4 5 6; do node training/data.mjs /tmp/a$s 70000 $s trn & done; node training/data.mjs /tmp/test 20000 99 tst; wait
python3 training/train.py /tmp/a1,/tmp/a2,/tmp/a3,/tmp/a4,/tmp/a5,/tmp/a6 /tmp/test /tmp/heldout.mjs
node training/check.mjs /tmp/heldout.mjs
```

For the version in the app, use `all` instead of `trn` and write to `src/recogniser.weights.js`.
