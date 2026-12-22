#!/bin/sh
# The browser of the capture (VERIFY_CHROMIUM): drawn on the processor, whole tiles, so that two runs give the same pixels.
exec /opt/pw-browsers/chromium "$@" --disable-partial-raster --num-raster-threads=1 --disable-gpu --disable-lcd-text --disable-skia-runtime-opts
