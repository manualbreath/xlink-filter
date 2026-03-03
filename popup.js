const DEFAULT_WHITELIST = [];

/**
 * Loads the domain list from storage and renders it in the popup.
 */
function loadDomains() {
  chrome.storage.sync.get({ whitelistedDomains: DEFAULT_WHITELIST }, (data) => {
    const list = document.getElementById('domain-list');
    list.innerHTML = '';
    data.whitelistedDomains.forEach((domain, index) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span>${escapeHtml(domain)}</span>
        <button class="remove-btn" data-index="${index}">Remove</button>
      `;
      list.appendChild(li);
    });
    document.getElementById("domain-count").textContent = data.whitelistedDomains.length;
    attachRemoveHandlers();
  });
}

/**
 * Escapes HTML special characters to prevent XSS.
 * @param {string} text 
 * @returns {string}
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Attaches click handlers to all "Remove" buttons.
 */
function attachRemoveHandlers() {
  document.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const index = e.target.getAttribute('data-index');
      chrome.storage.sync.get({ whitelistedDomains: DEFAULT_WHITELIST }, (data) => {
        const domains = data.whitelistedDomains;
        domains.splice(index, 1);
        chrome.storage.sync.set({ whitelistedDomains: domains }, () => {
          loadDomains();
          showStatus('Domain removed.');
        });
      });
    });
  });
}

// Add domain button
document.getElementById('add-btn').addEventListener('click', () => {
  const input = document.getElementById('new-domain');
  const newDomain = input.value.trim();
  if (!newDomain) return;

  chrome.storage.sync.get({ whitelistedDomains: DEFAULT_WHITELIST }, (data) => {
    const domains = data.whitelistedDomains;
    if (!domains.includes(newDomain)) {
      domains.push(newDomain);
      chrome.storage.sync.set({ whitelistedDomains: domains }, () => {
        input.value = '';
        loadDomains();
        showStatus('Domain added.');
      });
    } else {
      showStatus('Domain already exists.', true);
    }
  });
});

/**
 * Displays a status message at the bottom of the popup.
 * @param {string} msg 
 * @param {boolean} isError 
 */
function showStatus(msg, isError = false) {
  const status = document.getElementById('status');
  status.textContent = msg;
  status.style.color = isError ? 'red' : 'green';
  setTimeout(() => { status.textContent = ''; }, 2000);
}

// Initial load when popup opens
document.addEventListener('DOMContentLoaded', loadDomains);