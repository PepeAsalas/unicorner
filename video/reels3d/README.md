# The 14 reels in 3D (7 English, 7 Spanish)

Toy footballers built in three.js, every frame a pure function of time. `kit.js` (figures, light, text), `people.js` (who's who), `sim.js` (the real physics behind the race and the ring), `endcard.js`, one file per video in `scenes/`.

Needs a LIB folder with `three@0.170.0` (npm) and `Rubik.ttf`; nothing of that, and no mp4, wav or voice model, is committed.

1. `node facts.js` writes `facts.json`: who won, in what order, and every ball hit (the sound uses them)
2. `node shot.js LIB OUT sheet <video> 1,5,9` for a quick look, `node shot.js LIB OUT mp4 <video,...>` for the pictures
3. `python3 mkaudio.py` writes `audio.json`; `python audio.py <models folder> <out> [video,...]` makes the sound: free offline voices (Kokoro, Piper), no music
4. `python3 mkposts.py && python3 ../../scripts/build_reel_answers.py` writes the captions (`posts.json`) and what the comment bot knows; `node ../../scripts/test_game_bot.mjs` checks it

The bot finds a video by the first line of its caption, so post it with exactly that first line.
The finished reels use ElevenLabs: Reece in English, Ángel in Spanish, native speakers for the names (Swedish, Dutch, Croatian, Italian, Brazilian). `python3 el.py <takes> <video,...>` records them, then `EL=<takes> python audio.py ...` mixes them in.
Croatian has no free voice: a Serbian one says Modrić and Rakitić. The free French voice is a woman's.

| Video | Answer |
|---|---|
| balls-en / balls-es | Ronaldinho / Valderrama |
| still / gol / imp | G6 / C4 / I5 |
| regla | in = never won the Champions League |
| both-en / both-es | about 55 names each, scored 10 to 100 |
| race / ring | order in `facts.json`: change the seed and rerun 1, 3 and 4 for a new result |
| pause / carrera | a verdict on what you got |
| bored-en / bored-es | none, tag a friend |
