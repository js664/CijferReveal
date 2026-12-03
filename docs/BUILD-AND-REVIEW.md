# Build and review CijferReveal 4.0.0

## Reproducible extension builds

Use Node.js 22.12+ and npm. From the source archive root:

    cd extension
    npm ci
    npm run build:store
    npm run build:store:firefox

The versioned folder under extension/store-builds contains two production ZIPs, each with a root manifest.json. The builds do not download code at runtime. The build regenerates the Squad Studio controls from extension/src/studio and uses the supplied lockfile and local assets. A Firefox reviewer should use this whole source archive; the build needs the sibling website/team-creator files.

Use the Chromium ZIP to update the existing Chrome Web Store universal listing. Use the Firefox ZIP and this source archive to update the existing AMO listing with id cijferreveal@js664.github.io. The Firefox ZIP is unsigned. No store submission is performed by these commands.

## What to verify before store submission

- Confirm approved redistribution for bundled media. Keep the notices.
- Use the existing listings rather than create a new extension ID; local opened-history storage depends on it.
- Recheck the published privacy policy disclosures for the existing recent Magister request and the local Magister overview integration.
- Check normal sign-in and the grade overview on a test/consenting real Magister account, and the recent grades/reveal path on a test/consenting SOMtoday account.
- If the public Squad Studio share route is still unavailable, let testers know to use PNG or JSON exports. The bundled editor does not depend on that route.
- The Chrome Web Store and AMO control distribution of signed updates. A GitHub release does not submit either listing.
