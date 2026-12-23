#!/bin/sh
# films.sh <asset>... : final build frames (60, resumes where it stopped), then the web files
cd "$(dirname "$0")/../.." || exit 1
for n in "$@"; do
  case $n in hero*) scale=0.42 ;; *) scale=0.5 ;; esac
  sh scripts/islands/b.sh "$n" 60 48 $scale | grep -v RENDERED
  node scripts/home-builds.mjs D:/f1/renders/aalcare-islands "$n"
done
