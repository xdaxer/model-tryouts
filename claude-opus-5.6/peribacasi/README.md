# Peribacası

First-person downhill biking through Cappadocia, built with Three.js. The game is in Turkish.

W pedal, S brake, A and D steer, space hop. In the air, S does a backflip and W a front flip. R restarts, M mutes. Phones get touch buttons.

Your score is your time, minus 0.3 s per bead and 1.5 s per flip. Lower is better.

`node sina.js` sends a bot down the track using the game's own physics. It checks that the track can be finished cleanly and that every checkpoint gives you enough speed for the next jump.
