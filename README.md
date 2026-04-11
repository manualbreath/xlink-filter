<div align="center">
  <img alt="x-link-filter" src="icons/xlink.png" width="400">
</div>
<em><h2 align="center">Filter Tweet Links with a Whitelist</h2></em>

<div align="center">
  <a href="https://github.com/manualbreath/xlink-filter"><img src="https://img.shields.io/github/license/manualbreath/xlink-filter.svg" alt="GitHub license"></a>
  <a href="https://github.com/manualbreath/xlink-filter/issues"><img src="https://img.shields.io/github/issues/manualbreath/xlink-filter.svg" alt="GitHub issues"></a>
  <a href="http://makeapullrequest.com"><img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square" alt="PRs Welcome"></a>
</div>

A lightweight Chrome/Edge extension that helps you visually filter tweet links based on a whitelist of domains. Any link whose text does **not** contain one of your approved domains is greyed so you can focus on the links you trust.

This is a personal project by **manualbreath** built using Manifest V3.

---

## 🛠️ Features

- **Three-tab popup UI**: Whitelists (manage domains), Detected Domains (auto-scan), Options (export/import/clear).
- **Whitelist domains** that appear in link text (e.g. `example.com`, `github.com`).
- **Export/Import** - backup your whitelist as JSON or plain text, or import existing domain lists.
- **Detected Domains tab** - automatically scans tweets and shows unwhitelisted domains; bulk add them to your whitelist with one click.
- **Bulk operations** - select and delete multiple domains, or select and add multiple detected domains at once.
- **Click feedback** - whitelisted links turn purple when clicked.
- **Auto-check URL status** (optional) - check if whitelisted links return valid response. Links with error status (4xx, 5xx) are greyed out. Cloudflare-protected URLs (503 with Cloudflare headers) remain visible.
- Links not matching the whitelist are styled with a grey, italic.
- Handles dynamically loaded tweets (infinite scroll) automatically.
- Settings are synced via `chrome.storage.sync` so your whitelist follows you across devices.


## Preview

<div align="center">
  <img alt="x-link-filter preview" src="icons/preview.png" width="600">
</div>

## 🚀 Getting Started

### Install

1. Clone or download this repository.
2. Open your browser (Chrome, Edge, or any Chromium-based browser).
3. Navigate to `chrome://extensions` (or `edge://extensions`).
4. Enable **Developer mode** (toggle in the top right).
5. Click **Load unpacked** and select the `xlink-filter` folder from this workspace.
6. The extension should appear in your toolbar with the `X Links Filter` icon.

> ⚠️ Do not publish your own version to the Chrome Web Store unless you understand the [permissions](#%EF%B8%8F-permissions) and licensing.

### Usage

1. Visit Twitter or X (https://twitter.com or https://x.com).
2. Open the extension by clicking its icon.
3. Add domains you want to whitelist (e.g. `nytimes.com`).
4. The page will automatically update; any tweet link not containing a whitelisted domain will look subdued.
5. Manage the list at any time via the popup UI. Changes sync automatically.

## 📁 Project Structure

```
xlink-filter/
├── icons/             # icon assets used by the extension
├── content.js         # script injected into twitter.com/x.com pages
├── popup.html         # UI displayed when clicking the extension icon
├── popup.js           # logic for managing whitelist in the popup
├── background.js     # background service worker for URL status checking
└── manifest.json      # Chrome extension manifest (MV3)
```

## 🧩 How it Works

- `content.js` reads the whitelist from `chrome.storage.sync` and walks all tweet text elements (`[data-testid="tweetText"]`), searching for anchor tags. It styles links based on whether the link text includes a whitelisted domain.
- A `MutationObserver` watches for newly added tweets and re-applies filtering automatically.
- Popup scripts allow the user to add/remove domains, saving the list to storage and triggering updates to open tabs via `storage.onChanged`.

## 🔧 Development

To modify or extend the extension:

1. Edit the JavaScript/CSS/HTML files in the repository.
2. Reload the extension on the `chrome://extensions` page by clicking the refresh icon.
3. Open the console (`Ctrl+Shift+J`) on a twitter.com/x.com tab to debug `content.js`.

### Styling

- The popup uses custom dark styles with animations for a modern feel. Feel free to tweak the CSS in `popup.html`.

### Storage

- Domains are stored under the `whitelistedDomains` key using `chrome.storage.sync`.
- The default whitelist is an empty array (`[]`).

## 📜 Permissions

The manifest requests:

- `storage` – to remember your domain list and sync it across Chrome instances.
- `host_permissions` for `https://twitter.com/*` and `https://x.com/*` – so content scripts can run on those sites.

## 🤝 Contributing

Contributions are welcome! Open an issue or submit a pull request with:

- Bug fixes
- New features (e.g. regex matching, import/export of lists)
- Enhancements to UI/UX

Please follow standard GitHub flow and be respectful.

## 📋 TODO / Roadmap

- [ ] **Firefox Support** – Adapt the extension to work with Firefox. This is the top priority for contributors! Firefox uses WebExtensions API (similar to Chrome MV3) but requires separate manifest adjustments and testing.


## 🧪 Testing

No automated tests are included, but manual testing can be performed by loading the unpacked extension and exercising the UI on twitter.com/x.com.

## 📦 License

This project is MIT licensed. See the [LICENSE](LICENSE) file for details.


---

**Enjoy cleaner link browsing!**

Feel free to reach out at <https://github.com/manualbreath> for feedback or questions.
