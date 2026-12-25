# Elsewhere

World radio, animated illustrations and a quiet place to focus.

![Midnight Ramen and the Elsewhere radio](docs/elsewhere.jpg)

## Open the player

With Node.js installed, double-click **Play Elsewhere.cmd** on Windows or run `npm start`. The local player opens at http://127.0.0.1:5197/. No package installation or build is needed.

## Listen

- Press play or select **Stations** to search by station, city, country or genre. Select the station name in the player to open the same directory.
- The leftmost icon on the player opens the sound controls. Save the current station with the heart, move between results or adjust radio and rain separately. The rain button can play the local rain loop on its own.
- Select the illustration name to see all six backgrounds. Tokyo Rain and Still Waters use the supplied 2880 × 1800 wallpapers ([e8r1ew](https://wallhaven.cc/w/e8r1ew) and [po5x6e](https://wallhaven.cc/w/po5x6e)). Use the dots or swipe across the artwork to switch without changing the station. The animation follows your device’s reduced motion preference.

## Stillness and Focus

**Stillness** shows a clock and lets the controls fade away. Move the pointer or tap the background to bring them back.

**Focus** lets you add a short intention, choose a duration, and optionally start a five-minute break when time runs out. Starting a timer enters Stillness. Leave Stillness without interrupting playback or the session. Select the countdown to pause, resume or reset it.

![Focus during The Last Train](docs/stillness.jpg)

| Shortcut | Action |
| --- | --- |
| / | Search stations |
| Space | Play or pause outside a control |
| Left / Right | Previous or next station |
| S | Toggle Stillness |
| F | Open Focus |
| Escape | Close controls or leave Stillness |

## Data and development

Station listings come from [Radio Browser](https://www.radio-browser.info/). Nearby location labels are approximate and use [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Radio playback connects directly to the selected broadcaster. Individual streams may be unavailable or region-restricted.

Illustrations, the original rain loop, fonts and station listings are local. The last station, saved stations, illustration, volume and focus settings stay in browser storage. Opening the app does not automatically start audio.

Run `npm test` to check the timer, station directory and local assets without contacting broadcasters.
