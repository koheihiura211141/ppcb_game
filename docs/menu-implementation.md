# メニュー画面

## ファイル

- `js/menu.js`: 表示、マウス・キーボード・タッチ操作、自動紹介、遷移演出、タイマー解除。
- `js/menu-config.js`: 画像・名前・セリフ・倍率・位置とメニュー項目。
- `css/menu.css`: 黒板、紙、マグネット、独立SVGアイコン、吹き出し、レスポンシブ表示。
- `js/main.js`: 起動後の接続、ストーリーモード選択、図鑑、既存画面への接続。
- `index.html`: メニューCSS読込。

## 素材

`assets/menu/` に原本を変更せずコピー：`mamoru.png`、`jinta.png`、`hikaru.png`、`shigeo.png`、`chris.png`、`logo.png`。
再生成・切り抜き・再圧縮は行っていない。参考メニュー全体の画像は背景として使用していない。

## 瀬村ツキコの追加

透過画像を `assets/menu/tsukiko.webp` 等に配置し、`js/menu-config.js` の `settings.image` を `null` から `base+'tsukiko.webp'` に変更する。必要なら同じ行の `scale`（倍率）、`x`、`y`（百分率）を調整する。未登録・読込失敗時は川上守を表示する。

## 遷移とサウンド

ストーリーは通常／ローグライト／もどるを表示。両モードのゲーム本体は既存にないため準備中画面へ進む。フリーバトルは既存のAI選択、チュートリアルは既存の遊び方、設定は既存ダイアログ、能力図鑑は技の基本説明へ進む。
既存 `audio.js` の効果音と設定を使用。自動紹介は無音。起動BGMは既存の起動処理が終了時に停止する仕様を維持し、メニューからBGMを新規再生しない。

## 検証

`tests/menu.html` と `scripts/check-menu.ps1` で初期表示、全画像・指定セリフ、ホバー解除、フォールバック、連打防止、復帰、破棄、横幅を検証。`scripts/check-menu-integration.ps1 -TouchSmoke` は実際の起動からタッチで各遷移と自動紹介を確認する。
ブラウザー検証画像・結果は `tests/menu-*.png` と `tests/menu-*-result.txt`。

確認結果：1440×1000、390×844、844×390 の表示検証PASS。起動演出からの実タッチ操作、自動紹介、全遷移、モード選択、初期状態への復帰、サウンドOFF引継ぎPASS。音声の聴感検証は未実施。既存の戦闘・AI・起動演出の処理は今回変更していない。


表示枠修正：タイトルと共通の幅 min(100vw,150svh)・縦横比3:2・中央配置・黒い余白へ統一。内部寸法はコンテナ幅に連動し、全セリフの文字領域と吹き出しが枠内に収まることをPC・スマホ縦横で検証。


見た目の調整：川上守は透明余白を考慮して x=11% に設定（設定用の代替表示も同じ）。メニュー5アイコンは js/menu-icons.js で管理する独立SVGに描き直し。見出しとメニュー項目は同梱のYomogiフォントとSVGクレヨン粒子フィルターを使用。セリフと提供ロゴには適用しない。フォント配布元 https://github.com/google/fonts/tree/main/ofl/yomogi 、ライセンス assets/fonts/Yomogi-OFL.txt 。


設定キャラクター追加：提供された『ギア整備に挑む笑顔の少女.png』を未加工で assets/menu/tsukiko.png に配置し、settings.image に登録。scale=1.12、x=-3% で歯車も含めて表示。原本とのSHA256一致を確認。フリーバトルは横向きの閉じた拳を左右から向かい合わせ、中央の火花と赤・青の袖で対戦を表すアイコンへ変更。PC・スマホで画像読込・指定セリフ・表示枠の検証PASS。


フリーバトルアイコンを新しい添付画像に変更。内蔵image_genで添付画像の背景を透過し、握りこぶしの形・配色とクレヨン塗りを維持。配置先 assets/menu/free-battle-crayon.png、編集プロンプト assets/menu/free-battle-crayon-edit.json。起動時に事前読込し、ラスタ自身のかすれを使用するため追加のSVGかすれフィルターはこのアイコンに適用しない。


設定のセリフを『いい感じに調整してね～』に変更。内蔵image_genで肌のみを白めのピンク系に調整した assets/menu/tsukiko-fair.png を登録。原本 tsukiko.png は保持。編集プロンプトは assets/menu/tsukiko-fair-edit.json。PC・スマホで画像読込とセリフの収まりを確認。

