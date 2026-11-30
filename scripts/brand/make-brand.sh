#!/bin/sh
# Renders the share card and app icons from the HTML templates in this folder,
# using the Chrome already on this Mac (no extra tools). Run from the project root:
#   sh scripts/brand/make-brand.sh
set -e
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$DIR/../.." && pwd)"
shot() { # page (with optional ?query), width, height, output
  # Headless Chrome paints a shorter area than the window it reports, so render
  # taller and crop the top W×H with Python's Pillow (already on this Mac).
  tmp="$(mktemp -t brand).png"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --allow-file-access-from-files --virtual-time-budget=3000 \
    --window-size="$2,$(($3 + 200))" --screenshot="$tmp" "file://$DIR/$1" >/dev/null 2>&1
  python3 -c "import sys; from PIL import Image; Image.open(sys.argv[1]).crop((0, 0, int(sys.argv[2]), int(sys.argv[3]))).save(sys.argv[4], optimize=True)" "$tmp" "$2" "$3" "$4"
  rm -f "$tmp"
  echo "made $4 ($2×$3)"
}
shot og.html 1200 630 "$ROOT/public/og.png"
shot icon.html 512 512 "$ROOT/public/icon-512.png"
# Headless Chrome won't make a window narrower than about 500 px, so a 192 px render comes
# out as the corner of a bigger icon. Smaller icons are shrunk from the 512 px one instead.
shrink() { # size, output
  python3 -c "import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGB').resize((int(sys.argv[2]),)*2, Image.LANCZOS).save(sys.argv[3], optimize=True)" "$ROOT/public/icon-512.png" "$1" "$2"
  echo "made $2 ($1×$1)"
}
shrink 192 "$ROOT/public/icon-192.png"
shrink 180 "$ROOT/app/apple-icon.png"
shot "icon.html?bare" 512 512 "$ROOT/public/icon-maskable-512.png"
