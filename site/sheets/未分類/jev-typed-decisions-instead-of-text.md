Jev: Typed Decisions Instead of Generated Text

---

### 1. Most AI models today are built around one fundamental idea. Generate tokens.

**「今日のほとんどの AI モデルは、一つの根本的な考えを中心に作られています。トークンを生成すること。」**

- grammar：`be built around ...` は「〜を中心に構築されている」。受け身。
- grammar：`Generate tokens.` は動詞の原形で始まる名詞句的な言い切りで、前の `idea` の内容を示しています。
- word：`fundamental` は「根本的な」、`token` は AI が扱う文字列の最小単位です。

---

### 2. You give a model some input. It processes that input and then it generates a sequence of tokens that eventually becomes text, code, JSON or some other output.

**「モデルに入力を与えます。モデルはその入力を処理し、それから最終的にテキストやコード、JSON、その他の出力になるトークンの列を生成します。」**

- grammar：`give + 人/物 + 物` は二重目的語「〜に…を与える」。
- grammar：`a sequence of tokens that eventually becomes ...` は関係代名詞 `that` が `sequence` を修飾しています。
- word：`process` は動詞で「処理する」、`sequence` は「連続・列」、`eventually` は「最終的に」です。

---

### 3. That's how we've become used to thinking about AI.

**「それが、私たちが AI について考えるのに慣れてきたやり方です。」**

- grammar：`That's how S + V` は「それが〜するやり方だ」。
- grammar：`become used to + 動名詞` は「〜することに慣れる」。`used to do`（かつて〜した）との違いに注意。

---

### 4. ChatGPT does it. Claude does it. Gemini does it.

**「ChatGPT もそうします。Claude もそうします。Gemini もそうします。」**

- grammar：`does it` の `does` は前文の動詞（generate tokens）の代用です。

---

### 5. But here's the interesting question. What if your software doesn't actually need text?

**「でも、ここに興味深い問いがあります。もしあなたのソフトウェアが実はテキストを必要としていなかったら？」**

- grammar：`What if S + V?` は「もし〜だったらどうなる？」という仮定の問いかけです。
- word：`actually` は「実は・実際には」です。

---

### 6. What if all it needs is a decision?

**「もし必要なのが判断だけだったら？」**

- grammar：`all it needs is ...` は「それが必要とするすべては〜だ」＝「必要なのは〜だけだ」。`all (that) it needs` の関係代名詞が省略されています。
- word：`decision` は「決定・判断」です。

---

### 7. Should I retry this request? Should I call this tool? Which department should handle this ticket? Is this request risky? Should I escalate this to a human?

**「このリクエストを再試行すべきか？このツールを呼ぶべきか？どの部署がこのチケットを担当すべきか？このリクエストはリスクがあるか？これを人間にエスカレーションすべきか？」**

- grammar：`Should I ...?` は「〜すべきか」。判断を問う疑問文の列挙です。
- word：`retry` は「再試行する」、`ticket` はサポートの「問い合わせ案件」、`escalate` は「上位に引き上げる」です。

---

### 8. For those kinds of problems, generating a paragraph of text and then writing more code to extract one small decision from that text is a pretty strange way to build software.

**「そうした種類の問題に対して、一段落のテキストを生成し、そのテキストから一つの小さな判断を取り出すためにさらにコードを書くというのは、ソフトウェアの作り方としてかなり奇妙です。」**

- grammar：動名詞句 `generating ... and then writing ...` が長い主語になり、動詞は `is` です。
- grammar：`to extract ...` は目的を表す不定詞「取り出すために」。
- word：`extract` は「抽出する」、`pretty` は副詞で「かなり」です。

---

### 9. And that's where Jev comes in.

**「そこで Jev の出番です。」**

- grammar：`That's where ... comes in` は「そこで〜が登場する・役に立つ」という定番表現です。

---

### 10. Jev is a new AI model from Typesafe AI that returns typed probabilistic decisions instead of generated text.

**「Jev は Typesafe AI の新しい AI モデルで、生成テキストの代わりに型付きの確率的な判断を返します。」**

- grammar：`that returns ...` は関係代名詞で `AI model` を修飾しています。
- grammar：`instead of + 名詞` は「〜の代わりに」。
- word：`typed` は「型付きの」（プログラミング用語）、`probabilistic` は「確率的な」です。

