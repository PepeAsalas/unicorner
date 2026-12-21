/* Ads on the content pages (answers, questions, quizzes, trivia, guides, how to play), with ads.js (never for members).
   People reach these pages from search and read them, so the ads don't interrupt a game: one box about a third of the way
   down (only on a long page), one at the end, and the tall side ads in the empty margins of a wide screen.
   add_gtag.py puts this script on those pages, so the page builders keep it when they regenerate them. */
(() => {
  const go = () => {
    if (!window.UCAds || !UCAds.on) return;
    const main = document.querySelector('main') || document.querySelector('article') || document.body;
    const blocks = [...main.children].filter(e => e.offsetHeight > 0 && !/^(SCRIPT|STYLE|NAV|HEADER|FOOTER)$/.test(e.tagName));
    const H = main.offsetHeight, top = main.getBoundingClientRect().top + scrollY;
    // part-way: before the first block that starts a third of the way down (at least 700 px in), on pages over 1600 px
    if (H > 1600) { const at = blocks.find(e => e.getBoundingClientRect().top + scrollY - top > Math.max(700, H * .33)); if (at && at !== blocks[0]) { const b = UCAds.box(main, UCAds.slot('content-mid'), 'uc-ad-mid', at); if (b) b.style.gridColumn = '1/-1' } }
    // the end of the content
    const tail = [...main.children].find(e => e.tagName === 'FOOTER' || e.classList.contains('bar'));   // before the footer and the sticky Play bar
    const end = UCAds.box(main, UCAds.slot('content-end'), 'uc-ad-foot', tail); if (end) end.style.gridColumn = '1/-1';
    UCAds.rails(UCAds.slot('side'));
  };
  if (document.readyState === 'complete') setTimeout(go, 300); else addEventListener('load', () => setTimeout(go, 300));
})();
