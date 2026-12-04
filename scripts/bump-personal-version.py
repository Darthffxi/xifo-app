#!/usr/bin/env python3
"""Set app.json version to upstream X.Y.Z plus a personal 4th segment (X.Y.Z.N) and bump versionCode."""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def ver_parts(text: str) -> list[int]:
    parts = [int(x) for x in re.findall(r"\d+", text or "")[:4]]
    while len(parts) < 3:
        parts.append(0)
    return parts


def main() -> int:
    upstream = subprocess.check_output(
        ["git", "show", "upstream/main:app.json"], cwd=ROOT, text=True
    )
    up = ver_parts(json.loads(upstream)["expo"]["version"])[:3]
    path = ROOT / "app.json"
    data = json.loads(path.read_text())
    expo = data["expo"]
    cur = ver_parts(str(expo.get("version", "0.0.0")))
    if cur[:3] == up and len(cur) > 3:
        n = cur[3] + 1
    else:
        n = 1
    expo["version"] = ".".join(str(x) for x in (*up, n))
    android = expo.setdefault("android", {})
    android["versionCode"] = int(android.get("versionCode") or 0) + 1
    path.write_text(json.dumps(data, indent=2) + "\n")
    print(expo["version"], android["versionCode"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
