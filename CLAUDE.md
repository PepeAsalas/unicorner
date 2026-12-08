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
