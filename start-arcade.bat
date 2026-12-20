@echo off
title Kids Arcade Server
echo Starting Kids Arcade local server on http://localhost:8000 ...
start "" "http://localhost:8000"
python -m http.server 8000
echo.
echo Server stopped. Press any key to close this window.
pause >nul
