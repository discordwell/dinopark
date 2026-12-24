"""The night's spoken lines (R239): src/core/data/speech.ts said by a local open voice model, Kokoro 82M (Apache 2.0).

    node tools/voice/lines.ts > lines.json
    python tools/voice/make.py lines.json OUT --model kokoro.onnx --voices voices.bin [--only you.hurt] [--sheet sheet.csv]
        --seconds src/core/data/speechSeconds.ts

Needs kokoro-onnx, numpy, soundfile and lame. Nobody here can hear a line, so it is chosen by what can be measured: each is
read three times (another pace, another cut of its pauses, another mix of voices), and the reading kept is the one nearest what
the speaker should be at night: how long it takes, how little the pitch sings (a presenter's sings), how it falls away at the
end, how much breath is in it. The words are never changed, only where they rest. `--sheet` writes every reading's numbers.

What leaves here is dry: the radio's band, the closeness of your own voice and a guard's distance are the engine's
(src/game/sound/speech.ts). Your own voice is hushed here: the buzz of the throat is taken out by linear prediction and breath put
in its place by `hush`, since a frightened person at night does not speak up.
"""
import argparse, csv, json, os, re, subprocess, sys, tempfile
import numpy as np
import soundfile as sf

RATE = 24000

# Who speaks with what: a mix of the model's voices (weights), the pace, and how it is worked on afterwards.
# `sing` is the pitch's spread aimed at, semitones; `pace` syllables a second aimed at.
CAST = {
    'you':    dict(mix=[('am_michael', .62), ('af_nicole', .38)], speeds=(.86, .92, .8), hush=.72, sing=1.6, pace=3.6),
    'rescue': dict(mix=[('am_adam', .5), ('am_onyx', .5)], speeds=(1.06, 1.0, 1.12), hush=0, sing=2.2, pace=5.0),
    0: dict(mix=[('am_onyx', 1)], speeds=(.98, 1.05, .92), hush=.12, sing=1.8, pace=4.2),
    1: dict(mix=[('am_fenrir', .75), ('am_puck', .25)], speeds=(1.05, 1.12, .98), hush=.15, sing=2.0, pace=4.8),
    2: dict(mix=[('af_sarah', .8), ('af_nicole', .2)], speeds=(1.0, 1.06, .94), hush=.12, sing=2.0, pace=4.6),
    3: dict(mix=[('bm_george', 1)], speeds=(.94, 1.0, .88), hush=.12, sing=1.8, pace=4.0),
    4: dict(mix=[('af_kore', .7), ('bf_emma', .3)], speeds=(1.0, 1.06, .95), hush=.12, sing=2.0, pace=4.6),
    5: dict(mix=[('bm_lewis', .8), ('am_echo', .2)], speeds=(.96, 1.02, .9), hush=.12, sing=1.8, pace=4.2),
}


# Names the model misreads, spelled as they are said.
SAID = {'Reyes': 'Rayess', 'Lindqvist': 'Lindkvist', 'Okafor': 'Okkafor'}


def readings(text):
    """The same words, resting in three places."""
    for name, said in SAID.items():
        text = text.replace(name, said)
    return [text, text.replace('. ', '... ').replace(', ', '... ', 1), text.replace(': ', '. ').replace('. ', ', ', 1) if text.count('. ') > 1 else text.rstrip('.!') + ('!' if '!' in text else '...')]


def syllables(text):
    n = 0
    for w in text.lower().split():
        v = 0
        last = False
        for c in w:
            now = c in 'aeiouy'
            v += now and not last
            last = now
        if w.rstrip('.,!?:').endswith('e') and v > 1:
            v -= 1
        n += max(1, v)
    return n


