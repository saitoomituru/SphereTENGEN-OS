# Sphere TENGEN-天元-OS

Trion Edge Network Genesis Engine / ネフェリム Operating System (仮称)

状態: RESEARCH / 合成データによる非作動プロトタイプ. 人間の認知・身体・装備を接続するエッジ主権ハーネス。AIエージェントの自律化ではなく、人間の道具利用を拡張する。ASTROの人格ハーネス、AtlantisのWorld/Meaning OSとは独立した製品責務。

## 最初に試せること

合成IMU → VREM Lx試作アダプター → Trion観測 → FQuery → 人間向け計器、という経路を端末内で再生できる。Skillを装備して手動で読み、Spiritsを装着して明示的に支援をONにする。OFF後は手動に戻る。端末内に日本語音声がある場合だけ任意で音声を使える。

[初回セットアップ](DEVELOPMENT.md)後、`npm run demo` で [ローカル計器](http://127.0.0.1:3030/) を開く。画面なしなら `npm run replay -- --present`。合成専用で、実際のウェアラブル機器や駆動系には接続しない。

- [指示書との突き合わせ・旧資料の所在](docs/traceability.ja.md)
- [Human GAND の入出力と拒否条件](docs/contract.ja.md)
- [実測記録・RTOSと機器の選定表](docs/verification.ja.md)
- [設計レビュー](docs/architecture.ja.md)
- [開発環境](DEVELOPMENT.md)
- [上位Manifest](https://github.com/saitoomituru/ZeroRoomLab-manifest)

旧3.xxx.n、ObakeGo、GAND、VREM Lx、Trion Bondのサルベージは来歴と現行提案を分離する。実機、神経I/O、リアルタイム保証、安全認証は未検証。商用サードパーティの装備・Skill/Spirits Appを許容する設計目標であり、ライセンスは別途確定する。
