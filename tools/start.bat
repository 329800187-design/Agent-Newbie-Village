@echo off
setlocal
pushd "%~dp0.."
if exist "runtime-manifest.json" if not exist "runtime\node.exe" (
  echo 无法启动：此离线产品包声明必须使用包内 runtime\node.exe，但文件缺失。
  popd
  exit /b 2
)
if exist "runtime\node.exe" (
  set "AGENT_VILLAGE_BUNDLED_RUNTIME=YES"
  runtime\node.exe tools\start-local.mjs %*
) else (
  where node >nul 2>nul
  if errorlevel 1 (
    echo 无法启动：产品包缺少 runtime\node.exe，且系统没有 Node。请重新解压完整的 Windows-x64 包。
    popd
    exit /b 2
  )
  set "AGENT_VILLAGE_BUNDLED_RUNTIME=NO"
  node tools\start-local.mjs %*
)
set "EXIT_CODE=%ERRORLEVEL%"
popd
exit /b %EXIT_CODE%
