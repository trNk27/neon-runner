# Neon Drive 夜行

An open-world synthwave night drive with street racing, that doubles as a wallpaper studio.

**[Drive it in your browser](https://trnk27.github.io/neon-runner/)** (Chrome or Edge on a computer with a graphics card)

![Racing through the Neon Circuit](docs/race.jpg)
![Earthrise over the endless highway](docs/earthrise.jpg)
![Red sun from the driver's seat](docs/dashboard.jpg)
![Canyon at dusk](docs/canyon.jpg)

Everything is in one self-contained file, `index.html`. It also runs offline from disk; only the live radio needs internet.

| Keyboard | Controller (Xbox names) | |
|---|---|---|
| W A S D / arrows | Left stick, RT, LT | Drive |
| Space / Shift | A / RB | Handbrake / boost |
| **Esc** | Menu | Menu: races, cars, controls |
| **J** / **K** | | Straight to races / to the cars |
| **Enter** | X | Save a wallpaper of the current view |
| **P** | View | Photo mode: orbit, lens, motion blur (scenery, car or both), light, film, car, size |
| **O** | Y | Launch the drone, or return to the car |
| 1 – 9 | D-pad left, right | Postcard spots |
| **G** | | The endless highway; press again for the next view |
| B | D-pad down | Next radio station |
| N | D-pad up | Next mood (light, sky, weather) |
| C / T | LB / B | Camera (the second one is the dashboard) / cruise (steers itself) |
| V / L | – / left stick click | Paint / lights |
| R | Right stick click | Back to the road |
| U / H | | Hide text / all controls |
| M / F | | Sound / full screen |

Any controller the browser recognises works, and labels switch to PlayStation or Nintendo names. A **Wii U Pro Controller** needs one click the first time: pair it over Bluetooth, press H, then *Connect a Wii U Pro Controller* (Chrome or Edge). Browsers do not count a controller button as permission to play sound, so press a key or click once for music.

## Racing
Five rivals on three tracks: the **Neon Circuit** through the city blocks, one long lap of the **Expressway Loop**, and the **Endless Sprint** along the highway. Laps, rivals (Relaxed, Street, Midnight club), traffic, mood, car and paint are set before the start. Best times are kept in the browser.

Boost runs on nitro in a race. It refills slowly by itself and faster while you drift or drive close behind someone. R (right stick click) puts you back on the track.

## Cars
| | |
|---|---|
| Yako RX | The all-rounder |
| Koneko 16 | Small and light, slides easily |
| Raijin GT | The most grip |
| Falcone V12 | The highest top speed |
| Bandit 427 | Heavy and powerful, loose at the back |
| Kumo E | Electric, the quickest off the line |

The car you choose is used everywhere and remembered. Cars are solid: traffic brakes for you, gets knocked about when you hit it, and drives back to its lane afterwards. Pedestrians stay on the pavement and are not part of it.

## Drone
The drone takes off from the roof. The car stops, or keeps going if it is on cruise, in which case the drone follows it until you let it fly free. Enter and P use the drone's view, without the drone in the picture.

| Keyboard | Controller | |
|---|---|---|
| W A S D | Left stick | Fly |
| E, Q | RT, LT | Up, down |
| Arrows or mouse drag | Right stick | Turn, tilt the camera |
| Shift | RB | Fast |
| X | A | Follow the car, or fly free |
| C | LB | Behind the drone, or through its camera |
| T | B | Car cruise on or off |
| R | Right stick click | Call it back to the car |
| Scroll | | Zoom |

You can also reach the highway by driving: cross the Bay Bridge and go through the light gate standing in the sea.

## Radio
Live music streams from [Nightride FM](https://nightride.fm), a free 24/7 synthwave radio, using its public stream addresses. Nothing is stored or re-hosted here. Stations: Nightride, Chillsynth, Darksynth, Datawave, Spacesynth, EBSM, and a built-in synth, which plays only when it is selected (it is the starting station when the browser is offline). Changing stations fades the old one out and the new one in, with a quiet moment in between. A station that cannot be reached stays silent and is tried again every 15 seconds. The car's display shows the current track. Add `?noradio` to the address to start with the built-in synth.

## Changing it
`npm install`, edit `src/`, then `npm run build` (writes `index.html` and an identical `Neon Drive.html`).

- `src/moods.js` colours, sky, fog and weather of each mood
- `src/spots.js` the postcard compositions
- `src/atlas.js` every sign and billboard (run `python tools/subset_fonts.py` after adding new characters)
- `src/world.js` street grid, expressway and bridge paths, hills, and the shape of the highway's mountains
- `src/cars.js` the six cars (shape, paint, handling); `src/car.js` traffic and people
- `src/race.js` tracks, rivals, results; `src/hit.js` collisions; `src/menu.js` the menu and the race display
- `src/drone.js`, `src/pad.js`, `src/wiiu.js` the drone, controllers, the Wii U Pro Controller
- `src/highway.js`, `src/cockpit.js`, `src/radio.js` the endless highway, the cabin, the radio

`node tools/shots.mjs <folder> 0,1,2 3840x2160 48` renders postcards straight to files (needs Chrome).
Checks without playing: `node tools/collide.mjs` (collisions), `node tools/race.mjs` (whole races), `node tools/racing.mjs <folder>` (menu and races, with pictures), `node tools/cars.mjs <folder>` (every car from four sides).
Fonts are SIL OFL 1.1, see `fonts/LICENSES.txt`.

Scanned surfaces and props (asphalt, tiles, concrete, shutters, bark, AC units, bags, crates, boxes, planters, covered cars) come from [Poly Haven](https://polyhaven.com), CC0. The packed versions are in `assets/`; `tools/build_assets.mjs` made them from the original downloads.

The Earth is made from public-domain NASA imagery (Blue Marble, its cloud layer, and the DMSP city lights).

Mount Fuji is the real mountain as seen from Lake Tanuki, baked by `tools/build_fuji.py` from SRTM elevation data (NASA, courtesy of the U.S. Geological Survey; [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/)). The sea is a small looping wave simulation (`src/water.js`).
