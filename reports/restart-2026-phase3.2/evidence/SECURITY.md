# Python Security Evidence

The implementation deliberately uses a layered teaching-runtime boundary, not a claim of OS-level sandboxing.

```ini
REAL_PYODIDE=PASS
INDEPENDENT_WORKER=PASS
VIRTUAL_FS_ROOT=/workspace
HOST_FILE_POLICY=PASS
NETWORK_POLICY=PASS
PACKAGE_INSTALL_POLICY=PASS
PATH_ESCAPE_POLICY=PASS
INPUT_SIZE_LIMIT=PASS
OUTPUT_SIZE_LIMIT=PASS
TIMEOUT_AND_TERMINATE=PASS
CLEAN_WORKSPACE_AFTER_RESTART=PASS
OS_LEVEL_SANDBOX=NOT_CLAIMED
```

Evidence is in `tests/phase31_python_real.test.ts` and `tests/phase32_python_security.test.ts`: 14 normal fixtures, 14 negative fixtures, real Pyodide file I/O, outside-workspace rejection, network/package policy, oversized input, oversized stdout, and request-level output limit propagation.

