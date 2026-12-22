/* Ads on the content pages (answers, questions, quizzes, trivia, guides, how to play), with ads.js (never for members).
   People reach these pages from search and read them, so the ads don't interrupt a game: one box about a third of the way
   down (only on a long page; a very long list gets up to three on the way, about two and a half screens apart, always at a
   section break), one at the end, and one tall ad beside the text on a wide screen.
   add_gtag.py puts this script on those pages, so the page builders keep it when they regenerate them. */
(() => {
  const go = () => {
    if (!window.UCAds || !UCAds.on) return;
    const main = document.querySelector('main') || document.querySelector('article') || document.body;
    const blocks = [...main.children].filter(e => e.offsetHeight > 0 && !/^(SCRIPT|STYLE|NAV|HEADER|FOOTER)$/.test(e.tagName));
    const H = main.offsetHeight, top = main.getBoundingClientRect().top + scrollY;
    // part-way: before a block that starts at least 700 px in, on pages over 1600 px
    if (H > 1600) {
      const n = Math.max(1, Math.min(3, Math.floor(H / (innerHeight * 2.5)) - 1)), at = new Set();
      for (let i = 1; i <= n; i++) { const y = Math.max(700, n === 1 ? H * .33 : H * i / (n + 1)), e = blocks.find(b => b.getBoundingClientRect().top + scrollY - top > y && !(b.previousElementSibling && /^H[1-6]$/.test(b.previousElementSibling.tagName)));
        if (e && e !== blocks[0] && !at.has(e)) { at.add(e); const b = UCAds.box(main, UCAds.slot('content-mid'), i === 1 ? 'uc-ad-mid' : 'uc-ad-mid' + i, e, { spot: 'content-mid' }); if (b) b.style.gridColumn = '1/-1' } }
    }
    // the end of the content
    const tail = [...main.children].find(e => e.tagName === 'FOOTER' || e.classList.contains('bar'));   // before the footer and the sticky Play bar
    const end = UCAds.box(main, UCAds.slot('content-end'), 'uc-ad-foot', tail, { spot: 'content-end' }); if (end) end.style.gridColumn = '1/-1';
    UCAds.rail({ col: main, slot: UCAds.slot('rail-articles'), spot: 'rail-articles' });
  };
  if (document.readyState === 'complete') setTimeout(go, 300); else addEventListener('load', () => setTimeout(go, 300));
})();
