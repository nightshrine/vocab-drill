"""data/zh/grammar.txt を読む。漢字と拼音が合うかも確かめる"""
import re

from zh import align


def load(path):
    chapters, n = [], 0
    ids = set()
    for no, line in enumerate(open(path, encoding="utf-8"), 1):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("== "):
            chapters.append({"name": line[3:], "pats": []})
            continue
        p = [x.strip() for x in line.lstrip("= ").split(" | ")] if line.startswith("= ") else [x.strip() for x in line.split(" | ")]
        if line.startswith("= "):
            if len(p) != 5 or p[0] in ids:
                raise SystemExit(f"{no} 行目: 型の書き方が違うか、id が 2 度ある: {line}")
            ids.add(p[0])
            chapters[-1]["pats"].append({"id": p[0], "en": p[1], "zh": p[2], "py": p[3], "note": p[4], "s": []})
        else:
            if len(p) != 4:
                raise SystemExit(f"{no} 行目: 文の書き方が違う（{len(p)} 列）: {line}")
            try:
                align(p[1], p[2])
            except ValueError as e:
                raise SystemExit(f"{no} 行目: {e}")
            if re.search(r"[一-鿿]", p[0]):
                raise SystemExit(f"{no} 行目: 英語に漢字がある")
            chapters[-1]["pats"][-1]["s"].append(p)
            n += 1
    return chapters, n


if __name__ == "__main__":
    import os
    c, n = load(os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "data/zh/grammar.txt"))
    s = [x for ch in c for p in ch["pats"] for x in p["s"]]
    dup = {x[1] for x in s if [y[1] for y in s].count(x[1]) > 1} | {x[0] for x in s if [y[0] for y in s].count(x[0]) > 1}
    print(f"{len(c)} 章 · {sum(len(ch['pats']) for ch in c)} の言い回し · {n} 文 · 同じ文 {dup or 'なし'}")
