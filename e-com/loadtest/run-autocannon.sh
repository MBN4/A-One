#!/usr/bin/env bash
# Quick local smoke-load without installing k6 (autocannon ships as an npm
# devDependency already). For a proper staged ramp with p50/p95/p99 across
# the full mixed-path profile, use `k6 run loadtest/storefront.js` instead —
# this script is a fast sanity check for a single endpoint.
#
# Usage: ./loadtest/run-autocannon.sh [url] [connections] [duration_sec]
set -euo pipefail
URL="${1:-http://localhost:3000/}"
CONNECTIONS="${2:-50}"
DURATION="${3:-20}"

npx autocannon -c "$CONNECTIONS" -d "$DURATION" --renderStatusCodes "$URL"
