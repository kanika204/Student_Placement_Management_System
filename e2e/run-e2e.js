const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

// Clear proxy env vars so local 127.0.0.1 traffic is never routed via external proxies
delete process.env.http_proxy;
delete process.env.https_proxy;
delete process.env.HTTP_PROXY;
delete process.env.HTTPS_PROXY;
process.env.NO_PROXY = '127.0.0.1,localhost';

function waitForUrl(url, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode >= 200 && res.statusCode < 500) {
          return resolve();
        }
        retry();
      });
      req.on('error', retry);
      req.setTimeout(1500, () => {
        req.destroy();
        retry();
      });
    };

    const retry = () => {
      if (Date.now() - start > timeoutMs) {
        return reject(new Error(`Timed out waiting for ${url}`));
      }
      setTimeout(check, 400);
    };

    check();
  });
}

function killTree(child) {
  if (!child || !child.pid) return;
  try {
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  } catch {
    // ignore
  }
}

async function main() {
  const rootDir = path.resolve(__dirname, '..');
  const backendDir = path.join(rootDir, 'backend');
  const frontendDir = path.join(rootDir, 'frontend');

  const backend = spawn(process.execPath, ['server.js'], {
    cwd: backendDir,
    env: {
      ...process.env,
      PORT: '5055',
      FRONTEND_ORIGIN: 'http://127.0.0.1:5175',
    },
    stdio: 'pipe',
  });

  const frontend = spawn(
    process.execPath,
    [path.join(frontendDir, 'node_modules/vite/bin/vite.js'), '--port', '5175', '--host', '127.0.0.1'],
    {
      cwd: frontendDir,
      env: {
        ...process.env,
        VITE_PORT: '5175',
        VITE_API_TARGET: 'http://127.0.0.1:5055',
      },
      stdio: 'pipe',
    }
  );

  let exitCode = 1;
  try {
    await waitForUrl('http://127.0.0.1:5055/api/health');
    await waitForUrl('http://127.0.0.1:5175');

    const pwCli = path.join(__dirname, 'node_modules/@playwright/test/cli.js');
    const args = [pwCli, 'test', ...process.argv.slice(2)];

    exitCode = await new Promise((resolve) => {
      const pw = spawn(process.execPath, args, {
        cwd: __dirname,
        env: process.env,
        stdio: 'inherit',
      });
      pw.on('exit', (code) => resolve(code ?? 1));
    });
  } finally {
    killTree(frontend);
    killTree(backend);
  }

  process.exit(exitCode);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
