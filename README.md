# Clean YouTube

A tiny Chrome/Edge/Brave/Arc extension that blanks out the noise on YouTube —
home-page recommendations, Shorts, the watch-page "up next" sidebar, and the filter
chip bar — and optionally trims items from the left navigation too. The header stays
intact. Everything is toggleable from the toolbar popup, individually or all at once.

## Install (Developer mode — no store needed)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode** (top-right).
3. Click **Load unpacked** and select this folder (`clean-youtube`).
4. Pin the extension: click the puzzle-piece icon → pin **Clean YouTube**.
5. Click the icon to open the popup and flip what you want hidden.

Changes apply instantly to any open YouTube tab — no reload required.

## What each toggle does

| Toggle | Hides |
| --- | --- |
| **Enable Clean YouTube** | Master switch — off = nothing is hidden |
| **Home recommendations** | The recommended-video grid on the home page |
| **Shorts** | All Shorts shelves and Shorts links (home, search, sidebar) |
| **Watch sidebar recs** | The "up next" / related column on video watch pages |
| **Filter chip bar** | The All / Music / Gaming… chips above the home feed |

### Left sidebar / nav (off by default)

These are opt-in — they start **off** so your navigation is untouched until you turn
them on. Each one removes the whole nav entry (or section), not just its label.

| Toggle | Hides |
| --- | --- |
| **Explore** | The "Explore" section (Music, Live, Gaming, etc.) |
| **Subscriptions** | The Subscriptions nav entry and its channel-list section |
| **You** | The "You" nav entry / section |
| **More from YouTube** | The Premium / Music / Kids section |
| **Footer links** | Help, Send feedback, Report history, and the copyright footer |
| **Hide entire sidebar** | Removes the whole left nav at once (overrides the items above) |

## How it works

`content.js` injects a single stylesheet whose rules are gated behind classes on the
`<html>` element (e.g. `html.cy-hide-home …`). Hiding is pure CSS
(`display: none !important`) — nothing is ever deleted, so it's instantly reversible.
A `MutationObserver` plus YouTube's `yt-navigate-finish` SPA event re-assert the
classes as you navigate and as content lazy-loads.

## Maintenance

YouTube changes its markup over time. If something stops being hidden, edit the
single `FEATURES` map at the top of `content.js` — that's the only place selectors
live, grouped by feature.
