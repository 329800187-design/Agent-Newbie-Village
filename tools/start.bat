@echo off
setlocal
set "ROOT=%~dp0.."
pushd "%ROOT%"

if not exist "tools\check-environment.mjs" (
  echo START_BLOCKED: environment checker is missing 1>&2
  set "EXIT_CODE=2"
  goto :finish
)
if not exist "tools\serve-dist.mjs" (
  echo START_BLOCKED: static learner server is missing 1>&2
  set "EXIT_CODE=2"
  goto :finish
)
set "MODE="
node tools\check-environment.mjs --mode=dev >nul
if not errorlevel 1 set "MODE=dev"
if not defined MODE (
  node tools\check-environment.mjs --mode=prebuilt >nul
  if not errorlevel 1 set "MODE=prebuilt"
)
if not defined MODE (
  echo START_BLOCKED: supported Node, local dependencies, and prebuilt bundle checks did not pass; no network install was attempted 1>&2
  set "EXIT_CODE=2"
  goto :finish
)

set npm_config_offline=true
if "%LEARNER_PORT%"=="" set "LEARNER_PORT=4173"
if not exist ".runtime" mkdir ".runtime"
if "%MODE%"=="dev" (
  start "Agent Newbie Village" /b cmd /c "npm run dev:learner -- --host 127.0.0.1 --port %LEARNER_PORT% > .runtime\learner.log 2>&1"
) else (
  start "Agent Newbie Village" /b cmd /c "node tools\serve-dist.mjs --host 127.0.0.1 --port %LEARNER_PORT% > .runtime\learner.log 2>&1"
)

set "READY=0"
for /l %%i in (1,1,30) do (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$r=try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 http://127.0.0.1:%LEARNER_PORT%/ } catch { $null }; if ($r -and $r.StatusCode -lt 500) { exit 0 } else { exit 1 }"
  if not errorlevel 1 (
    set "READY=1"
    goto :ready
  )
  timeout /t 1 /nobreak >nul
)

:ready
if "%READY%"=="0" (
  echo START_BLOCKED: local learner service health check failed; see .runtime\learner.log 1>&2
  set "EXIT_CODE=3"
  goto :finish
)
echo LEARNER_URL=http://127.0.0.1:%LEARNER_PORT%/
echo LEARNER_MODE=%MODE%
echo LEARNER_LOG=.runtime\learner.log
start "" "http://127.0.0.1:%LEARNER_PORT%/"
set "EXIT_CODE=0"

:finish
popd
exit /b %EXIT_CODE%
