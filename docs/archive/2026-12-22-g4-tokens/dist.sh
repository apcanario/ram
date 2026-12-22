#!/bin/sh
# dist.sh <repo folder> <out>: www/ of that checkout, with boot.js in place of the app's script
set -e
here=$(cd "$(dirname "$0")" && pwd); rm -rf "$2"; mkdir -p "$2"; cp -r "$1"/www/. "$2"; cp "$here/boot.js" "$1/tools/play-fixture.json" "$2"
grep -q 'src="js/app.js"' "$2/index.html"; sed -i 's|src="js/app.js"|src="boot.js"|' "$2/index.html"