def pitch(a):
    """Hz of each 10 ms where the throat buzzes, 0 where it does not."""
    n, hop = int(.04 * RATE), int(.01 * RATE)
    lo, hi = int(RATE / 420), int(RATE / 65)
    out = []
    top = np.max(np.abs(a)) + 1e-9
    for i in range(0, len(a) - n, hop):
        w = a[i:i + n] * np.hanning(n)
        if np.max(np.abs(w)) < .04 * top:
            out.append(0.)
            continue
        f = np.fft.rfft(w, 2 * n)
        r = np.fft.irfft(np.abs(f) ** 2)[:hi + 1]
        k = lo + int(np.argmax(r[lo:hi]))
        out.append(RATE / k if r[k] > .42 * r[0] else 0.)
    return np.array(out)


def envelope(a, hop=.02):
    h = int(hop * RATE)
    return np.array([np.sqrt(np.mean(a[i:i + h] ** 2) + 1e-12) for i in range(0, max(1, len(a) - h), h)])


def trimmed(a):
    e = np.abs(a) > .012 * np.max(np.abs(a))
    i = np.flatnonzero(e)
    pad = int(.03 * RATE)
    return a[max(0, i[0] - pad): i[-1] + pad] if len(i) else a


def lpc(x, order):
    r = np.correlate(x, x, 'full')[len(x) - 1:len(x) + order]
    a, e = np.array([1.]), r[0] * 1.0001 + 1e-9
    for i in range(order):
        k = -np.dot(a, r[i + 1:0:-1][:len(a)]) / e
        a = np.append(a, 0) + k * np.append(a, 0)[::-1]
        e *= 1 - k * k
    return a, max(e, 1e-12)


def hushed(a, share, rng):
    """Breath through the same mouth in place of `share` of the throat's buzz."""
    n, hop, order = 720, 180, 26
    win = np.hanning(n)
    out = np.zeros(len(a) + n)
    norm = np.zeros(len(a) + n)
    pre = np.append(a[0], a[1:] - .94 * a[:-1])
    for i in range(0, len(a) - n, hop):
        x = pre[i:i + n] * win
        c, e = lpc(x, order)
        noise = rng.standard_normal(n) * np.sqrt(e / n * 1.0)
        # Run the noise through the mouth's filter.
        y = np.zeros(n)
        mem = np.zeros(order)
        spec = np.fft.rfft(noise * win, 2 * n) / np.fft.rfft(c, 2 * n)
        y = np.fft.irfft(spec)[:n]
        g = np.sqrt(np.sum(x ** 2) / (np.sum(y ** 2) + 1e-12))
        out[i:i + n] += y * g * win
        norm[i:i + n] += win ** 2
    w = out[:len(a)] / np.maximum(norm[:len(a)], .2)
    # Undo the tilt taken off, but not all of it: a hush is thin below.
    b = np.zeros_like(w)
    m = 0.
    for i in range(len(w)):
        m = w[i] + .72 * m
        b[i] = m
    b *= np.sqrt(np.mean(a ** 2) / (np.mean(b ** 2) + 1e-12))
    return (1 - share) * a + share * b * 1.1


