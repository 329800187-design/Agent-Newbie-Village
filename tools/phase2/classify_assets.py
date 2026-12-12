#!/usr/bin/env python3
"""Classify existing assets without downloading, replacing, or generating media."""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import zipfile
from pathlib import Path

from PIL import Image


def classify(path: Path, manifest_entry: dict) -> tuple[str, tuple[int, int] | None, str | None]:
    try:
        with Image.open(path) as image:
            image.load()
            size = image.size
            image_format = image.format
    except Exception:
        return "invalid_or_corrupt", None, None
    if manifest_entry.get("status") == "placeholder":
        return "placeholder", size, image_format
    if size[0] <= 32 and size[1] <= 32:
        return "low_res_preview", size, image_format
    if manifest_entry.get("status") == "final":
        return "recovered_original", size, image_format
    return "low_res_preview", size, image_format


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[2]
    manifest = json.loads((root / "assets/asset_manifest.json").read_text(encoding="utf-8"))
    entries = {item["path"]: item for item in manifest["assets"]}
    rows = []
    for path in sorted((root / "assets").rglob("*.png")):
        relative = path.relative_to(root).as_posix()
        category, size, image_format = classify(path, entries.get(relative, {}))
        rows.append({
            "path": relative,
            "manifest_status": entries.get(relative, {}).get("status", "UNMANIFESTED"),
            "size": list(size) if size else None,
            "format": image_format,
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
            "classification": category,
            "recommended_next_state": "recreate_after_approval" if category == "placeholder" else category,
            "historical_evidence": entries.get(relative, {}).get("notes", ""),
        })
    referenced = set()
    for candidate in [root / "Agent新手村_R1.2-round4-p0.html", root / "release/R1.2-alpha2/Agent新手村_R1.2-alpha2.html"]:
        if candidate.exists():
            text = candidate.read_text(encoding="utf-8", errors="ignore")
            for token in text.split('"') + text.split("'"):
                if token.startswith("assets/") and token.endswith(".png"):
                    referenced.add(token)
    missing = sorted(path for path in referenced if not (root / path).exists() and "_r2tmp/" not in path and path != "assets/category/ID.png")
    local_zips = []
    for archive in sorted(root.glob("*.zip")):
        with zipfile.ZipFile(archive) as handle:
            local_zips.append({"path": archive.relative_to(root).as_posix(), "entries": len(handle.namelist()), "png_entries": sum(name.lower().endswith(".png") for name in handle.namelist()), "read_only_inspected": True})
    history = subprocess.check_output(["git", "log", "--all", "--format=%H %s", "--name-status", "--", "*.png"], cwd=root, text=True).splitlines()
    evidence = {
        "asset_count": len(rows),
        "classification_counts": {category: sum(row["classification"] == category for row in rows) for category in sorted({row["classification"] for row in rows})},
        "dimensions": {str(size): sum(row["size"] == list(size) for row in rows) for size in sorted({tuple(row["size"]) for row in rows if row["size"]})},
        "historically_referenced_but_missing": missing,
        "recovered_original_count": sum(row["classification"] == "recovered_original" for row in rows),
        "invalid_or_corrupt_count": sum(row["classification"] == "invalid_or_corrupt" for row in rows),
        "online_release_download": "NOT_RUN",
        "local_release_archives": local_zips,
        "git_png_history_excerpt": history[:30],
        "rows": rows,
        "safety": {
            "existing_assets_modified": False,
            "release_assets_overwritten": False,
            "generated_images": False,
            "release_binaries_executed": False,
        },
    }
    serialized = json.dumps(evidence, ensure_ascii=False, indent=2) + "\n"
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(serialized, encoding="utf-8")
    print(serialized, end="")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
