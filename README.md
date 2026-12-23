# Lexi

Handwriting practice at a snail's pace, for children who find letters hard. Made for tablets, with a finger or a stylus.

Lexi is a snail. Its trail shows how each letter is made. The child traces it, copies it, then writes it from memory. Lexi looks at how it was written and gives one small tip, such as "That looks like d. Watch how b goes."

## For children

- **Today's walk:** five letters, with the tricky ones first.
- **My garden:** every letter written from memory grows something. b is a bee, t is a tree. Children can add their own drawings.
- **Letter hunt:** find one letter among the ones it gets mixed up with.
- **Listen and write:** hear a letter or word, then write it with nothing to copy.
- Capitals, numbers, shapes and words, including the child's own name.

No scores, coins, timers or ads.

## For parents, teachers and therapists

- What goes wrong with each letter, in plain words, beside the child's first and latest writing. Tap to replay the strokes.
- Choose the letters for the next walk, and add your own spelling words.
- Print a writing page or the report.
- Left-handed layout. Word lists in English, Spanish, French, German and Italian. Instructions are in English.

## Privacy

There is no account and no server. Names and writing stay in the browser on that device. "Save a copy" makes a backup file.

Lexi is for practice. It can't diagnose dyslexia or dysgraphia. How strict the letter checker is has not yet been tuned with children.

## Run it

```bash
npm install
npm run dev
```

Open the address it prints and choose **Look around with an example child** to see a few weeks of made-up practice.

```bash
npm test        # letter checker and saved data
npm run build
```

## How it works

React and Vite, with letters and pictures drawn as SVG. No AI service is used while it runs.

- `src/letters.js`: the strokes of every letter, in the order they are taught
- `src/judge.js`: compares a child's strokes with the letter, its lookalikes and its mirror image
- `src/store.js`: what Lexi remembers, and how it picks what to practise

Fonts: Andika and Grandstander, both under the SIL Open Font License.

---

<div align="center">
  <b>Built with ❤️ by Team CI for the Youth Code x AI Hackathon (2026)</b><br>
  <i>This project is open-source under the MIT License.</i>
</div>
