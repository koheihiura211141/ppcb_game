# 追加の身体欠損・別コマ混入の補修記録

2026-12-10。全8ポーズを修正し、拍手データと対象外ポーズの参照には変更がないことを修正前マニフェストとの比較で確認。

## 最終アセット

| 対象 | ワークスペース内の画像 |
|---|---|
| 強攻撃少年・勝利：左肘を復元 | `assets/characters/bully/victory-repaired-v3.png` |
| ビビり・勝利：左手の指・髪先を復元 | `assets/characters/glasses/victory-repaired-v3.png` |
| ビビり・小ダメージ：指・髪先を復元、別コマの手を除去 | `assets/characters/glasses/damage-small-repaired-v3.png` |
| ビビり・大ダメージ：左手・髪・顔の輪郭を復元、余分な第三の手を除去 | `assets/characters/glasses/damage-large-repaired-v3.png` |
| ビビり・ガード、必殺技 | `assets/characters/glasses/guard-isolated-v3.png`、`special-isolated-v3.png` |
| 強攻撃少年・必殺技、大ダメージ | `assets/characters/bully/special-isolated-v3.png`、`damage-large-isolated-v3.png` |

生成補修はbuilt-in image_genを使用。各ポーズの元セルを編集対象として指定し、表情・衣装・ポーズの保持を要求。生成結果を目視し、手の指・肘・髪が収まるよう縦横比を維持して1024×768へ配置。対象の元アトラスは保存している。

断片除去の4ポーズは元セルを切り出し、主たる連結成分以外の混入を除去。元キャラクター本体の色・アルファと表示offsetを画素単位の比較で検証。独立画像なので、表示offsetを適用しても隣のセルが現れない。

生成原本の識別子は `scripts/body-audit-repairs.json`、取り込み処理は `scripts/import-body-audit-repairs.ps1`。ゲームはプロジェクト内のPNGだけを参照。

## 検証

- `tests/body-audit-repairs.html`：PC・390px幅で48項目合格。独立セル、本体画素・表示offsetの維持、余白、表示枠の不変を検証。
- `tests/sprite-bottom-alignment.html`：全108状態の下端検証に合格。
- `tests/shared-backgrounds.html`：全7AIの通常・勝敗・拍手・アクション背景168項目に合格。
- `tests/characters.html`：全7AIの12ポーズ、先読み、拍手2周期に合格。
- 前回修正した特大ダメージとスマホ対戦も回帰確認。

[修正後一覧](body-repairs-desktop.png) ／ [ビビり全ポーズ](body-repairs-glasses.png) ／ [強攻撃少年全ポーズ](body-repairs-bully.png)

## 正確な生成プロンプト

### bully-victory

Edit this exact transparent bully boy VICTORY sprite. Repair ONLY the missing outer elbow at viewer LEFT, which is unnaturally cut flat on a vertical line. Reconstruct its complete rounded skin contour and black outline naturally, matching the other elbow. Preserve the precise goofy victorious expression (both index fingers pulling under eyelids, tongue out), brown spiky hair, cheek bandage, red lightning sleeveless shirt, black fingerless gloves, colors, pose and framing. Do not change face, hands or costume. Both elbows, hands, fingertips, hair entirely inside canvas with transparent margins; waist may end at bottom. Single sprite, no labels/background, preserve transparent background. Remove extraction specks and colored fringes. Match reference's chibi anime linework exactly.

### glasses-victory

Edit this exact transparent nervous glasses boy VICTORY sprite. Repair missing anatomy at viewer LEFT: the large open hand is clipped through its outer fingers, and the pointed left end of hair is clipped flat. Reconstruct complete five digits on each hand (one thumb four fingers), naturally rounded fingertips, and the complete pointed angular swept hair silhouette. Keep BOTH hands and hair wholly inside canvas with transparent margins. Preserve exact shy smiling expression, round glasses, one blue sweat drop, olive short-sleeved shirt with white trim, diagonal blue strap, yellow three victory marks, body pose, hand foreshortening, proportions, color and anime black linework. Do not redesign, do not change emotion. Single coherent transparent waist-up sprite, no background, labels or extra effects. Surgical restoration of left hand and hair, other details unchanged.

### glasses-damage-large

Edit this exact transparent nervous glasses boy LARGE DAMAGE sprite. Main character is centered-left, leaning back, mouth open shouting, both hands extended toward viewer. Repair missing portions cut along vertical line at viewer LEFT: complete the angular swept hair tip, left facial/cheek outline, and the large open hand fingers. EXACTLY TWO hands, FIVE digits each (one thumb four fingers). REMOVE the isolated unrelated THIRD HAND at far RIGHT completely. Preserve main character's current damage expression, round glasses, sweat drop, olive shirt white sleeve trim, diagonal blue strap, foreshortening, pose and chibi anime style. Preserve yellow jagged impact burst behind him, repair its cropped edge if needed. All hair/head/hands/fingertips completely inside canvas with transparent margin on left, right, top. Waist may end at bottom. No added effects/text/background. Complete coherent transparent sprite matching original identity and linework, no redesign.

### glasses-damage-small

Edit this exact nervous glasses boy SMALL DAMAGE transparent sprite. Repair missing outer fingers of the open hand at viewer LEFT, cut flat by a vertical extraction boundary, and complete pointed hair tip if clipped. EXACTLY FIVE digits (one thumb four fingers) on the open hand, natural rounded ends fully inside canvas with margin. Other hand at viewer RIGHT stays clenched fist. REMOVE disconnected unrelated extra open hand, hair fragment and yellow large starburst at FAR RIGHT (those belong to next atlas cel). Preserve his current eyes squeezed shut behind round glasses, gritted teeth, blue sweat drop, olive short sleeve shirt white trim, diagonal blue strap, same body pose, hand foreshortening and chibi anime style. Keep the small yellow lightning mark and curved blue damage motion mark to LEFT of his head. Same identity, colors, proportions and expression, no redesign. Single coherent transparent waist-up sprite with all hair, hands and fingers inside canvas, no text or background.