---

### 11. You give it application state and structured questions and it returns decisions that your software can use directly.

**「アプリケーションの状態と構造化された質問を与えると、ソフトウェアが直接使える判断を返します。」**

- grammar：`give it A and B` は二重目的語。`decisions that your software can use` は関係代名詞節です。
- word：`application state` は「アプリの状態」、`structured` は「構造化された」、`directly` は「直接」です。

---

### 12. So instead of thinking of Jev as another chatbot, it's probably better to think of it as an AI powered decision function for software.

**「ですから Jev を単なる別のチャットボットと考えるのではなく、ソフトウェアのための AI 駆動の判断関数と考える方がおそらく良いでしょう。」**

- grammar：`think of A as B` は「A を B と見なす」。
- grammar：`it's better to do` は形式主語 `it` で「〜する方が良い」。
- word：`AI powered` は「AI で動く」、`function` はここではプログラミングの「関数」です。

---

### 13. And the way it approaches AI is quite different. Let's break it down.

**「そして、AI へのアプローチの仕方はかなり異なります。分解して見ていきましょう。」**

- grammar：`the way S + V` は「〜するやり方」。
- word：`approach` は動詞で「取り組む」、`break down` は「分解して説明する」です。

---

### 14. First, let's look at the problem Jev is trying to solve.

**「まず、Jev が解決しようとしている問題を見てみましょう。」**

- grammar：`the problem (that) Jev is trying to solve` は関係代名詞が省略されています。
- word：字幕では "Jeb" と誤変換されている箇所があります。以下もすべて Jev です。

---

### 15. Imagine you are building an AI customer support system.

**「AI カスタマーサポートシステムを作っていると想像してください。」**

- grammar：`Imagine (that) S + V` は「〜と想像してください」。

---

### 16. A customer sends a message saying their payment isn't working and they need help urgently.

**「顧客が、支払いがうまくいかず、至急助けが必要だというメッセージを送ってきます。」**

- grammar：`a message saying ...` は現在分詞の後置修飾「〜と書かれたメッセージ」。
- word：`urgently` は「緊急に」です。

---

### 17. A traditional LLM can understand the message.

**「従来の LLM はそのメッセージを理解できます。」**

- word：`traditional` は「従来の」、`LLM` は大規模言語モデル（Large Language Model）です。

---

### 18. But if your application only needs to know which team should handle it, how urgent it is, and whether it needs escalation, you're asking a language model to generate text, and then writing another piece of software to extract those decisions from that text.

**「でも、アプリケーションが知る必要があるのが、どのチームが担当すべきか、どれほど緊急か、エスカレーションが必要かだけなら、言語モデルにテキストを生成させ、それからそのテキストから判断を取り出すための別のソフトウェアを書いていることになります。」**

- grammar：`which team should handle it`、`how urgent it is`、`whether it needs escalation` は間接疑問で、`know` の目的語です。
- grammar：`ask A to do` は「A に〜させる・頼む」。
- word：`a piece of software` は「一つのソフトウェア」。`software` は不可算名詞なので `a piece of` で数えます。

---

### 19. You end up prompting for JSON, parsing the response, validating it, handling unexpected values, and retrying when the model doesn't return exactly what your application expected.

**「結局、JSON を求めてプロンプトを書き、レスポンスをパースし、検証し、予期しない値を処理し、モデルがアプリの期待通りの値を返さないときに再試行することになります。」**

- grammar：`end up + 動名詞` は「結局〜することになる」。動名詞が5つ並列されています。
- grammar：`what your application expected` は関係代名詞 `what` で「アプリが期待したもの」。
- word：`parse` は「構文解析する」、`validate` は「検証する」、`unexpected` は「予期しない」です。

---

### 20. The second article describes this as essentially trying to claw the decision back out of language.

**「2つ目の記事はこれを、本質的には言語から判断を引きずり出そうとすることだと説明しています。」**

- grammar：`describe A as B` は「A を B と表現する」。
- word：`claw ... back` は 「爪でかき出す・苦労して取り戻す」、`essentially` は「本質的に」です。

---

### 21. And that extra layer can become a meaningful source of complexity and flakiness in production systems.

