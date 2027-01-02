# Artwork and media

[Chennai Unfolded](../README.md) ships with finished artwork, fonts, scene data and video. A standard installation only needs Node.js and npm. The tools below are for artists and developers changing those assets.

## Artwork drawn in the browser

The [painted street](../src/home/street.js) reuses the market and Central prints. One market image supplies the arcade, pedestrians, flowers and moving auto rickshaw. At sunset, the lighthouse comes from the Labour postcard and the boats from the shore print. Their cutouts are defined in [journey.css](../src/home/journey.css). Keep the print proportions and inspect the seams on both wide and narrow screens if replacing an illustration.

The solar discs, itinerary sketch, route thread, postcard cancellation and [weather print](../src/live/live.js) are decorative drawings made in the browser. They need no media build. The historical images keep their individual captions, dates and source links. The 1914 sheet and its aligned street layer are shared between Home and Time Travel. Keep the comparison labels and artwork disclosures when changing crops or spacing.

## Where files belong

The project keeps editable files and browser assets separate. [media/](../media/) contains the originals read by offline scripts. [public/](../public/) contains files that are copied into `dist/`. Putting the originals under `public/` would publish the full-resolution masters alongside their optimized copies.

For example, [park-town.png](../media/illustrations/park-town.png) supplies both the [WebP panorama](../public/images/art/prints/park-town.webp) and the [depth grid](../public/scenes/park-town.bin). The site requests those two outputs. The original PNG and depth model stay on the preparation machine.

| Path | Contents |
| --- | --- |
| [media/fonts](../media/fonts/) | Variable Source Serif 4 masters for the regular and italic faces |
| [media/marina](../media/marina/) | Reconstructed coastline master and inverse-depth image |
| [media/illustrations](../media/illustrations/) | Burma Bazaar, the postcard sheet, four chapter prints and Park Town |
| [public/images/art](../public/images/art/) | Cover images, six postcards, the lighthouse postcard, the Central Station archive photograph and the 1914 map |
| [public/fonts](../public/fonts/) | Browser fonts and corresponding licenses |
| [public/images/art/prints](../public/images/art/prints/) | Four chapter illustrations and the Park Town panorama |
| [public/images/places](../public/images/places/) | Full-size `atlas-<id>.webp` files for the gallery |
| [public/images/thumbs](../public/images/thumbs/) | 480-pixel `<id>.webp` previews for cards and offline use |
| [public/scenes/tide](../public/scenes/tide/) | Waterfront layers, masks and packed depth data |
| [public/scenes/cinema](../public/scenes/cinema/) | Landmark photographs, sky textures, masks and relief geometry |
| [public/video](../public/video/) | Marina loop and three fallback film clips |

The illustrated cover, reconstructed coast, postcard sheet and Burma Bazaar image use generated artwork. Station diagrams are drawn from the line data. Gallery photographs and archival material have individual credits in the [asset manifest](../data/assets.json).

## Rebuild selected assets

Run commands from the repository root after `npm ci`. Back up the files you intend to replace. The media scripts write directly to `media/` or `public/`. Preview frames in `.cache/` are temporary.

### Thumbnails, diagrams and icons

Install Playwright Chromium with `npx playwright install chromium`. The thumbnail and station scripts also need `cwebp` on the command path.

| Command | Result |
| --- | --- |
| `node scripts/media/stations.mjs` | Draw the supplementary bilingual Yellow Line diagrams in `public/images/art/stations/`. The independent gallery photos and thumbnails are preserved. |
| `node scripts/media/thumbs.mjs` | Recreate previews from the current full-size gallery files. |
| `node scripts/media/icons.mjs` | Render the 192 px and 512 px app icons from [mark.svg](../public/mark.svg). |

### Depth and animation

The optional Python tools use [pinned dependencies](../scripts/media/requirements.txt). Reuse an existing Python 3.12 environment if available. To create one locally, run

```sh
uv venv --python 3.12 .venv-media
uv pip install --python .venv-media/bin/python -r scripts/media/requirements.txt
```

The depth scripts use a pinned revision of Depth Anything V2 Small. The first run may download model weights. They select MPS when available and otherwise run on CPU. The model stays on the development machine.

For video export, install FFmpeg and Playwright Chromium. Start the development server in a separate terminal with the exact address used by the capture scripts.

```sh
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

**Waterfront.** The [layer builder](../scripts/media/plates.py) uses the cover, the cleaned master and composition-specific masks. Review the boat edges and shoreline if the composition changes.

```sh
.venv-media/bin/python scripts/media/depth.py
.venv-media/bin/python scripts/media/plates.py
node scripts/media/coast-film.mjs
.venv-media/bin/python scripts/media/check-loop.py
```

**City film.** The relief builder reads the lighthouse, Central Station and Ripon Building photographs from `public/scenes/cinema/`. Check the skyline and edges of each building while panning.

```sh
.venv-media/bin/python scripts/media/cinema-depth.py
node scripts/media/city-film.mjs
```

Pass `--stills` to either film script to inspect frames before encoding. The coast script also rewrites the mobile poster in this mode.

### Cover and chapter prints

The [print inventory](PRINTS.md) lists the generated masters, crops and depth inputs. The boundaries between the four strips differ, so review the crop coordinates in [prints.sh](../scripts/media/prints.sh) if the sheet changes. Use the Python environment above to estimate inverse depth for Park Town. OpenCV expands the edges of the tower before reducing the map to 192 × 72 samples. The browser downloads 13,824 bytes of relief data.

```sh
sh scripts/media/prints.sh
.venv-media/bin/python scripts/media/park-town.py
sh scripts/media/film-plates.sh
```

The last step uses cwebp and FFmpeg to generate 1,440 px film plates and masks from the original photographs. Inspect each skyline after replacing a plate.

The [Blender script](../scripts/media/kite.py) builds a bowed paper kite, turns the mesh through 32 poses and renders them into one transparent sheet. The [waterfront shader](../src/home/tide.frag) selects the poses and draws the line.

```sh
mkdir -p .cache
blender -b -t 4 --factory-startup --python scripts/media/kite.py
cwebp -quiet -resize 576 288 -q 75 -alpha_q 65 -m 6 .cache/kites.png -o public/scenes/tide/kites.webp
```

The display type uses a single weight of Source Serif 4. Keep the original files in [media/fonts](../media/fonts/) to regenerate either face.

```sh
uv pip install --python .venv-media/bin/python 'fonttools[woff]==4.69.1'
for font in source-serif-4 source-serif-4-italic; do
  .venv-media/bin/fonttools varLib.instancer "media/fonts/$font.woff2" wght=400 -o "public/fonts/$font.woff2"
done
```

## Review and verify

1. Check the result on a phone and desktop, in both languages. Try reduced motion and low-power mode.
2. Update the relevant [source records](DATA_SOURCES.md) when inputs or licenses change. Keep the original credits and source hashes.
3. Run `node scripts/manifest.mjs` to record reviewed changes. Use `node scripts/manifest.mjs --check` to verify existing records without rewriting them.
4. Run `npm run check` and then `npm run qa` for the [browser checks](REVIEW.md#automated-checks), including the film, keyboard controls, reduced motion and caption contrast.

## Temporary files

Inspection frames and downloaded working files live under `.cache/`. Browser recordings and screenshots go to `test-results/`. Save any work you want to keep before running `npm run clean`. A Python environment is needed only when changing the generated media.
