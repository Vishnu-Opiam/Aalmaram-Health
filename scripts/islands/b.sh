#!/bin/sh
# b.sh <asset> <frames> <spp> <scale> [frame ...]: build.py behind the same one-render-at-a-time guard as r.sh
busy() { powershell -NoProfile -Command "if (Get-CimInstance Win32_Process -Filter \"Name='blender.exe'\" | Where-Object { \$_.CommandLine -match ' (-b|--background)( |\$)' }) { exit 0 } else { exit 1 }"; }
n=0
while busy; do n=$((n + 1)); [ $n -gt 180 ] && { echo "GPU BUSY for 30 min, gave up"; exit 3; }; sleep 8; done
"/c/Program Files/Blender Foundation/Blender 5.1/blender.exe" -b --factory-startup -P "$(dirname "$0")/build.py" -- "$@" 2>&1 | grep -E "Error|Traceback|File|RENDERED|PARTS|^  " | grep -v "Fra:"
