const DEFAULT_WHITELIST = [];

/**
 * Applies styling to tweet links based on the whitelist.
 * Links that do NOT contain a whitelisted domain are greyed out with strikethrough.
 * Whitelisted links are left unstyled (their default appearance).
 * @param {string[]} whitelist - Array of allowed domains
 */
function filterTweets(whitelist) {
  const safeWhitelist = whitelist || [];

  const tweets = document.querySelectorAll('[data-testid="tweetText"]');
  tweets.forEach(tweet => {
    tweet.querySelectorAll('a').forEach(link => {
      // Reset any previously applied inline styles
      link.style.textDecoration = "none";
      link.style.fontStyle = "normal";
      link.style.color = "#1D9BF0";

      const linkText = link.textContent;
      const isWhitelisted = safeWhitelist.some(domain => linkText.includes(domain));

      if (!isWhitelisted) {
        // Apply "blocked" style
        link.style.textDecoration = "line-through";
        link.style.fontStyle = "italic";
        link.style.color = "grey";
      }
      // Whitelisted links keep their default appearance and behaviour
    });
  });
}

/**
 * Loads the whitelist from storage and filters tweets.
 */
function loadAndFilter() {
  chrome.storage.sync.get({ whitelistedDomains: DEFAULT_WHITELIST }, (data) => {
    filterTweets(data.whitelistedDomains);
  });
}

// --- Delegated click listener for whitelisted links ---
// Turns a whitelisted link purple when clicked, without interfering with navigation.
document.addEventListener('click', (e) => {
  const link = e.target.closest('a');
  if (!link) return;

  // Only act on links inside a tweet
  if (!link.closest('[data-testid="tweetText"]')) return;

  chrome.storage.sync.get({ whitelistedDomains: DEFAULT_WHITELIST }, (data) => {
    const whitelist = data.whitelistedDomains;
    const linkText = link.textContent;
    const isWhitelisted = whitelist.some(domain => linkText.includes(domain));

    if (isWhitelisted) {
      link.style.color = 'purple';
    }
  });
});

// --- Watch for dynamically loaded tweets (infinite scroll) ---
const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    if (mutation.addedNodes.length > 0) {
      loadAndFilter();
      break; // One re-filter per batch is enough
    }
  }
});
observer.observe(document.body, { childList: true, subtree: true });

// --- Initial run ---
loadAndFilter();

// --- Re-filter when the whitelist changes (e.g., from the popup) ---
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && changes.whitelistedDomains) {
    const newWhitelist = changes.whitelistedDomains.newValue || DEFAULT_WHITELIST;
    filterTweets(newWhitelist);
  }
});