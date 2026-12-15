const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname.slice(1));
  if (!file.startsWith(root + path.sep)) {
    res.writeHead(403);
    return res.end();
  }
  fs.readFile(file, (error, contents) => {
    if (error) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader('Content-Type', path.extname(file) === '.js' ? 'application/javascript' : 'text/html');
    res.end(contents);
  });
});

(async () => {
  let browser;
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      if (new URL(route.request().url()).hostname !== '127.0.0.1') return route.abort();
      return route.continue();
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'load' });
    const result = await page.evaluate(() => ({
      peerAvailable: typeof window.Peer === 'function',
      hasStun: window.peerjs?.util?.defaultConfig?.iceServers?.some(server => (Array.isArray(server.urls) ? server.urls : [server.urls]).some(url => url.startsWith('stun:'))),
      hasTurn: window.peerjs?.util?.defaultConfig?.iceServers?.some(server => (Array.isArray(server.urls) ? server.urls : [server.urls]).some(url => url.startsWith('turn:'))),
    }));
    assert.equal(result.peerAvailable, true, 'local PeerJS client loads without internet access');
    assert.equal(result.hasStun, true, 'bundled PeerJS includes STUN configuration');
    assert.equal(result.hasTurn, true, 'bundled PeerJS includes TURN relay configuration');
    assert.deepEqual(errors, []);
    console.log('Local PeerJS browser check passed with STUN and TURN defaults');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
