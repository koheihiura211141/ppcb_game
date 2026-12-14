# 起動演出の実装・確認記録

## 動作

`SOUND_SELECT → DISCLAIMER → OPENING → TITLE_INTRO → TITLE → MENU`

- `js/startup.js` が起動中の入力、画面状態、タイマー、イベント、メディアを所有する。終了時に解除する。
- 注意書きは0.5秒表示開始、3秒維持、0.5秒終了。途中のクリック・タップでは、その時点の透明度から0.5秒で終了する。
- OPは差し替え指定された `panpan_cutin_full.mp4` をそのまま再生する。サウンドON時は動画に含まれる音声も再生する。クリック・タップ時は映像と音声を0.5秒で消す。
- 主題歌は毎回0秒から再生し、`currentTime` を基準に黒画面からタイトルへ切り替える。OFFでもミュートで同じ時計を使う。ループ時にタイトルを隠さない。
- Web AudioのGainとメディアのmuteを連携し、OFFを再生開始前に反映する。開始ボタン効果音は既存の合成効果音を流用する。
- メディア再生失敗時は次へ進む。再生位置が12秒間進まない場合も待機を解除する。主題歌が使えない場合だけ設定秒数のタイマーでタイトルを表示する。
- 起動中の背景UIはinertにし、押下後の処理中は入力を受け付けない。
- 画像とボタンは同じアスペクト比のコンテナ内で拡縮する。余白は黒。

## ファイル

- `js/startup.js`：起動専用コントローラーと時間設定。
- `css/startup.css`：画像配置、判定範囲、発光、フェード。
- `js/main.js`：起動とタイトルへの再訪を新コントローラーに接続。既存メニューに戻す。
- `js/audio.js`、`js/settings.js`：ユーザー操作による音声初期化、設定変更通知。
- `index.html`：CSS読込とサウンド設定ラベル。
- `assets/startup/`：提供素材5点。元ファイルとのSHA-256一致を確認。再生成・加工なし。
- `scripts/serve.mjs`、`scripts/serve.ps1`：MP3/MP4のMIME、Range、HEAD応答。既存サーバーは再起動して反映する。
- `tests/startup.html`、`tests/startup-tests.js`、`tests/startup-failures.js`、`scripts/check-startup.ps1`：起動テスト。
- `tests/startup-helper.js`と既存UI・レイアウト・初回読込・ターンテスト：新しい起動画面を通過させる補助。バトルの検証内容は維持。

## 確認結果（Chrome headless）

- 起動105項目：ON/OFF通常起動、注意書きのみ／OPのみ／両方のスキップ、実主題歌ループ、連打、拡縮、メディア再生拒否からメニュー到達：PASS。
- 7AI対戦・再戦・入力ロック：PC幅754項目、390px幅831項目：PASS。
- 初回画像デコード待機7項目、ターン進行：PASS。
- モバイルレイアウト390×844、375×667、360×640、320×568、430×932、390×667：PASS。
- Chromeタッチエミュレーション：OFF選択、注意書き／OPスキップ、844×390への回転後のボタン位置、メニュー到達、オプションOFF連動：PASS。
- 実HTTP 404による動画／音源読込失敗、および動画12秒＋主題歌12秒の再生位置停止からメニュー到達：PASS。

再実行例（別ターミナルでサーバーを起動）：

```powershell
powershell -ExecutionPolicy Bypass -File scripts/serve.ps1 -Port 8082
powershell -ExecutionPolicy Bypass -File scripts/check-startup.ps1 -Port 8082
powershell -ExecutionPolicy Bypass -File scripts/check-startup.ps1 -Port 8082 -Name startup-touch -Width 390 -Height 844 -TouchSmoke
powershell -ExecutionPolicy Bypass -File scripts/check-startup.ps1 -Port 8082 -Name startup-failures -Failures
```

## 未解決・未確認

- **ボーカル開始の聴感確認は未完了。** `STARTUP_CONFIG.vocalStart = 0.30` は仮設定。提供の参考動画 `sound_on_opening.mp4` と主題歌の波形相関から、主題歌開始位置7.328秒（相関0.973）とタイトルへのカット約7.63秒を求め、その差を採用した。歌声の開始を直接確認した値ではない。ユーザー了承により仮設定のまま作業を継続した。聴感確認後はこの定数を調整する。
- iOS Safari／Android Chromeの実機確認と、スピーカーでの音声フェード聴感確認は未実施。タッチエミュレーションと実メディア再生による検証まで。
- 通信回線を切断する試験は未実施。HTTP 404、再生Promise拒否、再生位置が進まない状態による失敗経路は検証済み。

## OP素材差し替え

- 旧 `panpan_opening_9805.mp4` を、ユーザー指定の `panpan_cutin_full.mp4` に差し替えた。配置先は `assets/startup/opening-cutin-full.mp4`。元ファイルとSHA-256一致。
- URLに素材版を付け、旧動画のキャッシュが残ることを防ぐ。サウンドONは音声あり、OFFはミュート。

## OP無音の追加調査と対策

- ユーザー環境では主題歌だけ聞こえるとの報告。こちらのChromeでは変更前からOP出力信号を計測できており、実環境の原因は未確定。
- 動画・主題歌の音声ノードをON/OFFの操作時に作成し、ボタン効果音と同じAudioContextで初期化するよう変更。再生開始時にもresumeを実施。終了時は共有Contextを閉じず、起動専用ノードだけを切断する。
- ON選択時に保存音量が0の場合は0.4へ戻す。OFFのミュートは維持。
- 動画の実ファイル名、起動モジュール、エントリーポイントのURLを更新し、古い素材・起動処理のキャッシュを避ける。
- 修正後のChromeで実ON操作→OP再生中のGain出力を計測：Context running、muted false、再生中、音量0.4、出力ピーク0.136。起動105項目もPASS。
- `scripts/check-op-audio.ps1 -Port 8082` と `tests/startup-audio-output.html` を追加。音源デコードの有無だけでなく、実再生中の音声出力を検証する。
- ユーザー実環境のスピーカーで聞こえるかは再確認が必要。

## ヘッダーのちらつき・画像の途中表示対策

- HTMLの初期状態から `startup-active` を指定。起動演出中は背後のヘッダー、メイン、フッターを非表示にし、フェードを黒背景上で行う。メニューを作成してから起動レイヤーを外し、通常UIを表示する。
- 起動画像3点を先読みし、`Image.decode()` が完了した同じ画像要素を再利用する。読込途中の画像を表示しない。
- 注意書きは画像の準備完了後に4秒の表示を開始。タイトル画像と音声の準備完了後に主題歌を開始するため、画像待ちでボーカルとの同期がずれない。
- OP・主題歌は再生可能になるまで黒背景で待機する。待機は最大12秒で解除し、既存のメディア失敗復帰につなげる。
- 起動105項目PASS。`tests/startup-loading.html` ではタイトル画像のデコードを意図的に遅らせ、各フェード中の背後UI非表示、主題歌の待機、デコード後のタイトル表示、メニューでのUI復帰の9項目PASS。
