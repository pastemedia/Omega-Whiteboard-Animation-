set -e
export DISPLAY=${DISPLAY:-:187}
"${XVFB:-Xvfb}" "$DISPLAY" -nolisten tcp -screen 0 1600x1000x24 >/tmp/xlog 2>&1 &
server=$!
trap 'kill $server || true' EXIT
sleep 1
node "${1:-test.cjs}" >"/tmp/results-${1:-test.cjs}" 2>&1
