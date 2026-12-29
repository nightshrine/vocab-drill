"""Kokoro-82M-v1.1-zh で音素から声を作る（onnxruntime だけで動く）"""
import json
import os

import numpy as np
import onnxruntime as ort

SR = 24000


class Voice:
    def __init__(self, models, threads=2):
        o = ort.SessionOptions()
        o.intra_op_num_threads = threads
        o.log_severity_level = 3
        self.s = ort.InferenceSession(os.path.join(models, "kokoro-v1.1-zh.onnx"), o, providers=["CPUExecutionProvider"])
        self.v = np.load(os.path.join(models, "voices-v1.1-zh.bin"))
        self.vocab = json.load(open(os.path.join(models, "config.json"), encoding="utf-8"))["vocab"]

    def say(self, ph, voice, speed=0.9):
        """返すもの: 波形, 音素ごとの (始め, 終わり) 秒。voice は「zf_028」か、2 つの声を混ぜる「zf_028+zf_006*0.15」"""
        ids = [self.vocab[c] for c in ph]          # 知らない音素はここで止まる
        one, _, more = voice.partition("+")
        style = self.v[one][len(ids)]
        if more:
            other, part = more.split("*")
            style = (1 - float(part)) * style + float(part) * self.v[other][len(ids)]
        a, d = self.s.run(None, {"input_ids": np.array([[0, *ids, 0]], dtype=np.int64),
                                 "style": style.reshape(1, 256).astype(np.float32),
                                 "speed": np.array([speed], dtype=np.float32)})
        e = np.cumsum(np.asarray(d).reshape(-1)) * (len(a) / max(1, int(np.sum(d)))) / SR
        return a, [(float(e[i]), float(e[i + 1])) for i in range(len(ids))]


def syllables(ph, T):
    """音素ごとの時刻 → 音節ごとの (始め, 韻母の始め, 終わり)"""
    out, s = [], None
    for i, c in enumerate(ph):
        if c in "12345":
            k = i - 1 - (ph[i - 1] == "R")
            out.append((T[s][0], T[k][0], T[i][1]))
            s = None
        elif c in "/,.!?…:; ":
            s = None
        elif s is None:
            s = i
    return out


def trim(a, s0=None, s1=None, head=0.05, tail=0.12):
    """前後の無音を切って、音の大きさをそろえる"""
    w = np.abs(a)
    k = np.nonzero(w > w.max() * 0.01)[0]
    s0 = max(0, k[0] / SR - head) if s0 is None else max(0, s0)
    s1 = min(len(a) / SR, k[-1] / SR + tail) if s1 is None else min(len(a) / SR, s1)
    b = a[int(s0 * SR):int(s1 * SR)].copy()
    f, g = int(0.01 * SR), int(0.03 * SR)
    b[:f] *= np.linspace(0, 1, f)
    b[-g:] *= np.linspace(1, 0, g)
    return b, s0
