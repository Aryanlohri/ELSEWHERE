# Elsewhere

World radio, Audius artist radio, 4K animated illustrations, Corner Whisper quotes, and a quiet place to focus.

![Midnight Ramen and the Elsewhere radio](docs/elsewhere.jpg)

## Open the player

With Node.js installed, double-click **Play Elsewhere.cmd** on Windows or run `npm start`. The local player opens at http://127.0.0.1:5197/. No package installation or build is needed.

## Listen & Explore

- **World Radio (`Stations → List`):** 4,648 searchable stations across 192 countries with mood chips, live approximate local city times, solar day/night dots, inline hearts, **Drift** to jump to cities in night/golden hour, and **auto-skip** for unavailable streams.
- **Night-Earth Atlas (`Stations → Atlas`):** Dotted constellation world map plotted from station coordinates, showing solar glow, hover tooltips, curved tuning arcs, and your recent listening trail.
- **Audius & Artist Radio (`Stations → Audius`):** Fast zero-login full-track streaming (`CORS: *`) with real **Web Audio FFT reactive bars**, cover art everywhere (mixer, rows, OS media keys), **Liked / Artists / Recent** library tabs, in-modal **Artist Profile Peek**, preloaded crossfades, and continuous **related-artist radio** via `/users/{id}/related`.
- **Spotify Dock (`Stations → Spotify`):** Paste any `open.spotify.com` playlist, album, or track link to play Spotify's official embed alongside Elsewhere's scenes, soundscapes, and focus timer.
- **Mix & Atmosphere:** Click the leftmost icon on the player for Radio volume, scene-curated **3-channel local ambient loops**, live **weather overlay** (`Auto · Clear · Rain · Fog · Snow`), **Sky Sync** solar grading, **sleep timer** with 20-second fade-out, and an opt-in tactile switch click.

## 4K Illustrations & Curated Escapes

12 refined **3840px-wide WebP** scenes (`assets/4k/*.webp`) plus **Midnight Skyline**, a live procedural parallax canvas cityscape. Open **Illustrations** to launch one-click **Escape Presets** (*Rainy Study*, *Midnight Tokyo*, *Last Train Home*, *Corner Café*) or use **Compare** with **Clock test** to shortlist and hide scenes.

## Corner Whisper Quotes

Always-visible italic quotes in the lower-left corner refreshing every **10 minutes** from a **160-quote deck** (*Motivational*, *Aspirational*, *Inspirational*, *Moving On*) using a persisted Shuffle-Bag + least-recently-seen ordering so you get **26+ hours** without repeats. Click a quote to skip, hover to pause, save/copy on hover, sync quote mood with your scene, or add your own custom quotes.

## Stillness & Focus

![Focus during The Last Train](docs/stillness.jpg)

**Stillness** frames a minimal clock and circular SVG progress ring (with a slow breathing cadence during Breaks). **Focus** tracks intentions, wall-clock deadlines, optional 5-minute automatic breaks, a gentle Web Audio singing-bowl completion chime, collectible completion stamps, and a persisted session journal.

| Shortcut | Action |
| --- | --- |
| `/` | Search stations |
| `Space` | Play or pause outside a control |
| `Left / Right` | Previous or next station / track |
| `S` | Toggle Stillness |
| `F` | Open Focus |
| `Escape` | Close controls or leave Stillness / Compare |

## Development

Run `npm test` to verify timers, directory integrity, all 13 backgrounds, local WAV loops, solar math, Audius normalization, Spotify URL parsing, and the 160-quote Shuffle-Bag.

Station listings come from [Radio Browser](https://www.radio-browser.info/). Approximate locations use [GeoNames](https://www.geonames.org/) (CC BY 4.0). Open music streaming uses [Audius](https://audius.co/).
