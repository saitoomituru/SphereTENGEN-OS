# TENGEN 開発環境

[Manifest](https://github.com/saitoomituru/ZeroRoomLab-manifest) → [AGENTS.md](AGENTS.md) → 固定された Sphere-DOS の AGENTS.md / SPHERE-DOS.ja.md の順で前提を確認する。Surface 2 の開発用 CLI として利用する。ターゲットRTOSの選定は [#5](https://github.com/saitoomituru/SphereTENGEN-OS/issues/5) で扱う。

## 初回のみネットワークを使う

POSIX shell、git、Python 3.11以上（venv込み）、Node 24、npm 10以上を用意する。リポジトリ直下で実行する。

```sh
git submodule update --init --recursive
npm ci --ignore-scripts --no-audit --no-fund
sh scripts/verify.sh
```

初回のnpm依存は固定版TypeScriptのみ。FQueryのcoreとfam-coreは固定したソースをそのままtscでビルドする。上流の全アプリやモデルは不要。サブモジュールの自動追従、workspace init、認証、依存先のcommit変更は行わない。

## キャッシュ後の再検証

`sh scripts/verify.sh` はgitlinkと作業側HEADのずれで中断し、次の処理、npmのオフライン再インストール、ビルド、単体テスト、台本再生を順に行う。npm ci はローカルの node_modules を再構築する。初回と同じnpmキャッシュを使うこと。開発中の反復は `npm run check` だけでもよい。

```sh
cd .vendor/SphereOS-Atlantis
python3 scripts/bootstrap_venv.py --json
.venv/bin/python -B -m atlantis_cli sphere-dos status
.venv/bin/python -B -m atlantis_cli status validate
```

`NOT-BOOTED` は状態表示。独立ランタイムの起動と台帳の整合性検査は別々に記録する。

## 実行例

リポジトリ直下に戻って実行する。

```sh
npm test
node src/replay.js fixtures/watch.json
node src/replay.js --present
npm run bench
npm run demo
```

- 標準出力は各イベントの状態・判定だけ。読み上げ用合成文は `--present` 指定時のみ標準エラーに出す。リプレイ台本は信頼済みのローカル試験入力で、第三者から制御台本を取り込まない。
- デモは必要ファイルを .demo 配下に配置し127.0.0.1:3030で配信する。JSON modules対応のブラウザを使う。Skill装備 → Spirits装着 → 支援も許可 → 手動で読む → 支援ON → 支援OFF。許可は5秒で失効する。終了はCtrl+C。端末音声は初期OFF。合成データのみを使い、実機操作中や装着中には使わない。
- 追加検査は任意。Python jsonschema 4系があれば `python3 scripts/check-schemas.py`。PlaywrightとChromiumがあれば `sh scripts/demo.sh && node scripts/check-demo.cjs`。システムのChromiumを使う場合は環境変数 CHROMIUM_PATH を指定する。これらは通常の再生依存に含めない。
