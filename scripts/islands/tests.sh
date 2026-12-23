#!/bin/sh
# tests.sh <asset>... : seven quick small frames of each build, into <asset>-build-test, to judge the order of things
for n in "$@"; do
  BUILD_OUT="$n-build-test" sh "$(dirname "$0")/b.sh" "$n" 60 20 0.3 6 13 20 27 34 42 50
done
