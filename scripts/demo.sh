#!/bin/sh
# リポジトリ全体を配信せず、デモに必要なファイルだけを配置する。
set -eu
cd "$(dirname "$0")/.."
mkdir -p .demo/src .demo/profiles
cp demo/index.html demo/style.css demo/app.js .demo/
cp src/contract.js src/edge.js src/voice.js .demo/src/
cp profiles/edge.json profiles/readout.ref-fam.json .demo/profiles/
for module in core fam-core; do
  dir=.vendor/SphereOS-Atlantis/vendor/FQuery/packages/$module/dist
  mkdir -p ".demo/$dir"
  cp "$dir"/*.js ".demo/$dir/"
done
