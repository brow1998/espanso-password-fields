#!/bin/sh
# Builds dist/extension.zip for the Chrome Web Store, without the development "key".
set -eu
cd "$(dirname "$0")"
rm -rf dist; mkdir dist; cp -R extension dist/extension
/usr/bin/python3 - <<'PY'
import json
p = "dist/extension/manifest.json"
m = json.load(open(p)); m.pop("key", None); json.dump(m, open(p, "w"), indent=2)
PY
(cd dist/extension && zip -qrX ../extension.zip . -x '.*'); rm -r dist/extension
echo dist/extension.zip
