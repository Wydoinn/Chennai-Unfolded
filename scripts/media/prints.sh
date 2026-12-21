#!/bin/sh
set -eu
# The four rows are optically spaced, not equal in height.
dest=public/images/art/prints
mkdir -p "$dest"
strip() {
  cwebp -quiet -crop 0 "$3" 1254 "$2" -resize 800 0 -m 6 -q 84 media/illustrations/vignettes.png -o "$dest/$1.webp"
}
strip market 340 7
strip central 352 358
strip metro 276 714
strip shore 264 990
cwebp -quiet -q 81 -m 6 media/illustrations/park-town.png -o "$dest/park-town.webp"
