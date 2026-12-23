# Standbook

A personal stadium map and attendance journal for the NFL, MLB, NBA, NHL and NCAA Division I football and basketball. The directory includes 754 current home venues, 135 historical records and 27 special-event sites. Add missing venues by placing a pin.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2Fjlflux%2Fstandbook)

## Deploy the existing repository

1. [Import jlflux/standbook into Vercel](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2Fjlflux%2Fstandbook). Select the GitHub repository directly if prompted. This keeps new pushes connected to the deployment.
2. Use the repository root, Vite, Node 24, the default install command, `npm run build` and the `dist` output directory. This is a Vite frontend with one optional Vercel Function under `api/`.
3. Click **Deploy**. Open your production URL. Browser saves are available immediately with no environment variables.

The code and venue directory are public. Personal records belong in browser storage or your own private store. Never commit backups, passwords or environment files.

## Keep playing in another browser

**Move a journal once.** In the first browser open **My profile → Backups & sync → Export backup**. In the other browser open the same menu, choose the JSON file, check the counts and click **Merge backup**. You can also paste the JSON. Repeated imports keep existing records with the same IDs and add missing ones. This is a merge, so importing an old backup can restore items you deleted later.

**Coming from a hosted Standbook site.** While signed into the original site, open `/api/journal` on that site's domain. Save the JSON or copy the entire raw response. Import it above. If using cloud sync, unlock your cloud journal first. The file can contain private dates, notes, team selections and places. Keep it off GitHub.

**Stay synced automatically.** The owner can enable a single private journal.

1. In the Vercel project, open **Storage**, create a **private Vercel Blob** store, and connect it to Production. Include the read-write token in the connection as `BLOB_READ_WRITE_TOKEN`. Use a separate store for preview deployments if needed.
2. Under **Settings → Environment Variables**, add `STANDBOOK_PASSWORD` to Production. Use a unique, randomly generated password at least 16 characters long and keep it in your password manager. Both settings belong on the server. Never prefix them with `VITE_`.
3. Redeploy. On each browser, open the same production URL, select **Unlock** or the lock icon, enter the password, and select **Unlock sync**. If you have local progress, choose **Backups & sync → Import this browser’s data** once after unlocking.
4. Synced saves go to a single private JSON object. The app refreshes on focus or reload. If another device saved first, the stale write is rejected. Review the refreshed journal and retry. Signing out switches back to that browser's separate local journal.

The site can be visited by anyone with its public URL unless you enable deployment protection. The sync password controls one owner's journal. Anyone who knows it can read and edit that journal. A session lasts up to 30 days. Use HTTPS and a trusted production domain. Cloud saves support a journal up to 3 MB. Check your Vercel plan for storage and function usage. Keep periodic backups, especially before clearing browser data or changing domains. See [private Blob storage](https://vercel.com/docs/vercel-blob/private-storage) and [Blob SDK](https://vercel.com/docs/vercel-blob/using-blob-sdk).

## Develop locally

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. Local Vite serves the browser-only app. To exercise the function with a separate development store, use Vercel's development environment and private server variables. Use `npm run build` for a type-checked production build, `npm run preview` to view the static output and `npm test` for the journal and storage tests. The tests use simulated storage and never access a production journal.

## How it counts

- Active completion counts each visited active venue once. A shared home counts in each sport at that venue. Historical and special-event sites appear in all-time totals only.
- Log a game, concert, other event or walk-through. Dates and opponents are optional. **Regular visits** can cover multiple seasons in one entry.
- Check off a team independently or select it on a game. Former names remain visible. Franchise totals combine related names. Men's and women's basketball are separate teams.
- **Share stats** generates square or portrait PNGs in your browser. Review the graphic before sharing, especially the display name.

## Data and assets

Venue data is a snapshot. Historical and special-event lists are curated and incomplete. Capacity varies by event. Some coordinates are approximate. See **Map info** for sources, including Wikipedia venue lists. Adapted directory data is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

Each photo's source, creator and license are in the venue's `credit` array in `app/venues.json` or `app/history.json`. Open the photo attribution on the venue detail panel for the original. The 719 referenced images are packaged in `assets/venues-*.json.gz` and unpacked by `scripts/photos.mjs` before development, testing and builds. No photo service or API key is required. After updating the images and credits, run `npm run photos:pack` and commit the changed archives.

Map sources include [Natural Earth](https://www.naturalearthdata.com/), the USDA Forest Service and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Detailed street tiles require internet access. Font and city-data notices are under `public/`.
