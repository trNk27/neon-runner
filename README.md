# Neon Drive 夜行

An open-world synthwave night drive that doubles as a wallpaper studio.

**[Drive it in your browser](https://trnk27.github.io/neon-runner/)** (Chrome or Edge on a computer with a graphics card)

![Earthrise over the endless highway](docs/earthrise.jpg)
![Red sun from the driver's seat](docs/dashboard.jpg)
![Canyon at dusk](docs/canyon.jpg)

Everything is in one self-contained file, `index.html`. It also runs offline from disk; only the live radio needs internet.

| Key | |
|---|---|
| W A S D / arrows / gamepad | Drive (Space handbrake, Shift boost) |
| **Enter** | Save a wallpaper of the current view |
| **P** | Photo mode: orbit, lens, motion blur (scenery, car or both), light, film, car, size |
| 1 – 9 | Jump to a postcard spot in the city |
| **G** | The endless highway; press again for the next view |
| B | Next radio station |
| N | Next mood (light, sky, weather) |
| C / T | Camera (the second one is the dashboard) / cruise (steers itself) |
| V / L | Paint / lights |
| U / H | Hide text / all controls |
| M / F / R | Sound / full screen / back to the road |

You can also reach the highway by driving: cross the Bay Bridge and go through the light gate standing in the sea.

## Radio
Live music streams from [Nightride FM](https://nightride.fm), a free 24/7 synthwave radio, using its public stream addresses. Nothing is stored or re-hosted here. Stations: Nightride, Chillsynth, Darksynth, Datawave, Spacesynth, EBSM, and a built-in synth that is also the fallback when a station cannot be reached. The car's display shows the current track. Add `?noradio` to the address to start with the built-in synth.

## Changing it
`npm install`, edit `src/`, then `npm run build` (writes `index.html` and an identical `Neon Drive.html`).

- `src/moods.js` colours, sky, fog and weather of each mood
- `src/spots.js` the postcard compositions
- `src/atlas.js` every sign and billboard (run `python tools/subset_fonts.py` after adding new characters)
- `src/world.js` street grid, expressway and bridge paths, hills, and the shape of the highway's mountains
- `src/highway.js`, `src/cockpit.js`, `src/radio.js` the endless highway, the cabin, the radio

`node tools/shots.mjs <folder> 0,1,2 3840x2160 48` renders postcards straight to files (needs Chrome).
Fonts are SIL OFL 1.1, see `fonts/LICENSES.txt`.

Scanned surfaces and props (asphalt, tiles, concrete, shutters, bark, AC units, bags, crates, boxes, planters, covered cars) come from [Poly Haven](https://polyhaven.com), CC0. The packed versions are in `assets/`; `tools/build_assets.mjs` made them from the original downloads.

The Earth is made from public-domain NASA imagery (Blue Marble, its cloud layer, and the DMSP city lights).

Mount Fuji is the real mountain as seen from Lake Tanuki, baked by `tools/build_fuji.py` from SRTM elevation data (NASA, courtesy of the U.S. Geological Survey; [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/)). The sea is a small looping wave simulation (`src/water.js`).
