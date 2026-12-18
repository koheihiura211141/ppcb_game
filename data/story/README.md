# 会話データの編集方法

通常モード・ローグライトモード共通の会話基盤です。戦闘ルール・AI・音声設定は既存のものを使用します。HTTPサーバーでゲームを開き、「ストーリー」からモードを選択してください。

## 文章を入力する場所

`data/story/scenes.json` の `scenes` を編集します。JSONはUTF-8で保存してください。コメント・末尾の余分なカンマは使えません。

- `prologue`：今回の動作確認用の3セリフ。削除・差し替え可能です。
- `stage01_before` ～ `stage07_before`：各対戦前。`stage07_before` は最終戦前。
- `stage01_win` ～ `stage07_win`：各対戦勝利後。
- `stage01_lose` ～ `stage07_lose`：各対戦敗北後。
- `ending_before`：エンディング前。
- `ending`：エンディングの会話。終了するとクリア画面へ進みます。

仮セリフ以外は空です。`"dialogues": []` のシーン、未登録シーン、空のセリフは画面を表示せず通過します。敗北後は再挑戦画面へ戻ります。

```json
{
  "sceneId": "stage01_before",
  "background": "classroom_day",
  "characterMs": 35,
  "dialogues": [
    {
      "speaker": "ジンタ",
      "text": "1行目の文章です。\nここから2行目です。",
      "left": null,
      "center": null,
      "right": null,
      "activeSpeaker": null
    },
    { "speaker": "", "text": "名前のないナレーションです。" }
  ]
}
```

`\n` で任意に改行できます。長い文章は表示領域に合わせて最大3行ずつ自動改ページします。`characterMs` は1文字の表示間隔（ミリ秒）で、省略時は35です。表示中の操作はそのページの全文表示、表示完了後の操作は次のページ・セリフへ進みます。クリック・タップ・Enter・Spaceに対応します。右上のスキップは現在のシーンだけを終了します。

## 背景画像

添付の教室画像を `assets/story/backgrounds/classroom_day.png` に保存しています。文字やダイアログは画像に合成していません。

新しい背景を同じフォルダーに保存し、`data/story/assets.json` の `backgrounds` に登録します。

```json
"backgrounds": {
  "classroom_day": "assets/story/backgrounds/classroom_day.png",
  "classroom_evening": "assets/story/backgrounds/classroom_evening.webp"
}
```

シーンの `background` にIDを指定します。セリフごとに `background` を指定すると途中で変更できます。未設定は無地の背景です。画面全体を覆う `cover` 表示のため、縦横比は保ち、端をトリミングします。特にスマートフォンの縦画面では左右が切れます。

## 立ち絵と表情差分

今回は立ち絵を登録していません。透過PNG・WebPを `assets/story/characters/キャラクターID/表情ID.png` に置いてください。推奨例は `jinta/normal.png`、`jinta/smile.webp` です。ファイル名自体は自由で、一覧のパスと一致させます。

`assets.json` の `characters` に登録します。

```json
"characters": {
  "jinta": {
    "scale": 1,
    "x": 0,
    "y": 0,
    "expressions": {
      "normal": "assets/story/characters/jinta/normal.png",
      "smile": "assets/story/characters/jinta/smile.webp"
    }
  }
}
```

セリフで次のように指定します。

```json
{
  "speaker": "ジンタ",
  "text": "表情を切り替えられます。",
  "left": { "character": "jinta", "expression": "smile", "scale": 1, "x": 0, "y": 0, "fadeMs": 180 },
  "center": null,
  "right": null,
  "activeSpeaker": "left"
}
```

`left`・`center`・`right` に指定でき、左右2人の同時表示も可能です。各セリフで表示したい立ち絵をすべて指定します。省略または `null` は退場です。`expression` を変更すると表情が切り替わります。未登録・読み込み失敗の画像は表示しません。

`scale` は標準サイズに対する倍率、`x` は画像幅に対する横移動の%、`y` は画面下端からの持ち上げの%（0以上）、`fadeMs` は登退場のフェード時間です。縦横比を保ち、高さは画面内に制限します。画像の頭上に大きな透明余白を含めない素材を推奨します。`activeSpeaker` を `left`・`center`・`right` のいずれかにすると他の立ち絵が暗くなります。`null` は全員通常の明るさです。

## シーン追加と遷移

1. `scenes` 内に一意のキーで上の形式のシーンを追加します。
2. 既存の場面で呼ぶ場合は `stages` の `before`・`win`・`lose` を新しいキーに変更します。
3. 対戦順は `stages` の配列順です。現在は正良ジンタ、日向ヒカル、藤本シゲオ、瀬村ツキコ、柴山タケシ、白原クリス、姉です。`opponent` は既存AIのIDです。

既存フローは `js/main.js` の `playStoryScene(sceneId, next)` を使います。`next` に次の会話・戦闘開始・報酬選択・エンディング・メニューなどの処理を指定できます。会話の描画プログラムを変更する必要はありません。

別のモードから直接利用する例です（ゲームのルートページから呼び出します）。

```js
import {loadStory, mountDialogue} from './js/dialogue.js';
const story = await loadStory();
const dispose = mountDialogue(
  document.querySelector('#app'),
  story.scenes.stage01_before,
  story.assets,
  () => startBattle(), // 外部が決める終了後の処理
  {characterMs: 35}
);
// 途中で画面を破棄するときは dispose() を呼ぶ。
```

`mountDialogue` はタイマー・入力イベント・サイズ監視を終了時に解除します。空シーンも終了コールバックを1回呼びます。中断の `dispose()` は終了コールバックを呼びません。

ローグライトの能力・報酬そのものは今回の実装対象外です。各勝利後の会話を終えてから、最終戦以外で `panpan-story-reward` イベントを送ります。既存の報酬機能がない場合は準備中画面を表示します。報酬機能を接続する際はイベントを `preventDefault()` し、選択完了時に `event.detail.resume()` を1回呼んでください。会話のスキップでは報酬選択・対戦をスキップしません。

## 確認用ページ

`tests/dialogue.html` は文字送り・改ページ・空データ・終了処理などの確認、`tests/story-integration.html` は通常・ローグライトから会話を経由して対戦を開始する確認です。HTTPサーバーから開くと結果を表示します。
