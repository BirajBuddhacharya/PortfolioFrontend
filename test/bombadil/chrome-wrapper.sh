#!/bin/sh
# Suppress Chrome's first-run EULA and default-browser prompts on fresh Bombadil profiles.
if [ -n "$BOMBADIL_CHROME_BIN" ]; then
  BIN="$BOMBADIL_CHROME_BIN"
elif command -v chromium >/dev/null 2>&1; then
  BIN="$(command -v chromium)"
elif command -v google-chrome-stable >/dev/null 2>&1; then
  BIN="$(command -v google-chrome-stable)"
elif command -v google-chrome >/dev/null 2>&1; then
  BIN="$(command -v google-chrome)"
else
  echo "No Chromium or Google Chrome executable found." >&2
  exit 1
fi

exec "$BIN" --no-first-run --no-default-browser-check --disable-fre "$@"
