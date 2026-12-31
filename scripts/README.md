# Neofetch profile

The profile uses eight SVG panels with separate layouts for desktop and mobile. The terminal logo comes from the rounded portfolio mark represented in `monogram.txt`.

## Bio

The white bio panels use the Markdown inside the “Read my bio as text” section of the profile README. Edit the text there, keeping the four headings, lists and table. The next refresh renders both the 900-pixel and 450-pixel layouts. The image descriptions in the README can be edited separately.

## Data

The account creation date determines uptime. The statistics use the public GitHub contribution calendar for the past year. Each square in the 26-week grid represents one day. The current streak counts consecutive active days ending on the calendar’s last date.

The language list shows the five most used languages in original public repositories, excluding the profile repository. Percentages use all language bytes as the denominator. The longest bar represents the most used language.

## Refreshing the panels

GitHub Actions runs daily at 18:07 UTC. For a manual refresh, choose **Actions → Refresh Neofetch profile → Run workflow**. The bot commits only changed SVG files under `cards/`.

To preview with Node.js 22 or later, run these commands in the repository root.

```sh
node --test scripts/metrics.test.mjs
node scripts/render.mjs
```

The script uses Node.js built-ins and validates the contribution data before it replaces any panels.
