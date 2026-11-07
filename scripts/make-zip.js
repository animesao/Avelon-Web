const cp = require('child_process');
const fs = require('fs');

console.log('Building update.zip...');
cp.execSync('powershell -NoProfile -Command "Compress-Archive -Path app,components,data,hooks,lib,prisma,public,scripts,styles,components.json,LICENSE,middleware.ts,next.config.mjs,package.json,package-lock.json,postcss.config.mjs,README.md,tsconfig.json -DestinationPath update.zip -Force"', { stdio: 'inherit' });

const stats = fs.statSync('update.zip');
console.log('update.zip created, size:', (stats.size / 1024 / 1024).toFixed(2), 'MB');
