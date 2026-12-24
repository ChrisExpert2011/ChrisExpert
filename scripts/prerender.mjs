import { readFile, writeFile } from 'node:fs/promises';
import React from 'react';
import { renderToString } from 'react-dom/server';
import react from '@vitejs/plugin-react';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  plugins: [react()],
  server: { middlewareMode: true },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
});

try {
  const { default: App } = await server.ssrLoadModule('/src/App.jsx');
  const markup = renderToString(React.createElement(App));
  const indexPath = new URL('../dist/index.html', import.meta.url);
  const template = await readFile(indexPath, 'utf8');

  if (!template.includes('<div id="root"></div>')) {
    throw new Error('Expected an empty <div id="root"></div> in dist/index.html');
  }

  await writeFile(indexPath, template.replace('<div id="root"></div>', `<div id="root">${markup}</div>`), 'utf8');
  console.log(`Prerendered ${markup.length} bytes into dist/index.html`);
} finally {
  await server.close();
}