**「そしてその余分な層は、本番システムにおける複雑さと不安定さの重大な原因になり得ます。」**

- word：`layer` は「層」、`flakiness` は「不安定さ（動いたり動かなかったりすること）」、`production` は「本番環境」です。

---

### 22. Jev is built around the opposite idea. Don't generate language and then extract the decision. Make the decision directly.

**「Jev は正反対の考えを中心に作られています。言語を生成してから判断を取り出すのではない。判断を直接下すのです。」**

- grammar：`Don't ...` と `Make ...` は命令文で、設計思想をスローガンのように述べています。
- word：`opposite` は「正反対の」です。

---

### 23. That's what Typesafe means by a system one model.

**「それが Typesafe の言う『システム1モデル』の意味です。」**

- grammar：`what A means by B` は「A が B で意味すること」。
- word：`system one` は心理学の「システム1（速い直感的思考）」から来た用語。字幕では "type" と途切れていますが Typesafe のことです。

---

### 24. Traditional LLMs are generally used for open-ended generation and deeper reasoning, while system one is aimed at the fast judgments that happen inside software.

**「従来の LLM は一般に自由回答型の生成やより深い推論に使われますが、システム1はソフトウェア内部で起きる速い判断を狙っています。」**

- grammar：`while` は対比「一方で」。
- grammar：`be aimed at` は「〜を狙っている」。
- word：`open-ended` は「答えが決まっていない・自由回答の」、`judgment` は「判断」です。

---

### 25. Should the agent retry? Should it call a tool? Which queue should receive this request? Should this be escalated?

**「エージェントは再試行すべきか？ツールを呼ぶべきか？どのキューがこのリクエストを受け取るべきか？これはエスカレーションされるべきか？」**

- grammar：`Should this be escalated?` は受け身の疑問文です。
- word：`queue` は「キュー・待ち行列」。字幕では "Q" と表記されています。

---

### 26. These are decision problems rather than generation problems.

**「これらは生成の問題ではなく、判断の問題です。」**

- grammar：`A rather than B` は「B というより A」。

---

### 27. The API reflects that idea. Jev has three core question types: choice, score, and new.

**「API はその考えを反映しています。Jev には3つの中核的な質問タイプがあります。choice、score、new です。」**

- word：`reflect` は「反映する」、`core` は「中核の」。
- word：3つ目の "new" は音声認識の誤りの可能性があります（実際の名称は要確認）。

---

### 28. Choice selects one option from a set that you define.

**「choice は、あなたが定義した集合から一つの選択肢を選びます。」**

- grammar：`a set that you define` は関係代名詞節です。
- word：`set` は「集合」、`define` は「定義する」です。

---

### 29. Score evaluates something against an ordered scale and new is essentially a yes or no decision returning the probability that the answer is yes.

**「score は順序付きの尺度に対して何かを評価し、new は本質的にイエスかノーかの判断で、答えがイエスである確率を返します。」**

- grammar：`a decision returning ...` は現在分詞の後置修飾。
- grammar：`the probability that the answer is yes` は同格の `that`「答えがイエスであるという確率」。
- word：`evaluate ... against ...` は「〜に照らして評価する」、`ordered scale` は「順序付き尺度」です。

---

### 30. So instead of asking a model to produce whatever format it thinks is appropriate, you define the answer space first and the model returns a value from that structure.

**「ですから、モデルが適切だと思う形式を何でも出させる代わりに、まず答えの空間を定義し、モデルはその構造から値を返します。」**

- grammar：`whatever format it thinks is appropriate` は「モデルが適切だと思うどんな形式でも」。`it thinks` が挿入された複合関係詞節です。
- word：`answer space` は「答えの取りうる範囲」、`structure` は「構造」です。

---

### 31. That leads to one of Jev's most important differences, type safety.

**「それが Jev の最も重要な違いの一つ、型安全性につながります。」**

- grammar：`one of + 最上級 + 複数名詞` は「最も〜なものの一つ」。
- word：`type safety` は「型安全性」（プログラミング用語）です。

---

### 32. With a normal LLM, even when you ask for structured JSON, the model is still generating a sequence of tokens and hoping to conform to your schema.

