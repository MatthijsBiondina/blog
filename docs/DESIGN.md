# The Project Compendium

Matthijs’s personal project collection takes place inside a castle. The gameplay HUD from *Lands of Lore: The Throne of Chaos* informs the controls. The promotional paintings inform the lighting, silhouettes and palette. The in-game book is the reference for reading a project. The earlier open-book and stone-HUD mockups are explorations. Their project names are examples.

## First page

Build one feature page that opens directly as a book, without authentication. Give it a stable URL so a future castle room can open the same page. Render visible lettering as bitmap glyphs. Expose headings, prose and controls through semantic HTML. The supplied Magic Atlas screenshot shows a single ochre parchment sheet with uneven dark edges, an underlined title at the upper right, and previous, next and EXIT controls at the lower right. The demo in `public/index.html` uses `public/assets/images/parchment.png`, sampled from the 4× capture in `docs/references/atlas-raw.png` on its native 320 × 200 grid, with matching parchment patches covering the game UI. Landscape draws the sheet at native size. Portrait rotates it clockwise by a quarter turn. EXIT opens the contents until a castle destination exists.

## Art pipeline to test

1. Render each complete frame on a 320 × 200 landscape or 200 × 320 portrait canvas. Draw glyphs and sprites at native size on whole-pixel coordinates. Scale the completed frame uniformly with nearest-neighbor sampling to fit the viewport, including fractional scales. Center it on black.
2. Specify each asset’s slot before generating. Record its pixel dimensions, visible silhouette, palette reference, lighting direction, framing, and transparency. For a first comparison, draw a closed oxblood book with a brass clasp in three-quarter view, lit from the upper left, on a transparent 32 × 32 canvas. Give the spine and clasp enough pixels to read at 1×.
3. Try direct target-size generation for small items. PixelLab documents explicit width and height, a forced palette, and transparent output for Pixflux. Compare a few variants at actual size and on the intended HUD background. [PixelLab API](https://api.pixellab.ai/v1/docs)
4. For paintings, compose a normal-resolution master to the scene slot’s aspect ratio. Give foreground, middle distance and background distinct values. Crop deliberately, reduce once with area averaging, then map to a chosen palette. Compare that baseline with a target-size pixel-art redraw using the same composition. Repair broken silhouettes, merge stray one-pixel flecks and restore chosen highlights by hand. Use dithering selectively where it describes a material or a gradient. [PixelLab image conversion](https://www.pixellab.ai/image-to-pixel-art)
5. Export lossless PNG at the exact slot dimensions. Inspect the native asset and an integer enlargement with nearest-neighbor sampling. Check transparent edges against both light and dark surfaces. Keep the chosen reference, palette, prompt, source and settings together so the next asset can match. Turn the tested recipe into a skill once a sprite and a scene both pass visual review.

## Castle exploration for later

The visitor starts in the castle. Rooms act as destinations and can open a point-and-click interior, a shop-like conversation scene, or a book. Keep destination URLs usable directly. The feature page is the first such destination.

For a movement prototype, keep the player's resting position at a tile center with cardinal facing. A step interpolates the camera between centers. A turn interpolates its angle through 90 degrees. A grid raycaster with textured walls and floor/ceiling casting could render intermediate views. This is a proposed implementation, separate from any claim about the original engine.

Matthijs recalls a possible 3 × 3 grid of monster positions inside a tile and a spacing rule preventing adjacent occupancy. A lone creature tends toward the near middle of the facing tile. Two creatures tend toward its near corners, appearing side by side. Verify the meaning of adjacency and exact positioning against gameplay before implementing encounters.

## Atlas lettering and controls

Use Atlas Eight for demo captions and prose. Glyphs occupy eight square-pixel rows, seven above the baseline and one for descenders. Caption rules are one logical pixel in brown (#925134). The letter reference gives body ink #592818. The map legend uses a separate five-pixel uppercase alphabet for future dense labels. The local demo takes its textured 20 × 20 arrow buttons and 38 × 20 EXIT plaque from the supplied atlas reference. Preserve the dark blue arrow faces, gold edging and black EXIT shadow with nearest-neighbor enlargement.

### Portrait edits and animation frames

Edit expressions, gaze, clothing and makeup on the full-resolution source photograph first. Use that edited photo to produce a full-resolution artwork master in the approved portrait’s framing and palette. Register and mask moving details on the master before the final 32 × 32 conversion. Keep the edited photograph and master with the portrait references so later revisions can start there.
