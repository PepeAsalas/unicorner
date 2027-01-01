# SEO changes log

When each search-related change went live, so Search Console periods can be compared before and after.
Compare 28 days before against 28 days after each date. Leave out branded searches (query filter: exclude `unicorner|unicorn`)
and compare CTR only within similar positions. Change one batch at a time and give each one 3 to 4 weeks.
Times are UTC. "Live" means checked on unicornergame.lol after the deploy, not just pushed.

## 2026-12-21, about 15:20 UTC: batch 1 (titles, descriptions, links, hreflang)

- hreflang fixed: /pt/perguntas-futebol/ (wrong "es" link), squad pages (pt-BR added), how-to-play.html (links added), x-default on the trivia pages.
- New titles and descriptions: /football-quiz/, /answers/, /questions/, /games-like-football-wordle/, /football-krillion/, the four topic quizzes.
- Internal links: the trivia questions, Premier League quiz, Krillion and Wordle-like pages link to every topic quiz and every daily game (In or Out added).
- Wordle-like page: "Four more daily games" section and a visible FAQ.
- robots.txt: /auth/ blocked (database sign-in addresses).

## 2026-12-21, 17:34 UTC: batch 2 (home page, Rosco, /football-quiz/ retarget, landing tracking)

Pushed 17:31:40 UTC, checked live on the site at 17:33:55 UTC.

- Home page (/, /es/, /pt/): one H1, in the page's own HTML, with a small gold line above the big question:
  "Free daily football quiz" / "Quiz de fútbol diario y gratis" / "Quiz de futebol diário e grátis".
- Home page (English) title: "Football Quiz: Free Daily Football Trivia Games | Unicorner" (was "Unicorner: Daily Football Trivia Game & Football Quiz").
- Home page (English) description: "A new football quiz every day, free and no sign-up: name any player, club or country, and rarer answers score more. Plus Rosco, Millions and 1v1 duels."
- Home text and structured data now mention Portuguese.
- Rosco (/rosco.html, /es/, /pt/): the H1 is the top badge, "Football Rosco #N" / "Rosco de fútbol #N" / "Rosco de futebol #N"
  (the name is fixed text in the HTML; only the number is added by the script). The rules heading became an H2.
- Rosco Spanish title: "Rosco de fútbol: el rosco futbolero diario | Unicorner"; new Spanish description; English description no longer says "in English and Spanish".
- /football-quiz/ now targets "football quiz questions and answers" (title "Football Quiz Questions and Answers, by Topic | Unicorner")
  and links to the home page as the daily quiz, so it no longer competes with the home page for "football quiz".
- /football-krillion/: FAQ shown on the page (matches its structured data).
- landing.js on every page: one 'landing' event per visit from another site, only with consent where the consent message applies.
  Report: supabase/seo_landing.sql (data starts with this deploy).

## 2027-01-02, just after midnight UTC: layout jumps on the home page (Core Web Vitals, no text changed)

- Home page (/, /es/, /pt/) on a phone: layout shift measured in our own test went from 0.82 to 0.01 (it was 0.16 on 13 December; Google wants under 0.1).
  The new look (live since 22-23 December) rebuilt the page behind the loading curtain; players didn't see it, but Google counts it.
- For comparisons: Google's December 2026 core update ran until 18 December and a January 2027 one is announced.
