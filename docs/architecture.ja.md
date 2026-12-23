# TENGEN target architecture / 2026-12-23
状態: USER-DECLARED DESIGN / REVIEW / [一部を非作動試作で検証](verification.ja.md). 本文は設計メモの再構成であり歴史的OAEではない。

## 責務
人間自身をホストとするエッジハブ電脳。ASTROのAI人格/推論ハーネス、AtlantisのWorld/Meaning境界と独立。Trion Edge Network Genesis Engine / ネフェリム OSの命名は仮称。特定XR、BMI、クラウド、kernelを前提にしない。

## 来歴
- [Trion Bond v0.0.1β](https://github.com/saitoomituru/ZeroRoomLab-manifest/blob/main/note/20260708-1400__FOLD7G_TRION_BOND_PROTOCOL.md): Self-State / Causal Trace / Normative State、media agnostic、疎結合、Identity優先と物理不良の責任。物理通信規格とは異なる。人間端末向けprofileを提案し原典を改変しない。
- [GAND監査](https://github.com/saitoomituru/ZeroRoomLab-manifest/blob/main/docs/projects/gand-atlantis-astro-contract-audit-20260823.ja.md): 旧bootstrapとASTRO Presentation SDKを分離済み。Human GAND ABIを第三のprofileとして追加提案。VREML名は観測済み、VREM L1/L2の厳密な入出力はUNKNOWN。
- [AQC→refFAM](https://github.com/saitoomituru/ZeroRoomLab-manifest/blob/main/docs/theory/aqc-schemer-to-reffam.ja.md): methodとfactを分離。旧AQC YAML/JSONを再利用するのでなく意味責務をサルベージ。refFAMを実行権限や固定wire schemaと同一視しない。
- 旧OS3.xのagent定義・ObakeGoの保存資料は[出典台帳](traceability.ja.md)で照合。REYGUN-霊ガン-、オフトゥーンダイブVR、WebRTC/GPTs/ブラウザ拡張差、LAST_ORDER成立経緯は当事者回想。RayGANとREYGUNの同一性も未確定。

## Graph / ABI
Human <-> Spirits App (assist/presentation) / Skill equipment (manual tool) <-> TENGEN graph / local policy <-> SkillApp SDK <-> vendor driver <-> hardware.
外部A2A/ToolLevel FAMはedgeで終端。wet busは生体・装備・認知情報を扱うローカル領域の仮称で、外部SaaSに直接露出しない。Fold Gレベルleakは分類・同意・scope・失効を明示。観測FAMと方法refFAMは分離。物理I/Oの単位、座標、timestamp、freshness、deadline、品質、capability、provenanceは機械検証可能な型付き契約へ。
SkillとSpiritsの装着、ON/OFF、手動/支援状態を独立し可視化。Spirits OFFでも安全保護は維持。本人とデバイスの組ごとに、支援の範囲、開始・解除のサイン、適用場面を事前に定める。視線やセンサー入力も合意した条件でサインになり得る。本人指定のプロトコルで合意が成立した事実のみを、対象が共有されたA2A等のやり取りで伝える。検出モデル・Appと設定の版を含むOAEはローカルに留め、誤検出の切り分けを当該利用者と機器の設定単位で行う。法的帰責の監査をクラウドに委ねない。クラウドにはサインの変更・拒否・再承認を行う権限を与えない。人間の熟練、身体化、非言語認知をUX仮説として検証。意図次元（Astral）接続と物理制御は別軸。GANDとGUNDの命名差は当事者設計意図。パーメット逆流は比喩であり未知の物理現象の実証ではない。

## 時間と安全
法令上の要件は設計・導入時に確認し、必要な安全条件を機器側に組み込む。責任の所在を判断する手続きは即時支援の制御経路から分離する。クラウドの無応答や帰責判定の保留だけを理由に支援を遅延・中断させない。機器側の故障や本人の解除は独立に扱う。

意味推論/LLMは非決定論的な提案面。独立した実時間制御・安全監督、機械制約、watchdog、通信断/古い信号/権限失効時の機器別安全状態。単純停止が危険な機器もあるので個別hazard分析。LLMからアクチュエータ直結禁止。生体損傷を自動選択する設計は対象外。不可逆損傷の倫理的トレードは非作動シミュレーションで評価し、事故回避・救命・退避・事前合意を優先。本人意思は安全設計と第三者保護義務の代替ではない。
認知資源を第一級資源とする。視野遮蔽、強制広告、課金ゲート、誤誘導、ベンダー評価軸ドリフト、笑い男型認知ランサム（比喩）を故障モード登録。ローカルの信頼できる解除/表示経路、最小権限、署名、再生防止、センサー最小化、外部送信default deny、独立した緊急通信を検討。ログは最小化し保存期間/削除/同意を設定。医療・心理学上の効果は外部研究のscopeに留める。

## 検証
最初は音声読み上げ・合成IMU・画面表示のみ。mock driverとreplay、オフライン、切断、遅延、誤認、mode confusion、割込、電力の計測。次に非装着ベンチ、最後に別途安全審査済み限定機器。RTOS候補はTRON系/RTOS、Linux PREEMPT_RT、汎用host+独立MCU。Ubuntu Studioというdistribution選択だけではhard RTを保証しない。実機候補はiPhone/Watch、Quest、Vision系、音声端末、既存ジャンク。SDKアクセス・配布・電力・ネット・アクセラレータは未確認資源ゲート。
