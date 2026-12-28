"""Exact timing, on this machine: when every word is spoken (WhisperX) and where the beats of a song fall (librosa).
Runs in .venv-sync and stays open: one JSON request per line in, one JSON answer per line out."""
import json, os, sys, warnings
warnings.filterwarnings('ignore')
HERE = os.path.dirname(os.path.abspath(__file__)); MODELS = os.path.join(HERE, 'models', 'align')
OUT = os.fdopen(os.dup(1), 'w'); os.dup2(2, 1)  # libraries print to stdout; answers keep a channel of their own
cache = {}

def words(q):
    """The script is known, so nothing is guessed: each letter of it is laid on the sound where the model hears it."""
    import numpy as np
    import whisperx.alignment as A
    A.nltk_load = lambda *_: type('Whole', (), {'span_tokenize': staticmethod(lambda t: [(0, len(t))])})()  # sentences are already split; no download
    lang = q.get('lang', 'en')
    if lang not in cache:
        os.makedirs(MODELS, exist_ok=True); cache[lang] = A.load_align_model(lang, 'cpu', model_dir=MODELS)
    model, meta = cache[lang]; x = np.fromfile(q['pcm'], np.float32); dur = len(x) / 16000; text = ' '.join(q['words'])
    r = A.align([dict(start=0., end=dur, text=text)], model, meta, x, 'cpu')['word_segments']
    return dict(words=[dict(word=w['word'], start=float(w.get('start', -1)), end=float(w.get('end', -1)), score=float(w.get('score', 0))) for w in r])

def beats(q):
    """Beats followed through the whole song, so a tempo that drifts or changes is still met."""
    import librosa, numpy as np
    x = np.fromfile(q['pcm'], np.float32); sr = 22050; hop = 256
    if len(x) < sr * 2 or np.abs(x).max() < 1e-4: return dict(bpm=None, beats=[], onsets=[], steady=0)
    S = np.abs(librosa.stft(x, n_fft=1024, hop_length=hop)); L = np.log1p(100 * S[librosa.fft_frequencies(sr=sr, n_fft=1024) < 180] / S.max()); low = np.r_[0, np.maximum(0, np.diff(L, axis=1)).mean(0)]
    env = librosa.onset.onset_strength(y=x, sr=sr, hop_length=hop); env = env / (env.std() + 1e-9) + low / (low.std() + 1e-9)  # the drum counts as much as everything above it, or the hi-hats between beats win
    tempo = librosa.feature.tempo(onset_envelope=env, sr=sr, hop_length=hop, aggregate=None, std_bpm=1.0, ac_size=8.0); f = librosa.beat.beat_track(onset_envelope=env, sr=sr, hop_length=hop, bpm=tempo, trim=False)[1]
    b = librosa.frames_to_time(f, sr=sr, hop_length=hop); on = librosa.onset.onset_detect(onset_envelope=env, sr=sr, hop_length=hop, backtrack=False); s = env[on] if len(on) else np.array([])
    gap = np.diff(b); strong = on[s >= np.percentile(s, 60)] if len(s) else on
    at = env[np.clip(f, 0, len(env) - 1)] if len(f) else np.array([0]); k = int(np.argmax([at[i::4].sum() for i in range(4)])) if len(f) >= 8 else 0  # the loudest of every four beats starts the bar
    return dict(bpm=round(float(60 / np.median(gap)), 2) if len(gap) else None, steady=round(float(1 - min(1, 4 * np.std(gap) / np.median(gap))), 3) if len(gap) > 2 else 0, clear=round(float(at.mean() / (env.mean() + 1e-9)), 2),
                beats=[round(float(t), 3) for t in b], bar=k, onsets=[round(float(t), 3) for t in librosa.frames_to_time(strong, sr=sr, hop_length=hop)][:600])

for line in sys.stdin:
    if not line.strip(): continue
    q = json.loads(line)
    try: a = dict(words=words, beats=beats)[q['do']](q)
    except Exception as e: a = dict(error=f'{type(e).__name__}: {e}'[:400])
    OUT.write(json.dumps(dict(id=q['id'], **a)) + '\n'); OUT.flush()