**「普通の LLM では、構造化 JSON を求めても、モデルは依然としてトークンの列を生成し、あなたのスキーマに従うことを期待しているだけです。」**

- grammar：`even when` は「〜のときでさえ」。
- word：`conform to` は「〜に従う・適合する」、`schema` は「スキーマ・構造定義」です。

---

### 33. Jev approaches the problem differently because the possible outputs are defined as part of the question.

**「Jev はこの問題に異なる形で取り組みます。取りうる出力が質問の一部として定義されているからです。」**

- grammar：`be defined as part of ...` は受け身「〜の一部として定義される」。

---

### 34. That means the model can still make a wrong decision, but it shouldn't suddenly invent a value that your software has no idea how to handle.

**「つまり、モデルは依然として間違った判断をする可能性はありますが、ソフトウェアが扱い方を知らない値を突然でっち上げることはないはずです。」**

- grammar：`a value that your software has no idea how to handle` は関係代名詞節で、`handle` の目的語が `value` です。
- word：`invent` は「でっち上げる・作り出す」、`have no idea how to do` は「〜の仕方が全く分からない」です。

---

### 35. So, type safe doesn't mean mistake free. It means the output stays within the structure your application expects.

**「つまり、型安全とはミスがないという意味ではありません。出力がアプリの期待する構造の中に収まるという意味です。」**

- grammar：`the structure (that) your application expects` は関係代名詞が省略されています。
- word：`mistake free` は「ミスのない」、`stay within` は「〜の範囲内にとどまる」です。

---

### 36. Then there's the part that explains the latency claims. Parallel sampling.

**「次に、レイテンシの主張を説明する部分があります。並列サンプリングです。」**

- word：`latency` は「遅延・応答時間」、`claim` は「主張」、`parallel` は「並列の」です。

---

### 37. A traditional autoregressive model generates tokens sequentially one after another.

**「従来の自己回帰モデルは、トークンを一つずつ順番に生成します。」**

- word：`autoregressive` は「自己回帰の」（前の出力を次の入力にする方式）。字幕では "auto reggressive" と誤表記。
- word：`sequentially` は「順番に」、`one after another` は「次々と」です。

---

### 38. Jev is designed to evaluate multiple declared questions from the same application state in a single parallel pass.

**「Jev は、同じアプリケーション状態から複数の宣言された質問を、一回の並列パスで評価するよう設計されています。」**

- grammar：`be designed to do` は「〜するよう設計されている」。
- word：`declared` は「宣言された」、`pass` はここでは「処理の一巡」です。

---

### 39. So instead of making several separate model calls for urgency, routing, escalation, and other decisions, those questions can be evaluated together.

**「ですから、緊急度、ルーティング、エスカレーション、その他の判断のために何度も別々にモデルを呼ぶ代わりに、それらの質問をまとめて評価できます。」**

- grammar：`instead of + 動名詞` は「〜する代わりに」。
- word：`model call` は「モデルの呼び出し」、`routing` は「振り分け」です。

---

### 40. Typesafe identifies this architecture as a key reason for Jev's low latency design.

**「Typesafe はこのアーキテクチャを、Jev の低レイテンシ設計の主要な理由として挙げています。」**

- grammar：`identify A as B` は「A を B と特定する」。

---

### 41. And Jev doesn't just return the decision. It also returns probability and confidence information.

**「そして Jev は判断を返すだけではありません。確率と信頼度の情報も返します。」**

- grammar：`not just A. ... also B` は「A だけでなく B も」。
- word：`confidence` は「信頼度・確信度」です。

---

### 42. That's important because your application can decide what to do with that confidence.

**「それが重要なのは、アプリがその信頼度をどう扱うか決められるからです。」**

- grammar：`what to do with ...` は「〜をどうするか」。

---

### 43. A low confidence decision might go to a human while a high confidence decision could be automated.

**「信頼度の低い判断は人間に回し、信頼度の高い判断は自動化できるでしょう。」**

- grammar：`while` は対比。`might` と `could` は可能性を表す助動詞です。
- word：`automate` は「自動化する」です。

---

### 44. The threshold can also depend on the consequence of getting something wrong.

**「そのしきい値は、間違えたときの結果によって変えることもできます。」**

- word：`threshold` は「しきい値」、`consequence` は「結果・影響」、`get something wrong` は「間違える」です。

