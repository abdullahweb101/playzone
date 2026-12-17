# PlayZone — Stage 1

A zero-cost static website foundation for a browser gaming portal.

## Included in this stage
- Responsive homepage design
- Mobile navigation
- Search across the 10 planned games
- Category filtering
- Custom CSS game illustrations (no third-party game images)
- 404 page
- Basic metadata and accessible navigation

## Before publishing
1. Choose and register/use your final domain (optional; the Cloudflare Pages subdomain can be used initially).
2. In `index.html`, replace `https://YOUR-DOMAIN.example/` in the canonical link with your real homepage URL. Do not leave the placeholder in production.
3. Add real About, Contact, Privacy, Terms and Disclaimer pages before publishing those policy links. They are intentionally not linked yet because their final content has not been prepared.

## Deploy with GitHub + Cloudflare Pages
1. Create a GitHub repository named `playzone`.
2. Upload the contents of this folder to the repository root (do not upload the outer ZIP folder as a nested folder).
3. In Cloudflare, open Workers & Pages → Create → Pages → Connect to Git.
4. Select the `playzone` repository.
5. Framework preset: `None`.
6. Build command: leave blank.
7. Build output directory: `/` (or `.` if the dashboard requires a relative path).
8. Save and deploy.

Every push to the connected GitHub branch will trigger a new deployment.

## Important
The cards on the homepage are intentionally marked “Coming soon”. They are a roadmap, not playable games yet. We will add each working game and its dedicated page in later stages. Do not claim the games are live until they have been implemented and tested.
