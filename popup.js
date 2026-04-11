const DEFAULT_WHITELIST = [];
const DEFAULT_PRECHECK = false;

function getWhitelistedDomains(callback) {
  chrome.storage.sync.get('whitelistedDomains', (data) => {
    callback(data.whitelistedDomains || []);
  });
}

function saveWhitelistedDomains(domains, callback) {
  chrome.storage.sync.set({ whitelistedDomains: domains }, () => {
    if (chrome.runtime.lastError) {
      console.error('Storage error:', chrome.runtime.lastError);
    }
    if (callback) callback();
  });
}

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`${btn.dataset.tab}-tab`).classList.add('active');
  });
});

function loadDomains() {
  getWhitelistedDomains((domains) => {
    const list = document.getElementById('domain-list');
    list.innerHTML = '';
    if (domains.length === 0) {
      list.innerHTML = '<li class="empty-message">Whitelist is empty. Add domains manually or import via Options tab.</li>';
    } else {
      domains.forEach((domain, index) => {
        const li = document.createElement('li');
        li.innerHTML = `
          <input type="checkbox" class="domain-checkbox" data-index="${index}">
          <span>${escapeHtml(domain)}</span>
          <button class="action-btn remove-btn" data-index="${index}">✕</button>
        `;
        list.appendChild(li);
      });
    }
    document.getElementById('domain-count').textContent = domains.length;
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
  
  getWhitelistedDomains((current) => {
    const merged = [...current, ...newDomains.filter(d => !current.includes(d))];
    
    saveWhitelistedDomains(merged, () => {
      loadDomains();
      loadDetectedDomains();
      showStatus(`${newDomains.length} domains added to whitelist.`);
    });
  });
}

document.getElementById('whitelist-selected-btn').addEventListener('click', whitelistSelectedDomains);

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function attachRemoveHandlers() {
  document.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const index = parseInt(e.target.getAttribute('data-index'));
      getWhitelistedDomains((domains) => {
        domains.splice(index, 1);
        saveWhitelistedDomains(domains, () => {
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
  
  getWhitelistedDomains((domains) => {
    const filtered = domains.filter((_, i) => !indices.includes(i));
    saveWhitelistedDomains(filtered, () => {
      loadDomains();
      showStatus(`${indices.length} domains removed.`);
    });
  });
}

document.getElementById('add-btn').addEventListener('click', () => {
  const input = document.getElementById('new-domain');
  const newDomain = input.value.trim();
  if (!newDomain) return;

  getWhitelistedDomains((domains) => {
    if (!domains.includes(newDomain)) {
      domains.push(newDomain);
      saveWhitelistedDomains(domains, () => {
        input.value = '';
        loadDomains();
        showStatus('Domain added.');
      });
    } else {
      showStatus('Domain already exists.', true);
    }
  });
});

function showStatus(msg, isError = false) {
  const status = document.getElementById('status');
  status.textContent = msg;
  status.style.color = isError ? '#ff5252' : '#4caf50';
  status.classList.add('visible');
  setTimeout(() => { status.classList.remove('visible'); }, 2000);
}

document.getElementById('export-btn').addEventListener('click', () => {
  getWhitelistedDomains((domains) => {
    const blob = new Blob([JSON.stringify(domains, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'xlink-filter-whitelist-domains.json';
    a.click();
    URL.revokeObjectURL(url);
    showStatus('Domains exported successfully.');
  });
});

document.getElementById('import-btn').addEventListener('click', () => {
  document.getElementById('import-file').click();
});

document.getElementById('import-file').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    let imported = [];
    const content = event.target.result.trim();
    
    if (content.startsWith('[')) {
      try {
        imported = JSON.parse(content);
        if (!Array.isArray(imported)) throw new Error('Invalid format');
        imported = imported.filter(d => typeof d === 'string');
      } catch (err) {
        showStatus('Invalid JSON format. Expected array of strings.', true);
        e.target.value = '';
        return;
      }
    } else {
      imported = content.split('\n').map(line => line.trim()).filter(line => line.length > 0 && !line.startsWith('#'));
    }
    
    if (imported.length === 0) {
      showStatus('No valid domains found in file.', true);
      e.target.value = '';
      return;
    }
    
    getWhitelistedDomains((current) => {
      const newDomains = imported.filter(d => d && d.length > 0 && !current.includes(d));
      const merged = [...current, ...newDomains];
      
      saveWhitelistedDomains(merged, () => {
        loadDomains();
        showStatus(`Imported ${newDomains.length} new domains.`);
      });
    });
  };
  reader.readAsText(file);
  e.target.value = '';
});

document.getElementById('clear-btn').addEventListener('click', () => {
  if (confirm('Are you sure you want to clear all whitelisted domains?')) {
    saveWhitelistedDomains([], () => {
      loadDomains();
      showStatus('All domains cleared.');
    });
  }
});

document.getElementById('delete-selected-btn').addEventListener('click', deleteSelectedDomains);
document.getElementById('refresh-detected-btn').addEventListener('click', loadDetectedDomains);

function loadExtensionInfo() {
  const manifest = chrome.runtime.getManifest();
  document.getElementById('version-info').textContent = manifest.version;
  document.getElementById('description-info').textContent = manifest.description;
  document.getElementById('author-link').textContent = manifest.author;
}

function loadSettings() {
  chrome.storage.sync.get({ precheckContentStatus: DEFAULT_PRECHECK }, (data) => {
    document.getElementById('precheck-toggle').checked = data.precheckContentStatus || false;
  });
}

function saveSettings() {
  const precheck = document.getElementById('precheck-toggle').checked;
  chrome.storage.sync.set({ precheckContentStatus: precheck }, () => {
    showStatus(precheck ? 'Auto-check enabled.' : 'Auto-check disabled.');
  });
}

document.getElementById('precheck-toggle').addEventListener('change', saveSettings);

document.addEventListener('DOMContentLoaded', () => {
  loadDomains();
  loadDetectedDomains();
  loadExtensionInfo();
  loadSettings();
});