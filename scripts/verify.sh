#!/bin/sh
# 初回取得はDEVELOPMENT.md参照。ここからは既存checkoutとnpm cacheだけを使う。
set -eu
cd "$(dirname "$0")/.."
dos=.vendor/SphereOS-Atlantis
git submodule status --recursive
if git submodule status --recursive | grep -q '^[-+U]'; then
  echo '固定コミットのサブモジュールを展開してください' >&2
  exit 1
fi
(
  cd "$dos"
  test -s AGENTS.md
  test -s SPHERE-DOS.ja.md
  python3 scripts/bootstrap_venv.py --json
  .venv/bin/python -B -m atlantis_cli sphere-dos status
  .venv/bin/python -B -m atlantis_cli status validate
)
node --version
npm --version
export npm_config_offline=true
npm ci --ignore-scripts --no-audit --no-fund
npm run check
