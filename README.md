# Sphere TENGEN-天元-OS

![Sphere TENGEN OSの構想図。手動で使うSkillと任意の支援を担うSpiritsを分け、本人が提示方法を選び、支援を解除できる。](docs/img/hero.png)

**力に飲まれるな。力を使え。**

認知・身体・装備をつなぐ、人間主権のメタハーネス。<br>
Trion Edge Network Genesis Engine / ネフェリム Operating System（仮称）

例えば、両手がふさがっているとき、計器の値を耳で聞きたい。作業に集中したいときには、声を止めたい。そのあとも、自分で必要なときにだけ値を確かめたい。

TENGENは、この「道具を使う」と「支援を受ける」を別々に選べるウェアラブル向けOSを目指しています。何を伝えるか、いつ割り込んでよいか、どの感覚に届けるか。その決定権を、装備を使う本人の手元に置きます。

**現在はCX（利用体験）の設計思想を、合成データだけのトイモデルで実験中です。**<br>
[計器を試す](#合成計器で試す) · [SDKの要求をレビューする](#sdkの要求レビューに参加する) · [研究を支援する](#スポンサーと機材協力の募集)

## 同じ装備で、支援だけを切れるか

| 操作 | 本人が選ぶこと | 合成計器の動作 |
|---|---|---|
| Skillを装備する | どの道具を使うか | 手動利用を許可し、ボタンで値を読む |
| Spiritsを装着する | どの支援を用意するか | 装着だけでは割り込まない |
| 支援を許可し、ONにする | いつ自動介入を受け入れるか | 新しい観測をもとに間隔を空けて読み上げる |
| **ASSIST OFF** | いつ手動に戻るか | 音声停止を要求し、許可の残り時間は手動で読める |
| 許可を取り消す・模擬機器を切断する | 接続を続けるか | 観測を破棄し、再接続しても支援を自動復帰させない |

実験の問いは、**操作を減らしても、本人が今のモードを見分け、すぐに介入を止められるか**。現在の自動試験で確認しているのは状態遷移と拒否条件です。認知負荷の軽減や現場での安全性は未評価です。

将来は眼鏡のHUD、腕時計の振動、音声端末などから、仕事に合った提示先を選べる構想です。視界を覆う広告や課金ゲートを、支援の権限で表示させないことも設計要件に含みます。

## 合成計器で試す

[開発環境の準備](DEVELOPMENT.md)にはGit、Node.js 24、npm、Python 3.11以上を使います。初回はリポジトリ直下で次を実行します。

```sh
git submodule update --init --recursive
npm ci --ignore-scripts --no-audit --no-fund
sh scripts/verify.sh
npm run demo
```

[ローカル計器](http://127.0.0.1:3030/) を開き、**Skill 装備 → Spirits 装着 → 支援も許可 → 支援 ON → 支援 OFF → 手動で読む**を試せます。許可は試験用に5秒で切れます。時間が足りない場合は再度許可してください。端末内の日本語音声が使える場合だけ、音声を任意で有効にできます。

画面なしで試す場合は `npm run replay -- --present`。初回取得後はキャッシュから再検証できます。[検証記録と計測条件](docs/verification.ja.md)も公開しています。

## アーキテクチャ概要

[SphereOS Atlantis](https://github.com/saitoomituru/SphereOS-Atlantis) が扱うのは、複数の世界と意味の境界です。TENGENはその考え方を、人が身体の延長として使う道具と、本人の意思の境界に適用します。Sphere-DOSは開発・検証に使用しています。実機向けのOSと安全制御系は選定中です。

```mermaid
flowchart LR
  D["機器・センサー"] --> V["ベンダーのドライバー"]
  V --> S["SkillApp SDK"]
  S --> E["TENGEN エッジ<br/>Human GAND ABI"]
  Q["FQuery / refFAM<br/>観測の読み方"] --> E
  E --> M["Skill 手動操作"]
  E --> A["Spirits 任意の支援"]
  M --> H["本人"]
  A --> H
  H -->|"許可・拒否・OFF"| E
```

図は目標構成です。試作では機器を合成IMUに、装備をZ軸加速度の計器に絞っています。

- **観測と解釈** — Trion Bondの自己状態・因果履歴・規範状態を一つの観測にまとめます。観測値を読む方法は版を固定したrefFAMに分け、FQueryで検査します。
- **本人と機器の合意サイン** — 何を支援の開始・解除の合図とするかは、本人とデバイスの組み合わせごとに決めます。ある人が視線を合図に選んでも、別の人が同じ場所を見る動作には意味を持たせない、といった設定を想定しています。
- **外部に伝えること** — 本人が指定したプロトコルに従って合意サインを検出したら、A2Aなどでは、対象が共有済みのやり取りに「合意が成立した」という事実だけを返します。どのモデルやAppが、どの設定で何を検出したかは手元の観測記録（OAE）に残します。誤検出は本人と機器の設定単位で追跡し、クラウドには法的帰責の監査を委ねません。[試作の通知と記録](docs/contract.ja.md#合意通知とローカルoae)
- **クラウドが介入できない範囲** — 合意サインの解釈や効力をクラウドが上書きすることは認めません。とっさの支援が遅れたり途切れたりしないよう、クラウドの応答や法的責任の所在が確定するのを待たず、事前に合意した範囲と機器の安全条件に従って手元で判断します。
- **支援と安全保護** — 支援を切っても独立した安全監督と緊急通信を維持する設計を目指します。機器ごとの安全状態を検討し、AIの提案を駆動系へ直結させません。現試作に実機の駆動経路はありません。

[設計レビュー](docs/architecture.ja.md) · [旧OS 3.x・ObakeGo・GANDの出典と移植判断](docs/traceability.ja.md) · [ZeroRoomLab Manifest](https://github.com/saitoomituru/ZeroRoomLab-manifest)

## 提供するSDKとドラフトRFC

最初の提供物は、機器ベンダーとアプリ作者が同じ入力例と拒否条件で接続を試せる公開契約です。以下を**TENGEN内の意見募集用ドラフト**として公開します。安定版SDKの配布、互換性保証、商用ライセンスの確定は今後の課題です。

| 草案 | 提供方針と現在の資料 | レビューしたい点 |
|---|---|---|
| RFC 01 · Human GAND ABI / Trion Bond | [契約](docs/contract.ja.md)・[観測スキーマ](profiles/trion.schema.json)・[合成例](fixtures/trion.json) | 主体、由来、期限、許可範囲を複数機器間でどう照合するか |
| RFC 02 · VREM Lx アダプター | [試作入力スキーマ](profiles/vrem-lx.schema.json)・[変換例](src/contract.js) | 異なる単位・座標・時計、欠測や再起動をどう渡すか |
| RFC 03 · SkillApp / Spirits App SDK | [制御例](src/edge.js)・[テスト](test/edge.test.js)・[再生台本](fixtures/watch.json) | 本人と機器ごとに合意サインをどう定義し、開始・解除・復帰をどう伝えるか |

VREM Lxの現行入力は合成IMU用の新規提案です。旧資料で確認できたVREML1の名称だけから、当時のL1/L2との互換性は判断できません。

## SDKの要求レビューに参加する

例えば「林業で両手がふさがる。計器の読み上げは欲しいが、無線の受信中は割り込まないでほしい」といった現場の制約を募集しています。コードや実機がなくても参加できます。

[観測・接続仕様 #3](https://github.com/saitoomituru/SphereTENGEN-OS/issues/3) ／ [装備・支援の権限 #4](https://github.com/saitoomituru/SphereTENGEN-OS/issues/4) ／ [故障・安全上の反例 #7](https://github.com/saitoomituru/SphereTENGEN-OS/issues/7)

1. どの作業で、どんな機器を使いたいですか。
2. 手動で使いたい機能と、自動で任せたい支援は何ですか。
3. いつ割込みを拒否し、どう解除したいですか。切断後も残すべき機能はありますか。
4. 合成データで再現するなら、どんな入力と期待結果になりますか。

公開Issueには個人の生体データ、端末識別子、認証情報を載せないでください。

## 資材に応じた実装計画

**ヒューマンテストは資金不足のため保留中です。** 電力・通信環境と試験資金の確保後に再開を検討します。装着試験、生体データ取得、被験者による操作・認知評価の開始時期は未定です。

| 確保できた資源 | 次に進めること |
|---|---|
| 現在の開発環境 | 合成リプレイと異常系テストを拡充し、SDK要求をドラフトに反映 |
| 音声端末・時計・XR機器 | [非装着での端末比較 #11](https://github.com/saitoomituru/SphereTENGEN-OS/issues/11)。オフライン音声、OFFから消音までの時間、電力、SDK費用を確認 |
| IMU・MCU・評価ボード・計測器 | [独立監視のベンチ試験 #10](https://github.com/saitoomituru/SphereTENGEN-OS/issues/10)。TRON系、Linux PREEMPT_RT、汎用ホスト＋独立MCUを比較 |
| 電力・通信・資金と安全審査の条件 | 用途ごとのリスク、同意、退避、緊急通信を確認し、限定的な評価の可否を判断 |

機種や導入順序は固定していません。[ロードマップ #1](https://github.com/saitoomituru/SphereTENGEN-OS/issues/1) ／ [RTOS選定 #5](https://github.com/saitoomituru/SphereTENGEN-OS/issues/5) ／ [機材・SDKの制約 #6](https://github.com/saitoomituru/SphereTENGEN-OS/issues/6)

## スポンサーと機材協力の募集

最優先は、研究を続けるための**電力・通信などの基盤費**です。継続支援のほか、余剰の音声端末、評価ボード、IMU、電力計、SDK利用環境の提供や技術レビューも歓迎します。

[GitHub Sponsorsで支援する](https://github.com/sponsors/saitoomituru) · [ZeroRoomLabの支援方針と使途](https://github.com/saitoomituru/ZeroRoomLab-manifest/blob/main/FUNDING.md) · [機材の適合性を相談する](https://github.com/saitoomituru/SphereTENGEN-OS/issues/6)

機材の相談は型番・動作状態・利用条件だけで始められます。連絡先や送付先は公開Issueに書かないでください。支援に伴う製品の納期、独占権、仕様決定権の保証はありません。
