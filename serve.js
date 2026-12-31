/* A small server for your own computer: run `node serve.js` and open http://localhost:8080.
   The page is made of JavaScript modules, which browsers do not load from a file opened from disk. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

// `node serve.js dist` serves what will be uploaded
const root = path.resolve(import.meta.dirname, process.argv[2] || '.'),
  port = Number(process.env.PORT) || 8080,
  TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };

http
  .createServer((req, res) => {
    let file = '';
    try {
      file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    } catch {} // a malformed address is not found
    if (file === path.join(root, path.sep)) file = path.join(root, 'index.html');
    const inside = file.startsWith(root + path.sep) && !path.relative(root, file).split(path.sep).some(p => p.startsWith('.'));
    fs.readFile(inside ? file : '', (err, data) => {
      if (err) return res.writeHead(404).end('not found');
      res.writeHead(200, { 'content-type': `${TYPES[path.extname(file)] || 'application/octet-stream'}; charset=utf-8` }).end(data);
    });
  })
  .listen(port, '127.0.0.1', () => console.log(`LiveTown is at http://localhost:${port}`));
