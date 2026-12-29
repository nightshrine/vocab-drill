# Vocab Drill

英語と中国語を、単語・言い回し・聞き取りの 3 つで積み上げる、ブラウザだけで動く個人用の学習アプリです。上の「English / 中文」で言語を切り替えます。

公開先: https://nightshrine.github.io/vocab-drill/ （中国語は https://nightshrine.github.io/vocab-drill/zh/ ）

2026-12-29 に、別々だった Vocab Drill（英語）・Vocab Drill 中文・Listening Sheets を 1 つのアプリ、1 つのリポジトリにまとめました。学習の記録はそのまま引き継がれます。

## できること

### Home

- 単語・Grammar・Listening の、今日（Listening は今週）の進み具合と目標
- 推定語彙数と、いまの段（英語は CEFR、中国語は HSK の級）が分かるピラミッド、目標日までの予測つきの伸びのグラフ

### 単語（Words）

- 英語: 約 11,700 の単語・句動詞・決まり文句（CEFR A1〜C2）。中国語: HSK 1〜9 級の 11,000 語すべて（簡体字）
- カードには、意味・発音（中国語は声調記号つきの拼音）・例文・日本語訳・似た語と反対の語。中国語には、日本語と同じ字で意味が違う語の注意書き
- 1 回に学ぶ語数を選んで、カード（または一覧）で学習。Space で答え、K = 知っている、L = 完全に覚えた、J = 知らない。単語・例文・似た語は音声で読み上げる
- 覚えた語は 3・7・14・30 日後に復習。3 回目の復習からは、日本語から思い出すカードになる。最後の復習を越えると定着し、その 90 日後と、さらに 180 日後にもう一度確かめる
- 忘れた語は 2 段階下がり（定着した語は 3 段階目に戻り）、早めにまた出る。答えなかったカードは変わらない
- 復習の日が来た語を古い順に、1 回の 8 割まで先に出す。残りが新しい語で、やさしい段から順に出る
- 残っている復習の数と、いまのペースで追いつくまでの日数の見込みを出す

### 言い回し（Grammar）

- 英語: 日本語を見て英語の文を言うカード。よく使う言い回しの別の言い方と、間違えやすい文の正しい形
- 中国語: ふだん英語で言っている言い回しを、英語を見て中国語で言うカード
- 復習の間隔は単語と同じ。1 日の目標と「いつまでに何文」の目標を決められる。語彙数には数えない

### 聞き取り（Listening）

- 動画を 1 文ずつ、日本語訳と文法・単語の解説つきで読むシート。チャンネルごとのフォルダに分かれ、名前・順番・入れる場所を変えられる
- 読んだ文は、スクロールするだけで自動で記録され、番号の横に ✓ が付く。押すボタンは無い
- 1 週間の文の数の目標、週ごとの数、読んだ文と読んだ語の数が出る
- 英語（中国語）・日本語訳・解説は、上のボタンで隠せる。隠したままの文は「読んだ」に入らない
- 読んだ位置を覚えていて、次に開いたとき「Go there」で戻れる

### 記録と同期

学習の記録はブラウザの中に保存されます。Settings の Sync に GitHub のトークン（gist の権限だけ）を端末ごとに 1 回入れると、英語・中国語・Listening の記録がまとめて、本人の secret Gist を通して端末の間で同じになります。「Save backup file」で書き出すこともできます。

### Listening の数え方

- **読んだ文**: 読める長さだけ画面に出ていて、画面のまん中あたりより上まで来た文。必要な時間は 1 語 0.12 秒・漢字 1 字 0.09 秒（短い文でも 0.6 秒）で、ふつうに読む速さよりずっと短い。時間は画面の上の文から順に使うので、続けて速く飛ばした文は入らない
- **今週の文**: その週に読んだ文の数。同じ文は 1 日に 1 回だけ数え、別の日に読み直したら、もう 1 文と数える。週は月曜から
- **読んだ語**: 読んだ文の 2 つ以上に出てきた語。英語のシートだけ。活用した形は原形にまとめ、人名などレベルの表に無い語は数えない

2026-12-29 までは、1 文ごとに Heard it / Could read it / Didn't get it を押す形でした。そのころの記録は消さずに、どれも「読んだ」として数えます。

記録は「シートの何番目の文か」で覚えています。**公開したシートの文を途中で増やす・減らすと、記録が別の文にずれる**ので、直すときは文の数と順番を変えません。

## 構成

`site/` の中身がそのまま公開されます。英語と中国語のページは、1 組の元ファイル（`app/`）から作ります。

| ファイル | 内容 |
|---|---|
| `app/` | アプリの元。`page.html`（骨組み）・`style.css` `listening.css`（見た目）・`rules.js`（出題・復習・記録の決まり）・`sync.js`（同期）・`sheets.js`（Listening の記録と集計）・`ui.js` `listening.js`（画面） |
| `app/build.py` | `app/` から `site/index.html`（英語）と `site/zh/index.html`（中国語）を作る。英語と中国語で違う所は、元ファイルの中に `/*@en*/ … /*@zh*/ … /*@end*/` の印で並べて書く |
| `site/words.js` / `site/zh/words.js` | 単語と言い回しのデータ（生成物） |
| `site/audio/` / `site/zh/audio/` | 読み上げの音声（mp3）。ファイル名は中身の文から決まる |
| `site/sheets/<チャンネル名>/<スラッグ>.md` | Listening のシート。`index.json`（一覧）と `words.json`（文ごとの単語）は `tools/sheets.py` が作る |
| `data/zh/` | 中国語の単語（`words.jsonl`）・言い回し（`grammar.txt`）・級と頻度（`base.json`）・録音の記録（`recorded.json`） |
| `tools/add_sheet.sh` / `tools/sheets.py` | シートを足す／シートの形を確かめて一覧を作る |
| `tools/words.py` / `tools/words.tsv` | 英文の単語を原形に戻す処理と、単語のレベルの表 |
| `tools/zh/` | 中国語の単語データと音声を作る道具と検査 |
| `docs/cards.md` | 中国語のカードの書き方 |
| `tests/` | 記録・同期・Listening の数え方を壊そうとする試験 |
| `.github/workflows/` | `deploy.yml`（main に入ると公開）と `check.yml`（PR の確認） |

