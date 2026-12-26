// ==UserScript==
// @name         Chess.com → Lichess analysis
// @namespace    github.com/Boreo/chesscom-lichess-analysis
// @version      2026.12.26.2
// @updateURL    https://raw.githubusercontent.com/Boreo/chesscom-lichess-analysis/main/chesscom-lichess-analysis.user.js
// @downloadURL  https://raw.githubusercontent.com/Boreo/chesscom-lichess-analysis/main/chesscom-lichess-analysis.user.js
// @homepageURL  https://github.com/Boreo/chesscom-lichess-analysis
// @supportURL   https://github.com/Boreo/chesscom-lichess-analysis/issues
// @description  Adds "Analyse on Lichess" buttons to chess.com's game-over popup and the icon row under the moves, and opens the game's analysis on lichess.org.
// @author       Boreo
// @license      LicenseRef-MITNC-1.0
// @match        https://www.chess.com/*
// @match        https://lichess.org/*
// @grant        GM_xmlhttpRequest
// @grant        GM_openInTab
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM_setValue
// @grant        GM_getValue
// @connect      lichess.org
// @run-at       document-idle
// ==/UserScript==

// Adds the Lichess analysis buttons on chess.com, then hands the game to
// lichess.org, where the same script starts the analysis.

(function () {
  "use strict";

  const TAG = "[cc→lichess]";
  const log = (...a) => console.log(TAG, ...a);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const waitFor = async (sel, ms = 4000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const el = document.querySelector(sel);
      if (el) return el;
      await sleep(100);
    }
    return null;
  };

  const waitUntil = async (fn, ms, step = 100) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const v = fn();
      if (v) return v;
      await sleep(step);
    }
    return null;
  };

  // The pending value is the game ID, or `<id>:device` when the user asked
  // for on-device analysis only.
  const PENDING_KEY = "ccl-pending-analysis";
  const DEVICE_SUFFIX = ":device";
  const GAME_ID_RE = /^[A-Za-z0-9]{8}$/;

  // ---------------------------------------------------------------------------
  // lichess.org side: analyse the game we just imported. Server analysis
  // first; if lichess won't run one (logged out, daily limit, one already
  // running), analyse on this device instead.
  // ---------------------------------------------------------------------------
  if (location.hostname === "lichess.org") {
    const LOCAL_DIALOG = ".dialog-content.local-analysis-dialog";

    // POST the panel's own form action rather than clicking its button: a
    // refused click shows alert() and reloads the page, leaving us nothing to
    // fall back from. Resolves true if the game has, or will get, a server
    // analysis.
    const requestServerAnalysis = async (panel, gameId) => {
      if (!document.body.dataset.user) {
        log("not logged in to lichess: no server analysis");
        return false;
      }
      const form = panel.querySelector("form.future-game-analysis");
      const action = (form && form.getAttribute("action")) ||
        `/game/${gameId}/request-analysis`;
      try {
        // Absolute URL: on Firefox the script's fetch has no page base URL.
        const res = await fetch(new URL(action, location.href).href, {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "X-Requested-With": "XMLHttpRequest",
            Accept: "application/json",
          },
        });
        if (res.ok) {
          if (form) form.classList.add("none");
          return true;
        }
        const msg = (await res.text()).slice(0, 200);
        log(`server analysis refused: HTTP ${res.status} ${msg}`);
        return /already analysed/i.test(msg);
      } catch (e) {
        log("server analysis request failed", e);
        return false;
      }
    };

    // "Analyse on your device": runs Stockfish in the browser over the whole
    // game. Only used once server analysis has failed, because lichess stops
    // merging server results into a game that has a stored local analysis.
    const analyseOnDevice = async (panel) => {
      const open = panel.querySelector("button.analysis-editor");
      if (!open) {
        log('"Analyse on your device" button not found');
        return false;
      }
      open.click();
      const go = await waitFor(
        `${LOCAL_DIALOG} button.analyse-btn:not(.none)`,
        20000,
      );
      if (!go) {
        log("on-device analysis dialog did not open");
        return false;
      }
      go.click();
      log("on-device analysis started (keep this tab active)");
      const done = await waitUntil(
        () =>
          document.querySelector(`${LOCAL_DIALOG} button.ok-btn:not(.none)`) ||
          (!document.querySelector(LOCAL_DIALOG) && "closed"),
        60 * 60 * 1000,
        500,
      );
      if (done instanceof HTMLElement) {
        done.click();
        return true;
      }
      log("on-device analysis cancelled or failed");
      return false;
    };

    const enableLocalEngine = async () => {
      const toggle = await waitFor("#cmn-tg-analyse-toggle-ceval", 8000);
      if (!toggle) return log("local engine toggle not found");
      if (toggle.checked || toggle.disabled) return;
      const lbl = document.querySelector(
        "label[for='cmn-tg-analyse-toggle-ceval']",
      );
      (lbl || toggle).click();
      log("local engine enabled");
    };

    (async () => {
      // Games live at /game/<id>; the older /<id> form redirects there.
      const m = location.pathname.match(
        /^\/(?:game\/)?([A-Za-z0-9]{8})(?:\/(?:white|black))?\/?$/,
      );
      if (!m) return;
      const gameId = m[1];
      const pending = String((await GM_getValue(PENDING_KEY)) || "");
      const deviceOnly = pending === gameId + DEVICE_SUFFIX;
      if (pending !== gameId && !deviceOnly) return;
      await GM_setValue(PENDING_KEY, ""); // one-shot, even if the steps below fail

      // The underboard's handlers are bound once the analysis board has booted.
      if (!(await waitFor(".analyse__controls.analyse-controls", 20000))) {
        return log("analysis board did not load");
      }

      const panel = document.querySelector(
        ".analyse__underboard__panels > .computer-analysis",
      );
      if (!panel) {
        log("game too short or not analysable");
      } else if (panel.querySelector("#acpl-chart-container")) {
        log("already analysed, or analysis in progress");
      } else if (deviceOnly) {
        // Asked for on-device analysis only: send no server request.
        if (await analyseOnDevice(panel)) log("on-device analysis finished");
      } else if (await requestServerAnalysis(panel, gameId)) {
        log("server analysis requested");
      } else if (await analyseOnDevice(panel)) {
        log("on-device analysis finished");
      }

      const tab = document.querySelector(
        ".analyse__underboard__menu > button.computer-analysis:not(.active)",
      );
      if (tab) tab.click();

      // After any on-device run, which takes over the engine while it works.
      await enableLocalEngine();
    })();
    return;
  }

  // ---------------------------------------------------------------------------
  // PGN via the share dialog (open → PGN tab → read textarea → close)
  // ---------------------------------------------------------------------------
  const getPGNViaShareDialog = async () => {
    // The sidebar can still be loading when the game-over modal is up.
    const shareBtn = await waitFor(
      "[data-cy='sidebar-share-icon'], button[aria-label='Share'], .share-button-component",
      15000,
    );
    if (!shareBtn) throw new Error("Share button not found on this page.");
    shareBtn.click();

    const pgnTab = await waitFor(
      "#tab-pgn, [data-tab='pgn'], button[aria-label='PGN']",
    );
    if (pgnTab) pgnTab.click();

    const textarea = await waitFor(
      "textarea[name='pgn'], .share-menu-tab-pgn textarea",
    );
    const pgn = textarea ? textarea.value.trim() : "";

    const close = document.querySelector(
      '.share-menu-modal-header button, .share-menu-modal button[aria-label="Close"]',
    );
    if (close) close.click();

    if (!pgn) throw new Error("PGN textarea not found or empty.");
    return pgn;
  };

  // ---------------------------------------------------------------------------
  // Which colour am I?
  // ---------------------------------------------------------------------------
  const getMyUsername = () => {
    const fromUrl = new URLSearchParams(location.search).get("username");
    if (fromUrl) return fromUrl;
    const bottom = document.querySelector(
      ".player-bottom [data-test-element='user-tagline-username'], .player-bottom .user-username-component",
    );
    return bottom ? bottom.textContent.trim() : null;
  };

  const playedBlack = (pgn) => {
    const me = getMyUsername();
    const black = (pgn.match(/\[Black\s+"([^"]+)"\]/) || [])[1];
    if (me && black) return black.toLowerCase() === me.toLowerCase();
    // Fallback: chess.com flips the board when black is at the bottom.
    const board = document.querySelector(".board, wc-chess-board");
    return !!(board && board.classList.contains("flipped"));
  };

  // ---------------------------------------------------------------------------
  // Lichess import (anonymous, rate-limited but fine for personal use)
  // ---------------------------------------------------------------------------
  const importToLichess = (pgn) =>
    new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: "POST",
        url: "https://lichess.org/api/import",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        data: "pgn=" + encodeURIComponent(pgn),
        timeout: 15000,
        onload: (r) => {
          if (r.status < 200 || r.status >= 300) {
            return reject(new Error(`Lichess HTTP ${r.status}`));
          }
          let id;
          try {
            ({ id } = JSON.parse(r.responseText));
          } catch (e) {
            return reject(new Error("Bad JSON from lichess import"));
          }
          GAME_ID_RE.test(id || "")
            ? resolve(id)
            : reject(new Error("Lichess import returned no game ID"));
        },
        onerror: () => reject(new Error("Network error contacting lichess")),
        ontimeout: () => reject(new Error("Timeout contacting lichess")),
      });
    });

  // ---------------------------------------------------------------------------
  // Main action
  // ---------------------------------------------------------------------------
  let busy = false;

  const analyse = async (btn, deviceOnly = false) => {
    if (busy) return;
    busy = true;
    if (btn) btn.classList.add("ccl-busy");
    try {
      const pgn = await getPGNViaShareDialog();
      const id = await importToLichess(pgn);
      await GM_setValue(PENDING_KEY, deviceOnly ? id + DEVICE_SUFFIX : id);
      const url = `https://lichess.org/game/${id}${
        playedBlack(pgn) ? "/black" : ""
      }`;
      log("opening", url);
      GM_openInTab(url, { active: true, insert: true });
    } catch (e) {
      log(e);
      alert(
        `Lichess analysis failed: ${e.message}\n\nSee console (${TAG}) for details.`,
      );
    } finally {
      busy = false;
      if (btn) btn.classList.remove("ccl-busy");
    }
  };

  // ---------------------------------------------------------------------------
  // Button injection into the game-over modal
  // ---------------------------------------------------------------------------
  const ICON = `
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M10 2a8 8 0 1 0 4.9 14.3l5.4 5.4 1.4-1.4-5.4-5.4A8 8 0 0 0 10 2zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12z"/>
      <path d="M9 6h2v3h3v2h-3v3H9v-3H6V9h3z"/>
    </svg>`;

  const DEVICE_ICON = `
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M9 2h2v3h2V2h2v3h2a2 2 0 0 1 2 2v2h3v2h-3v2h3v2h-3v2a2 2 0 0 1-2 2h-2v3h-2v-3h-2v3H9v-3H7a2 2 0 0 1-2-2v-2H2v-2h3v-2H2V9h3V7a2 2 0 0 1 2-2h2zm-2 5v10h10V7z"/>
      <path d="M9 9h6v6H9z"/>
    </svg>`;

  GM_addStyle(`
    .ccl-button { right: auto !important; left: 1.2rem !important; }
    .ccl-button.ccl-device { left: 3.8rem !important; }
    .ccl-button .ccl-icon { display: inline-flex; width: 16px; height: 16px; }
    .ccl-button .ccl-icon svg { width: 100%; height: 100%; fill: currentColor; }
    .ccl-button.ccl-busy .ccl-icon { animation: ccl-spin 1s linear infinite; }
    .ccl-row-button { display: inline-flex; align-items: center; justify-content: center; }
    .ccl-row-button .ccl-icon { display: inline-flex; width: 20px; height: 20px; }
    .ccl-row-button .ccl-icon svg { width: 100%; height: 100%; fill: currentColor; }
    .ccl-row-button.ccl-busy .ccl-icon { animation: ccl-spin 1s linear infinite; }
    @keyframes ccl-spin { to { transform: rotate(360deg); } }
  `);

  const addButton = (header, deviceOnly) => {
    const cls = deviceOnly ? "ccl-device" : "ccl-server";
    if (header.querySelector(`.${cls}`)) return;
    const label = deviceOnly
      ? "Analyse on Lichess (on device only)"
      : "Analyse on Lichess";
    const btn = document.createElement("button");
    btn.className =
      "cc-close-button-component cc-close-button-medium cc-close-button-subtle " +
      `cc-transition-color-hover game-over-modal-header-close ccl-button ${cls}`;
    btn.type = "button";
    btn.title = label;
    btn.setAttribute("aria-label", label);
    btn.innerHTML =
      `<div class="cc-close-button-bg"></div><span class="cc-close-button-icon ccl-icon">${
        deviceOnly ? DEVICE_ICON : ICON
      }</span>`;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      analyse(btn, deviceOnly);
    });
    header.appendChild(btn);
  };

  // The same two buttons go in chess.com's icon row under the moves (Share,
  // Add to Collection, ... then a spacer, Reload and Flip Board), so they
  // stay in reach after the game-over popup is closed. They sit before the
  // spacer and take chess.com's own small icon-button classes.
  const addRowButton = (row, deviceOnly) => {
    const cls = deviceOnly ? "ccl-row-device" : "ccl-row-server";
    if (row.querySelector(`.${cls}`)) return;
    const label = deviceOnly
      ? "Analyse on Lichess (on device only)"
      : "Analyse on Lichess";
    const btn = document.createElement("button");
    btn.className =
      "cc-icon-button-component cc-icon-button-small cc-icon-button-ghost " +
      `cc-bg-ghost ccl-row-button ${cls}`;
    btn.type = "button";
    btn.title = label;
    btn.setAttribute("aria-label", label);
    btn.innerHTML = `<span class="ccl-icon">${
      deviceOnly ? DEVICE_ICON : ICON
    }</span>`;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      analyse(btn, deviceOnly);
    });
    const spacer = row.querySelector(":scope > .game-icons-container-spacer");
    row.insertBefore(btn, spacer);
  };

  const scan = () => {
    document.querySelectorAll(".game-over-modal-header-component").forEach(
      (header) => {
        addButton(header, false);
        addButton(header, true);
      },
    );
    document.querySelectorAll(".game-icons-container-component").forEach(
      (row) => {
        addRowButton(row, false);
        addRowButton(row, true);
      },
    );
  };
  new MutationObserver(scan).observe(document.body, {
    childList: true,
    subtree: true,
  });
  scan();

  GM_registerMenuCommand("Analyse this game on Lichess", () => analyse(null));
  GM_registerMenuCommand(
    "Analyse this game on Lichess (on device only)",
    () => analyse(null, true),
  );
})();
