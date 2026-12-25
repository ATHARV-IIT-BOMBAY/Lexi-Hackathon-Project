"""Records everything Lexi says, in one voice, into the one file the app plays from.

  uv venv --python 3.11 v && uv pip install --python v/bin/python mlx-audio faster-whisper soundfile        (a Mac with Apple silicon, and ffmpeg)
  v/bin/hf download mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit --local-dir model
  node training/voice/lines.mjs > lines.txt
  v/bin/python training/voice/record.py lines.txt src/voice.bin

The voice is the sample voice.wav. Qwen3-TTS (Apache 2.0) made it from a description, so it copies no real person: "A warm, soft and smooth
American woman's voice, in her thirties. She speaks slowly, clearly and kindly, like a patient teacher talking to a young child, with a gentle
smile in her voice."
A speech recogniser listens to every clip. When a word, the letter, the length or the tone is wrong, the line is recorded again, and the best take
stays. Takes and what was heard in them are kept in takes/, so a stopped run goes on where it was.

The file: 4 bytes with the length of the index, the index as JSON {sentence: [start, length]}, then the MP3s.
"""
import concurrent.futures, json, os, re, struct, subprocess, sys
import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
SAMPLE = HERE + '/voice.wav'
SAMPLE_TEXT = ("Hello. Take the snail for a walk along the letter. C is for cat. Start near the top, and curve back around. Now you write B. "
               "That looks like D. Watch how B goes. That's B! We did it together.")
RATE, ROUNDS, AT_ONCE = 24000, 6, 24
ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

# --- What is written in the app, and what the voice reads: B for the letter b, twelve for 12, and zed for children outside America. ---
LETTER = re.compile(r"(?<![\w’'])(?:[B-HJ-Zb-z]|A(?= is\b|[.,?!]| goes| again| another)|a(?= is for\b|[.,?!:]| goes\b| again\b)|I(?! can\b))(?![\w’'-])")
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()


def number(n):
    return ONES[n] if n < 20 else 'twenty' + ('-' + ONES[n - 20] if n > 20 else '')


def spoken(text, zed=False):
    t = LETTER.sub(lambda m: 'Zed' if zed and m.group() in 'zZ' else m.group().upper(), text.replace('’', "'"))
    t = re.sub(r'\d+', lambda m: number(int(m.group())), t)
    t = t[0].upper() + t[1:]
    t = t.replace('Y is for', 'Why is for')  # it reads Y as "ee" at the start of a sentence, six times out of six
    return t if t[-1] in '.?!' else t + '.'


def jobs(path):
    for text in open(path, encoding='utf-8').read().splitlines():
        yield text, spoken(text)
        if any(m.group() in 'zZ' for m in LETTER.finditer(text)):
            yield 'zed ' + text, spoken(text, True)


# --- Recording ---
def record(lines, folder, take):
    """Reads many lines at once. lines: {number: text}."""
    os.makedirs(folder, exist_ok=True)
    todo = sorted((i for i in lines if not os.path.exists(f'{folder}/{i}.wav')), key=lambda i: len(lines[i]))
    if not todo:
        return
    import mlx.core as mx
    from mlx_audio.tts.utils import load_model
    global voice
    if 'voice' not in globals():
        mx.set_cache_limit(1 << 29)  # or it takes most of the computer's memory
        voice = load_model('model')
        # Two seconds of the sample are enough as a run-up when a clip becomes sound. All of it, every time, took longer than everything else.
        run_up = type(voice)._decode_icl_generated_codes
        type(voice)._decode_icl_generated_codes = lambda self, new, ref: run_up(self, new, ref[:, :, -25:])
    mx.random.seed(1000 * take + len(todo))
    for k in range(0, len(todo), AT_ONCE):
        part = todo[k:k + AT_ONCE]
        for r in voice.batch_generate([lines[i] for i in part], ref_audio=SAMPLE, ref_text=SAMPLE_TEXT, lang_code='english',
                                      temperature=0.7 if take < 4 else 0.9, max_tokens=160):
            sf.write(f'{folder}/{part[r.sequence_idx]}.wav', np.array(r.audio), RATE)
        mx.clear_cache()
        print(f'take {take}: {k + len(part)} of {len(todo)}', flush=True)


