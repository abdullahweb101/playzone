# PlayZone — Stage 4: Tic Tac Toe

A zero-cost static browser gaming website hosted on Cloudflare Pages and maintained through GitHub.

## Games available
- `/games/snake.html` — Snake arcade game.
- `/games/2048.html` — 2048 number puzzle.
- `/games/tic-tac-toe.html` — Tic Tac Toe classic strategy game.

## Stage 4 additions
- Tic Tac Toe with computer opponent and local two-player modes.
- Computer uses a minimax strategy to select optimal moves.
- Three-in-a-row win detection, draw detection and highlighted winning line.
- Match score tracking for X, O and draws.
- New round, switch first player and reset scores.
- Responsive, keyboard-accessible button board for desktop and mobile.
- Dedicated SEO title, meta description, canonical URL, SoftwareApplication schema, BreadcrumbList, original instructions and FAQs.
- Homepage Tic Tac Toe card now links to the playable game.
- Internal links connect all three game pages.

## Upload instructions
Upload the files/folders from this package into the root of the existing `abdullahweb101/playzone` GitHub repository, preserving paths. Replace `index.html` and `README.md`; add the new Tic Tac Toe files. Keep the existing Snake and 2048 files. Commit to `main`; Cloudflare Pages will deploy automatically.

## New files
```text
assets/css/tic-tac-toe.css
assets/js/tic-tac-toe.js
games/tic-tac-toe.html
```

## No-cost setup
No build command, server, database, paid API, account system or subscription is required. All game logic runs in the visitor's browser.
