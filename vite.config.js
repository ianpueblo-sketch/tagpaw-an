import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Writes dist/sw.js with the names of the files of this build, so every deploy gets a fresh copy
const offline = () => ({
  name: 'tagpaw-offline', apply: 'build', enforce: 'post',
  generateBundle(_o, bundle) {
    const built = Object.keys(bundle).filter((f) => /\.(js|css)$/.test(f) || /logo-.*\.webp$/.test(f) || /(latin-\d+-normal|peso-\d+)-.*\.woff2$/.test(f));
    const files = ['./', 'manifest.webmanifest', 'icon-192.png', 'favicon-32.png', ...built];
    const version = createHash('sha1').update(Object.keys(bundle).join() + readFileSync('sw.template.js') + readFileSync('index.html') + readFileSync('public/manifest.webmanifest')).digest('hex').slice(0, 10);
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: readFileSync('sw.template.js', 'utf8').replace('__VERSION__', version).replace('const FILES = [];', `const FILES = ${JSON.stringify(files)};`) });
  },
});
export default defineConfig({ plugins: [react(), offline()], base: process.env.VITE_BASE || '/' });
