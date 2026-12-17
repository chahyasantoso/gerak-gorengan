"""Build assets: python blender/build.py [name ...]   (no names: build all)

For each asset: run its script in an empty scene, export models/<name>.glb, write the size report
blender/sheets/<name>.json and the turntable sheet blender/sheets/<name>.png.
"""
import importlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from lib import common, export, sheet  # noqa: E402

ASSETS = ["plate", "tahu_isi", "pisang_goreng", "bakwan", "cireng", "risoles", "mendoan", "gerobak", "props"]


def build(mod_name, sheet_only=False, quick=False):
    mod = importlib.import_module("assets." + mod_name)
    raw = os.path.join(common.BUILD, f"{mod.NAME}.raw.glb")
    if not sheet_only:
        common.reset()
        objs, budget = mod.build()
        raw, out = export.export(objs, mod.NAME)
        r = export.report(mod.NAME, objs, out, budget)
        print(json.dumps(r))
        if not r["ok"]:
            print(f"OVER BUDGET: {mod.NAME}", file=sys.stderr)
    print("sheet", sheet.turntable(mod.NAME, raw, quick=quick))


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    for name in args or ASSETS:
        build(name.replace("-", "_"), sheet_only="--sheet-only" in sys.argv, quick="--quick" in sys.argv)
