# Chapter prints and Park Town

The guide uses two generated illustrations as editable masters. These scenes interpret the city for navigation and storytelling. The [photographs and historical scans](DATA_SOURCES.md#maps-history-and-licenses) carry separate source records.

| Master | Outputs | Use |
| --- | --- | --- |
| [Chapter sheet](../media/illustrations/vignettes.png) | [Market](../public/images/art/prints/market.webp), [Central](../public/images/art/prints/central.webp), [Metro](../public/images/art/prints/metro.webp), [shore](../public/images/art/prints/shore.webp) | Wide illustrations for the guide sections |
| [Park Town](../media/illustrations/park-town.png) | [Panorama](../public/images/art/prints/park-town.webp) and [depth grid](../public/scenes/park-town.bin) | The closing view over Central Station |

The master images were generated with ImageGen. [Print preparation](../scripts/media/prints.sh) crops the four strips using their individual bounds. [Depth preparation](../scripts/media/park-town.py) derives a 192 × 72 inverse-depth grid for the [panorama renderer](../src/home/rooftops.js). The deployed site uses the prepared WebP and binary files.

When replacing either master, check the crop boundaries, tower edges and text contrast at phone and desktop widths. Follow the [media workflow](ARTWORK.md#cover-and-chapter-prints) to regenerate and verify the outputs.
