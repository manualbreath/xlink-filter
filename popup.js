const DEFAULT_WHITELIST = [];

function loadDomains() {
  chrome.storage.sync.get({ whitelistedDomains: DEFAULT_WHITELIST }, (data) => {
    const list = document.getElementById('domain-list');
    list.innerHTML = '';
    data.whitelistedDomains.forEach((domain, index) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <input type="checkbox" class="domain-checkbox" data-index="${index}">
        <span>${escapeHtml(domain)}</span>
        <button class="remove-btn" data-index="${index}">Remove</button>
      `;
      list.appendChild(li);
    });
    document.getElementById("domain-count").textContent = data.whitelistedDomains.length;
    attachRemoveHandlers();
    attachCheckboxHandlers();
    updateDeleteSelectedBtn();
  });
}

function loadDetectedDomains() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0]?.id) {
      renderDetectedDomains([]);
      return;
    }
    
    chrome.tabs.sendMessage(tabs[0].id, { action: 'getDetectedDomains' }, (response) => {
      if (chrome.runtime.lastError) {
        renderDetectedDomains([]);
        return;
      }
      const domains = response?.domains || [];
      renderDetectedDomains(domains);
    });
  });
}

function renderDetectedDomains(detected) {
  const list = document.getElementById('detected-list');
  list.innerHTML = '';
  
  detected.forEach((domain, index) => {
    const li = document.createElement('li');
    li.className = 'detected';
    li.innerHTML = `
      <input type="checkbox" class="detected-checkbox" data-index="${index}" data-domain="${escapeHtml(domain)}">
      <span>${escapeHtml(domain)}</span>
    `;
    list.appendChild(li);
  });
  
  document.getElementById('detected-count').textContent = detected.length;
  attachDetectedCheckboxHandlers();
  updateWhitelistSelectedBtn();
}

function attachDetectedCheckboxHandlers() {
  document.querySelectorAll('.detected-checkbox').forEach(cb => {
    cb.addEventListener('change', (e) => {
      const li = e.target.closest('li');
      li.classList.toggle('selected', e.target.checked);
      updateWhitelistSelectedBtn();
    });
  });
}

function updateWhitelistSelectedBtn() {
  const btn = document.getElementById('whitelist-selected-btn');
  const count = document.querySelectorAll('.detected-checkbox:checked').length;
  btn.style.display = count > 0 ? 'inline-block' : 'none';
}

function whitelistSelectedDomains() {
  const selectedCheckboxes = document.querySelectorAll('.detected-checkbox:checked');
  const newDomains = Array.from(selectedCheckboxes).map(cb => cb.getAttribute('data-domain'));
  
  chrome.storage.sync.get({ whitelistedDomains: DEFAULT_WHITELIST }, (data) => {
    const current = data.whitelistedDomains;
    const merged = [...current, ...newDomains.filter(d => !current.includes(d))];
    
    chrome.storage.sync.set({ whitelistedDomains: merged }, () => {
      loadDomains();
      loadDetectedDomains();
      showStatus(`${newDomains.length} domains added to whitelist.`);
    });
  });
}

document.getElementById('whitelist-selected-btn').addEventListener('click', whitelistSelectedDomains);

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

function attachCheckboxHandlers() {
  document.querySelectorAll('.domain-checkbox').forEach(cb => {
    cb.addEventListener('change', (e) => {
      const li = e.target.closest('li');
      li.classList.toggle('selected', e.target.checked);
      updateDeleteSelectedBtn();
    });
  });
}

function updateDeleteSelectedBtn() {
  const btn = document.getElementById('delete-selected-btn');
  const count = document.querySelectorAll('.domain-checkbox:checked').length;
  btn.style.display = count > 0 ? 'inline-block' : 'none';
}

function deleteSelectedDomains() {
  const selectedCheckboxes = document.querySelectorAll('.domain-checkbox:checked');
  const indices = Array.from(selectedCheckboxes).map(cb => parseInt(cb.getAttribute('data-index')));
  
  chrome.storage.sync.get({ whitelistedDomains: DEFAULT_WHITELIST }, (data) => {
    const domains = data.whitelistedDomains.filter((_, i) => !indices.includes(i));
    chrome.storage.sync.set({ whitelistedDomains: domains }, () => {
      loadDomains();
      showStatus(`${indices.length} domains removed.`);
    });
  });
}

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

// Export functionality
document.getElementById('export-btn').addEventListener('click', () => {
  chrome.storage.sync.get({ whitelistedDomains: DEFAULT_WHITELIST }, (data) => {
    const blob = new Blob([JSON.stringify(data.whitelistedDomains, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'xlink-filter-whitelist-domains.json';
    a.click();
    URL.revokeObjectURL(url);
    showStatus('Domains exported successfully.');
  });
});

// Import functionality
document.getElementById('import-btn').addEventListener('click', () => {
  document.getElementById('import-file').click();
});

document.getElementById('import-file').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const imported = JSON.parse(event.target.result);
      if (!Array.isArray(imported)) throw new Error('Invalid format');
      
      chrome.storage.sync.get({ whitelistedDomains: DEFAULT_WHITELIST }, (data) => {
        const current = data.whitelistedDomains;
        const newDomains = imported.filter(d => !current.includes(d));
        const merged = [...current, ...newDomains];
        
        chrome.storage.sync.set({ whitelistedDomains: merged }, () => {
          loadDomains();
          showStatus(`Imported ${newDomains.length} new domains.`);
        });
      });
    } catch (err) {
      showStatus('Invalid file format.', true);
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});

// Clear all functionality
document.getElementById('clear-btn').addEventListener('click', () => {
  if (confirm('Are you sure you want to clear all whitelisted domains?')) {
    chrome.storage.sync.set({ whitelistedDomains: [] }, () => {
      loadDomains();
      showStatus('All domains cleared.');
    });
  }
});

document.getElementById('delete-selected-btn').addEventListener('click', deleteSelectedDomains);

// Initial load when popup opens
document.addEventListener('DOMContentLoaded', () => {
  loadDomains();
  loadDetectedDomains();
});

document.getElementById('refresh-detected-btn').addEventListener('click', loadDetectedDomains);