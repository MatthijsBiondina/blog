# Project Atlas

A pixel-art atlas of Matthijs’s personal projects. The browser renders each page at 320 × 200 in landscape or 200 × 320 in portrait.

## Run locally

Run this command from the repository root.

```sh
python3 tools/serve.py
```

Open [the local atlas](http://127.0.0.1:8736/). Saving a file under `public/` reloads the preview on the current book page. For static hosting, serve the contents of `public/` as the web root.

## Project layout

- `public/index.html` and `public/css/` contain the page structure and styles.
- `public/js/` contains the atlas renderer and navigation, page text, and illustrations.
- `public/assets/` contains the parchment, button sprites, and Atlas Eight font files.
- Each book in `public/mtg/qa/` keeps its artwork in a sibling folder named after its HTML file. For example, `come-back-wrong-commander.html` loads images from `come-back-wrong-commander/`.
- `docs/` contains the design notes and original reference captures.
- `tools/build-atlas.py` rebuilds the TrueType font from its bitmap definitions using Python and fontTools.
