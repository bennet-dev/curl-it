const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const Store = require('electron-store');

const store = new Store({
  name: 'saved-requests',
  defaults: {
    requests: []
  }
});

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1000,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile('index.html');
}

// Handle curl execution
ipcMain.handle('execute-curl', async (event, options) => {
  const { url, method, headers, body, followRedirects, verbose, insecure } = options;

  const args = ['-s', '-S']; // Silent but show errors

  // Include response headers in output
  args.push('-i');

  // HTTP method
  args.push('-X', method);

  // Headers
  if (headers && headers.length > 0) {
    for (const header of headers) {
      if (header.key && header.value) {
        args.push('-H', `${header.key}: ${header.value}`);
      }
    }
  }

  // Request body
  if (body && ['POST', 'PUT', 'PATCH'].includes(method)) {
    args.push('-d', body);
  }

  // Follow redirects
  if (followRedirects) {
    args.push('-L');
  }

  // Verbose output
  if (verbose) {
    args.push('-v');
  }

  // Allow insecure SSL
  if (insecure) {
    args.push('-k');
  }

  // Add URL
  args.push(url);

  return new Promise((resolve) => {
    const curl = spawn('curl', args);

    let stdout = '';
    let stderr = '';

    curl.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    curl.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    curl.on('close', (code) => {
      resolve({
        success: code === 0,
        stdout,
        stderr,
        exitCode: code,
        command: `curl ${args.join(' ')}`
      });
    });

    curl.on('error', (err) => {
      resolve({
        success: false,
        stdout: '',
        stderr: err.message,
        exitCode: -1,
        command: `curl ${args.join(' ')}`
      });
    });
  });
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Store operations for saved requests
ipcMain.handle('get-saved-requests', () => {
  return store.get('requests', []);
});

ipcMain.handle('save-request', (event, request) => {
  const requests = store.get('requests', []);
  const newRequest = {
    ...request,
    id: Date.now().toString(),
    createdAt: new Date().toISOString()
  };
  requests.unshift(newRequest);
  store.set('requests', requests);
  return newRequest;
});

ipcMain.handle('delete-request', (event, id) => {
  const requests = store.get('requests', []);
  const filtered = requests.filter(r => r.id !== id);
  store.set('requests', filtered);
  return filtered;
});

ipcMain.handle('update-request', (event, { id, request }) => {
  const requests = store.get('requests', []);
  const index = requests.findIndex(r => r.id === id);
  if (index !== -1) {
    requests[index] = { ...requests[index], ...request };
    store.set('requests', requests);
  }
  return requests;
});
