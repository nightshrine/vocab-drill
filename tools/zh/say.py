"""単語・例文を Kokoro に読ませる形にする。単語は単独で読ませると声調が崩れるので、文の中で間をあけて言わせて切り出す"""
import numpy as np

from tts import SR, syllables, trim
from zh import align, phonemes, spoken

HEADS = ["ㄊㄚ1/ㄕ我1", "ㄋㄧ3/ㄊㄧㄥ1", "ㄇㄞ3ㄌ阳3"]    # 他说，___，这个词。 / 你听，___，这个词。 / 买两___这个词。
WAYS = [(0, ","), (0, "/"), (1, ","), (1, "/"), (2, "")]    # どの前置きで、間をあけるか続けるか（1 つ目でうまくいかないときに変える）


NEXT = {4: "ㄊㄚ1/ㄕ我1."}                          # 4 声の後ろ。4 声を続けない。前の語に音が混ざらないよう、息の子音で始まるもの
NEXT_ELSE = "ㄓㄜ4ㄍㄜ5/ㄘㄭ2."


def word(V, voice, han, py, speed=0.9, way=0, after=None):
    al = align(han, py)
    T, body = spoken(al), phonemes(al)[:-1]
    h, b = WAYS[way]
    ph = HEADS[h] + b + body + b + (after or NEXT.get(T[-1], NEXT_ELSE))
    w, t = V.say(ph, voice, speed)
    S = syllables(ph, t)
    sy = S[2:2 + len(T)]
    x, s0 = trim(w, *edges(w, S[1], sy, S[2 + len(T)]))
    return pad(x), T, [[round(q - s0 + 0.04, 3) for q in z] for z in sy]


def edges(w, before, sy, after, step=0.005):
    """語の始めと終わり。拍の時刻は子音の出だしより遅れることがあるので、前後の静かな所まで広げて切る"""
    n = int(step * SR)
    e = np.array([np.sqrt(np.mean(w[i:i + n] ** 2)) for i in range(0, len(w) - n, n)])
    quiet = e[int(sy[0][0] / step):int(sy[-1][2] / step)].max() * 0.012
    # 始め: 最初の母音から後ろ向きに見て、前の語の母音までの間で 60 ミリ秒続けて静かな所。弱い子音（s・f・h）の途中の短い無音では切らない
    i, stop, m = int(sy[0][1] / step), int((before[1] + before[2]) / 2 / step), 12
    run = [k for k in range(stop + m, i) if e[k - m + 1:k + 1].max() < quiet * 1.6]
    s = run[-1] - 4 if run else stop + int(np.argmin(e[stop:i]))
    s = max(s, i - 60)
    # 終わり: 最後の拍の終わり近くから先で、初めて静かになる所
    j, stop = int(max(sy[-1][1] + 0.05, sy[-1][2] - 0.06) / step), int(after[1] / step)
    run = [k for k in range(j, stop) if e[k] < quiet]
    z = run[0] if run else j + int(np.argmin(e[j:stop]))
    return s * step - 0.01, (z + 1) * step + (0.02 if run else 0)


def sentence(V, voice, han, py, speed=0.9):
    al = align(han, py)
    ph = phonemes(al)
    w, t = V.say(ph, voice, speed)
    x, s0 = trim(w)
    return pad(x), spoken(al), [[round(q - s0 + 0.04, 3) for q in z] for z in syllables(ph, t)]


def pad(x):
    """前後に短い無音を付け、大きさをそろえる"""
    z = np.zeros(int(0.04 * SR), dtype=np.float32)
    return np.concatenate([z, x * (0.82 / max(1e-6, np.abs(x).max())), z])
