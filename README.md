# Lexi

Handwriting practice at a snail's pace, for children who find letters hard. Made for tablets, with a finger or a stylus.

![The same d written for b, in the old Lexi and the new one](docs/before-after.jpg)

Lexi is a snail. Its trail shows how each letter is made. The child traces it, copies it, then writes it from memory. Lexi looks at what was written and gives one small tip, such as "That looks like d. Watch how b goes."

There is no account, no server, no scores, no ads. After the first visit it works without internet.

**Try it:** [lexi-handwriting.vercel.app](https://lexi-handwriting.vercel.app/#sam)

**Watch the film,** 2 minutes 34: where Lexi was, and what it is now. The film [in words](VIDEO_SCRIPT.md).

[![The launch film on YouTube](docs/film.jpg)](https://youtu.be/m1MZBNs2u9Q)

**What changed this week:** [PATCH_NOTES.md](PATCH_NOTES.md)

## See it in two minutes

**First, what changed:** open [old and new](https://lexi-handwriting.vercel.app/#old-and-new) and write one letter. The Lexi of 12 October and today's Lexi both answer, side by side.

1. Open [Lexi](https://lexi-handwriting.vercel.app) and choose **Look around with an example child**, or add `#sam` to the address to land there. Sam is made up. His b keeps coming out as d.
2. Tap the **b** and write a d next to it. Tap **I wrote it**.
3. Tap **Try again**, write a b, then write it once more from memory. Something grows.
4. Go back, open **Grown-ups**, answer the sum, and compare Sam's first writing with his latest.

Best on a tablet. A mouse works too.

## For children

- **Today's walk.** A few letters a day, chosen for this child, with the tricky ones near the start. It takes about five minutes. Stop at any time and carry on later the same day.
- **Watch, trace, copy, remember.** Help fades as a letter gets surer. After two misses, Lexi does it together with the child.
- **My garden.** Every small letter written from memory grows something: b is a bee, t is a tree. Tap it to see your first one and your latest one. There is room for drawings and notes too.
- **Listen and write.** Hear a letter or a word and write it with nothing to copy.
- **Letter hunt.** Find one letter among the ones it gets mixed up with.
- Capitals, numbers, first shapes, words, and the child's own name.

## For parents, teachers and therapists

- What goes wrong with each letter in plain words, beside the child's first and latest writing, with dates. Tap any writing to watch how it was made.
- One page to print and share, or a writing page for paper.
- Choose the next letters and add this week's spelling words.
- Match the school's letter shapes, the size of the lines, the hand the child uses, and how careful Lexi should be.
- The alphabet from memory, then and now: what a child knows today, beside the first time.
- Several children on one tablet, up to a class of 14. Save a copy, open it on another tablet, or erase a child.

Word lists come in English, Spanish, French, German and Italian. Instructions are in English.

## What Lexi is not

Lexi is for practice between lessons. It can't diagnose dyslexia or dysgraphia, and it doesn't replace a teacher or an occupational therapist. **It has not been tried with children yet.** So nobody knows whether it improves handwriting, and the letter checker will sometimes be wrong. A grown-up can set it to be gentler.

## Privacy

Names, writing and settings stay in the browser on that device and are never sent anywhere. Lexi speaks with recordings that come with it. For names, your own words and other languages it uses only voices that live on the device, because some browsers offer voices that send every spoken word to a server.

On an iPad, add Lexi to the Home Screen. In a Safari tab, the iPad can erase saved writing after a week without a visit.

## Run it

Needs Node 20.19 or later.

```bash
npm install
npm run dev
```

```bash
npm test        # the letter checker, planning and saved data
npm run lint
npm run build   # a plain folder of files in dist/, for any web host
```

It is built for iPadOS 15.4 or later and Chrome 100 or later.

## How it works

React and Vite. Every letter and picture is drawn as SVG from a list of strokes.

| File | What it does |
| --- | --- |
| `src/letters.js` | the strokes of every letter, in the order they come up, with other schools' shapes |
| `src/recogniser.js` | a small neural network that says which letters a piece of writing could be, in under a millisecond on a laptop, without sending anything |
| `src/judge.js` | turns that into one of three answers: yes, yes with a tip, or not yet and why |
| `src/sound.js` | plays the recorded voice in `src/voice.bin`, made by `training/voice/` |
| `src/plan.js` | chooses today's walk, how much help to give, and what to tell a grown-up |
| `src/store.js` | everything Lexi remembers, checked every time it is read |
| `src/screens/` | one file for each screen |
| `src/october/` | the scoring of 12 October, unchanged, for the page that compares old and new |

How the letter checker was trained and tested, and what that doesn't show: [training/README.md](training/README.md). `node training/old-and-new.mjs` counts how many wrong letters the old Lexi paid coins for and how many the new one accepts. With `people` at the end, it asks the old one about 1,040 real letters.

## Thanks

- Handwriting data: [UJI Pen Characters (Version 2)](https://doi.org/10.24432/C5FG8S) by Prat, Castro, Llorens, Marzal and Vilar, CC BY 4.0. It was used for training and is not copied here.
- Voice: [Qwen3-TTS](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base), an open speech model under the Apache 2.0 licence. The voice was made from a written description, so it copies no real person. The model was used to make the recordings and does not run in the app.
- Typefaces: [Andika](https://software.sil.org/andika/) by SIL, made for people learning to read, and [Grandstander](https://github.com/Etcetera-Type-Co/Grandstander) by Tyler Finck. Both under the SIL Open Font License.

By Team CI. First built for Youth Code x AI in June 2026, and rebuilt for Checkpoint x Lineage in December 2026. [MIT licence](LICENSE).
