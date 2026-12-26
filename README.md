# Chess.com → Lichess analysis

A browser add-on and userscript that adds "Analyse on Lichess" buttons to chess.com. One click imports a finished game into lichess.org and starts a computer analysis there, with the board on your colour.

## Install

Install either the add-on or the userscript. For the add-on, first [download the repo](https://github.com/Boreo/chesscom-lichess-analysis/archive/refs/heads/main.zip) and unzip it.

### Chrome and other Chromium browsers

1. Open `chrome://extensions` and switch on "Developer mode".
2. Click "Load unpacked" and select the unzipped folder.

### Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click "Load Temporary Add-on" and select `manifest.json` in the unzipped folder.

Firefox removes a temporary add-on when it restarts. A permanent install needs a copy signed by Mozilla.

### Userscript

1. Install [Violentmonkey](https://violentmonkey.github.io).
2. [Install the script](https://raw.githubusercontent.com/Boreo/chesscom-lichess-analysis/main/chesscom-lichess-analysis.user.js). Violentmonkey checks the same URL for updates.

## Use

The buttons appear in the game-over popup and in the icon row under the moves:

- "Analyse on Lichess" requests a server analysis. If lichess refuses the request, the script runs the analysis in your browser.
- "Analyse on Lichess (on device only)" always runs the analysis in your browser.

Both actions are also in the add-on's toolbar popup, or in Violentmonkey's menu for the userscript.

Server analysis needs a lichess.org login in the same browser, and each request counts towards your lichess analysis limit. On-device analysis needs no login. Keep its tab active until it finishes.

## Privacy

When you click a button, the game's PGN goes to lichess.org, which includes both usernames. The add-on sends nothing anywhere else.

## Licence

[MITNC-1.0](LICENSE) (MIT + NO CLAUDE). It gives MIT-style permissions to everyone except Anthropic and its affiliates.
