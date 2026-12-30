# Contribution ticker

The displayed price is fictional. Each weekly candle compares two consecutive weekly closes. A close is $0.30 per contribution in the preceding 30 days, including that day. The change compares the latest close with the close four weeks ago. The lower bars count contributions in each seven-day period.

The holdings show selected public projects. A project is active if it received a push in the last 90 days. Sector percentages are shares of the total bytes GitHub reports for original public projects. The five longest bars are scaled to the leading language. Streaks cover GitHub’s public contribution calendar for the last year.

## Refreshing the cards

The workflow runs daily at 18:07 UTC. Select **Actions → Refresh contribution ticker → Run workflow** for a manual refresh. The bot commits only changed SVG files under `cards/`.

To preview locally, use Node.js 22 or later and run these commands from the repository root.

```sh
node --test scripts/metrics.test.mjs
node scripts/render.mjs
```

The generator uses only Node.js built-ins. It checks the public contribution totals before writing the cards. Existing graphics remain available if GitHub returns incomplete data.
