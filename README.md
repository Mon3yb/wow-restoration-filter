# WoW Item Restoration Filter

Adds a filter panel to Blizzard's World of Warcraft item restoration page
(`support.blizzard.com/…/restoration/select-item`).

- **Load all pages:** pulls every page into one list. It works around Blizzard's
  paging, which sometimes skips items or shows them twice.
- **Filters:** name (comma-separated words), minimum quality, category, reason (vendored/destroyed),
  removal date range, maximum COD.
- **Sort:** by name, quality, COD or date.

Selecting items still uses Blizzard's own page. The add-on stores nothing and sends no data anywhere.
Not affiliated with Blizzard Entertainment.

## Install

Grab the files from the [latest release](../../releases/latest):

| Browser | File | Updates |
|---|---|---|
| Firefox | `wow-restoration-filter-firefox.xpi`: open it in Firefox | automatic |
| Chrome / Edge / Brave | `wow-restoration-filter-chrome.zip`: unzip, `chrome://extensions` → Developer mode → Load unpacked | manual |
| Tampermonkey / Violentmonkey | `wow-restoration-filter.user.js` | automatic |

## Repo layout

- `extension/content.js` holds all the code. It's used for every build.
- `extension/manifest.json` is the extension manifest. The release workflow sets the version.
- `userscript-header.js` is the userscript header that goes in front of `content.js`.
- `.github/workflows/release.yml` builds, signs and publishes.

## Making a release

One-time setup:

1. On addons.mozilla.org, go to **Developer Hub → Tools → Manage API Keys** and generate credentials.
2. In this GitHub repo, open **Settings → Secrets and variables → Actions** and add two secrets:
   - `AMO_JWT_ISSUER`: the "JWT issuer" value
   - `AMO_JWT_SECRET`: the "JWT secret" value

Each release:

```bash
git tag v1.3
git push origin v1.3
```

The tag must be higher than every version already uploaded to Mozilla. The Action takes a few minutes,
mostly waiting for Mozilla to sign. When it's done, the release appears with all three files.
