#!/bin/sh
# Usage: ./install.sh [browser user data directory]   (default: Google Chrome)
set -eu
cd "$(dirname "$0")"
[ -x /Applications/Espanso.app/Contents/MacOS/espanso ] || { echo "Espanso not found in /Applications" >&2; exit 1; }
/usr/bin/python3 -c "" || { echo "Run: xcode-select --install" >&2; exit 1; }

dest="$HOME/Library/Application Support/espanso-password-fields"
hosts="${1:-$HOME/Library/Application Support/Google/Chrome}/NativeMessagingHosts"
mkdir -p "$dest" "$hosts"
install -m 700 host.py "$dest/host.py"
/usr/bin/python3 - "$dest/host.py" > "$hosts/io.github.brow1998.espanso_password_fields.json" <<'PY'
import base64, hashlib, json, sys
# Chrome derives the extension ID from the public key in the manifest.
key = base64.b64decode(json.load(open("extension/manifest.json"))["key"])
ext = "".join(chr(ord("a") + int(c, 16)) for c in hashlib.sha256(key).hexdigest()[:32])
print(json.dumps({"name": "io.github.brow1998.espanso_password_fields", "description": "Reads Espanso matches",
                  "path": sys.argv[1], "type": "stdio",
                  "allowed_origins": [f"chrome-extension://{ext}/"]}, indent=2))
PY
echo "Installed: $hosts/io.github.brow1998.espanso_password_fields.json"
