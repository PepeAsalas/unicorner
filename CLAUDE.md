# Unicorner – notes for Claude

## Promo videos (`.claude/skills/onetake/cases/`)

- **Player names are said in the footballer's own language.** The narration can be English, but every name is
  spoken by a voice in that player's language: David Silva in Spanish, Neymar in Brazilian Portuguese, Bernardo Silva
  in European Portuguese where possible, Lewandowski in Polish, Mbappé in French.
  Kokoro (`~/.cache/kokoro`) has voices for English, Spanish (`em_`/`ef_`), French (`ff_`), Italian (`im_`/`if_`),
  Portuguese (`pm_`/`pf_`, Brazilian), Japanese, Chinese and Hindi. For a language it lacks (German, Dutch, Polish,
  Croatian…), say so to the owner before rendering and use the closest pronunciation available rather than guessing silently.
- Each name is said once, with a short pause before the next, timed to the player appearing on screen.
- Check every fact (legal names, clubs, years) against a real source before rendering; leave out players with
  serious controversies.
- Don't show the unicorn until the end card. The end card uses the site's own look: the green mowed pitch
  (`bg/pat-mowed-stripes-tall.webp`), the cream "UNICORNER" box logo and the default unicorn (white, dark mane:
  `spriteDraw`/`kitColor` with no kit). Never the old rainbow-mane unicorn.
- No background music in the render: the owner adds a trending sound in the app.
- End with a clear call to action (comment prompt + "link in bio").

## Reels (`video/pixel`, `video/reels3d`)

- Reels are pixel art in the site's own style (`video/pixel`, use the pixel-art-sprites skill). Only physics simulations stay 3D
  (balls cut in half, marble race, ring: `video/reels3d`); roughly 2 in 3D for every 5 in pixel art.
- Characters: the "long" style (A1), always with the dark edge and a calm background so they stand out. Voices: ElevenLabs Reece (English) and
  Ángel (Spanish), player names by a native speaker (`video/reels3d/el.py`).
- When a video mentions Unicorner in its story, say what it is: name a player, rare answers score more, five new questions a day, free.
- When a video asks people to choose (a team, a country), leave time to choose and show a countdown before it starts.
- In the balls-to-player videos the hidden picture is a photo the owner supplies.
  They're presented as a normal guessing video (never say the picture is funny). No blade: the balls bounce and double on a steady beat with a rising note.
- 3D reels use the same look as the pixel ones: Jersey 10 text, the site's pixel grass and stands, pixel confetti.
- Choosing time is 5 seconds at most, counted down on screen.

## Question videos (`scripts/make_question_video.py`, Instagram)

- Pick questions with lots of answers (50+ ideally, never under ~35): a thin list leaves only a few rare answers people remember,
  and the comment bot can only score names on the list.
- On the Spanish account (@unicorner_es, `--lang es`, Chris voice) mix topics: some Spain-tailored (LaLiga, Clásico), but not all;
  Premier League, World Cup and other big topics work too.
