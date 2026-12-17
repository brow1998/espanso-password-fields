#!/usr/bin/python3 -I
"""Chrome native messaging host: lists Espanso trigger names, or returns one replacement."""
import json, struct, subprocess, sys

ESPANSO = "/Applications/Espanso.app/Contents/MacOS/espanso"

size = struct.unpack("=I", sys.stdin.buffer.read(4))[0]
request = json.loads(sys.stdin.buffer.read(size))
out = subprocess.run([ESPANSO, "match", "list", "-j"], capture_output=True, check=True, timeout=5).stdout
# Matches with variables need Espanso itself to render them, and a password field has one line.
static = {t: m["replace"] for m in reversed(json.loads(out)) for t in m["triggers"]
          if t and m["replace"] and "{{" not in m["replace"] and "\n" not in m["replace"]}
if request.get("list"):
    response = {"triggers": sorted(static)}
else:
    response = {"replace": static.get(request.get("trigger"))}
data = json.dumps(response).encode()
sys.stdout.buffer.write(struct.pack("=I", len(data)) + data)
