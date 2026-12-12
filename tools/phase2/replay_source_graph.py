#!/usr/bin/env python3
"""Replay the historical Alpha2 -> Round4 Source Graph in two clean trees."""

from __future__ import annotations

import argparse
import difflib
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

ROUND4 = "Agent新手村_R1.2-round4-p0.html"
NORMALIZATION_RULE = "UTF-8 bytes; remove an optional UTF-8 BOM; normalize CRLF/CR to LF; no semantic content removal."


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def normalize(data: bytes) -> bytes:
    if data.startswith(b"\xef\xbb\xbf"):
        data = data[3:]
    return data.replace(b"\r\n", b"\n").replace(b"\r", b"\n")


def run(command: list[str], cwd: Path) -> dict[str, object]:
    completed = subprocess.run(command, cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    return {
        "command": command,
        "exit_code": completed.returncode,
        "stdout_tail": completed.stdout.splitlines()[-10:],
        "stderr_tail": completed.stderr.splitlines()[-10:],
    }


def tree_hash(path: Path) -> str:
    return sha256_bytes(path.read_bytes())


def replay(root: Path, number: int, commit: str) -> dict[str, object]:
    replay_dir = Path(tempfile.mkdtemp(prefix=f"agent-village-phase2-source-{number}-"))
    archive = subprocess.run(["git", "archive", commit], cwd=root, capture_output=True, check=True)
    subprocess.run(["tar", "-x", "-C", str(replay_dir)], input=archive.stdout, cwd=root, check=True)
    logs = []
    for command in [
        ["python3", "tests/generate_fixture_assets.py"],
        ["python3", "apply_round2.py"],
        ["python3", "apply_round3.py"],
        ["python3", "apply_round4.py", f"round4-replay-{number}.html"],
    ]:
        result = run(command, replay_dir)
        logs.append(result)
        if result["exit_code"] != 0:
            raise RuntimeError(json.dumps(result, ensure_ascii=False))
    output = replay_dir / f"round4-replay-{number}.html"
    return {"directory": str(replay_dir), "raw_sha256": tree_hash(output), "normalized_sha256": sha256_bytes(normalize(output.read_bytes())), "logs": logs}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--commit", default="9bd24db68b761f7166340573254551c14d2635b3")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[2]
    historical = subprocess.check_output(["git", "show", f"{args.commit}:{ROUND4}"], cwd=root)
    first = replay(root, 1, args.commit)
    second = replay(root, 2, args.commit)
    first_raw = first["raw_sha256"]
    second_raw = second["raw_sha256"]
    first_normalized = first["normalized_sha256"]
    second_normalized = second["normalized_sha256"]
    historical_raw = sha256_bytes(historical)
    historical_normalized = sha256_bytes(normalize(historical))
    same_history = historical == Path(first["directory"], "round4-replay-1.html").read_bytes()
    differences: list[str] = []
    if not same_history:
        for opcode, a0, a1, b0, b1 in difflib.SequenceMatcher(None, historical, Path(first["directory"], "round4-replay-1.html").read_bytes()).get_opcodes():
            if opcode != "equal":
                differences.append(f"{opcode}: historical[{a0}:{a1}] replay[{b0}:{b1}]")
                if len(differences) >= 20:
                    break
    evidence = {
        "task": "Agent Newbie Village Phase 2",
        "commit": args.commit,
        "historical_file": ROUND4,
        "historical_round4_raw_sha256": historical_raw,
        "historical_round4_normalized_sha256": historical_normalized,
        "replay_1_raw_sha256": first_raw,
        "replay_2_raw_sha256": second_raw,
        "replay_1_normalized_sha256": first_normalized,
        "replay_2_normalized_sha256": second_normalized,
        "normalization_rule": NORMALIZATION_RULE,
        "reproducibility": "PASS" if first_raw == second_raw and first_normalized == second_normalized else "FAIL",
        "historical_fidelity": "PASS" if first_raw == historical_raw and first_normalized == historical_normalized else "NOT_VERIFIED",
        "replay_result": "PASS" if same_history else "DIFF",
        "difference_files": differences,
        "replays": [first, second],
    }
    serialized = json.dumps(evidence, ensure_ascii=False, indent=2) + "\n"
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(serialized, encoding="utf-8")
    print(serialized, end="")
    return 0 if evidence["reproducibility"] == "PASS" and evidence["historical_fidelity"] == "PASS" else 2


if __name__ == "__main__":
    raise SystemExit(main())
