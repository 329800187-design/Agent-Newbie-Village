#!/usr/bin/env python3
"""Create a deterministic, UTF-8 flagged ZIP for the offline delivery bundle."""

from __future__ import annotations

import os
import stat
import sys
import zipfile
from pathlib import Path


def add_tree(archive: zipfile.ZipFile, root: Path, package_name: str) -> None:
    for path in sorted(root.rglob("*")):
        if not path.is_file():
            continue
        arcname = path.relative_to(root.parent).as_posix()
        info = zipfile.ZipInfo(arcname, date_time=(1980, 1, 1, 0, 0, 0))
        info.create_system = 3
        info.compress_type = zipfile.ZIP_DEFLATED
        info.flag_bits |= 0x800  # UTF-8 / EFS flag, required by standard tools.
        mode = stat.S_IMODE(path.stat().st_mode)
        info.external_attr = (mode << 16) | (0o100000 if mode & 0o111 else 0o100000)
        archive.writestr(info, path.read_bytes())


def main() -> int:
    if len(sys.argv) != 3:
        raise SystemExit("usage: create_utf8_zip.py PACKAGE_DIRECTORY OUTPUT_ZIP")
    package = Path(sys.argv[1]).resolve()
    output = Path(sys.argv[2]).resolve()
    if not package.is_dir():
        raise SystemExit(f"PACKAGE_DIRECTORY_MISSING:{package}")
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_suffix(output.suffix + ".tmp")
    temporary.unlink(missing_ok=True)
    with zipfile.ZipFile(temporary, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        add_tree(archive, package, package.name)
    os.replace(temporary, output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
