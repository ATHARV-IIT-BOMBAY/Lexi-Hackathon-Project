"""Records every line with Kokoro, an open neural voice (Apache 2.0), into one file the app can play from.

  uv venv --python 3.11 v && uv pip install --python v/bin/python kokoro "torch<2.9"
  node training/voice/lines.mjs > lines.txt
  v/bin/python training/voice/record.py lines.txt src/voice.bin        (needs ffmpeg)

The file: 4 bytes with the length of the index, the index as JSON {sentence: [start, length]}, then the MP3s.
"""
import json, re, struct, subprocess, sys
import numpy as np

VOICE, RATE, SPEED = 'af_heart', 24000, 0.88
# Letters are spelled in sounds, or a lone b may come out as a sigh. Z is "zee" in America and "zed" nearly everywhere else.
SOUND = dict(a='ˈA', b='bˈi', c='sˈi', d='dˈi', e='ˈi', f='ˈɛf', g='ʤˈi', h='ˈAʧ', i='ˈI', j='ʤˈA', k='kˈA', l='ˈɛl', m='ˈɛm', n='ˈɛn', o='ˈO', p='pˈi',
             q='kjˈu', r='ˈɑɹ', s='ˈɛs', t='tˈi', u='jˈu', v='vˈi', w='dˈʌbᵊlju', x='ˈɛks', y='wˈI', z='zˈi')
LETTER = re.compile(r"(?<![\w’'])(?:[B-HJ-Zb-z]|A(?= is\b|[.,?!]| goes| again| another)|a(?= is for\b|[.,?!:]| goes\b| again\b)|I(?! can\b))(?![\w’'-])")


def spell(text, zed=False):
    def one(m):
        l = m.group().lower()
        return f'[{m.group()}](/{"zˈɛd" if zed and l == "z" else SOUND[l]}/)'
    return LETTER.sub(one, text.replace('’', "'"))


def record(pipe, text, zed=False):
    wav = np.concatenate([np.asarray(r.audio) for r in pipe(spell(text, zed), voice=VOICE, speed=SPEED)])
    loud = np.flatnonzero(np.abs(wav) > 0.01)
    wav = wav[max(0, loud[0] - 700): loud[-1] + 1900]
    wav = wav * min(4.0, 0.075 / np.sqrt(np.mean(wav ** 2)))
    return np.clip(wav, -0.98, 0.98)


def mp3(wav):
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '24k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'],
                          input=wav.astype('<f4').tobytes(), stdout=subprocess.PIPE, check=True).stdout


def jobs(path):
    for text in open(path, encoding='utf-8').read().splitlines():
        yield text, text, False
        if any(m.group() in 'zZ' for m in LETTER.finditer(text)):
            yield 'zed ' + text, text, True


def start():
    global pipe
    import torch
    from kokoro import KPipeline
    torch.set_num_threads(2)
    pipe = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M')


def clip(job):
    key, text, zed = job
    return key, mp3(record(pipe, text, zed))


if __name__ == '__main__':
    from multiprocessing import Pool
    index, body = {}, b''
    with Pool(4, start) as pool:
        for key, sound in pool.imap(clip, jobs(sys.argv[1]), 8):
            index[key] = [len(body), len(sound)]
            body += sound
            if len(index) % 200 == 0:
                print(len(index), flush=True)
    head = json.dumps(index, ensure_ascii=False, separators=(',', ':')).encode()
    open(sys.argv[2], 'wb').write(struct.pack('<I', len(head)) + head + body)
    print(len(index), 'lines,', round((len(head) + len(body)) / 1e6, 1), 'MB')
