// Clean YouTube — popup logic. Reads/writes chrome.storage.sync; content.js reacts
// to storage changes instantly, so toggles take effect without reloading the tab.

const DEFAULTS = {
  enabled: true,
  home: true,
  shorts: true,
  sidebar: true,
  chips: true,
  // Left-nav items: opt-in (off by default).
  nav_explore: false,
  nav_subscriptions: false,
  nav_you: false,
  nav_more: false,
  nav_footer: false,
  nav_full: false
};

const inputs = Array.from(document.querySelectorAll("input[data-key]"));
const rows = document.getElementById("rows");

function dimFeatureRows(masterOn) {
  rows.classList.toggle("disabled", !masterOn);
}

// Initialize checkboxes from saved settings (falling back to defaults).
chrome.storage.sync.get(DEFAULTS, (settings) => {
  for (const el of inputs) {
    el.checked = settings[el.dataset.key] !== false;
  }
  dimFeatureRows(settings.enabled !== false);
});

// Persist on change.
for (const el of inputs) {
  el.addEventListener("change", () => {
    const key = el.dataset.key;
    chrome.storage.sync.set({ [key]: el.checked });
    if (key === "enabled") dimFeatureRows(el.checked);
  });
}
