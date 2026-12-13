@echo off
setlocal
set "ROOT=%~dp0.."
pushd "%ROOT%"

if not exist "package.json" (
  echo START_BLOCKED: learner workspace files are missing 1>&2
  set "EXIT_CODE=2"
  goto :finish
)
if not exist "apps\learner\vite.config.ts" (
  echo START_BLOCKED: learner Vite config is missing 1>&2
  set "EXIT_CODE=2"
  goto :finish
)
node tools\check-environment.mjs >nul
if errorlevel 1 (
  echo START_BLOCKED: local environment check did not pass; no dependency installation was attempted 1>&2
  set "EXIT_CODE=2"
  goto :finish
)
if not exist "node_modules\.bin\vite.cmd" if not exist "apps\learner\node_modules\.bin\vite.cmd" (
  echo START_BLOCKED: local Vite dependency is not installed; no network install was attempted 1>&2
  set "EXIT_CODE=2"
  goto :finish
)

set npm_config_offline=true
call npm run dev:learner -- --host 127.0.0.1
set "EXIT_CODE=%ERRORLEVEL%"

:finish
popd
exit /b %EXIT_CODE%
