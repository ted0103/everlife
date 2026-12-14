# Everlife

[Open Everlife](https://ted0103.github.io/everlife/) · [Explore the sample summer](https://ted0103.github.io/everlife/#memories/july)

**A universe shaped by you.** A private photo journal built with React, TypeScript and Vite. Turn real photographs into monthly films, a factual journal, a separate fictional chronicle, letters and printable keepsakes. The original three fictional chapters live under **Explore sample**. They never enter a personal backup.

Anyone can explore the sample without an account or photos. If you add your own, Everlife saves them in this browser. Use backups to move your archive between devices or between the live demo and a local copy.

## Run locally

Use Node 26 and npm. For a fresh checkout run `npm ci`, then `npm run build` and `npm run preview`. Open [Everlife](http://localhost:4188/) in a regular browser profile. The production build caches the application for offline use after the first successful load. For development, `npm run dev` uses a separate origin.

**Keep the same browser profile and address.** Each combination of scheme, host and port has its own IndexedDB storage. An empty library in a different browser or at a different port does not mean the original has disappeared. Private browsing, clearing site data, browser cleanup or losing a device can erase local data. Save backups regularly. The site does not connect to the previous project's database.

## Make a chapter

1. Choose **Begin your story** or go straight to **My photos**. **About me** is optional.
2. Drop photos or choose a batch. JPEG, PNG and WebP work up to 40 MiB per file. HEIC requires native browser decoding. Convert unsupported files to JPEG before importing. Stop a batch to keep what has already been saved.
3. Select a thumbnail. Edit the date, caption, tag or reflection and choose **Save changes**. A camera's original calendar date is used when available. Missing dates stay undated until you set one. You can assign a shared date to all undated photos in the current search or filter.
4. **Play film** opens the selected month. Use the timeline, space and arrow keys or the on-screen controls. Opening the menu pauses the film. Reduced motion starts films paused and waits for input during the prologue.
5. **Journal** contains every photograph with its recorded details. Fiction is labelled separately. The world connects to your character history, letters and discoveries. Use **Bookmark studio** to download a 900 × 1600 PNG from an included photograph.

Sound is on by default. If your browser blocks autoplay, the music starts with your first tap, click or keypress. It continues across menus, chapters and film pauses. Switching away from the tab pauses the music until you return. Use the waveform in the header to mute both the music and the soft chimes.

## Local processing

The app keeps original bytes and separate display previews in IndexedDB. Exact duplicate detection uses SHA-256. A small colour sample of each image helps space out repetitive frames and choose a palette and musical theme. Captions, reflections and tags take priority during curation. Automatic selection covers up to ten shots per month. **Highlight** includes a photograph even if similar to another and can exceed that limit. **Archive only** keeps the photo and its journal entry out of films, letters, bookmarks and character evidence. Filenames resembling screenshots start there. Replacing a photograph moves the previous image to archive only. **Remove permanently** deletes that copy and its details from this browser after confirmation.

The site uses local rules and authored passages. It has no remote model, face or object recognition, account, analytics or automatic sharing. Activity tags shape the fictional companion. The first dated tag establishes the core identity. A different activity on three distinct dates can add a title. Corrections and historical imports recompute the chronology. Undated items are kept separate. Editing the introduction changes future readings of the letters.

## Back up and restore

From **My photos → Backup & restore**, download the ZIP. Large libraries use multiple ZIPs of up to 300 photos or 64 MiB of originals per part. Save every part together. Each contains untouched originals keyed by their SHA-256 digest, a UTF-8 journal, a JSON manifest with filenames and editable details, and a checksum for the text files. You can read the contents outside Everlife. **Backups are unencrypted** and originals may contain sensitive camera metadata. Keep them in a private location.

To restore, open **Backup & restore** in the destination browser, select an unmodified ZIP and choose **Restore backup**. Repeat for each part. The app verifies a part before committing it in one transaction. It merges by photo hash and keeps existing edits by default. Choosing **Replace matching details** explicitly restores matching entries and your introduction. Other photos remain in place. If storage is full, keep the original backup and retry after freeing space.

## Verification

Run `npm run typecheck`, `npm run lint` and `npm run build`. With the production preview running and Chrome installed, `npm test` exercises the story rules and personal and sample journeys in isolated browser contexts. `npm run test:extended` checks multipart backups, long captions, layout from 320 to 1440 pixels and full playback of all three sample films. Set `EVERLIFE_URL` to test another preview. The tests use bundled examples and synthetic metadata.

Each push to `main` runs the [Pages workflow](.github/workflows/pages.yml). It checks the project, builds with `--base=/everlife/` and publishes only `dist`. Run `EVERLIFE_URL=https://ted0103.github.io/everlife/ npm test` to check the live demo.

See the [art and music notes](docs/ART.md) for illustration credits and changes to the [Salamander Grand Piano](https://sfzinstruments.github.io/pianos/salamander/) samples by Alexander Holm ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)). Instrument Serif and DM Sans are served locally via Fontsource under the SIL Open Font License.
