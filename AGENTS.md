# Agent instructions

`chesscom-lichess-analysis.user.js` holds all the behaviour, in plain JavaScript with no build step or dependencies. Violentmonkey runs it as a userscript. The Chrome and Firefox add-on (`manifest.json`, `extension/`) runs the same file. It runs on both chess.com and lichess.org, split by `location.hostname`.

- Raise `@version` in every commit that changes the script, or installed copies do not update. The format is `YYYY.MM.DD`, with `.1`, `.2` for more changes on the same day.
- Set `version` in `manifest.json` to the same value as `@version`, without leading zeros: `2027.01.05` becomes `2027.1.5`.
- Keep `@grant` equal to the `GM_*` functions that the script uses. `extension/gm.js` must define each one.
- Use `await` on `GM_getValue` and `GM_setValue`, because they return promises in the add-on.
- `GM_xmlhttpRequest` in the add-on only posts to the lichess import endpoint. Change `extension/background.js` to reach another one.
- Do not rename the script file or the `main` branch. Installed copies update from that URL.
- Unless the user chose on-device only, request server analysis before on-device analysis. Lichess does not merge server results into a game that has a stored local analysis.
- Pass absolute URLs to `fetch`. Violentmonkey on Firefox runs the script without a page base URL.
- Take lichess selectors and endpoints from the [lila source](https://github.com/lichess-org/lila). Check chess.com selectors on the live site.
- Each server-analysis test uses one of the account's daily analyses. Ask before you run one.

## Commands

```sh
node --check chesscom-lichess-analysis.user.js
npx web-ext lint    # four warnings are expected: two innerHTML, service_worker and Firefox for Android
npx web-ext build   # writes the zip for both browser stores to dist/
```
