# Phase 3 Python Runtime Evidence

## Boundary status

```ini
PYODIDE_PACKAGE=314.0.8
PYODIDE_LICENSE=MPL-2.0
PYODIDE_OFFICIAL_DOCS=https://pyodide.org/en/stable/usage/webworker.html
PYODIDE_LOCAL_BUNDLE=NOT_INCLUDED
PYODIDE_EXECUTION=PYODIDE_NOT_VERIFIED
TRACE_SIMULATION=IMPLEMENTED
SIMULATION_NETWORK_POLICY=DISABLED
SIMULATION_HOST_FILE_POLICY=DISABLED
SIMULATION_UNKNOWN_PACKAGE_POLICY=DISABLED
PYODIDE_WORKER_ISOLATION=NOT_VERIFIED
```

The runtime exposes `PYODIDE` only through an injected Worker boundary. Because this repository does not yet include the complete self-hosted Pyodide distribution, a `PythonRuntime({ mode: "PYODIDE" })` without a Worker returns `PYODIDE_RUNTIME_NOT_BUNDLED`; it never silently falls back to the simulation. The default runtime is explicitly `TRACE_SIMULATION`, and its result carries the simulation label.

The official Pyodide documentation states that browser execution can run in a module Web Worker and that a self-hosted deployment requires the Pyodide distribution files. This implementation does not load a CDN and does not claim that the simulation is real Python. The three policy flags are enforced by the trace simulator; enforcement by an injected real Worker remains `NOT_VERIFIED`.

## Automated evidence

`tests/phase3_python_runtime.test.ts` and `tests/phase3_python_isolation.test.ts` passed 9/9 targeted tests. They cover:

- input-dependent trace output and arithmetic change;
- syntax and runtime errors;
- known runaway-code timeout;
- host file, network, and unknown package policy errors;
- explicit unavailable-real-runtime result;
- worker termination;
- restrictive worker flags;
- stale response rejection;
- unexpected message rejection without changing the active run.

The test boundary is a prototype safety contract. It is not evidence that arbitrary untrusted Python is secure until a real self-hosted Pyodide Worker is bundled and its browser isolation is tested end-to-end.