---

### 45. Typesafe's training approach called reinforcement learning for calibrated decisions or RLCD is specifically focused on making those probabilities useful rather than simply producing an answer that sounds confident.

**「Typesafe の学習手法「較正された判断のための強化学習（RLCD）」は、自信ありげに聞こえる答えを出すことではなく、それらの確率を有用にすることに特に焦点を当てています。」**

- grammar：`approach called ...` は過去分詞の後置修飾「〜と呼ばれる手法」。
- grammar：`A rather than B` は「B ではなく A」。
- word：`reinforcement learning` は「強化学習」、`calibrated` は「較正された（確率が実際の正解率と一致する）」です。

---

### 46. So how fast is it? Typesafe reports end-to-end response times in the range of roughly 70 to 500 milliseconds.

**「では、どれくらい速いのでしょうか？Typesafe はエンドツーエンドの応答時間をおよそ 70〜500 ミリ秒の範囲と報告しています。」**

- word：`end-to-end` は「端から端まで・全体を通した」、`roughly` は「おおよそ」、`millisecond` は「ミリ秒」です。

---

### 47. And its workflow evaluations report improvements of up to 193.6 times faster and 444.6 times cheaper.

**「そしてワークフロー評価では、最大で 193.6 倍速く、444.6 倍安いという改善を報告しています。」**

- grammar：`up to` は「最大で」、`X times faster` は「X 倍速い」。
- word：`evaluation` は「評価」です。

---

### 48. These are Typesafe's own results for specific system one workloads.

**「これらは特定のシステム1ワークロードに対する Typesafe 自身の結果です。」**

- word：`workload` は「処理負荷・作業内容」です。

---

### 49. So they shouldn't be treated as a universal claim that Jev is hundreds of times faster than every LLM for every task.

**「ですから、Jev があらゆるタスクであらゆる LLM より何百倍も速いという普遍的な主張として扱うべきではありません。」**

- grammar：`shouldn't be treated as` は受け身「〜として扱われるべきではない」。
- grammar：`a claim that ...` は同格の `that`。
- word：`universal` は「普遍的な」、`hundreds of times` は「何百倍も」です。

---

### 50. The more interesting question is where this model actually fits.

**「より興味深い問いは、このモデルが実際にどこに収まるかです。」**

- grammar：`where this model fits` は間接疑問で補語になっています。
- word：`fit` は「適合する・位置づけられる」です。

---

### 51. One example is AI agents.

**「一つの例は AI エージェントです。」**

---

### 52. A frontier model can handle the difficult reasoning while Jev handles some of the smaller decisions happening around that reasoning loop such as whether to retry, which tool to call, whether to stop or which sub-agent should take over.

**「フロンティアモデルが難しい推論を担当し、Jev はその推論ループの周辺で起きる小さな判断、例えば再試行するか、どのツールを呼ぶか、止めるか、どのサブエージェントが引き継ぐかなどを担当します。」**

- grammar：`decisions happening around ...` は現在分詞の後置修飾。
- grammar：`whether to retry`、`which tool to call` は「疑問詞＋不定詞」で「〜すべきかどうか・どの〜を…すべきか」。
- word：`frontier model` は「最先端モデル」、`take over` は「引き継ぐ」。字幕の "sub aent" は sub-agent です。

---

### 53. Another use case is verification.

**「もう一つのユースケースは検証です。」**

- word：`verification` は「検証」です。

---

### 54. A large LLM can generate the answer and Jev can act as a fast layer that checks whether the answer is supported by the context, follows the required structure or should be sent to the user at all.

**「大きな LLM が答えを生成し、Jev はその答えが文脈に裏付けられているか、必要な構造に従っているか、そもそもユーザーに送るべきかをチェックする高速な層として機能できます。」**

- grammar：`act as` は「〜として機能する」。
- grammar：`whether A, B or C` は「A か、B か、C か」。
- word：`be supported by` は「〜に裏付けられる」、`at all` は否定・疑問で「そもそも」です。

---

### 55. And this leads to the architecture. Typesafe is really pushing a cascade.

**「そしてこれがアーキテクチャにつながります。Typesafe が本当に推しているのはカスケードです。」**

