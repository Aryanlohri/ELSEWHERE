# Elsewhere

Tune into a station around the world. Stay for the rain on a late-night ramen counter, a train along the coast, a café in the clouds or an open book by moonlight.

![Midnight Ramen in Elsewhere](docs/elsewhere.jpg)

## Run locally

Double-click **Play Elsewhere.cmd** on Windows, or use **npm start** with Node.js installed. The app runs locally at http://127.0.0.1:5197/ and serves only project assets. Opening index.html directly disables camera embeds and can prevent local sound layers from loading.

## Listening

- Press play to start. Choose the station name to search by place, genre or station. Changing stations keeps the current illustration.
- Select the scene name for the gallery. Each illustration has a starting station and ambient mix. Use the dots or the left and right arrow keys to switch scenes.
- Click the weather icon to adjust sound layers, listen to ambience alone or select local weather and lighting for the station city. Local light changes the tint and brightness of the artwork. The illustrations keep their painted skies.
- Hover over the player to reveal volume, mute and station controls. Scroll over it to adjust the volume. The mixer also works on touchscreens.
- The heart opens saved spaces. The clock starts a focus, break or sleep timer. The three-dot menu includes a notebook, fullscreen, low power and motion settings.
- Press Space for playback outside a control, F for fullscreen or H to hide the interface. Tap the scene or press Escape to return. Double-click the artwork to hide the controls.

## Vintage rooms and live windows

- Click the radio display to search the station directory. Use the brass keys to go back, play or pause, and skip. Drag the dial up or right, use the mouse wheel, or use arrow keys while the dial has focus.
- Choose **Vintage rooms** in the scene picker to change location. A room brings a matching station where available. The radio display identifies the broadcast city, which can differ from the room. The Kyoto room uses a Japanese station from Tokyo.
- **Live window** opens the camera list. These are muted third-party players. Camera availability, buffering, view angles, ads and geographic restrictions are controlled by the publishers. Controls sit outside the embedded footage. Choose a room to return.
- The eight cinematic interiors are original still artwork with real-time lighting and atmospheric effects. The people, cars and landscapes are part of the artwork. The scenes are not security camera feeds. For other cities, the photo mode uses a nearby Wikimedia photo where possible and a labeled illustration if none is available.
- Click the wall clock or cup for a focus, break or sleep timer. Sleep fades audio over the last 20 seconds. The notebook saves text in this browser. Timers run while Elsewhere is open, and can resume from a stored deadline.
- Click the lamp to cycle brightness, the window to mix sounds, and the desk globe to explore. On narrow screens some of these objects are cropped. All main controls are available through the header and menu.
- The heart opens saved stations and named spaces. A space remembers the room, station, sound mix, light and motion settings. Data is stored only in local browser storage. No cloud sync.
- C toggles immersive mode. Esc goes back. Space controls playback when keyboard focus is outside a control. Use the upper-right menu for reduced motion, lamp automation and click sounds.

## Sources and development

The station snapshot comes from Radio Browser, with nearby place labels from GeoNames under CC BY 4.0. Bounds and labels are approximate. Current weather comes from Open-Meteo. The temperature and conditions in the title reflect the weather service even if a different room effect is selected. Live cameras use the YouTube IFrame API. Radio streams, weather, photos and video require internet access. The sky lighting estimate and all twelve illustrated settings work locally.

The compiled receiver at assets/model.js is included. To rebuild after editing model.js use npm ci and npm run build. Three.js and the locally bundled fonts have license files in assets. The ambience loops are original Sound recordings cut, normalized and looped locally. The original recording and continuation file are not served.
