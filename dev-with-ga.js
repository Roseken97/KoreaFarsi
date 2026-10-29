/* eslint-disable @typescript-eslint/no-require-imports -- plain CommonJS launcher run directly by node */
// Bootstrap global-agent to intercept all HTTP(S) requests
require('global-agent/bootstrap');

// Now import and run next dev
const childProcess = require('child_process');
const path = require('path');

const nextBin = path.resolve(__dirname, './node_modules/.bin/next');
const child = childProcess.spawn('node', [nextBin, 'dev'], {
  stdio: 'inherit',
  cwd: __dirname
});

process.on('SIGINT', () => {
  child.kill('SIGINT');
  process.exit(0);
});

child.on('exit', (code) => {
  process.exit(code);
});