def measured(a, text):
    f = pitch(a)
    v = f[f > 0]
    e = envelope(a)
    third = max(1, len(e) // 4)
    return dict(
        seconds=len(a) / RATE,
        pace=syllables(text) / max(.2, len(a) / RATE),
        hz=float(np.median(v)) if len(v) else 0.,
        sing=float(np.std(12 * np.log2(v / np.median(v)))) if len(v) > 4 else 0.,
        voiced=len(v) / max(1, len(f)),
        falls=float(20 * np.log10(np.mean(e[-third:]) / np.mean(e[:third]))),
    )


def worth(m, who, kind):
    """How far a reading is from its speaker at night: less is better."""
    pace = who['pace'] * (1.25 if kind == 'shout' else 1)
    sing = who['sing'] * (1.8 if kind == 'shout' else 1)
    away = abs(np.log(m['pace'] / pace)) * 2 + abs(m['sing'] - sing) * .35
    # A line that ends as strongly as it began is being read out; a shout does not fall.
    return away + max(0, m['falls'] - (-2 if kind != 'shout' else 6)) * .12


def main():
    p = argparse.ArgumentParser()
    p.add_argument('lines')
    p.add_argument('out')
    p.add_argument('--model', required=True)
    p.add_argument('--voices', required=True)
    p.add_argument('--only')
    p.add_argument('--sheet')
    p.add_argument('--all', help='a folder for every reading, as wav')
    p.add_argument('--seconds', help='src/core/data/speechSeconds.ts')
    o = p.parse_args()
    from kokoro_onnx import Kokoro
    k = Kokoro(o.model, o.voices)
    os.makedirs(o.out, exist_ok=True)
    rows, table = [], {}
    for line in json.load(open(o.lines)):
        if o.only and not line['id'].startswith(o.only):
            continue
        who = CAST[line['by']]
        kind = line['id'].split('.')[0]
        style = sum(w * k.get_voice_style(v) for v, w in who['mix'])
        best = None
        for i, (text, speed) in enumerate(zip(readings(line['text']), who['speeds'])):
            if kind == 'shout':
                speed *= 1.12
            a, rate = k.create(text, voice=style.astype(np.float32), speed=speed, lang='en-gb' if any(v.startswith('b') for v, _ in who['mix'][:1]) else 'en-us')
            assert rate == RATE
            a = trimmed(np.asarray(a, dtype=np.float64))
            m = measured(a, line['text'])
            if kind == 'shout':
                # A raised voice is higher and thinner: played a tenth faster, its lows taken down.
                x = np.arange(0, len(a) - 1, 1.1)
                a = np.interp(x, np.arange(len(a)), a)
                a = np.append(a[0], a[1:] - .55 * a[:-1])
            hush = who['hush'] if kind not in ('shout',) else 0
            if hush:
                a = hushed(a, hush, np.random.default_rng(7 + i))
            a = a / np.max(np.abs(a)) * .82
            score = worth(m, who, kind)
            rows.append(dict(id=line['id'], reading=i + 1, score=round(score, 3), **{q: round(v, 2) for q, v in m.items()}))
            if o.all:
                os.makedirs(o.all, exist_ok=True)
                sf.write(os.path.join(o.all, f"{line['id']}-{i + 1}.wav"), a, RATE)
            if best is None or score < best[0]:
                best = (score, i, a)
        _, i, a = best
        next(r for r in rows if r['id'] == line['id'] and r['reading'] == i + 1)['kept'] = 'kept'
        with tempfile.NamedTemporaryFile(suffix='.wav') as w:
            sf.write(w.name, a, RATE, subtype='PCM_16')
            subprocess.run(['lame', '--quiet', '-m', 'm', '-b', '48', '--resample', '24', w.name, os.path.join(o.out, line['id'] + '.mp3')], check=True)
        table[line['id']] = round(len(a) / RATE, 2)
        print(line['id'], i + 1, table[line['id']])
    if o.sheet:
        with open(o.sheet, 'w', newline='') as f:
            w = csv.DictWriter(f, ['id', 'reading', 'kept', 'score', 'seconds', 'pace', 'hz', 'sing', 'voiced', 'falls'])
            w.writeheader()
            w.writerows(rows)
    if o.seconds:
        # Asked for a few of them, the rest keep theirs.
        if o.only and os.path.exists(o.seconds):
            table = {**{i: float(v) for i, v in re.findall(r"'([^']+)': ([\d.]+)", open(o.seconds).read())}, **table}
        with open(o.seconds, 'w') as f:
            f.write('/** Written by tools/voice/make.py: how long each recording in public/voice lasts, seconds. */\nexport const SPOKEN_SECONDS: Readonly<Record<string, number>> = {\n')
            f.writelines(f"  '{i}': {s},\n" for i, s in table.items())
            f.write('}\n')


main()
