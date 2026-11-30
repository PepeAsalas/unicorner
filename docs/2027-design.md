# Unicorner 2027: design foundation

Step 1 of the plan in `docs/2027-plan.md`. It describes the look we keep, written down as one set of rules, so every new 2027 page is built the same way.
The live version of these rules is the hidden preview: `/p27-q8x4m/` (foundation sheet) and `/p27-q8x4m/ds.css` (the stylesheet every 2027 page uses).

## Why we need it

The look is good, but the code behind it has drifted:

| Today (index.html) | Problem |
|---|---|
| 981 KB in one file, 637 `!important` | New styles have to fight old ones, which is how the Infinity card broke twice |
| 6 separate `:root` blocks; `--ink` means white in one and dark navy in another | The same name means two colours |
| 476 different hex colours | Almost every card picks its own shade |
| 6 font names (Barlow, Press Start 2P, Silkscreen…) that all load VT323 | The site really uses 2 fonts; the other names add confusion |
| 5 shadow styles, 5 easing curves, 7 breakpoints (480–700px) | Cards and buttons feel slightly different from page to page |

2027 pages use **one stylesheet with one set of names**, and no `!important`.

## What we keep (from the plan)

The unicorn hero and its kits · backgrounds · trophies · Horacio and his poses · cream cards with black borders · the pitch · Jersey 10 and VT323 · gold, green and red · Infinity's space style · Esc-Esc on every game · streaks, accounts, leagues and kits carry over untouched.

## Tokens

### Colour
| Token | Value | Use |
|---|---|---|
| `--ink` | `#1d1a2b` | Borders, text on cream, hard shadows. Always the dark one. |
| `--paper` | `#fbf6e8` | Card surface |
| `--cream` | `#f6eed8` | Card inside (rows, wells) |
| `--sand` | `#e9dfc2` | Muted text on dark, dividers on cream |
| `--gold` | `#f2c230` | Primary action, highlights, the brand |
| `--grass` | `#2f9a62` | Correct, go, the pitch |
| `--clay` | `#c8473b` | Wrong, danger, live |
| `--night` | `#0f1530` | Dark panels (Infinity, Rosco studio) |
| `--chalk` | `#ffffff` | Text on dark, pitch lines |

Rarity tiers keep their own fixed colours (Screamer red, Bicycle pink, Volley violet, Header green, Tap-in grey) because players already know them.
Each game may add **one** accent of its own (Rosco keeps its current colours, as the plan says); everything else comes from this list.

### Type
Two fonts only.
| Token | Font | Use |
|---|---|---|
| `--f-display` | Jersey 10 | Headings, numbers, buttons |
| `--f-body` | VT323 | Everything else |

Scale (px, display / body): 56 · 40 · 30 · 24 / 22 · 19 · 16. Body never below 16px. Line height 1.1 for display, 1.35 for body.

### Space, borders, shadows
- Spacing steps: 4 · 8 · 12 · 16 · 24 · 32 · 48.
- Border: always `3px solid var(--ink)`. No rounded corners (pixel art).
- Shadow: one hard shadow, `4px 4px 0 var(--ink)`; pressed state `1px 1px 0` plus a 3px shift, so buttons physically go down.
- Breakpoints: two only, `560px` (phone → tablet) and `960px` (tablet → desktop).

### Motion
Following the motion rules we use (Emil Kowalski's): animate only what helps, keep it fast, never block play.
| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(.23,1,.32,1)` | Anything entering or responding (already our most-used curve) |
| `--ease-in-out` | `cubic-bezier(.77,0,.175,1)` | Things moving on screen |
| `--t-press` | 120ms | Button press |
| `--t-ui` | 200ms | Menus, cards, toasts |
| `--t-panel` | 280ms | Sheets and dialogs |

Rules:
- Buttons go **down** on press (shadow shrinks, button moves 3px), 120ms. That's our version of `scale(.97)`: it fits the pixel look better.
- Nothing appears from nothing: enter from `opacity:0; translateY(6px)`, never from `scale(0)`.
- Exits are faster than entrances.
- No animation on keyboard actions (typing answers, Esc-Esc, Enter to submit).
- Hover effects only on `(hover:hover) and (pointer:fine)`.
- `prefers-reduced-motion`: keep fades, drop movement.
- Celebrations (Screamer, Full House, a door opening) are the one place for bigger, longer motion: they're rare.

## Components

All in `ds.css`, shown on the foundation sheet:
- **Header**: logo + Games menu + your kit + trophies. Same on every page.
- **Card**: cream, black border, hard shadow. Optional title bar.
- **Button**: primary (gold), secondary (cream), quiet (text only). One height (48px) so they line up.
- **Game tile**: art, name, one-line hook, "Play" button, and today's status (played / streak).
- **"Up next" rail**: suggestions after a game. No progress, no pressure.
- **Leaderboard row**: rank, kit, nickname, score; "you" highlighted in gold.
- **Rarity chip**: Screamer / Bicycle / Volley / Header / Tap-in.
- **Toast**: bottom of the screen, cream, enters upward.
- **Horacio speech bubble**: cream bubble with a pixel tail.
- **The unicorn**: drawn from the real kit sprites (`/duel/sprites.js`), never a copy.

## The preview

- Lives at `/p27-q8x4m/`: not linked anywhere, `noindex`, left out of the sitemaps. Only people with the link find it.
- It uses the live site's fonts, art and sprites, so what you see is what will ship.
- Order of work from here: Daily 5 home → "Up next" → one game page → `/games` → lobby. The owner reviews each step.