- word：`push` はここでは「推進する」、`cascade` は「段階的な流れ（簡単なものから順に処理する構造）」です。

---

### 56. Jev sits at the front as a fast, cheap, calibrated decision layer.

**「Jev は、速く安く較正された判断層として最前面に位置します。」**

- word：`sit at the front` は「最前面に位置する」です。

---

### 57. Ordinary code handles what it can. Specialist models handle more specific problems.

**「通常のコードが処理できるものは処理します。専門モデルはより特定の問題を扱います。」**

- grammar：`what it can` は `what it can handle` の省略で「処理できるもの」。
- word：`ordinary` は「通常の」、`specialist` は「専門の」です。

---

### 58. And the genuinely difficult cases can go to a frontier model or a human.

**「そして本当に難しいケースはフロンティアモデルか人間に回せます。」**

- word：`genuinely` は「本当に」です。

---

### 59. There are already early experiments using Jev for browser automation, computer use, research paper classification, drones, trading, and even game control.

**「すでに、ブラウザ自動化、コンピュータ操作、研究論文の分類、ドローン、トレーディング、さらにはゲーム制御に Jev を使う初期の実験があります。」**

- grammar：`experiments using Jev for ...` は現在分詞の後置修飾。
- word：`classification` は「分類」、`even` は「〜さえ」です。

---

### 60. These are very early projects, not mature production case studies, but they show the kind of narrow decision-making problems the model is designed for.

**「これらはごく初期のプロジェクトで、成熟した本番事例ではありませんが、このモデルが設計対象とする狭い判断問題の種類を示しています。」**

- grammar：`the kind of problems (that) the model is designed for` は関係代名詞が省略され、前置詞 `for` が末尾に残っています。
- word：`mature` は「成熟した」、`case study` は「事例研究」。字幕の "decision-m" は decision-making です。

---

### 61. And that's probably the biggest idea behind Jev.

**「そしてそれがおそらく、Jev の背後にある最大の考えです。」**

- grammar：`the idea behind ...` は「〜の背景にある考え」。

---

### 62. It's not trying to replace GPT, Claude, or Gemini because it isn't designed to write articles, generate code, or handle open-ended conversations.

**「GPT、Claude、Gemini を置き換えようとしているのではありません。記事を書いたり、コードを生成したり、自由な会話を扱うようには設計されていないからです。」**

- grammar：`be designed to do` の否定形。
- word：`replace` は「置き換える」です。

---

### 63. It's targeting a different layer of the AI stack.

**「AI スタックの別の層を狙っているのです。」**

- word：`target` は動詞で「狙う」、`stack` は「技術の階層構成」です。

---

### 64. Traditional LLMs give software intelligence through language. Jev is trying to give software intelligence through decisions.

**「従来の LLM は言語を通じてソフトウェアに知能を与えます。Jev は判断を通じてソフトウェアに知能を与えようとしています。」**

- grammar：`give A B through C` は「C を通じて A に B を与える」。
- word：`intelligence` は「知能」です。

---

### 65. For years, we've mostly thought about AI as prompt to text.

**「何年もの間、私たちは AI を主に『プロンプトからテキストへ』と考えてきました。」**

- grammar：`have thought` は現在完了で「ずっと考えてきた」。
- grammar：`think about A as B` は「A を B として考える」。

---

### 66. Typesafe is proposing another interface, state plus question, followed by a decision and its probability.

**「Typesafe は別のインターフェース、つまり『状態＋質問』、そしてそれに続く『判断とその確率』を提案しています。」**

- grammar：`followed by` は「その後に〜が続く」。
- word：`propose` は「提案する」。字幕の "in its probability" は "and its probability" の誤認識と思われます。

---

### 67. And that could be a useful direction for AI systems because software doesn't always need another paragraph of generated text.

**「そしてそれは AI システムにとって有用な方向かもしれません。ソフトウェアは、生成テキストをもう一段落必要とするとは限らないからです。」**

- grammar：`doesn't always` は部分否定「いつも〜とは限らない」。
- word：`direction` は「方向」です。

---

### 68. Sometimes it just needs to know what to do next.

**「時には、次に何をすべきかを知るだけでいいのです。」**

- grammar：`what to do next` は「疑問詞＋不定詞」で「次に何をすべきか」。
