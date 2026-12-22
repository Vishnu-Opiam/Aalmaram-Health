#!/bin/sh
# final.sh <samples> <id>...  full-size render, master, web files
cd "$(dirname "$0")/../.." || exit 1
spp=$1; shift
for id in "$@"; do
  sh scripts/islands/r.sh "$id" "$spp" 1 | grep -v HIP
  python scripts/islands/finish.py "$id" && node scripts/home-images.mjs "D:/f1/renders/aalcare-islands/masters" "$id"
done
