// DOM Elements
const methodSelect = document.getElementById('method');
const urlInput = document.getElementById('url');
const sendBtn = document.getElementById('send-btn');
const followRedirectsCheckbox = document.getElementById('follow-redirects');
const verboseCheckbox = document.getElementById('verbose');
const insecureCheckbox = document.getElementById('insecure');
const headersList = document.getElementById('headers-list');
const addHeaderBtn = document.getElementById('add-header-btn');
const requestBody = document.getElementById('request-body');
const statusIndicator = document.getElementById('status-indicator');
const curlCommand = document.getElementById('curl-command');
const responseBodyEl = document.getElementById('response-body');
const responseHeadersEl = document.getElementById('response-headers');
const responseVerboseEl = document.getElementById('response-verbose');

// Sidebar Elements
const savedRequestsList = document.getElementById('saved-requests-list');
const saveRequestBtn = document.getElementById('save-request-btn');
const newRequestBtn = document.getElementById('new-request-btn');

// Current request state
let currentRequestId = null;

// Tab switching for request section
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    document.querySelectorAll('.tab-content').forEach(content => content.classList.add('hidden'));
    document.getElementById(`${btn.dataset.tab}-tab`).classList.remove('hidden');
  });
});

// Tab switching for response section
document.querySelectorAll('.response-tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.response-tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    document.querySelectorAll('.response-tab-content').forEach(content => content.classList.add('hidden'));
    document.getElementById(`${btn.dataset.tab}-tab`).classList.remove('hidden');
  });
});

// Add header row
addHeaderBtn.addEventListener('click', () => {
  const row = document.createElement('div');
  row.className = 'header-row';
  row.innerHTML = `
    <input type="text" class="header-key" placeholder="Header name">
    <input type="text" class="header-value" placeholder="Header value">
    <button class="remove-header-btn">-</button>
  `;
  headersList.appendChild(row);
});

// Remove header row (event delegation)
headersList.addEventListener('click', (e) => {
  if (e.target.classList.contains('remove-header-btn')) {
    const rows = headersList.querySelectorAll('.header-row');
    if (rows.length > 1) {
      e.target.parentElement.remove();
    } else {
      // Clear the last row instead of removing it
      const row = e.target.parentElement;
      row.querySelector('.header-key').value = '';
      row.querySelector('.header-value').value = '';
    }
  }
});

// Collect headers from form
function getHeaders() {
  const headers = [];
  headersList.querySelectorAll('.header-row').forEach(row => {
    const key = row.querySelector('.header-key').value.trim();
    const value = row.querySelector('.header-value').value.trim();
    if (key && value) {
      headers.push({ key, value });
    }
  });
  return headers;
}

// Parse response to separate headers and body
function parseResponse(stdout) {
  // The -i flag includes headers in stdout
  // Headers and body are separated by \r\n\r\n or \n\n
  const separatorIndex = stdout.indexOf('\r\n\r\n');
  if (separatorIndex !== -1) {
    return {
      headers: stdout.substring(0, separatorIndex),
      body: stdout.substring(separatorIndex + 4)
    };
  }

  const altSeparatorIndex = stdout.indexOf('\n\n');
  if (altSeparatorIndex !== -1) {
    return {
      headers: stdout.substring(0, altSeparatorIndex),
      body: stdout.substring(altSeparatorIndex + 2)
    };
  }

  return {
    headers: '',
    body: stdout
  };
}

// Try to format JSON
function tryFormatJson(str) {
  try {
    const parsed = JSON.parse(str);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return str;
  }
}

// Extract status code from headers
function extractStatusCode(headers) {
  const match = headers.match(/HTTP\/[\d.]+ (\d+)/);
  return match ? parseInt(match[1], 10) : null;
}

// Send request
async function sendRequest() {
  const url = urlInput.value.trim();
  if (!url) {
    statusIndicator.textContent = 'Please enter a URL';
    statusIndicator.className = 'error';
    return;
  }

  sendBtn.disabled = true;
  sendBtn.textContent = 'Sending...';
  statusIndicator.textContent = '';
  statusIndicator.className = '';

  const options = {
    url,
    method: methodSelect.value,
    headers: getHeaders(),
    body: requestBody.value,
    followRedirects: followRedirectsCheckbox.checked,
    verbose: verboseCheckbox.checked,
    insecure: insecureCheckbox.checked
  };

  try {
    const result = await window.electronAPI.executeCurl(options);

    // Display the command
    curlCommand.textContent = result.command;

    if (result.success) {
      const parsed = parseResponse(result.stdout);
      const statusCode = extractStatusCode(parsed.headers);

      responseHeadersEl.textContent = parsed.headers || '(No headers)';
      responseBodyEl.textContent = tryFormatJson(parsed.body) || '(Empty response)';
      responseVerboseEl.textContent = result.stderr || '(No verbose output - enable verbose flag)';

      if (statusCode) {
        statusIndicator.textContent = `Status: ${statusCode}`;
        statusIndicator.className = statusCode >= 200 && statusCode < 400 ? 'success' : 'error';
      } else {
        statusIndicator.textContent = 'Success';
        statusIndicator.className = 'success';
      }
    } else {
      responseBodyEl.textContent = result.stderr || 'Request failed';
      responseHeadersEl.textContent = '';
      responseVerboseEl.textContent = result.stderr || '';
      statusIndicator.textContent = `Error (exit code: ${result.exitCode})`;
      statusIndicator.className = 'error';
    }
  } catch (err) {
    responseBodyEl.textContent = err.message;
    responseHeadersEl.textContent = '';
    responseVerboseEl.textContent = '';
    statusIndicator.textContent = 'Error';
    statusIndicator.className = 'error';
  } finally {
    sendBtn.disabled = false;
    sendBtn.textContent = 'Send';
  }
}

