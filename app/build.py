#!/usr/bin/env python3
"""app/ と data/ から、公開する 2 枚のページ（英語 site/index.html、中国語 site/zh/index.html）を作る。

  python3 app/build.py             site/ に書く
  python3 app/build.py --check     書かずに、site/ の 2 枚が今の app/ と単語のデータから作ったものと同じかを確かめる

元のファイルは 1 組だけ。英語と中国語で違う所は、app/ のファイルの中に印で並べて書く。
  /*@en*/ 英語だけの行 /*@zh*/ 中国語だけの行 /*@end*/     （HTML の部分は <!--@en--> の形。片方だけでもよい）
  page.html   ページの骨組み        style.css  見た目          rules.js  出題・復習・記録の決まり
  sync.js     同期                  sheets.js  Listening の記録と集計     ui.js  単語・Grammar・設定の画面     listening.js  Listening の画面

単語のデータは別のファイル（window.VOCAB_DATA=…）。
  site/words.js      英語。元の単語帳は公開していないので、作者の手元の道具が書き出す（ここでは作らない）
  site/zh/words.js   中国語。tools/zh/cards.py が data/zh/ から作る（古くなっていたら、ここで止まる）
ページは words.js?v=<中身の印> の形で読む。中身が変わると別の名前になり、古いページの写しと新しいデータが混ざらない"""
import hashlib
import os
import re
import sys

APP = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(APP)
MARK = re.compile(r"^\s*(?:/\*|<!--)@(en|zh|end)(?:\*/|-->)\s*$")


def read(name):
    return open(os.path.join(APP, name), encoding="utf-8").read()


def pick(text, lang, name=""):
    """印のついた行のうち、その言語の分だけを残す"""
    out, now = [], None
    for n, line in enumerate(text.split("\n"), 1):
        m = MARK.match(line)
        if m:
            if (m[1] == "end") == (now is None):
                if m[1] == "end":
                    raise SystemExit(f"{name} の {n} 行目: 始まりの無い @end")
            now = None if m[1] == "end" else m[1]
        elif now in (None, lang):
            out.append(line)
    if now:
        raise SystemExit(f"{name}: @{now} が閉じていない")
    return "\n".join(out)


def page(lang, data_tag):
    """data_tag = 単語のデータを読む <script>"""
    html, more = read("page.html"), True
    while more:                                                     # 差し込んだファイルの中の @include も見る
        html, more = re.subn(r"/\*@include ([a-z.]+)\*/\n", lambda m: read(m[1]).rstrip("\n") + "\n", html)
    if html.count("<!--@data-->") != 1:
        raise SystemExit("page.html に <!--@data--> の印が 1 つだけ要る")
    html = pick(html, lang, "app/").replace("<!--@data-->", data_tag)
    left = re.search(r"(?:/\*|<!--)@.*", html)
    if left:
        raise SystemExit(f"{lang}: 印が残っている {left[0]}")
    return html


def tag(path):
    return f'<script src="words.js?v={hashlib.sha256(open(path, "rb").read()).hexdigest()[:10]}"></script>'


def main():
    out, zh, old = os.path.join(ROOT, "site"), os.path.join(ROOT, "data", "zh"), []
    now = hashlib.sha256(b"".join(open(os.path.join(zh, f), "rb").read() for f in ("words.jsonl", "base.json", "grammar.txt"))).hexdigest()[:12]
    if not open(os.path.join(ROOT, "site", "zh", "words.js"), encoding="utf-8").readline().startswith(f"// data/zh {now}"):
        raise SystemExit("data/zh/ が変わっている。先に tools/zh/cards.py を実行する")
    for lang, folder in (("en", out), ("zh", os.path.join(out, "zh"))):
        words = os.path.join(folder, "words.js")
        if not os.path.exists(words):
            raise SystemExit(f"{words} が無い（英語の単語のデータは、作者の手元の publish.sh が作る）")
        html, path = page(lang, tag(words)), os.path.join(folder, "index.html")
        if "--check" in sys.argv:
            if not os.path.exists(path) or open(path, encoding="utf-8").read() != html:
                old.append(os.path.relpath(path, ROOT))
            continue
        open(path, "w", encoding="utf-8").write(html)
        print(f"{lang}  index.html {len(html.encode()) // 1024} KB · words.js {os.path.getsize(words) // 1024} KB")
    if old:
        raise SystemExit(f"NG  {'・'.join(old)} が古い。python3 app/build.py を実行してコミットする")
    if "--check" in sys.argv:
        print("OK  site/index.html・site/zh/index.html は今の app/ と同じ")


if __name__ == "__main__":
    main()
