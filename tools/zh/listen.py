#!/usr/bin/env python3
"""出来た録音を音声認識で聞き取り、読みが拼音どおりかを確かめる。
使い方: python tools/zh/listen.py <音声認識モデルのフォルダ (sherpa-onnx の SenseVoice)> [出力 json]
聞き取った漢字を拼音に直し、カードの拼音（声調は除く）と比べる。声調は tools/zh/shapes.mjs が見る。tools/record.py も同じ聞き取りを使う"""
import concurrent.futures as cf
import difflib
import json
import os
import re
import subprocess
import sys
import threading
import unicodedata

import numpy as np
import sherpa_onnx
from pypinyin import Style, lazy_pinyin

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = threading.local()
FINALS = re.compile(r"[^a-zü]")


def plain(py):
    s = unicodedata.normalize("NFD", py.lower())
    s = "".join(c for c in s if c not in "\u0300\u0301\u0304\u030c")
    return FINALS.sub("", unicodedata.normalize("NFC", s))


def hear(models, path):
    if not hasattr(HERE, "r"):
        HERE.r = sherpa_onnx.OfflineRecognizer.from_sense_voice(
            model=f"{models}/model.int8.onnx", tokens=f"{models}/tokens.txt", num_threads=1, language="zh", use_itn=False)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], check=True, capture_output=True, stdin=subprocess.DEVNULL).stdout
    x = np.frombuffer(raw, np.float32)
    x = np.concatenate([np.zeros(4800, np.float32), x, np.zeros(4800, np.float32)])
    s = HERE.r.create_stream()
    s.accept_waveform(16000, x)
    HERE.r.decode_stream(s)
    return s.result.text


def clean(s):
    return re.sub(r"[^\u4e00-\u9fff]", "", s)


def distance(kind, han, py, text):
    """聞き取った文と元の文の違い（0 = 同じ）。字が同じか、声調を除いた拼音が同じなら 0"""
    a, b = clean(han), clean(text)
    if kind == "e":                              # 文の終わりに足されがちな語気の字は数えない。児化の「儿」の書き方も見ない
        b = re.sub("[呢了吗哦啊嗯吧的呀]$", "", b) if b[:-1] == a else b
        a, b = a.replace("儿", ""), b.replace("儿", "")
    if a == b:
        return 0
    want, got = plain(py), plain("".join(lazy_pinyin(b, style=Style.NORMAL, v_to_u=True)))
    if kind == "e":                              # 同じ字のところは、読み方の数え方の違い（谁 shéi / shuí など）を見ない
        m = difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes()
        bits = [(a[i:j], b[k:l]) for op, i, j, k, l in m if op != "equal"]
        say = lambda t: plain("".join(lazy_pinyin(t, style=Style.NORMAL, v_to_u=True)))
        de = lambda x, y: set(x + y) <= set("的地得") and len(x) == len(y) and re.search(r"(^|[^a-zü])de([^a-zü]|$)|[a-z]de([^a-zü]|$)", py)   # 的・地・得 は同じ音
        return round(sum(max(len(x), len(y)) for x, y in bits if say(x) != say(y) and not de(x, y)) / len(a), 3)
    return 0 if want == got else round(1 - difflib.SequenceMatcher(None, want, got, autojunk=False).ratio(), 3) or .001


def main():
    models = sys.argv[1]
    clips = json.load(open(os.path.join(ROOT, "build/zh/clips.json"), encoding="utf-8"))
    names = [n for n in clips if os.path.exists(os.path.join(ROOT, "site/zh/audio", n))]
    with cf.ThreadPoolExecutor(8) as ex:
        texts = list(ex.map(lambda n: hear(models, os.path.join(ROOT, "site/zh/audio", n)), names))
    out, same = [], {"w": [0, 0], "r": [0, 0], "e": [0, 0]}
    for n, text in zip(names, texts):
        kind, han, py = clips[n]
        far = distance(kind, han, py, text)
        same[kind][1] += 1
        same[kind][0] += not far
        if far:
            out.append({"kind": kind, "han": han, "py": py, "heard": text, "far": far, "name": n})
    out.sort(key=lambda r: (r["kind"], -r["far"]))
    if len(sys.argv) > 2:
        json.dump(out, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(f"聞いた {len(names)} / {len(clips)} 本。拼音と同じ: 語 {same['w']}、似た語 {same['r']}、文 {same['e']}")


if __name__ == "__main__":
    main()