// Event listeners
sendBtn.addEventListener('click', sendRequest);

// Send on Enter in URL field
urlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    sendRequest();
  }
});

// === Saved Requests Functionality ===

// Get current request data from form
function getCurrentRequestData() {
  return {
    name: urlInput.value.trim() || 'Untitled Request',
    url: urlInput.value.trim(),
    method: methodSelect.value,
    headers: getHeaders(),
    body: requestBody.value,
    followRedirects: followRedirectsCheckbox.checked,
    verbose: verboseCheckbox.checked,
    insecure: insecureCheckbox.checked
  };
}

// Load request data into form
function loadRequestIntoForm(request) {
  methodSelect.value = request.method || 'GET';
  urlInput.value = request.url || '';
  requestBody.value = request.body || '';
  followRedirectsCheckbox.checked = request.followRedirects || false;
  verboseCheckbox.checked = request.verbose || false;
  insecureCheckbox.checked = request.insecure || false;

  // Clear existing headers
  headersList.innerHTML = '';

  // Add saved headers
  if (request.headers && request.headers.length > 0) {
    request.headers.forEach(header => {
      const row = document.createElement('div');
      row.className = 'header-row';
      row.innerHTML = `
        <input type="text" class="header-key" placeholder="Header name" value="${escapeHtml(header.key)}">
        <input type="text" class="header-value" placeholder="Header value" value="${escapeHtml(header.value)}">
        <button class="remove-header-btn">-</button>
      `;
      headersList.appendChild(row);
    });
  } else {
    // Add empty header row
    const row = document.createElement('div');
    row.className = 'header-row';
    row.innerHTML = `
      <input type="text" class="header-key" placeholder="Header name">
      <input type="text" class="header-value" placeholder="Header value">
      <button class="remove-header-btn">-</button>
    `;
    headersList.appendChild(row);
  }

  // Clear response
  responseBodyEl.textContent = '';
  responseHeadersEl.textContent = '';
  responseVerboseEl.textContent = '';
  curlCommand.textContent = '';
  statusIndicator.textContent = '';
  statusIndicator.className = '';
}

// Escape HTML to prevent XSS
function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
}

// Render saved requests list
function renderSavedRequests(requests) {
  if (!requests || requests.length === 0) {
    savedRequestsList.innerHTML = '<div class="empty-state">No saved requests yet.<br>Click "Save Request" to save your first request.</div>';
    return;
  }

  savedRequestsList.innerHTML = requests.map(req => `
    <div class="saved-request-item ${req.id === currentRequestId ? 'active' : ''}" data-id="${req.id}">
      <span class="request-method ${req.method.toLowerCase()}">${req.method}</span>
      <span class="request-name">${escapeHtml(req.name)}</span>
      <span class="request-url">${escapeHtml(req.url)}</span>
      <button class="delete-request-btn" data-id="${req.id}" title="Delete request">×</button>
    </div>
  `).join('');
}

// Load saved requests on startup
async function loadSavedRequests() {
  const requests = await window.electronAPI.getSavedRequests();
  renderSavedRequests(requests);
}

// Save current request
async function saveCurrentRequest() {
  const data = getCurrentRequestData();

  if (!data.url) {
    statusIndicator.textContent = 'Enter a URL before saving';
    statusIndicator.className = 'error';
    return;
  }

  if (currentRequestId) {
    // Update existing request
    await window.electronAPI.updateRequest(currentRequestId, data);
  } else {
    // Save new request
    const newRequest = await window.electronAPI.saveRequest(data);
    currentRequestId = newRequest.id;
  }

  const requests = await window.electronAPI.getSavedRequests();
  renderSavedRequests(requests);
}

// Delete a saved request
async function deleteRequest(id) {
  const requests = await window.electronAPI.deleteRequest(id);

  if (id === currentRequestId) {
    currentRequestId = null;
  }

  renderSavedRequests(requests);
}

// Clear form for new request
function newRequest() {
  currentRequestId = null;
  loadRequestIntoForm({});

  // Update sidebar to remove active state
  document.querySelectorAll('.saved-request-item').forEach(item => {
    item.classList.remove('active');
  });
}

// Event Listeners for sidebar
saveRequestBtn.addEventListener('click', saveCurrentRequest);
newRequestBtn.addEventListener('click', newRequest);

// Click on saved request to load it
savedRequestsList.addEventListener('click', async (e) => {
  const deleteBtn = e.target.closest('.delete-request-btn');
  if (deleteBtn) {
    e.stopPropagation();
    const id = deleteBtn.dataset.id;
    deleteRequest(id);
    return;
  }

  const item = e.target.closest('.saved-request-item');
  if (item) {
    const id = item.dataset.id;
    const requests = await window.electronAPI.getSavedRequests();
    const request = requests.find(r => r.id === id);

    if (request) {
      currentRequestId = id;
      loadRequestIntoForm(request);
      renderSavedRequests(requests);
    }
  }
});

// Load saved requests on startup
loadSavedRequests();
