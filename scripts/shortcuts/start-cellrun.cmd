@echo off
rem Optional Windows launcher: double-click to start CellRun and keep the window open.
rem (Not named cellrun.cmd on purpose: a file with that name would call itself if it sits on your PATH.)
call cellrun %*
echo.
echo CellRun has stopped.
pause
