# 原指示と公開資料の突き合わせ

基準は利用者の設計メモと [TENGEN 37d068f](https://github.com/saitoomituru/SphereTENGEN-OS/tree/37d068ffeeed0cd0d52ecb94dafefbac52288047)。
上位資料は齋藤みつる（ふさもふ） / ZeroRoomLab の [Manifest 97414f5](https://github.com/saitoomituru/ZeroRoomLab-manifest/tree/97414f5df90670b3740e7f784b874f445b04bca6) を参照。以下の移植判断はTENGEN側の提案。

## 出典台帳と差分（#2、#3）

| 項目 | 今回照合できた資料 | 移植する責務と未解決点 |
|---|---|---|
| OS 3.x / GAND | [Q3旧agent定義 L30–99](https://github.com/HIPSTAR-IScompany/quantaril_cloud_Q3/blob/f1105cf2495392212e548c622b4bb0b706077401/.agent/backup/AGENTS.SphereOS3-Makina.legacy.md#L30-L99) のSHA-256 `f78a9112ca2c58e27352e945b6c130dd65e33237f167fcb61feca0f8a2c240a2` が [台帳](https://github.com/saitoomituru/ZeroRoomLab-manifest/blob/97414f5df90670b3740e7f784b874f445b04bca6/docs/projects/gand-local-salvage-inventory.ja.md#L124-L137) と一致 | GAND同期を呼ぶ側の記述。旧bootstrap・ASTRO Presentation・TENGENの人間向けprofileを分離。旧実行環境の復元は未確認 |
| VREM Lx | 同ファイルL83のfallbackに VREML1 / REM_PROXY_LAYER、L93/99にVREML。[監査§8](https://github.com/saitoomituru/ZeroRoomLab-manifest/blob/97414f5df90670b3740e7f784b874f445b04bca6/docs/projects/gand-atlantis-astro-contract-audit-20260823.ja.md#L136-L148) と照合 | チャネル名の証拠。L1/L2の責務、接続条件、当時の稼働はUNKNOWN。mock-imu@1は新規試作 |
| ObakeGo | [保存版README](https://github.com/HIPSTAR-IScompany/ObakeGo/blob/ebbf4acde77aba00d2701ff19fe2cc7d9cbe07fc/README.md#L182-L249)、[QCP-7G.v1.0](https://github.com/HIPSTAR-IScompany/ObakeGo/blob/ebbf4acde77aba00d2701ff19fe2cc7d9cbe07fc/quantaril_cloud_7GLink_Protocol.md)、sample_config.json | 観測・意図・出力の三帯を歴史資料として保持。旧AQC、GPTs Actionsのオンライン機能は停止。旧設定や外部認証を流用せず、観測者・文脈・来歴の責務を引き継ぐ |
| Trion Bond | [Fold 7G v0.0.1β §§1–5](https://github.com/saitoomituru/ZeroRoomLab-manifest/blob/97414f5df90670b3740e7f784b874f445b04bca6/note/20260708-1400__FOLD7G_TRION_BOND_PROTOCOL.md) | 現行草案のSelf-State / Causal Trace / Normative Stateを一つの観測に持たせる。旧三帯との一対一変換は未定義。Identityと計測品質を両方検査。署名・機器認証は未実装 |
| AQC → refFAM | [責務移行](https://github.com/saitoomituru/ZeroRoomLab-manifest/blob/97414f5df90670b3740e7f784b874f445b04bca6/docs/theory/aqc-schemer-to-reffam.ja.md)、[FQuery参照境界](https://github.com/saitoomituru/FQuery/blob/5def6e85a1f448aa9c92cfb761bc655aa07c3bdc/docs/specification/fam-reference-boundary.ja.md) | 観測値は時系列の事実候補。固定版の方法だけをrefFAMに置く。FQueryの検証とローカル許可を分離 |
| WebRTC / LAST_ORDER | [Product Architecture v0.1.1](https://github.com/saitoomituru/ZeroRoomLab-manifest/blob/97414f5df90670b3740e7f784b874f445b04bca6/note/20260707-1649__SphereOS_Product_Architecture_v0.1.1.md#L1285-L1289) にP2P候補、[現行Q](https://github.com/saitoomituru/FQuery/blob/5def6e85a1f448aa9c92cfb761bc655aa07c3bdc/packages/core/src/evaluator.ts) にlast-order | GPTs / WebKit / ブラウザ拡張の再現差と成立経緯は当事者回想。旧端末、SDK版、比較ログは未取得。試作では不明な入力を保留 |
| REYGUN・オフトゥーンダイブVR | 当事者メモ。上記監査にはRayGAN-BMIの別記あり | 同一性はUNKNOWN。旧コード・ライセンス・入出力例を確認するまで自動変換しない。旧環境復元はVMイメージ、SSD容量、権利確認を要する。今回の合成試験には旧環境は不要 |

## 人間向けの設計判断

| 指示書の要点 | 試作と残件 |
|---|---|
| 機種非依存の意味ABI、手動装備と自動支援を分ける | [契約](contract.ja.md)でローカル計器の一経路を実装。機器 → driver → Skill → edge → 人間の接続を固定した最小例。汎用グラフ、複数機器の同期、Magi/RaphaelやMoE連携は未実装 |
| 主権・認知資源・逆流の防止 | 合意サインは本人・機器ごとに定義する方針。現試作はローカル操作に限定し外部提案を全拒否。本人操作、割込間隔、解除、失効をテスト。本人確認やベンダー評価軸の意味変化の検知は未実装 |
| 独立安全監督、救命通信、不可逆損傷のトレード | [選定・故障表](verification.ja.md)で扱う。物理駆動・人身損傷の選択は実装しない。警報優先順位と退避は現場別レビューに残す |
| 実機とリアルタイム処理 | #5 / #6 で管理。デモの時間設定は試験値。既存のSphere-DOSは開発用依存に限定 |
