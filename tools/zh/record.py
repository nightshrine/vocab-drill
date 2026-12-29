#!/usr/bin/env python3
"""録音を作る。使い方: python tools/zh/record.py <Kokoro のフォルダ> <声> <SenseVoice のフォルダ> [並列の数]
build/zh/clips.json（tools/zh/cards.py が作る）を読み、site/zh/audio/ に mp3 を書く。もうあるもの（同じ声・同じ中身）は作らない。

1. 拼音から作った音素を Kokoro に渡す。漢字は渡さないので、多音字は必ずカードの拼音どおりに読む
2. 出来た音の高さを測り、声調の形になっているかを 1 音節ずつ見る（tools/zh/shapes.mjs）
3. 音声認識に聞き取らせて、拼音どおりに聞こえるかを見る（tools/zh/listen.py）
4. どちらかに落ちたものは、言わせ方や速さを変えて作り直し、いちばんよいものを採る"""
import concurrent.futures as cf
import hashlib
import json
import os
import shutil
import subprocess
import sys
import threading
import wave

import numpy as np

import listen
import say
from tts import SR, Voice

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WORD = [(0, .8), (2, .8), (0, .9), (1, .8), (2, .9), (3, .8), (0, .7), (1, .9), (2, .75), (4, .9), (4, .75)]   # (言わせ方 = say.WAYS の番号, 速さ)
WORD += [(2, .85, "+zf_006*0.15"), (0, .85, "+zf_006*0.3")]             # 最後の手段: 別の声を少し混ぜる（zf_028 は「坏」が「会」に聞こえる）
SENT = [(0, .9), (0, .84), (0, .96), (0, .8)]
HERE = threading.local()                                             # モデルはスレッドごとに 1 つ


def one(job):
    name, (kind, han, py), voice, turn, out, models = job
    if not hasattr(HERE, "v"):
        HERE.v = Voice(models, 2)
    V = HERE.v
    way, speed, *mix = (SENT if kind == "e" else WORD)[turn]
    voice += "".join(mix)
    x, tones, syl = say.sentence(V, voice, han, py, speed) if kind == "e" else say.word(V, voice, han, py, speed, way)
    p = os.path.join(out, f"{name[:-4].replace('/', '_')}.{turn}.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    return {"name": name, "kind": kind, "han": han, "py": py, "turn": turn, "wav": p, "tones": tones, "syl": syl}


def shapes(rows, work, ref):
    """声調の形が崩れた音節の番号を rows に書き足す"""
    n = 8
    parts = [rows[i::n] for i in range(n) if rows[i::n]]

    def go(k):
        a, b = os.path.join(work, f"in{k}.json"), os.path.join(work, f"out{k}.json")
        json.dump(parts[k], open(a, "w"))
        subprocess.run(["node", os.path.join(ROOT, "tools/zh/shapes.mjs"), a, b], check=True)
        return json.load(open(b))
    with cf.ThreadPoolExecutor(n) as ex:
        got = {(r["name"], r["turn"]): r["f"] for part in ex.map(go, range(len(parts))) for r in part}
    if ref is None:
        ref = float(np.mean([(f["a"] + f["m"] + f["z"]) / 3 for v in got.values() for f in v if f]))
    json.dump([{"f": got[r["name"], r["turn"]], "tones": r["tones"]} for r in rows], open(os.path.join(work, "judge.json"), "w"))
    res = subprocess.run(["node", os.path.join(ROOT, "tools/zh/shapes.mjs"), "judge", os.path.join(work, "judge.json"), str(ref)], check=True, capture_output=True, text=True)
    for r, bad in zip(rows, json.loads(res.stdout)):
        r["bad"] = bad
    return ref


def score(r):
    """小さいほどよい。0 なら合格。文は、声調の形が 15% まで崩れていてもよい（続けて話すと形が変わるため）"""
    tone = len(r["bad"]) / len(r["tones"])
    return round(r["far"] * 2 + (tone if r["kind"] != "e" else max(0, tone - .15)), 4)


def mp3(r, dst):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    subprocess.run(["lame", "--quiet", "-m", "m", "-b", "48", "--resample", "24", r["wav"], dst], check=True)


def main():
    models, voice, ear, jobs = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 5
    clips = json.load(open(os.path.join(ROOT, "build/zh/clips.json"), encoding="utf-8"))
    site, work = os.path.join(ROOT, "site/zh/audio"), os.path.join(ROOT, "build/zh/wav", voice)
    os.makedirs(work, exist_ok=True)
    log = os.path.join(ROOT, "data/zh/recorded.json")                    # 何を・どの声で・どう録ったか
    done = json.load(open(log, encoding="utf-8")) if os.path.exists(log) else {}
    sig = lambda c: hashlib.sha1(json.dumps([voice, *c, *(["2"] if c[0] != "e" else [])], ensure_ascii=False).encode()).hexdigest()[:10]
    todo = {n: c for n, c in clips.items() if done.get(n, {}).get("sig") != sig(c) or not os.path.exists(os.path.join(site, n))}
    print(f"全部で {len(clips)} 本、作るのは {len(todo)} 本", flush=True)
    best, ref = {}, done.get("_ref", {}).get(voice)
    with cf.ThreadPoolExecutor(jobs) as ex:
        for turn in range(len(WORD)):
            again = [n for n in todo if turn == 0 or (score(best[n]) and turn < len(SENT if todo[n][0] == "e" else WORD))]
            if not again:
                break
            rows = list(ex.map(one, [(n, todo[n], voice, turn, work, models) for n in again]))
            ref = shapes(rows, work, ref)
            for r, text in zip(rows, ex.map(lambda r: listen.hear(ear, r["wav"]), rows)):
                r["heard"], r["far"] = text, listen.distance(r["kind"], r["han"], r["py"], text)
                if r["name"] not in best or score(r) < score(best[r["name"]]):
                    best[r["name"]] = r
            print(f"{turn + 1} 回目: {len(rows)} 本。まだ合格しない: 語 {sum(1 for r in best.values() if r['kind'] != 'e' and score(r))}"
                  f"、文 {sum(1 for r in best.values() if r['kind'] == 'e' and score(r))}", flush=True)
    with cf.ThreadPoolExecutor(8) as ex:
        list(ex.map(lambda r: mp3(r, os.path.join(site, r["name"])), best.values()))
    for n, r in best.items():
        done[n] = {"sig": sig(clips[n]), "han": r["han"], "py": r["py"], "kind": r["kind"], "turn": r["turn"], "bad": r["bad"], "heard": r["heard"], "far": r["far"]}
    for n in [n for n in done if n not in clips and n != "_ref"]:       # もう使わない録音は消す
        del done[n]
        if os.path.exists(os.path.join(site, n)):
            os.remove(os.path.join(site, n))
    done["_ref"] = {voice: ref}
    json.dump(done, open(log, "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
    shutil.rmtree(work)
    size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(site) for f in fs)
    print(f"出来上がり: {len(clips)} 本 · {size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
