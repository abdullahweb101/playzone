# PlayZone — Stage 2

A free static browser gaming website deployed through GitHub and Cloudflare Pages.

## Live game added
- Snake Game: `/games/snake.html`
- Keyboard controls: Arrow keys or WASD
- Mobile controls: swipe and on-screen direction pad
- Chill, Classic and Fast speeds
- Score, locally saved best score, pause, restart and optional sound
- Dedicated responsive game stylesheet and JavaScript
- Individual SEO title, description, canonical URL, structured data, breadcrumb, instructions and FAQs
- Homepage Snake card links to the playable game
- Homepage canonical URL points to the current Cloudflare Pages site

## Deploy updates
1. Replace the corresponding files in the root of the `playzone` GitHub repository with the files in this folder.
2. Keep the folder structure exactly as shown below.
3. Commit the changes to the `main` branch.
4. Cloudflare Pages automatically deploys the commit.

## Required file structure
```text
playzone/
├── index.html
├── 404.html
├── README.md
├── assets/
│   ├── css/
│   │   ├── style.css
│   │   └── game.css
│   └── js/
│       ├── main.js
│       └── snake.js
└── games/
    └── snake.html
```

No server, database, paid API or build command is needed. Best score is stored locally in the player's browser. The other nine games remain marked as coming soon until implemented and tested.
