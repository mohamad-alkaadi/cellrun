#!/bin/bash
# Optional macOS launcher: copy somewhere handy, run `chmod +x CellRun.command` once, then double-click it.
# A login shell is used so Terminal finds `cellrun` on the PATH set up by Node installers (nvm, Homebrew, ...).
exec "${SHELL:-/bin/zsh}" -l -c 'cellrun'
