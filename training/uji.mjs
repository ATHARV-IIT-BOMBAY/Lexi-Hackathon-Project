// Reads UJI Pen Characters (Version 2) straight from the UCI repository: 60 people writing every letter and number twice.
// Prat, Castro, Llorens, Marzal and Vilar (2008), CC BY 4.0, https://doi.org/10.24432/C5FG8S. Nothing is saved or shipped.
const SOURCE = 'https://archive.ics.uci.edu/ml/machine-learning-databases/uji-penchars/version2/ujipenchars2.txt';

/** @returns {Promise<{letter: string, writer: string, strokes: number[][][]}[]>} writers starting "tst" are the ones kept back for testing */
export async function readUji() {
  const answer = await fetch(SOURCE);
  if (!answer.ok) throw new Error(`Could not read ${SOURCE}: ${answer.status}`);
  const samples = [];
  for (const line of (await answer.text()).split(/\r?\n/)) {
    const word = line.match(/^\s*WORD\s+(\S+)\s+(\S+)-\d+/);
    if (word) samples.push({ letter: word[1], writer: word[2], strokes: [] });
    const points = line.match(/^\s*POINTS\s+\d+\s+#\s+(.*)$/);
    if (points) {
      const n = points[1].trim().split(/\s+/).map(Number);
      samples.at(-1).strokes.push(Array.from({ length: n.length / 2 }, (_, i) => [n[i * 2], n[i * 2 + 1]]));
    }
  }
  return samples;
}
