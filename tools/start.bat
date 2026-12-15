@echo off
setlocal
pushd "%~dp0.."
node tools\start-local.mjs %*
set "EXIT_CODE=%ERRORLEVEL%"
popd
exit /b %EXIT_CODE%
