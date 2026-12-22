# Drone

Fly a drone around Istanbul's Bosphorus, starting at the Maiden's Tower. Built with Three.js. The game is in Turkish.

W A S D to move, drag the mouse to look, space and C for height, shift for speed. F takes a photo: frame one of the 16 landmarks and it goes into your album. O circles the nearest landmark, M jumps between them, T changes the time of day. Phones get two sticks, and gamepads work.

The coastline, roads, minaret positions and about 45,000 building footprints are real map data. Most building heights are guesses, and about 9,000 houses fill streets that have no footprints on the map. The landmarks are modelled in code. There are no image or model files.

- `veri.js` is the packed map data, made by the scripts in `hazirlik/`.
- `dunya.js` builds terrain, buildings and trees. `yapilar.js` has the landmarks, `deniz.js` the sky and water, `hayat.js` the ferries, gulls and traffic, `oyun.js` the flight and the game.

On a slow machine, open `index.html?doku=2048&olcek=0.7&yansi=0`.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, via the BBBike extract. Elevation is SRTM from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).
