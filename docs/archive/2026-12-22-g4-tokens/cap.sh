#!/bin/bash
# cap.sh <dist> <out> [mut]: the capture in N shards, into one folder. Run from the repo root; CAPTURE is the toolkit's tokens/capture.mjs.
here=$(cd "$(dirname "$0")" && pwd); export VERIFY_CHROMIUM=$here/browser.sh; N=${N:-4}; pids=(); mkdir -p $2; rc=0
for i in $(seq 0 $((N-1))); do SHARD=$i/$N node $CAPTURE $1 $2.s$i $here/states.mjs ${3:+--mut "$3"} & pids+=($!); done
for p in ${pids[@]}; do wait $p || rc=1; done
for i in $(seq 0 $((N-1))); do mv $2.s$i/* $2/; rmdir $2.s$i; done; echo "all $(ls $2 | wc -l) files, rc $rc"; exit $rc
