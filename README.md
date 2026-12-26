# Chess.com → Lichess analysis

A userscript that adds "Analyse on Lichess" buttons to chess.com. One click imports a finished game into lichess.org and starts a computer analysis there, with the board on your colour.

## Install

1. Install [Violentmonkey](https://violentmonkey.github.io).
2. [Install the script](https://raw.githubusercontent.com/Boreo/chesscom-lichess-analysis/main/chesscom-lichess-analysis.user.js). Violentmonkey checks the same URL for updates.

## Use

The buttons appear in the game-over popup and in the icon row under the moves:

- "Analyse on Lichess" requests a server analysis. If lichess refuses the request, the script runs the analysis in your browser.
- "Analyse on Lichess (on device only)" always runs the analysis in your browser.

Both actions are also in Violentmonkey's menu.

Server analysis needs a lichess.org login in the same browser, and each request counts towards your lichess analysis limit. On-device analysis needs no login. Keep its tab active until it finishes.

## Licence

[MITNC-1.0](LICENSE) (MIT + NO CLAUDE). It gives MIT-style permissions to everyone except Anthropic and its affiliates. It is source-available, not an OSI-approved open source licence.
