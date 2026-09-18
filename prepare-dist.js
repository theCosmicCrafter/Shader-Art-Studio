const fs = require('fs');
const path = require('path');

const projectRoot = __dirname;
const distDir = path.join(projectRoot, 'dist');

if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

const filesToCopy = [
  'index.html',
  'shader-runner.js',
  'shaders-data.js',
  'ocean-bioluminescence.html'
];

for (const file of filesToCopy) {
  const src = path.join(projectRoot, file);
  const dest = path.join(distDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log('[dist] Copied ' + file + ' -> dist/' + file);
  } else {
    console.warn('[dist] Warning: ' + file + ' not found');
  }
}

console.log('[dist] Frontend distribution assets prepared successfully.');
