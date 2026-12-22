#!/bin/sh
# One guarded render: waits until no other headless Blender runs (D:/f1/renders/GPU_BOARD.md).
busy() { powershell -NoProfile -Command "if (Get-CimInstance Win32_Process -Filter \"Name='blender.exe'\" | Where-Object { \$_.CommandLine -match ' (-b|--background)( |\$)' }) { exit 0 } else { exit 1 }"; }
n=0
while busy; do n=$((n + 1)); [ $n -gt 180 ] && { echo "GPU BUSY for 30 min, gave up"; exit 3; }; sleep 8; done
[ $n -gt 0 ] && echo "waited $n polls for another Blender"
"/c/Program Files/Blender Foundation/Blender 5.1/blender.exe" -b --factory-startup -P "$(dirname "$0")/run.py" -- "$@" 2>&1 | grep -E "Error|error|Traceback|File|RENDERED|^  |TIME|WARN" | grep -v "Fra:" | tail -30