# --- Listening ---
ALONE = re.compile(r"(?<![\w'-])(?:[A-Z]|Zed)(?![\w'-])")  # a letter's name, but not the word a
ARTICLE = re.compile(r'A (letter|flower|butterfly|little)')
LIKE = {'ladybird': 'lady bird', 'ladybug': 'lady bug', 'yoyo': 'yo yo', 'its': "it's", 'lets': "let's", 'thats': "that's"}


def letters_in(text):
    return [m for m in ALONE.finditer(text) if not (m.group() == 'A' and ARTICLE.match(text[m.start():]))]


def plain(s):
    s = re.sub(r'\d+', lambda m: number(int(m.group())) if int(m.group()) < 30 else m.group(), s.lower().replace('’', "'"))
    return [y for w in re.sub(r"[^a-z' ]", ' ', s.replace('-', ' ')).split() for y in LIKE.get(w, w).split()]


def same_words(heard, text):
    """The words around a letter have to be right. The letter itself may be written down as bee or sea."""
    m, h = letters_in(text), plain(heard)
    if not m:
        return h == plain(text)
    a, b = plain(text[:m[-1].start()]), plain(text[m[-1].end():])
    return len(a) + len(b) < len(h) <= len(a) + len(b) + 2 and h[:len(a)] == a and (not b or h[-len(b):] == b)


def speech(x):
    """A clip without the silence around it, the longest pause inside it, and how loud the voice is."""
    n = RATE // 100
    e = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same'))
    on = np.flatnonzero(e > max(0.004, e.max() * 0.02))
    if len(on) < 2:
        return x[:1], 9, 1
    a, b = max(0, on[0] - 3 * n), min(len(x), on[-1] + 9 * n)
    return x[a:b].copy(), np.diff(on).max() / RATE, np.sqrt(np.mean(x[a:b][e[a:b] > e.max() * 0.1] ** 2))


def pitch(x):
    y, found = x[::2], []
    for i in range(0, len(y) - 600, 360):
        a = y[i:i + 600] - y[i:i + 600].mean()
        if (a ** 2).mean() > 5e-5:
            r = np.correlate(a, a, 'full')[599:]
            k = 30 + r[30:100].argmax()
            if r[k] > 0.55 * r[0]:
                found.append(RATE / 2 / k)
    return float(np.median(found)) if found else 0


class Listener:
    def __init__(self):
        from faster_whisper import WhisperModel
        from faster_whisper.audio import pad_or_trim
        from faster_whisper.tokenizer import Tokenizer
        self.m, self.fill = WhisperModel('small.en', device='mps', compute_type='default'), pad_or_trim
        self.t = Tokenizer(self.m.hf_tokenizer, False)
        self.start = [*self.t.sot_sequence, self.t.no_timestamps]
        self.abc = [self.t.encode(' ' + c)[0] for c in ABC]

    def __call__(self, clip, text):
        x, pause, _ = speech(clip)
        y = np.interp(np.arange(0, len(x), RATE / 16000), np.arange(len(x)), x).astype(np.float32)
        f = self.m.feature_extractor(np.concatenate([y, np.zeros(4000, np.float32)]))
        frames, sound = min(3000, f.shape[-1]), self.m.encode(self.fill(f, 3000))
        ids = self.m.model.generate(sound, [self.start], beam_size=1, max_length=60, suppress_blank=False)[0].sequences_ids[0]
        heard, letter = self.t.decode(ids).strip(), None
        words = same_words(heard, text)
        if m := letters_in(text):
            # The sentence up to the letter is given. How likely is each of the 26 letters as the next word? The right one has to win clearly.
            before = self.t.encode(' ' + text[:m[-1].start()].rstrip()) if m[-1].start() else []
            steps = self.m.model.generate(sound, [self.start + before], beam_size=1, max_length=2 * len(self.start + before) + 4,
                                          return_logits_vocab=True, suppress_blank=False, suppress_tokens=[])[0].logits
            steps = steps[0] if isinstance(steps[0], (list, tuple)) else steps
            odds = np.array(steps[len(before)])[self.abc]
            k = ABC.index(m[-1].group()[0])
            letter = [ABC[int(odds.argmax())], round(float(odds[k] - np.delete(odds, k).max()), 1)]
        if not words:
            # It may have written down another word that sounds the same, such as son for sun.
            right, other = (float(np.log(np.maximum(self.m.model.align(sound, self.t.sot_sequence, [t], [frames])[0].text_token_probs[:len(t)], 1e-9)).sum())
                            for t in (self.t.encode(' ' + s) for s in (text, heard)))
            words = right > other - 2.5
        return dict(heard=heard, words=bool(words), letter=letter, sec=round(len(x) / RATE, 2), pause=round(float(pause), 2), hz=round(pitch(x)))


