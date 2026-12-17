# PlayZone — Stage 3: 2048 Puzzle

A zero-cost static browser gaming website hosted on Cloudflare Pages and maintained through GitHub.

## Games available
- `/games/snake.html` — Snake arcade game.
- `/games/2048.html` — 2048 number-merging puzzle.

## Stage 3 additions
- Responsive 4×4 2048 puzzle board.
- Arrow-key, WASD, touch-swipe and on-screen mobile controls.
- Score and locally saved best score.
- One-move Undo.
- Win state with keep-playing option and no-moves game-over state.
- Dedicated page title, meta description, canonical, SoftwareApplication schema, BreadcrumbList, instructions and distinct FAQs.
- Homepage 2048 card now links to its playable page.
- Cross-link from 2048 to Snake and navigation back to the homepage.

## Upload instructions
Upload the files/folders from this package into the root of the existing `abdullahweb101/playzone` GitHub repository, preserving the paths. Replace the existing `index.html`, `assets/js/main.js`, and `README.md`; add the new files. Do not delete the Snake files. Commit to `main`; Cloudflare Pages will deploy automatically.

## File structure additions
```text
index.html                         (updated)
README.md                          (updated)
assets/css/2048.css                (new)
assets/js/2048.js                  (new)
assets/js/main.js                  (updated)
games/2048.html                    (new)
```

No build command, server, database, paid API, or subscription is required. Best score is saved in local browser storage.
