@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 好运选号台
if not exist node_modules (
  echo 首次运行，正在安装所需组件...
  call npm install
)
echo.
echo 好运选号台正在启动...
echo 请在浏览器打开 http://localhost:3000
echo.
call npm run dev
pause
