# Elsewhere

World radio, merged Audius + Internet Archive music radio, 4K animated illustrations, Corner Whisper quotes, and a quiet place to focus.

![Midnight Ramen and the Elsewhere radio](docs/elsewhere.jpg)

![Tuning into Elsewhere astrolabe intro](docs/loader.jpg)

## Open the player

With Node.js installed, double-click **Play Elsewhere.cmd** on Windows or run `npm start`. The local player opens at http://127.0.0.1:5197/. No package installation or build is needed.

## Listen & Explore

- **World Radio (`Stations → List`):** 4,648 searchable stations across 192 countries with mood chips, live approximate local city times, solar day/night dots, inline hearts, **Drift** to jump to cities in night/golden hour, and **auto-skip** for unavailable streams.
- **Night-Earth Atlas (`Stations → Atlas`):** Dotted constellation world map plotted from station coordinates, showing solar glow, hover tooltips, curved tuning arcs, and your recent listening trail.
- **Music Engine (`Stations → Music`):** Merges fast zero-login **Audius** full-track streaming (`CORS: *`, cover art, `/users/{id}/related` artist radio) with pre-verified **Internet Archive** recordings loaded quietly in the background, complete with `All | Audius | Archive` filters, source badges, silent multi-mirror failover, cross-source radio, **Liked / Artists / Recent** library tabs, and in-modal **Artist Profile Peek**.
- **Spotify Dock (`Stations → Spotify`):** Paste any `open.spotify.com` playlist, album, or track link to play Spotify's official embed alongside Elsewhere's scenes, soundscapes, and focus timer.
- **Local Audio Drop (`+ Local` or drag-and-drop):** Drop `.mp3`, `.wav`, `.flac`, `.m4a`, or `.ogg` files anywhere on the window for zero-upload, instant playback with live FFT visualizers and sleep fade.
- **Mix & Atmosphere:** Click the leftmost icon on the player for Radio volume, scene-curated **3-channel local ambient loops** (with one-tap **Play mix / Stop all**), live **weather overlay** (`Auto · Clear · Rain · Fog · Snow`), **audio-reactive visualizer** (`Horizon · Orbital · Aurora · Off`), **Sky Sync** solar grading, **sleep timer** with 20-second fade-out, opt-in **Lo-Fi Tape warmth** DSP, **Copy vibe link** shareable URL hashes, and an opt-in tactile switch click.
- **Command Palette (`Ctrl+K` / `⌘K`):** Fuzzy launcher jumping instantly across all 13 scenes, Escape presets, weather, visualizers, breathwork, sleep timers, quotes, and 4,648 stations.
- **Hidden World Magic:** Rare shooting stars streak across night skies; **double-click** the open sky to summon a wish star or release a floating paper lantern. Installable as a standalone desktop/mobile **PWA** (`manifest.webmanifest` + offline-safe network-first `sw.js`).

## 4K Illustrations & Curated Escapes

12 refined **3840px-wide WebP** scenes (`assets/4k/*.webp`) plus **Midnight Skyline**, a live procedural parallax canvas cityscape. Open **Illustrations** to launch one-click **Escape Presets** (*Rainy Study*, *Midnight Tokyo*, *Last Train Home*, *Corner Café*), toggle **Auto-drift** (cycles scenes every 5 minutes), or use **Compare** with **Clock test** to shortlist and hide scenes.

## Corner Whisper Quotes

Always-visible italic quotes in the lower-left corner refreshing every **10 minutes** from a **160-quote deck** (*Motivational*, *Aspirational*, *Inspirational*, *Moving On*) using a persisted Shuffle-Bag + least-recently-seen ordering so you get **26+ hours** without repeats. Click a quote to skip, hover to pause, save/copy on hover, sync quote mood with your scene, or add your own custom quotes.

## Stillness & Focus

![Focus during The Last Train](docs/stillness.jpg)

**Stillness** frames a minimal clock and circular SVG progress ring (with a slow breathing cadence during Breaks). **Focus** tracks intentions, wall-clock deadlines, optional 5-minute automatic breaks, **Guided Breathwork** (*Box 4-4-4-4*, *Calm 4-7-8*, *Coherent 5-5*), a gentle Web Audio singing-bowl completion chime, collectible completion stamps, and a **7-day focus sparkline & streak journal**.

| Shortcut | Action |
| --- | --- |
| `Ctrl/⌘ + K` | Open Command Palette |
| `/` | Search stations |
| `Space` | Play or pause outside a control |
| `Left / Right` | Previous or next station / track |
| `S` | Toggle Stillness |
| `F` | Open Focus / Breathwork |
| `V` | Cycle Visualizer (`Horizon / Orbital / Aurora / Off`) |
| `M` | Toggle Fullscreen Wall Mode |
| `?` | Open Keyboard Shortcuts Cheatsheet |
| `Escape` | Close controls or leave Stillness / Breathwork / Compare |

## Development

Run `npm test` to verify timers, directory integrity, all 13 backgrounds, local WAV loops, solar math, Audius/Archive normalization, Spotify URL parsing, vibe links, and the 160-quote Shuffle-Bag.

Station listings come from [Radio Browser](https://www.radio-browser.info/). Approximate locations use [GeoNames](https://www.geonames.org/) (CC BY 4.0). Open music streaming merges [Audius](https://audius.co/) and the [Internet Archive](https://archive.org/).
