const { execSync } = require('child_process');
const path = require('path');

module.exports = async function globalSetup() {
  const backendDir = path.resolve(__dirname, '../backend');
  execSync('node seed.js --reset', {
    cwd: backendDir,
    stdio: 'inherit',
  });
};
