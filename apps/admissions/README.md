# Admissions Atlas — Next.js app

The standalone prototype has been migrated to React using the Next.js App Router. It keeps the 60 programme records across nine countries from prototype commit `39707ea`, including original research wording, sources and unverified/reference caveats. It does not fetch new university data.

## Run

From this directory, run `npm ci`, then `npm run dev`. Preview: http://127.0.0.1:4180/. For the production build use `npm run build`, then `npm start` on the same port. Stop the earlier preview server before starting this one.

## Structure

- `app/layout.jsx`: page metadata, document shell and global styling.
- `app/page.jsx`: the `/` route; supplies the research snapshot to the explorer.
- `components/`: shared controls, explorer filters, country summary, programme details and ranking editor.
- `data/`: programme records, source links and national directory links.
- `lib/model.mjs`: filtering, rank validation and storage-key compatibility.
- `test/`: snapshot, filtering and ranking checks.

This follows https://nextjs.org/docs/app/getting-started/project-structure. The original root HTML and older dashboard are retained. The new app has its own package and lockfile; the root dashboard commands are unchanged. For a future Vercel Git deployment select `apps/admissions` as Root Directory and Next.js as Framework. The existing live HTML deployment has not been replaced by this migration.

The data snapshot was generated offline with `node scripts/import-prototype.mjs` from the repository root. That script reproduces the original record assembly and detail grouping without any website requests. It also copies the original CSS. Treat it as a migration/reference tool; research updates should be reviewed before replacing the snapshot. Tests verify the source hash.

## Persistence and scope

Programme field edits, ranking entries and collapsed countries remain in localStorage using the original prototype keys. Same-origin stored values are loaded after hydration. Edits made on another hostname, port or a `file:` page do not automatically transfer. No data is sent to a server. Manual edits remain unverified, and summary dates remain the source snapshot, just as in the HTML. There is no authentication, shared writer access, Supabase, API extraction or new admissions research in this step.

## Manual checks

1. Open the preview: Country summaries starts with Australia. Select Canada, remove Australia, and confirm six Canadian programme rows and no Australian rows. Clear all countries to see the empty-state instruction.
2. Choose All programmes. Test country, subject, pathway and text filters; try an impossible search and then clear it.
3. Choose Economics combinations and Criminology and Psychology together. Confirm only explicitly labelled pairings appear.
4. Select a university. Switch Overview/Further details, inspect all five sections and open official sources. Use Review university page & edit; blocked frames have separate-tab links.
5. Change a field and Cancel to discard. Save a reviewed change, reload and reopen its programme to check browser persistence and the Manual/unverified marker. Storage errors must leave the draft available.
6. Add a temporary ranking with a unique provider name, valid rank and edition. Reload and confirm persistence; remove the temporary ranking. Invalid ranges and non-HTTP URLs must be rejected.
7. Collapse a country, reload and reopen programme browsing to check persistence. Test Collapse all and Expand all.
8. At 390px width confirm controls wrap, the summary scrolls inside its container and the page does not overflow horizontally.

Executed checks: four model tests and production build passed. Browser checks covered country-summary selection, Canada filtering, York search/details, cancelling a draft, ranking save/reload/remove, and a 390px summary viewport without page overflow. No console errors were recorded. Full official-site access and all 60 programme detail interactions were not rechecked. Existing research has not been independently reverified.
