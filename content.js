const DEFAULT_WHITELIST = [];

/**
 * Applies styling to tweet links based on the whitelist.
 * Links that do NOT contain a whitelisted domain are greyed out with strikethrough.
 * Whitelisted links are left unstyled (their default appearance).
 * @param {string[]} whitelist - Array of allowed domains
 */
/**
 * Kumpulkan semua domain dari link tweet yang belum di-whitelist dan simpan ke storage.
 * @param {string[]} whitelist - Array dari domain yang di-whitelist
 */
function collectUnwhitelistedDomains(whitelist) {
  const safeWhitelist = whitelist || [];
  const domainSet = new Set();

  const tweets = document.querySelectorAll('[data-testid="tweetText"]');
  tweets.forEach(tweet => {
    tweet.querySelectorAll('a').forEach(link => {
      const linkText = link.textContent;
      const isWhitelisted = safeWhitelist.some(domain => linkText.includes(domain));
      if (!isWhitelisted && linkText) {
        const domain = extractDomain(linkText);
        if (domain) domainSet.add(domain);
      }
    });
  });

  return Array.from(domainSet);
}

function extractDomain(text) {
  try {
    const domainRegex = /^(?:https?:\/\/)?([^\/?#]+)/i;
    const matches = text.match(domainRegex);
    if (!matches) return null;
    if (matches[1].includes(["@"])) return null;
    return matches[1].toLowerCase();
  } catch {
    return null;
  }
}

function filterTweets(whitelist) {
  const safeWhitelist = whitelist || [];

  const tweets = document.querySelectorAll('[data-testid="tweetText"]');
  tweets.forEach(tweet => {
    tweet.querySelectorAll('a').forEach(link => {
      link.style.textDecoration = "none";
      link.style.fontStyle = "normal";
      link.style.color = "#1D9BF0";

      const linkText = link.textContent;
      const isWhitelisted = safeWhitelist.some(whitelistDomain => linkText.includes(whitelistDomain));

      if (!isWhitelisted) {
        link.style.fontStyle = "italic";
        link.style.color = "grey";
      }
    });
  });
}

/**
 * Loads the whitelist from storage and filters tweets.
 */
function loadAndFilter() {
  try {
    chrome.storage.sync.get({ whitelistedDomains: DEFAULT_WHITELIST }, (data) => {
      filterTweets(data.whitelistedDomains);
    });
  } catch (e) {}
}

// --- Delegated click listener for whitelisted links ---
// Turns a whitelisted link purple when clicked, without interfering with navigation.
document.addEventListener('click', (e) => {
  const link = e.target.closest('a');
  if (!link) return;

  // Only act on links inside a tweet
  if (!link.closest('[data-testid="tweetText"]')) return;

  try {
    chrome.storage.sync.get({ whitelistedDomains: DEFAULT_WHITELIST }, (data) => {
      const whitelist = data.whitelistedDomains;
      const linkText = link.textContent;
      const isWhitelisted = whitelist.some(domain => linkText.includes(domain));

      if (isWhitelisted) {
        link.style.color = 'purple';
      }
    });
  } catch (e) {}
});

// --- Watch for dynamically loaded tweets (infinite scroll) ---
const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    if (mutation.addedNodes.length > 0) {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
        loadAndFilter();
      }
      break;
    }
  }
});
observer.observe(document.body, { childList: true, subtree: true });

// --- Initial run ---
loadAndFilter();

// --- Re-filter when the whitelist changes (e.g., from the popup) ---
try {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.whitelistedDomains) {
      const newWhitelist = changes.whitelistedDomains.newValue || DEFAULT_WHITELIST;
      filterTweets(newWhitelist);
    }
  });
} catch (e) {}

// --- Listen for messages from popup ---
try {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'getDetectedDomains') {
      try {
        chrome.storage.sync.get({ whitelistedDomains: DEFAULT_WHITELIST }, (data) => {
          const domains = collectUnwhitelistedDomains(data.whitelistedDomains);
          sendResponse({ domains: domains });
        });
        return true;
      } catch (e) {
        sendResponse({ domains: [] });
      }
    }
  });
} catch (e) {}