def choose(lines, notes):
    """The best take of every line, and what is still wrong with it."""
    size = np.array([len(lines[i]) for i, _ in notes])
    a, b = np.polyfit(size, np.array([n['sec'] for n in notes.values()]), 1)
    tone = np.median([n['hz'] for n in notes.values() if n['hz']])
    best = {}
    for (i, take), n in notes.items():
        off = abs(np.log(n['sec'] / max(0.45, a * len(lines[i]) + b)))
        high = (n['hz'] or tone) / tone
        wrong = [w for w, bad in dict(words=not n['words'], letter=n['letter'] and n['letter'][1] < 0.8, length=off > 0.42, pause=n['pause'] > 0.75,
                                      tone=not 0.78 < high < 1.32).items() if bad]
        score = -6 * (not n['words']) + (min(4, n['letter'][1]) if n['letter'] else 2) - 3 * off - 3 * (n['pause'] > 0.75) - 4 * abs(np.log(high))
        if i not in best or score > best[i][0]:
            best[i] = (score, take, wrong, n['heard'])
    return best


# --- Packing ---
def mp3(file):
    x, _, loud = speech(sf.read(file, dtype='float32')[0])
    x *= min(6.0, 0.085 / loud)
    if np.abs(x).max() > 0.9:
        x = np.tanh(x / 0.9) * 0.9
    x[:192] *= np.linspace(0, 1, 192)
    x[-1200:] *= np.linspace(1, 0, 1200)
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k',
                           '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], input=x.astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout


if __name__ == '__main__':
    J = list(jobs(sys.argv[1]))
    lines = {i: text for i, (_, text) in enumerate(J)}
    notes = {tuple(map(int, k.split('/'))): n for k, n in (json.load(open('takes/notes.json')) if os.path.exists('takes/notes.json') else {}).items()}
    listen, again = None, lines
    for take in range(1, ROUNDS + 1):
        record({i: lines[i] for i in again}, f'takes/{take}', take)
        listen = listen or Listener()
        for n, i in enumerate(again):
            if (i, take) not in notes:
                notes[i, take] = listen(sf.read(f'takes/{take}/{i}.wav', dtype='float32')[0], lines[i])
            if n % 200 == 199:
                print(f'take {take}: {n + 1} heard', flush=True)
        json.dump({f'{i}/{t}': n for (i, t), n in notes.items()}, open('takes/notes.json', 'w'))
        best = choose(lines, notes)
        again = [i for i in lines if best[i][2]]
        print(f'after take {take}: {len(lines) - len(again)} of {len(lines)} lines are right', flush=True)
        if not again:
            break
    for i in again:
        print('  still:', lines[i], '| heard:', best[i][3], best[i][2])
    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        sounds = list(pool.map(mp3, (f'takes/{best[i][1]}/{i}.wav' for i in lines)))
    index, body = {}, b''
    for (key, _), sound in zip(J, sounds):
        index[key] = [len(body), len(sound)]
        body += sound
    head = json.dumps(index, ensure_ascii=False, separators=(',', ':')).encode()
    open(sys.argv[2], 'wb').write(struct.pack('<I', len(head)) + head + body)
    print(len(index), 'clips,', round((len(head) + len(body)) / 1e6, 1), 'MB')
