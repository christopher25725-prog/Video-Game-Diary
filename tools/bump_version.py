"""Gives sw.js a new version number, made from index.html, so installed apps pick up the change.

Run before every commit that touches index.html:  python3 tools/bump_version.py
"""
import hashlib
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
digest = hashlib.sha256((ROOT / "index.html").read_bytes()).hexdigest()[:10]
sw = ROOT / "sw.js"
sw.write_text(re.sub(r"vgd-shell-[0-9a-f]+", "vgd-shell-" + digest, sw.read_text(encoding="utf8"), count=1), encoding="utf8")
print("vgd-shell-" + digest)
