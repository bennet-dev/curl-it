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
