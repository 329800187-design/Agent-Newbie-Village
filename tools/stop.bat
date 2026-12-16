@echo off
setlocal
pushd "%~dp0.."
if exist "runtime-manifest.json" if not exist "runtime\node.exe" (
  echo 无法停止：此离线产品包缺少声明的 runtime\node.exe。
  popd
  exit /b 2
)
if exist "runtime\node.exe" (
  set "AGENT_VILLAGE_BUNDLED_RUNTIME=YES"
  runtime\node.exe tools\stop-local.mjs %*
) else (
  where node >nul 2>nul
  if errorlevel 1 (
    echo 无法停止：产品包缺少 runtime\node.exe，且系统没有 Node。
    popd
    exit /b 2
  )
  set "AGENT_VILLAGE_BUNDLED_RUNTIME=NO"
  node tools\stop-local.mjs %*
)
set "EXIT_CODE=%ERRORLEVEL%"
popd
exit /b %EXIT_CODE%
