#!/usr/bin/env python3
"""site/sheets/ の Listening のシートを調べて、アプリが読む一覧 index.json と、語の表 words.json を作る。

  python3 tools/sheets.py           シートの形を確かめてから 2 つの JSON を書く。シートを足した・直した PR に入れる
  python3 tools/sheets.py --check   確かめるだけ（書かない）。2 つの JSON が今のシートと合っているかも見る

シートの置き場は site/sheets/<チャンネル名>/<スラッグ>.md。フォルダ名がそのままアプリのフォルダ名（チャンネル名）になる。

index.json の d は、シートを足した日。前の index.json にあればその日を引き継ぎ、無ければ今日にする。

words.json は「聴ける語・読める語」を数えるための、文ごとの単語（英語のシートだけ）:
  w = 語を空白でつないだもの（多く出る順） / l = 各語のレベル（1〜6 = A1〜C2）の数字を並べたもの
  s = {スラッグ: [文ごとの、w の何番目かの一覧]}

確かめること（1 つでも外れたら終了コード 1）:
  - site/sheets/ の直下ではなく、チャンネルのフォルダの中にある
  - 1 行目（空行を除く）がタイトル
  - `### 1. <英文>` の形の見出しが 1 つ以上ある
  - スラッグ（ファイル名）が他のシートと重ならない
  - （--check）2 つの JSON が今のシートから作ったものと同じ
"""
import datetime
import json
import os
import re
import sys
from collections import Counter

import words

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEETS = os.path.join(ROOT, "site", "sheets")
INDEX, WORDS = os.path.join(SHEETS, "index.json"), os.path.join(SHEETS, "words.json")
SENT = re.compile(r"^###\s+(\d+)\.\s*(.*)$")
HAN = re.compile(r"[一-鿿]")
KANA = re.compile(r"[぀-ヿ]")


def read_sheet(path, rel):
    """(情報, エラーの一覧)"""
    errs = []
    parts = rel.split("/")
    if len(parts) != 2:
        errs.append("site/sheets/<チャンネル名>/<スラッグ>.md の形で置く（フォルダが無い・深すぎる）")
    text = open(path, encoding="utf-8").read().replace("\r\n", "\n")
    lines = text.split("\n")
    title = next((ln.strip() for ln in lines if ln.strip()), "")
    title = re.sub(r"^#+\s*", "", title)
    if not title or SENT.match(title) or title.startswith("---"):
        errs.append("1 行目にタイトルが無い")
    heads = [m.group(2) for m in (SENT.match(ln) for ln in lines) if m]
    if not heads:
        errs.append("`### 1. <英文>` の形の見出しが無い")
    first = heads[0] if heads else ""
    lang = "zh" if HAN.search(first) and not KANA.search(first) and not re.search(r"[A-Za-z]{4}", first) else "en"
    info = {"p": rel, "c": parts[0] if len(parts) == 2 else "", "s": os.path.splitext(parts[-1])[0],
            "t": title, "n": len(heads), "l": lang}
    return info, errs


def word_table(sheets):
    """英語のシートの、文ごとの語（原形）"""
    table, count, per = words.load(), Counter(), {}
    for s in sheets:
        if s["l"] != "en":
            continue
        with open(os.path.join(SHEETS, s["p"]), encoding="utf-8") as f:
            heads = [m.group(2) for m in map(SENT.match, f.read().replace("\r\n", "\n").split("\n")) if m]
        per[s["s"]] = [words.words_of(h, table) for h in heads]
        for ws in per[s["s"]]:
            count.update(ws)
    order = sorted(count, key=lambda w: (-count[w], w))
    num = {w: i for i, w in enumerate(order)}
    return {"w": " ".join(order), "l": "".join(str(words.LEVELS.index(table[w]) + 1) for w in order),
            "s": {k: [sorted(num[w] for w in ws) for ws in v] for k, v in per.items()}}


def main():
    check_only = "--check" in sys.argv[1:]
    sheets, bad = [], 0
    for dirpath, _dirs, files in os.walk(SHEETS):
        for name in files:
            if not name.endswith(".md"):
                continue
            path = os.path.join(dirpath, name)
            rel = os.path.relpath(path, SHEETS).replace(os.sep, "/")
            info, errs = read_sheet(path, rel)
            for e in errs:
                print(f"NG  {rel}: {e}")
            bad += bool(errs)
            sheets.append(info)
    seen = {}
    for s in sheets:
        if s["s"] in seen:
            print(f"NG  {s['p']}: スラッグが {seen[s['s']]} と重なっている")
            bad += 1
        seen[s["s"]] = s["p"]
    if bad:
        print(f"{bad} 件のシートに問題がある")
        sys.exit(1)
    sheets.sort(key=lambda s: (s["c"].lower(), s["t"].lower()))
    try:
        dates = {s["s"]: s["d"] for s in json.load(open(INDEX, encoding="utf-8"))["sheets"] if s.get("d")}
    except (OSError, ValueError, KeyError):
        dates = {}
    for s in sheets:
        s["d"] = dates.get(s["s"]) or datetime.date.today().isoformat()
    table = word_table(sheets)
    for path, data in ((INDEX, {"sheets": sheets}), (WORDS, table)):
        text = json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
        if not check_only:
            open(path, "w", encoding="utf-8").write(text)
        elif not os.path.exists(path) or open(path, encoding="utf-8").read() != text:
            print(f"NG  {os.path.relpath(path, ROOT)} が今のシートと合っていない。python3 tools/sheets.py を実行してコミットする")
            bad += 1
    if bad:
        sys.exit(1)
    print(f"OK  {len(sheets)} シート / {len({s['c'] for s in sheets})} チャンネル / {len(table['l'])} 語")


if __name__ == "__main__":
    main()
