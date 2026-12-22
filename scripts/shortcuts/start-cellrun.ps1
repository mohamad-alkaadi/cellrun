# Optional PowerShell launcher. Run:  powershell -ExecutionPolicy Bypass -File .\start-cellrun.ps1
# (or right-click > Run with PowerShell). Extra arguments are passed through, e.g. -File .\start-cellrun.ps1 --dir D:\notes
& cellrun @args
Write-Host ""
Write-Host "CellRun has stopped."
Read-Host "Press Enter to close"
