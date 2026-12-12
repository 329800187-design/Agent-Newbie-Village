#!/usr/bin/env python3
"""Run two independent learner-scaffold builds and compare output trees."""

from __future__ import annotations

import argparse
import hashlib
import json
import platform
import subprocess
import tempfile
from pathlib import Path


def digest_rows(rows: list[tuple[str, str]]) -> str:
    return hashlib.sha256("".join(f"{path}:{digest}\n" for path, digest in rows).encode()).hexdigest()


def files_under(path: Path):
    if path.is_file():
        yield path
        return
    yield from sorted(item for item in path.rglob("*") if item.is_file() and "node_modules" not in item.parts and "dist" not in item.parts)


def tree_digest(root: Path, inputs: list[Path]) -> tuple[str, list[str]]:
    rows = []
    for item in inputs:
        for path in files_under(item):
            rows.append((path.relative_to(root).as_posix(), hashlib.sha256(path.read_bytes()).hexdigest()))
    rows.sort()
    return digest_rows(rows), [path for path, _ in rows]


def output_digest(path: Path) -> tuple[str, list[str]]:
    rows = [(item.relative_to(path).as_posix(), hashlib.sha256(item.read_bytes()).hexdigest()) for item in sorted(path.rglob("*")) if item.is_file()]
    return digest_rows(rows), [item for item, _ in rows]


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[2]
    inputs = [
        root / "apps/learner/index.html",
        root / "apps/learner/package.json",
        root / "apps/learner/tsconfig.json",
        root / "apps/learner/vite.config.ts",
        root / "apps/learner/src/main.ts",
        root / "apps/learner/src/app-shell.ts",
        root / "package.json",
        root / "package-lock.json",
        root / "tsconfig.phase2.json",
    ]
    input_hash, input_files = tree_digest(root, inputs)
    build_dirs = [Path(tempfile.mkdtemp(prefix=f"agent-village-phase2-scaffold-{index}-")) for index in (1, 2)]
    logs = []
    for build_dir in build_dirs:
        completed = subprocess.run(["npm", "run", "build:learner", "--", "--outDir", str(build_dir)], cwd=root, capture_output=True, text=True, encoding="utf-8", errors="replace")
        logs.append({"out_dir": str(build_dir), "exit_code": completed.returncode, "stdout_tail": completed.stdout.splitlines()[-12:], "stderr_tail": completed.stderr.splitlines()[-12:]})
        if completed.returncode != 0:
            raise SystemExit(completed.returncode)
    first_hash, output_files = output_digest(build_dirs[0])
    second_hash, _ = output_digest(build_dirs[1])
    evidence = {
        "scaffold_build_input_hash": input_hash,
        "scaffold_build_1_sha256": first_hash,
        "scaffold_build_2_sha256": second_hash,
        "scaffold_environment_fingerprint": {
            "node": subprocess.check_output(["node", "--version"], text=True).strip(),
            "npm": subprocess.check_output(["npm", "--version"], text=True).strip(),
            "platform": platform.platform(),
            "machine": platform.machine(),
            "vite": subprocess.check_output(["npx", "vite", "--version"], text=True).strip(),
        },
        "scaffold_build_result": "PASS" if first_hash == second_hash else "FAIL",
        "input_files": input_files,
        "output_files": output_files,
        "logs": logs,
    }
    serialized = json.dumps(evidence, ensure_ascii=False, indent=2) + "\n"
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(serialized, encoding="utf-8")
    print(serialized, end="")
    return 0 if evidence["scaffold_build_result"] == "PASS" else 2


if __name__ == "__main__":
    raise SystemExit(main())