英語の単語の元データは公開していません。作者の手元の道具が、公開してよい中身だけを `site/words.js` に書き出します。

## 直し方

どれも feature ブランチ → PR → main にマージ、で公開されます。

```sh
# 画面や決まりを直す: app/ を直してから
python3 app/build.py
node tests/all.mjs

# Listening のシートを足す（ブランチから公開の完了待ちまで行う）
tools/add_sheet.sh <シートの md> "<チャンネル名>"

# 中国語の単語・言い回しを直す: data/zh/ を直してから（Python に pypinyin が要る）
python tools/zh/check.py && python tools/zh/grammar.py   # 検査
python tools/zh/cards.py && python3 app/build.py         # ページを作る
python tools/zh/record.py <Kokoro> zf_028 <SenseVoice>   # 足りない録音だけを作り、声調と聞き取りで検査する
```

録音の道具には、ほかに `onnxruntime` `numpy` `sherpa-onnx`（Python）と `node` `lame` `ffmpeg` が要ります。

手元で見るときは `python3 -m http.server -d site` を動かして開きます。`?today=2026-03-01` をつけると、その日のつもりで動きます。

### シートの形

```
タイトル

動画: https://www.youtube.com/watch?v=...   （無くてもよい。あれば「Watch the video」のリンクになる）

---

### 1. 英文（または中文）

*拼音（中国語のシートだけ）*

**「日本語訳」**

- grammar：文法の解説
- word：単語の解説

---

### 2. 次の文
```

チャンネルのフォルダの中にあること、1 行目がタイトルであること、`### 1. ...` の見出しがあること、ファイル名が他と重ならないことを `tools/sheets.py` が確かめます。チャンネルが分からないシートは `未分類` に入れます。

## 出典とライセンス

### 英語の単語のレベル

- The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies. http://www.cefr-j.org/
- Octanove Vocabulary Profile C1/C2 1.0, Octanove Labs, CC BY-SA 4.0. https://github.com/openlanguageprofiles/olp-en-cefrj

`tools/words.tsv` は、この 2 つから見出し語とレベルだけを取り出したもので、CC BY-SA 4.0 で配ります。意味・発音・例文・訳・似た語・反対の語と、Grammar の文・説明は、このアプリのために書いたものです。

### 中国語の単語

- 語と級: 2025 年 11 月に公表された新しい HSK の大綱（1 級 300・2 級 500・3 級 1,000・4 級 2,000・5 級 3,600・6 級 5,400・7–9 級 11,000 語。いずれも累計）。[hsk30](https://pypi.org/project/hsk30/)（[harukicoder/hsk30](https://github.com/harukicoder/hsk30)、MIT License）と [krmanik/HSK-3.0](https://github.com/krmanik/HSK-3.0)（CC BY-SA 4.0）を突き合わせた
- 拼音・品詞: krmanik/HSK-3.0（CC BY-SA 4.0）。拼音は complete-hsk-vocabulary と pypinyin にも突き合わせ、「疼爱」（téng'ài）と「温差」（wēnchā）は表の誤りと見て直した
- 頻度の順位: [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary)（MIT License）。そこに無い語は、[jieba](https://github.com/fxsjy/jieba)（MIT License）の辞書の出現数から位置を見積もった
- 日本語の意味・注意書き・例文・訳・似た語・反対の語、Grammar の文: このアプリのために AI（Claude）が書いたもの。間違いが残っているかもしれません

中国語の単語データ（`data/zh/` と `site/zh/words.js`）は、もとに合わせて [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) です。

### 音声

人の録音ではなく、AI の合成音声です。

- 英語: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) v1.0 の Heart（af_heart）。hexgrad、Apache License 2.0。実行に [Kokoro-82M-v1.0-ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) と [kokoro-js](https://www.npmjs.com/package/kokoro-js)（どちらも Apache License 2.0）を使った
- 中国語: [Kokoro-82M-v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh)（hexgrad、Apache License 2.0）の `zf_028`（女性）。単語の「坏」だけは、はっきり聞こえるように同じモデルの `zf_006` を 15% 混ぜた。漢字ではなくカードの拼音から音を作っているので、多音字（行・长・了 など）は拼音どおりに読む。文の中の 3 声の連続だけは、実際の発音に合わせて変えている
- 中国語の音素への変換に [pypinyin](https://github.com/mozillazg/python-pinyin)（MIT License）、録音の検査に [SenseVoice](https://github.com/FunAudioLLM/SenseVoice) と sherpa-onnx の zipformer（WenetSpeech、拼音で書き起こすもの）を使った。検査のモデルはこのリポジトリに入っていない

音声を読み込めないとき（つながっていないときなど）は、その端末に入っている声で読み上げます。

### Listening のシート

各動画の内容の権利は、それぞれの制作者にあります。シートは個人の学習のために、動画の文字起こしに日本語訳と解説を付けたものです。ページには検索エンジンに載せない指定（noindex）を入れています。
