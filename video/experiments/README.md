# Seven-day reel experiment (14 videos, 7 English, 7 Spanish)

Drawings: `people.js`, `exp.html` (still, imp, door), `more.js` (the other eleven). Every frame is a pure function of time.

1. `python3 mkaudio.py` writes `audio.json` (what is said and when)
2. `python audio.py <models folder> <out> [video,...]` makes the sound: free offline voices (Kokoro, Piper), no music, no paid voices
3. `node render.js <mp4 folder> <video,...> <sound folder>` makes the finished files
4. `python3 mkposts.py && python3 ../../scripts/build_reel_answers.py` writes the captions (`posts.json`) and what the comment bot knows
5. `node ../../scripts/test_game_bot.mjs` checks the bot on sample comments

The bot finds a video by the first line of its caption, so post it with exactly that first line.
Croatian has no free voice: a Serbian one says Modrić. The free French voice is a woman's.

| Video | Answer |
|---|---|
| imp | H3 |
| euro | any three for €100 or less |
| climb | Oleg Salenko, 5 goals v Cameroon at USA 94 |
| pause | none, a verdict on the front three |
| flood | Kaká |
| worst | any European Cup / Champions League winner, rarest wins |
| still | G6 |
| door | in = never won the Champions League |
| cunado | true: Aston Villa 1, Atlético 0 |
| gesto | Roger Milla |
| trampa | Iniesta never played in Italy |
| pase | Pjanić, Paredes, Marquinhos, Bojan, Keita, Digne, Vermaelen, Heinze, Burdisso, Lamela, Samuel, Fazio |
| gol | Zidane, Glasgow 2002 |
| puertas | 2: USSR, Euro 1960 |
