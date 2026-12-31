/* Collects into dist/ only what a web server needs: run `npm run build`, then upload the contents of dist/. */
import fs from 'node:fs';
import path from 'node:path';

const root = import.meta.dirname,
  out = path.join(root, 'dist');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const f of ['index.html', 'style.css', 'app', 'engine', 'view', 'vendor'])
  fs.cpSync(path.join(root, f), path.join(out, f), { recursive: true });
console.log('dist/ is ready');
