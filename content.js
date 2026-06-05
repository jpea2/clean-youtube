// Clean YouTube — content script
// Strategy: inject one <style> sheet whose rules are gated by classes on <html>.
// Toggling a feature = adding/removing a class on <html>, so it's instant and never
// deletes nodes. A MutationObserver + YouTube's SPA nav event keep our classes alive.

(() => {
  "use strict";

  // ──────────────────────────────────────────────────────────────────────────
  // EDIT HERE: the one place to maintain selectors when YouTube changes markup.
  // Each feature maps to (1) a storage key, (2) the <html> gating class, and
  // (3) the selectors to hide when that feature is enabled.
  // ──────────────────────────────────────────────────────────────────────────
  const FEATURES = {
    home: {
      cls: "cy-hide-home",
      default: true,
      selectors: [
        "ytd-browse[page-subtype='home'] #primary ytd-rich-grid-renderer #contents",
        "ytd-browse[page-subtype='home'] #primary ytd-rich-grid-renderer #contents.ytd-rich-grid-renderer"
      ]
    },
    shorts: {
      cls: "cy-hide-shorts",
      default: true,
      selectors: [
        "ytd-reel-shelf-renderer",
        "ytd-rich-shelf-renderer[is-shorts]",
        "ytd-rich-section-renderer:has(a[href*='/shorts/'])",
        "ytd-video-renderer:has(a[href*='/shorts/'])",
        "ytd-rich-item-renderer:has(a[href*='/shorts/'])",
        "ytd-grid-video-renderer:has(a[href*='/shorts/'])",
        "ytd-guide-entry-renderer:has(a[title='Shorts'])",
        "ytd-mini-guide-entry-renderer[aria-label='Shorts']"
      ]
    },
    sidebar: {
      cls: "cy-hide-sidebar",
      default: true,
      selectors: [
        "ytd-watch-flexy #secondary #related",
        "ytd-watch-next-secondary-results-renderer",
        "ytd-compact-video-renderer"
      ]
    },
    chips: {
      cls: "cy-hide-chips",
      default: true,
      selectors: [
        "ytd-rich-grid-renderer #header.ytd-rich-grid-renderer",
        "ytd-feed-filter-chip-bar-renderer"
      ]
    },

    // ── Left-nav / sidebar items (default OFF — opt in from the popup) ──────────
    // YouTube guide links are <a id="endpoint">; match with ^= (starts-with). Many
    // labels appear BOTH as a single nav entry AND as a whole section (e.g. the
    // "Subscriptions" channel list, the "Explore" group), so hide both renderers.
    nav_explore: {
      cls: "cy-hide-nav-explore",
      default: false,
      // The "Explore" label is plain text in <yt-formatted-string> (no title attr),
      // so CSS can't match it directly. Fingerprint the SECTION by the links it
      // contains instead: /gaming and YouTube's official Music & Live channel IDs.
      selectors: [
        "ytd-guide-section-renderer:has(a#endpoint[href='/gaming'])",
        "ytd-guide-section-renderer:has(a#endpoint[href*='UC-9-kyTW8ZkZNDHQJ6FgpwQ'])",
        "ytd-guide-section-renderer:has(a#endpoint[href*='UC4R8DWoMoI7CAwX8_LjQHig'])",
        // Fallbacks for older/variant layouts where Explore is a feed link.
        "ytd-guide-section-renderer:has(a#endpoint[href^='/feed/explore'])",
        "ytd-guide-entry-renderer:has(a#endpoint[href^='/feed/explore'])",
        "ytd-mini-guide-entry-renderer:has(a#endpoint[href^='/feed/explore'])",
        "ytd-guide-entry-renderer:has(a#endpoint[href^='/feed/trending'])",
        "ytd-mini-guide-entry-renderer:has(a#endpoint[href^='/feed/trending'])"
      ]
    },
    nav_subscriptions: {
      cls: "cy-hide-nav-subs",
      default: false,
      selectors: [
        "ytd-guide-entry-renderer:has(a#endpoint[href^='/feed/subscriptions'])",
        "ytd-mini-guide-entry-renderer:has(a#endpoint[href^='/feed/subscriptions'])",
        // Removes the "Subscriptions" channel-list section (the leftover title).
        "ytd-guide-section-renderer:has(a#endpoint[href^='/feed/subscriptions'])"
      ]
    },
    nav_you: {
      cls: "cy-hide-nav-you",
      default: false,
      selectors: [
        "ytd-guide-entry-renderer:has(a#endpoint[href^='/feed/you'])",
        "ytd-mini-guide-entry-renderer:has(a#endpoint[href^='/feed/you'])",
        "ytd-guide-section-renderer:has(a#endpoint[href^='/feed/you'])"
      ]
    },
    nav_more: {
      cls: "cy-hide-nav-more",
      default: false,
      // "More from YouTube" section: Premium, Music, Kids, etc.
      selectors: [
        "ytd-guide-section-renderer:has(a#endpoint[href*='youtube.com/premium'])",
        "ytd-guide-section-renderer:has(a#endpoint[href*='music.youtube.com'])",
        "ytd-guide-section-renderer:has(a#endpoint[href*='youtubekids.com'])",
        "ytd-guide-section-renderer:has(a#endpoint[title*='YouTube Music'])",
        "ytd-guide-section-renderer:has(a#endpoint[title*='YouTube Kids'])"
      ]
    },
    nav_footer: {
      cls: "cy-hide-nav-footer",
      default: false,
      // Help, Send feedback, Report history, footer link groups, copyright.
      selectors: [
        "ytd-guide-entry-renderer:has(a#endpoint[href*='support.google.com/youtube'])",
        "ytd-guide-entry-renderer:has(a#endpoint[href*='/reporthistory'])",
        "ytd-guide-entry-renderer:has(a#endpoint[title*='Send feedback'])",
        "ytd-guide-entry-renderer:has(a#endpoint[title*='Help'])",
        "#guide-links-primary",
        "#guide-links-secondary",
        "#copyright",
        "ytd-guide-renderer #footer"
      ]
    },
    nav_full: {
      cls: "cy-hide-nav-full",
      default: false,
      // Big hammer: hide the entire left sidebar (both expanded drawer and mini bar).
      selectors: [
        "tp-yt-app-drawer#guide",
        "ytd-mini-guide-renderer"
      ]
    }
  };

  const MASTER_KEY = "enabled";
  const STYLE_ID = "clean-youtube-style";

  // Build the gated stylesheet once. Rules only "fire" when <html> carries the class.
  function buildCss() {
    let css = "";
    for (const f of Object.values(FEATURES)) {
      const scoped = f.selectors.map((s) => `html.${f.cls} ${s}`).join(",\n");
      css += `${scoped} { display: none !important; }\n`;
    }
    return css;
  }

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = buildCss();
    (document.head || document.documentElement).appendChild(style);
  }

  // Apply <html> classes from saved settings (master off => no hiding at all).
  function applyClasses(settings) {
    const html = document.documentElement;
    const masterOn = settings[MASTER_KEY] !== false; // default ON
    for (const [key, f] of Object.entries(FEATURES)) {
      const on = settings[key] !== undefined ? settings[key] : f.default;
      html.classList.toggle(f.cls, masterOn && on);
    }
  }

  let current = {};

  function refresh() {
    applyClasses(current);
  }

  function loadAndApply() {
    chrome.storage.sync.get(null, (settings) => {
      current = settings || {};
      injectStyle();
      refresh();
    });
  }

  // Live updates when the popup flips a toggle — no reload needed.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    for (const [k, { newValue }] of Object.entries(changes)) {
      current[k] = newValue;
    }
    refresh();
  });

  // YouTube is an SPA: it rewrites <html> attributes/classes on navigation, which can
  // drop ours. Re-assert on its nav event and guard via a MutationObserver.
  window.addEventListener("yt-navigate-finish", refresh, true);
  document.addEventListener("yt-navigate-finish", refresh, true);

  const obs = new MutationObserver(() => {
    // Cheap guard: if any expected class went missing while it should be on, re-apply.
    refresh();
  });
  obs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"]
  });

  // Run as early as possible, then again once the DOM is ready.
  injectStyle();
  loadAndApply();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadAndApply, { once: true });
  }
})();
