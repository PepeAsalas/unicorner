# The reels in pixel art

Ten of the fourteen reels (the four ball ones stay in 3D, in `../reels3d`). 216x384 art pixels shown at exactly 5x, letters included, drawn with the site's own engine (`newart.js`: stadiums, card room, palettes) plus:

- `px.js`: light, dither, letters (Jersey 10 on its own dot grid), cards, end card
- `man.js`: one jointed pixel footballer at any size; `cast.js`: who is who
- `styles.js`: the drawing hand. `long` (chosen by the owner, December 2026) is the default, with a one-pixel dark edge round each figure (`man.js`) and the stands dimmed behind (`px.js` `calm`) so nobody gets lost; `?style=` shows the others
- Faces in this hand are only a few marks: a puzzle can never hang on an expression, use kit, colour or movement
- `props.js`, `scenes/*.js`: one file per film; every frame is a pure function of time, people move in steps like a sprite sheet

`node shot.js OUT sheet <video> 1,5,9` for a look, `node shot.js OUT mp4 <video,...>` for the pictures (raw pixels to ffmpeg, about 0.1 s a frame).
`scenes/phone.js` is the ten seconds that explain Unicorner; its points are the real ones from the question lists.
Sound, captions, answers and the final files come from `../reels3d` (`audio.py`, `mkposts.py`, `mux.py`): the timings are the same.
