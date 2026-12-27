# Vocab Drill

英単語を A1 から C2 まで積み上げる、ブラウザだけで動く単語カードです。

公開先: https://nightshrine.github.io/vocab-drill/

## できること

- 約 10,700 の単語・句動詞・決まり文句（CEFR A1〜C2）。意味・発音・例文・例文の日本語訳・似た意味の語と反対の意味の語つき
- 1 回に学ぶ語数を選んで、カード（または一覧）で学習。Space で答え、K = 知っている、L = 完全に覚えた、J = 知らない。単語・例文・似た意味の語は、英語の音声で読み上げる
- 覚えた語は 3・7・14・30 日後に復習。3 回目の復習からは、日本語から英語を思い出すカードになる。最後の復習を越えると定着し、その 90 日後と、さらに 180 日後にもう一度確かめる
- 残っている復習の数と、いまのペースで追いつくまでの日数の見込みを、始める前と終わった後に出す
- 忘れた語は 2 段階下がり（定着した語は 3 段階目に戻り）、早めにまた出る。答えなかったカードは変わらない
- 復習の日が来た語を古い順に、1 回の 8 割まで先に出す。残りが新しい語
- 新しい語は A1 → A2 → B1 の順に出る。最初の画面で「A1 は知っている」などと選べば、そこから始められる
- Grammar タブ: 日本語を見て英語の文を言うカード。よく使う言い回しの別の言い方・より自然な言い方（153 文）と、間違えやすい文の正しい形（84 文）。復習の間隔は単語と同じで、2 回正しく言えた文からは、手がかりが減る。1 日の目標と、「いつまでに何文」の目標を決められ、間に合うペースかどうかが出る。語彙数には数えない
- 推定語彙数と、いまの CEFR の段が分かるピラミッド、目標日までの予測つきの伸びのグラフ（期間を切り替えられる）、全単語を 1 語 1 マスで並べた図、全単語の一覧と状態

学習の記録はブラウザの中だけに保存されます。別のブラウザや端末に移すときは、Settings の「Save backup file」で書き出し、移した先で「Load backup file」で読み込みます。

## 構成

ビルドは不要です。`site/` の中身がそのまま公開されます。

| ファイル | 内容 |
|---|---|
| `site/index.html` | アプリと単語データ（1 ファイル。手元の単語バンクから生成） |
| `site/audio/` | 読み上げの音声（mp3、約 3 万本）。ファイル名は中身の文から決まる |
| `.github/workflows/deploy.yml` | main への push で `site/` を GitHub Pages に公開する |

## 手元での見方

`site/index.html` をブラウザで開きます。

## デプロイ

main に入ると GitHub Actions が `site/` を GitHub Pages に公開します（数分）。

## 単語レベルの出典

- The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies. http://www.cefr-j.org/
- Octanove Vocabulary Profile C1/C2 1.0, Octanove Labs, CC BY-SA 4.0. https://github.com/openlanguageprofiles/olp-en-cefrj

意味・発音・例文・訳・似た語・反対の語と、Grammar タブの文・説明は、このアプリのために書いたものです。

## 音声の出典

- 声: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) v1.0 の Heart（af_heart）。hexgrad、Apache License 2.0。人の録音ではなく、AI の合成音声です
- 実行に使ったもの: [Kokoro-82M-v1.0-ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX)、[kokoro-js](https://www.npmjs.com/package/kokoro-js)（どちらも Apache License 2.0）

音声を読み込めないとき（つながっていないときなど）は、その端末に入っている英語の声で読み上げます。
