# キャラクター画像の欠損調査（2026-12-10）

全7AIが使う6種類の画像セットを調査。各12ポーズ＋拍手6状態、合計108表示をPCの実描画で確認し、疑わしい箇所は元画像のセルも拡大して確認した。初心者少年と最強少年は同じ画像セット。腰から下を画面外に置く既存の構図は欠損に数えていない。

## 修正した箇所

強攻撃少年（ガキ大将）の特大ダメージ。元画像セルの x=144 で、画面左の指先と靴が垂直に欠けていた。両手の指先と靴の輪郭を復元した独立画像 `assets/characters/bully/damage-critical-repaired-v2.png` に変更。縦横比を維持して1024×768へ配置し、手・頭の上下左右の余白を確認。従来のセル用offsetYは適用しない。

PC・390px幅で `tests/bully-critical.html` の9項目が合格。108状態の下端検証も合格。背景・レイアウト・他のポーズの参照は維持。

## 追加で確認した欠損（後続依頼で修正済み）

| キャラクター | ポーズ | 確認した欠損 | 根拠 |
|---|---|---|---|
| 強攻撃少年 | 勝利 | 画面左の肘の外側が垂直に切れている | 元画像セルのx=144で輪郭が途切れる。`../tmp/body-audit/bully-victory.png` |
| ビビり（眼鏡少年） | 勝利 | 画面左の開いた手の指と髪先が欠けている | 元画像セルのx=236で切れている。`../tmp/body-audit/glasses-victory.png` |
| ビビり（眼鏡少年） | 大ダメージ | 画面左の手と髪・顔の左端が切れている | 元画像セルのx=236で切れている。`../tmp/body-audit/glasses-damage-large.png` |
| ビビり（眼鏡少年） | 小ダメージ | 追加の拡大確認で、画面左の手の指先にも欠けを確認 | `../tmp/body-audit/glasses-damage-small.png` |

初心者少年／最強少年、元気少女、必殺技少女、堅実少女、および各キャラクターの拍手では、今回の確認範囲で新たな明らかな身体の欠損は見つからなかった。

ビビりのガード・必殺技・小ダメージ・大ダメージ、強攻撃少年の必殺技・大ダメージで確認した別コマの断片も除去済み。独立セルを参照する構成にし、表示offsetで隣のセルが露出することを防いだ。[修正後の詳細・生成記録](body-audit-repairs-notes.md)。

## 表示一覧

- [初心者少年／最強少年](audit-boy-poses.png)
- [元気少女](audit-sporty-poses.png)
- [ビビり](audit-glasses-poses.png)
- [必殺技少女](audit-specialist-poses.png)
- [強攻撃少年・修正後](bully-critical-repaired.png)
- [堅実少女](audit-theorist-poses.png)

拍手は `audit-boy.png`、`audit-sporty.png`、`audit-glasses.png`、`audit-specialist.png`、`audit-bully.png`、`audit-theorist.png` で確認。

## 画像補修の記録

Built-in image_genを使用。編集元は現行bully/poses.pngのcell 11。採用出力は画像生成ライブラリの `exec-7276c432-37cd-422c-833c-cd1626f7a9dc.png`。ゲームはワークスペース内の修正PNGを使用する。取り込み処理は `scripts/import-bully-critical.ps1`。

最終プロンプト:

Edit target: exact provided transparent chibi spiky brown-haired bully boy CRITICAL DAMAGE sprite. Repair missing anatomy from the old extraction: the large foreground hand at VIEWER LEFT is cut flat on its left side (fingertips) and the left shoe is cut flat at the same line. Reconstruct complete rounded fingertips, ONE thumb FOUR fingers with fingerless black glove, and complete naturally rounded outer shoe silhouette. Both hands have exactly five digits. Preserve the exact character identity, face screaming upward, cheek bandage, hair, red lightning tank top, tan shorts, black fingerless gloves, red/white sneakers, dramatic falling backward foreshortened pose, colors and anime linework. Keep both complete hands, all fingers, both shoes and head entirely INSIDE canvas with generous transparent margin on left/right/top. Remove disconnected extraction debris and colored fringes. Do not crop any fingertips or shoes; bottom soles may approach bottom but keep complete. Single coherent full sprite, transparent background, landscape 4:3, same pose, no text, background or new effects. Surgical missing-parts reconstruction, no redesign.
