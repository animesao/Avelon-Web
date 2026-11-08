const cp = require('child_process');
const fs = require('fs');

console.log('Building update.zip via git archive (POSIX forward slashes)...');
cp.execSync('git archive -o update.zip HEAD', { stdio: 'inherit' });

const stats = fs.statSync('update.zip');
console.log('update.zip created, size:', (stats.size / 1024 / 1024).toFixed(2), 'MB');
