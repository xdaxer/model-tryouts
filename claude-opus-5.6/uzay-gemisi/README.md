# Venta 1

A spaceship simulator in the browser, built with Three.js. The game is in Turkish.

You start in low Earth orbit. Work out the burn to the Moon on the orbit map, get captured, then land. An autopilot can fly any part of it.

- `sim.js` is the flight physics, manoeuvre planner and autopilot. It runs without a browser.
- `gok.js` draws Earth, the Moon and the stars, `gemi.js` the ship, `ana.js` the camera, map and panel.
- `kiyi.js` holds coastline coordinates from Natural Earth 1:50m, which is public domain. There are no image files.

`node test.js` flies the whole trip with no graphics, from orbit to landing.

On a slow machine, open `index.html?doku=1024&olcek=0.6`.
