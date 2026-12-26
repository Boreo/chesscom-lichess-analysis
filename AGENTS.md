# Agent instructions

`chesscom-lichess-analysis.user.js` is the whole project: one plain JavaScript userscript with no build step or dependencies. It runs on both chess.com and lichess.org, split by `location.hostname`.

- Raise `@version` in every commit that changes the script, or installed copies do not update. The format is `YYYY.MM.DD`, with `.1`, `.2` for more changes on the same day.
- Keep `@grant` equal to the `GM_*` functions that the script uses.
- Do not rename the script file or the `main` branch. Installed copies update from that URL.
- Unless the user chose on-device only, request server analysis before on-device analysis. Lichess does not merge server results into a game that has a stored local analysis.
- Pass absolute URLs to `fetch`. Violentmonkey on Firefox runs the script without a page base URL.
- Take lichess selectors and endpoints from the [lila source](https://github.com/lichess-org/lila). Check chess.com selectors on the live site.
- Each server-analysis test uses one of the account's daily analyses. Ask before you run one.

Check the syntax with `node --check chesscom-lichess-analysis.user.js`.
