#!/usr/bin/env python3
"""多音字（行・长・了 など）が、録音の中でカードの拼音どおりに読まれているかを確かめる。
使い方: python tools/zh/readings.py <sherpa-onnx-kws-zipformer-wenetspeech のフォルダ> [出力 json]
音から声調つきの拼音を直接書き起こすモデルを使う（漢字を経由しないので、多音字の読み違いが分かる）
このモデルには癖があり、长 cháng・得 děi・只 zhī・教 jiāo・种 zhòng・地 de は、正しく読まれていても文の中では多いほうの読みで書くことがある。
★が出たら、その音節だけを切り出して聞かせるか、わざと別の読みで作った音と比べて決める（2026-12-26 に全部そうして、録音は拼音どおりと確かめた）"""
import collections
import concurrent.futures as cf
import difflib
import glob
import json
import os
import subprocess
import sys
import threading
import unicodedata

import numpy as np
import sherpa_onnx

from zh import align, spoken

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = threading.local()
INITIALS = set("b p m f d t n l g k h j q x zh ch sh r z c s y w".split())
TONES = {"\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4}


def hear(models, path):
    if not hasattr(HERE, "r"):
        one = lambda n: glob.glob(os.path.join(models, n + "-epoch-12-avg-2-chunk-16-left-64.onnx"))[0]
        HERE.r = sherpa_onnx.OnlineRecognizer.from_transducer(tokens=os.path.join(models, "tokens.txt"), encoder=one("encoder"),
                                                              decoder=one("decoder"), joiner=one("joiner"), num_threads=1, decoding_method="modified_beam_search")
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], check=True, capture_output=True, stdin=subprocess.DEVNULL).stdout
    x, z = np.frombuffer(raw, np.float32), np.zeros(8000, np.float32)
    s = HERE.r.create_stream()
    s.accept_waveform(16000, np.concatenate([z, x, z, z]))
    s.input_finished()
    while HERE.r.is_ready(s):
        HERE.r.decode_stream(s)
    out, head = [], ""
    for t in HERE.r.tokens(s):                     # 声母と韻母 → (声調なしの拼音, 声調)
        t = t.strip().lower()
        if t in INITIALS:
            head = t
            continue
        d = unicodedata.normalize("NFD", t)
        base = unicodedata.normalize("NFC", "".join(c for c in d if c not in TONES))
        out.append((head + base, next((TONES[c] for c in d if c in TONES), 5)))
        head = ""
    return out


def main():
    models = sys.argv[1]
    clips = json.load(open(os.path.join(ROOT, "build/zh/clips.json"), encoding="utf-8"))
    al = {n: align(c[1], c[2]) for n, c in clips.items()}
    read = collections.defaultdict(collections.Counter)
    for n, c in clips.items():
        for x in al[n]:
            if len(x[0]) == 1:
                read[x[0]][x[1].replace("v", "ü")] += 1
    tone = collections.defaultdict(set)
    for n in clips:
        for x in al[n]:
            tone[x[0]].add((x[1], x[2]))
    # 読みが 2 つ以上あり、軽声だけの違い・一と不の変化でないもの
    poly = {h for h, v in tone.items() if len(h) == 1 and h not in "一不" and (len({b for b, _ in v}) > 1 or len({t for _, t in v if t != 5}) > 1)}
    names = [n for n, c in clips.items() if c[0] == "e" and any(x[0] in poly for x in al[n])]
    with cf.ThreadPoolExecutor(6) as ex:
        heard = list(ex.map(lambda n: hear(models, os.path.join(ROOT, "site/zh/audio", n)), names))
    out, count = [], collections.defaultdict(lambda: [0, 0])
    for n, h in zip(names, heard):
        want = [(x[1].replace("v", "ü"), t) for x, t in zip(al[n], spoken(al[n]))]
        pair = {}
        for op, i, j, k, m in difflib.SequenceMatcher(None, [w[0] for w in want], [g[0] for g in h], autojunk=False).get_opcodes():
            if op in ("equal", "replace"):
                pair.update({a: h[b] for a, b in zip(range(i, j), range(k, m))})
        for i, x in enumerate(al[n]):
            if x[0] not in poly:
                continue
            key, got = x[0] + " " + want[i][0] + str(x[2]), pair.get(i)
            count[key][1] += 1
            others = {(b.replace("v", "ü"), t) for b, t in tone[x[0]]} - {(want[i][0], x[2])}
            if got and got[0] == want[i][0] and not (got in others and got[1] != want[i][1] and want[i][1] != 5):
                count[key][0] += 1
            else:
                out.append({"char": key, "heard": got, "other": got in others, "han": clips[n][1], "py": clips[n][2], "all": " ".join(b + str(t) for b, t in h)})
    print(f"多音字 {len(poly)} 字を含む文 {len(names)} 本")
    print("  ".join(f"{k} {a}/{b}" for k, (a, b) in sorted(count.items())))
    for r in sorted(out, key=lambda r: not r["other"]):
        print("★別の読み" if r["other"] else "  聞き違い", r["char"], r["heard"], r["han"], "|", r["all"])
    if len(sys.argv) > 2:
        json.dump(out, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=0)


if __name__ == "__main__":
    main()
